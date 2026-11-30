import { Op, fn, col } from "sequelize";
import { ReturnTransaction, ReturnItem, ReturnApproval, RETURN_TYPES, CONDITIONS, STOCK_ACTIONS, RESOLUTIONS } from "../models/returnModels.js";
import { createReturnTransaction, changeStatus, ValidationError } from "../services/returnService.js";

const PAGE_SIZE = 10;
const actor = (req) => ({ name: req.session.userName || "User", id: req.session.userId });

const handleError = (req, res, error, backTo, label) => {
    if (error instanceof ValidationError) {
        req.flash("error_msg", error.message);
        return res.redirect(backTo);
    }
    console.error(`${label}:`, error);
    res.status(500).render("error", { title: "Error", message: `Unable to ${label.toLowerCase()}: ${error.message}` });
};

// ---------------- DASHBOARD ----------------
export const returnDashboard = async (req, res) => {
    try {
        const [total, pending, approved, customer, supplier] = await Promise.all([
            ReturnTransaction.count(),
            ReturnTransaction.count({ where: { status: "PENDING" } }),
            ReturnTransaction.count({ where: { status: "APPROVED" } }),
            ReturnTransaction.count({ where: { returnType: "CUSTOMER_RETURN" } }),
            ReturnTransaction.count({ where: { returnType: "SUPPLIER_RETURN" } })
        ]);

        const recent = await ReturnTransaction.findAll({ order: [["createdAt", "DESC"]], limit: 5 });

        res.render("returns/dashboard", {
            title: "Return Management Dashboard",
            active: "dashboard",
            stats: { total, pending, approved, customer, supplier },
            recent
        });
    } catch (error) {
        handleError(req, res, error, "/dashboard", "Load dashboard");
    }
};

// ---------------- CREATE ----------------
export const newReturnPage = (req, res) => {
    res.render("returns/new", {
        title: "Create Return Transaction",
        active: "new",
        types: Object.entries(RETURN_TYPES).map(([value, label]) => ({ value, label })),
        resolutions: Object.entries(RESOLUTIONS).map(([value, label]) => ({ value, label })),
        conditions: Object.entries(CONDITIONS).map(([value, label]) => ({ value, label })),
        stockActions: Object.entries(STOCK_ACTIONS).map(([value, label]) => ({ value, label }))
    });
};

export const createReturn = async (req, res) => {
    try {
        const record = await createReturnTransaction(req.body, actor(req));
        req.flash("success_msg", `Return ${record.transactionCode} saved as PENDING.`);
        res.redirect(`/returns/${record.id}`);
    } catch (error) {
        handleError(req, res, error, "/returns/new", "Save return transaction");
    }
};

// ---------------- LIST (may pagination) ----------------
export const listReturns = async (req, res) => {
    try {
        const { type, status, q } = req.query;
        const where = {};

        const typeMap = { customer: "CUSTOMER_RETURN", supplier: "SUPPLIER_RETURN", damaged: "DAMAGED_GOODS" };
        if (typeMap[type]) where.returnType = typeMap[type];
        if (["PENDING", "APPROVED", "REJECTED", "COMPLETED"].includes(status)) where.status = status;
        if (q) {
            where[Op.or] = [
                { transactionCode: { [Op.like]: `%${q}%` } },
                { sourceReference: { [Op.like]: `%${q}%` } },
                { customerName: { [Op.like]: `%${q}%` } },
                { supplierName: { [Op.like]: `%${q}%` } }
            ];
        }

        const total = await ReturnTransaction.count({ where });
        const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), totalPages);

        const returns = await ReturnTransaction.findAll({
            where,
            order: [["createdAt", "DESC"]],
            limit: PAGE_SIZE,
            offset: (page - 1) * PAGE_SIZE
        });

        const start = Math.max(1, Math.min(page - 2, totalPages - 4));
        const end = Math.min(totalPages, start + 4);
        const pages = [];
        for (let n = start; n <= end; n++) pages.push({ n, active: n === page });

        const params = new URLSearchParams();
        if (typeMap[type]) params.set("type", type);
        if (where.status) params.set("status", status);
        if (q) params.set("q", q);
        const qs = params.toString();

        res.render("returns/list", {
            title: "All Return Transactions",
            active: "all",
            returns,
            selectedType: type || "all",
            selectedStatus: status || "all",
            q: q || "",
            pagination: {
                page, totalPages, total, pages,
                from: total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1,
                to: Math.min(page * PAGE_SIZE, total),
                hasPrev: page > 1, hasNext: page < totalPages,
                prev: page - 1, next: page + 1,
                base: qs ? `/returns/all?${qs}&page=` : "/returns/all?page="
            }
        });
    } catch (error) {
        handleError(req, res, error, "/returns", "Load transactions");
    }
};

// ---------------- DETAILS ----------------
export const returnDetails = async (req, res) => {
    try {
        const record = await ReturnTransaction.findByPk(req.params.id, {
            include: [
                { model: ReturnItem, as: "items" },
                { model: ReturnApproval, as: "approvals" }
            ],
            order: [[{ model: ReturnApproval, as: "approvals" }, "id", "ASC"]]
        });

        if (!record) {
            req.flash("error_msg", "Return record not found.");
            return res.redirect("/returns/all");
        }

        res.render("returns/detail", {
            title: record.transactionCode,
            active: "all",
            record,
            typeLabel: RETURN_TYPES[record.returnType]
        });
    } catch (error) {
        handleError(req, res, error, "/returns/all", "Load return details");
    }
};

// ---------------- APPROVE / REJECT / COMPLETE ----------------
const statusHandler = (action, message) => async (req, res) => {
    try {
        const remarks = (req.body.remarks || "").trim();
        await changeStatus(req.params.id, action, req.session.userName || "Staff", remarks);
        req.flash("success_msg", message);
        res.redirect(`/returns/${req.params.id}`);
    } catch (error) {
        handleError(req, res, error, `/returns/${req.params.id}`, `${action.toLowerCase()} return`);
    }
};

export const approveReturn = statusHandler("APPROVED", "Return approved.");
export const rejectReturn = statusHandler("REJECTED", "Return rejected.");
export const completeReturn = statusHandler("COMPLETED", "Return marked as completed.");

// ---------------- REPORTS ----------------
export const reportsPage = async (req, res) => {
    try {
        const topProducts = await ReturnItem.findAll({
            attributes: ["productName", [fn("SUM", col("quantity")), "units"], [fn("SUM", col("lineTotal")), "value"]],
            group: ["productName"],
            order: [[fn("SUM", col("quantity")), "DESC"]],
            limit: 10,
            raw: true
        });

        res.render("returns/reports", { title: "Return Reports", active: "reports", topProducts });
    } catch (error) {
        handleError(req, res, error, "/returns", "Load reports");
    }
};