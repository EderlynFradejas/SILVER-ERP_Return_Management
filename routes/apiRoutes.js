import express from "express";
import { requireApiKey } from "../middleware/rolemiddleware.js";
import { ReturnTransaction, ReturnItem, IntegrationEvent } from "../models/returnModels.js";
import { createReturnTransaction, ValidationError } from "../services/returnService.js";

// REST API used by the other SILVER-ERP subsystems. Every request needs header:  x-api-key
const router = express.Router();
router.use(requireApiKey);

// Express 4 does not catch rejected promises, so wrap async handlers.
const safe = (fn) => (req, res) => fn(req, res).catch((error) => {
    console.error("API error:", error);
    res.status(500).json({ ok: false, error: "Server error." });
});

// GET /api/returns?status=APPROVED&type=CUSTOMER_RETURN&reference=RECEIPT-001
router.get("/returns", safe(async (req, res) => {
    const where = {};
    if (req.query.status) where.status = String(req.query.status).toUpperCase();
    if (req.query.type) where.returnType = String(req.query.type).toUpperCase();
    if (req.query.reference) where.sourceReference = String(req.query.reference);

    const data = await ReturnTransaction.findAll({ where, include: [{ model: ReturnItem, as: "items" }], order: [["createdAt", "DESC"]], limit: 200 });
    res.json({ ok: true, count: data.length, data });
}));

// GET /api/returns/RET-2026-000001
router.get("/returns/:code", safe(async (req, res) => {
    const record = await ReturnTransaction.findOne({ where: { transactionCode: req.params.code }, include: [{ model: ReturnItem, as: "items" }] });
    if (!record) return res.status(404).json({ ok: false, error: "Return not found." });
    res.json({ ok: true, data: record });
}));

// POST /api/returns  -> e.g. SILVERCHECKOUT sends a customer return request (saved as PENDING)
// body: { returnType, sourceReference, customerName, reason, resolution, items: [{ productName, sku, quantity, unitPrice, condition, stockAction }] }
router.post("/returns", async (req, res) => {
    try {
        const system = String(req.get("x-source-system") || req.body.sourceSystem || "EXTERNAL").toUpperCase().slice(0, 30);
        const record = await createReturnTransaction(req.body, { name: system, id: null, system });
        res.status(201).json({ ok: true, transactionCode: record.transactionCode, status: record.status });
    } catch (error) {
        if (error instanceof ValidationError) return res.status(400).json({ ok: false, error: error.message });
        console.error("API create return:", error);
        res.status(500).json({ ok: false, error: "Server error." });
    }
});

// PULL model: a subsystem reads the events addressed to it.
// GET /api/integration/events?target=FINANCE&status=PENDING
router.get("/integration/events", safe(async (req, res) => {
    const where = {};
    if (req.query.target) where.targetSubsystem = String(req.query.target).toUpperCase();
    where.status = req.query.status ? String(req.query.status).toUpperCase() : ["PENDING", "SENT", "FAILED"];

    const data = await IntegrationEvent.findAll({ where, order: [["id", "ASC"]], limit: 200 });
    res.json({ ok: true, count: data.length, data });
}));

// The target subsystem confirms it received / processed the event.
// POST /api/integration/events/12/ack
router.post("/integration/events/:id/ack", safe(async (req, res) => {
    const event = await IntegrationEvent.findByPk(req.params.id);
    if (!event) return res.status(404).json({ ok: false, error: "Event not found." });
    await event.update({ status: "ACKNOWLEDGED", lastError: null, sentAt: event.sentAt || new Date() });
    res.json({ ok: true, id: event.id, status: event.status });
}));

export default router;
