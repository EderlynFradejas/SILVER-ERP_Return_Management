import { sequelize, ReturnTransaction, ReturnItem, ReturnApproval, RETURN_TYPES, CONDITIONS, STOCK_ACTIONS, RESOLUTIONS } from "../models/returnModels.js";

export class ValidationError extends Error {}

const toArray = (v) => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);
const clean = (v) => (v === undefined || v === null ? "" : String(v).trim());

const normalizeItems = (body) => {
    const names = toArray(body.productName);
    return names.map((_, i) => ({
        productName: names[i],
        quantity: toArray(body.quantity)[i],
        unitPrice: toArray(body.unitPrice)[i],
        condition: toArray(body.condition)[i],
        stockAction: toArray(body.stockAction)[i]
    }));
};

export const createReturnTransaction = async (body, actor) => {
    const returnType = clean(body.returnType);
    const reason = clean(body.reason);
    const resolution = clean(body.resolution);

    if (!RETURN_TYPES[returnType]) throw new ValidationError("Please select a valid return type.");
    if (!reason) throw new ValidationError("Reason for return / damage is required.");
    if (resolution && !RESOLUTIONS[resolution]) throw new ValidationError("Invalid resolution.");
    if (returnType === "SUPPLIER_RETURN" && !clean(body.supplierName)) throw new ValidationError("Supplier name is required for supplier returns.");

    const rawItems = normalizeItems(body);
    if (!rawItems.length) throw new ValidationError("Add at least one product.");

    let total = 0;
    const items = rawItems.map((raw, index) => {
        const line = `Product #${index + 1}`;
        const productName = clean(raw.productName);
        const quantity = Number(raw.quantity);
        const unitPrice = raw.unitPrice === "" || raw.unitPrice === undefined ? 0 : Number(raw.unitPrice);
        const condition = clean(raw.condition);
        const stockAction = clean(raw.stockAction);

        if (!productName) throw new ValidationError(`${line}: product name is required.`);
        if (!Number.isInteger(quantity) || quantity < 1) throw new ValidationError(`${line}: quantity must be a whole number of at least 1.`);
        if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new ValidationError(`${line}: unit price is invalid.`);
        if (!CONDITIONS[condition]) throw new ValidationError(`${line}: invalid condition.`);
        if (!STOCK_ACTIONS[stockAction]) throw new ValidationError(`${line}: invalid stock action.`);
        if (stockAction === "RESTOCK" && condition !== "SELLABLE") {
            throw new ValidationError(`${line}: only SELLABLE products can be restocked.`);
        }

        const lineTotal = Math.round(quantity * unitPrice * 100) / 100;
        total += lineTotal;
        return { productName, quantity, unitPrice, lineTotal, condition, stockAction };
    });

    const transaction = await sequelize.transaction();
    try {
        // Auto-generated Product ID: kapag may kaparehong pangalan na, iyon din ang ID; kung bago, susunod na numero.
        let lastId = (await ReturnItem.max("productId", { transaction })) || 1000;
        const known = new Map();
        for (const item of items) {
            const key = item.productName.toLowerCase();
            if (!known.has(key)) {
                const existing = await ReturnItem.findOne({ where: { productName: item.productName }, transaction });
                known.set(key, existing && existing.productId ? existing.productId : ++lastId);
            }
            item.productId = known.get(key);
        }

        const record = await ReturnTransaction.create({
            transactionCode: "TMP-" + Date.now() + Math.floor(Math.random() * 1000),
            returnType,
            sourceReference: clean(body.sourceReference) || null,
            sourceSystem: "RETURNS",
            customerName: returnType === "CUSTOMER_RETURN" ? clean(body.customerName) || null : null,
            supplierName: returnType === "SUPPLIER_RETURN" ? clean(body.supplierName) || null : null,
            reason,
            resolution: resolution || null,
            notes: clean(body.notes) || null,
            totalAmount: Math.round(total * 100) / 100,
            requestedBy: actor.name,
            requestedById: actor.id || null
        }, { transaction });

        const year = new Date().getFullYear();
        await record.update({ transactionCode: `RET-${year}-${String(record.id).padStart(6, "0")}` }, { transaction });

        await ReturnItem.bulkCreate(items.map(i => ({ ...i, sku: null, transactionId: record.id })), { transaction });
        await ReturnApproval.create({ transactionId: record.id, action: "SUBMITTED", actedBy: actor.name, remarks: null }, { transaction });

        await transaction.commit();
        return record;
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
};

export const changeStatus = async (id, action, actorName, remarks) => {
    const flow = {
        APPROVED: { from: "PENDING", message: "Only pending returns can be approved." },
        REJECTED: { from: "PENDING", message: "Only pending returns can be rejected." },
        COMPLETED: { from: "APPROVED", message: "Only approved returns can be completed." }
    };

    const transaction = await sequelize.transaction();
    try {
        const record = await ReturnTransaction.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
        if (!record) throw new ValidationError("Return transaction not found.");
        if (record.status !== flow[action].from) throw new ValidationError(flow[action].message);
        if (action === "REJECTED" && !remarks) throw new ValidationError("Please enter the reason for rejection.");

        const changes = { status: action };
        if (action === "APPROVED" || action === "REJECTED") {
            changes.approvedBy = actorName;
            changes.approvedAt = new Date();
        }
        if (action === "COMPLETED") changes.completedAt = new Date();

        await record.update(changes, { transaction });
        await ReturnApproval.create({ transactionId: record.id, action, actedBy: actorName, remarks: remarks || null }, { transaction });

        await transaction.commit();
        return record;
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
};