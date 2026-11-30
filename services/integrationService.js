import { IntegrationEvent } from "../models/returnModels.js";
import { EXTERNAL_TARGETS, getTargetUrl, API_KEY } from "../config/erp.js";

// Build the events that other subsystems need when a return is APPROVED.
export const buildEvents = (tx, items) => {
    const base = {
        transactionId: tx.id,
        transactionCode: tx.transactionCode,
        returnType: tx.returnType,
        sourceReference: tx.sourceReference,
        customerName: tx.customerName,
        supplierName: tx.supplierName,
        resolution: tx.resolution,
        totalAmount: Number(tx.totalAmount),
        approvedBy: tx.approvedBy,
        approvedAt: tx.approvedAt,
        items: items.map(i => ({
            productId: i.productId,
            sku: i.sku,
            productName: i.productName,
            quantity: i.quantity,
            unitPrice: Number(i.unitPrice),
            lineTotal: Number(i.lineTotal),
            condition: i.condition,
            stockAction: i.stockAction
        }))
    };

    const events = [];
    const add = (targetSubsystem, eventType, extra = {}) => {
        if (!events.some(e => e.targetSubsystem === targetSubsystem && e.eventType === eventType)) {
            events.push({ targetSubsystem, eventType, payload: { ...base, ...extra } });
        }
    };

    if (tx.returnType === "CUSTOMER_RETURN") {
        // POS: verify the receipt and process the refund / replacement
        add("SILVERCHECKOUT", "CUSTOMER_RETURN_APPROVED");
        // Finance: record the refund
        if (tx.resolution === "REFUND") add("FINANCE", "REFUND_APPROVED", { amount: base.totalAmount });
        // Feedback: follow-up with the customer
        add("FEEDBACK", "CUSTOMER_RETURN_CASE");
    }

    if (tx.returnType === "SUPPLIER_RETURN") {
        add("FINANCE", "SUPPLIER_CREDIT_EXPECTED", { amount: base.totalAmount });
        add("FLEET", "SUPPLIER_RETURN_PICKUP");
    }

    if (tx.returnType === "DAMAGED_GOODS") {
        const lossItems = items.filter(i => i.stockAction === "DISPOSE" || i.stockAction === "QUARANTINE");
        const loss = lossItems.reduce((sum, i) => sum + Number(i.lineTotal), 0);
        add("FINANCE", "INVENTORY_WRITE_OFF", { amount: loss });
    }

    // Any item that must physically move to the warehouse needs a delivery truck.
    if (items.some(i => i.stockAction === "TRANSFER")) add("FLEET", "RETURNED_GOODS_TRANSFER");

    // HR: accountability record of who requested / approved
    add("HR", "RETURN_ACTION_LOGGED", { requestedBy: tx.requestedBy, requestedById: tx.requestedById });

    return events;
};

export const queueEvents = async (tx, items, transaction) => {
    const events = buildEvents(tx, items).map(e => ({ ...e, transactionId: tx.id }));
    return IntegrationEvent.bulkCreate(events, { transaction });
};

// PUSH: send pending/failed events to subsystems that have a URL configured.
// Marked SENT only when the target replies with a 2xx status.
export const dispatchPending = async () => {
    const result = { sent: 0, failed: 0, notConfigured: 0 };
    const events = await IntegrationEvent.findAll({ where: { status: ["PENDING", "FAILED"] }, order: [["id", "ASC"]] });

    for (const event of events) {
        const baseUrl = getTargetUrl(event.targetSubsystem);

        if (!baseUrl) {
            result.notConfigured++;
            continue;
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);

        try {
            const response = await fetch(`${baseUrl}/api/integration/returns`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-api-key": API_KEY, "x-source-system": "RETURNS" },
                body: JSON.stringify({ eventId: event.id, eventType: event.eventType, payload: event.payload }),
                signal: controller.signal
            });

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            await event.update({ status: "SENT", attempts: event.attempts + 1, lastError: null, sentAt: new Date() });
            result.sent++;
        } catch (error) {
            await event.update({ status: "FAILED", attempts: event.attempts + 1, lastError: String(error.message).slice(0, 250) });
            result.failed++;
        } finally {
            clearTimeout(timer);
        }
    }

    return result;
};

export const targetNames = EXTERNAL_TARGETS.map(t => t.key);
