import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

export const RETURN_TYPES = {
  CUSTOMER_RETURN: "Customer Merchandise Return",
  SUPPLIER_RETURN: "Stock Return to Supplier",
  DAMAGED_GOODS: "Damaged / Expired Goods"
};

export const CONDITIONS = {
  SELLABLE: "Sellable",
  DAMAGED: "Damaged",
  DEFECTIVE: "Defective",
  EXPIRED: "Expired"
};

export const STOCK_ACTIONS = {
  RESTOCK: "Restock",
  QUARANTINE: "Quarantine",
  SUPPLIER_RETURN: "Return to Supplier",
  DISPOSE: "Dispose",
  TRANSFER: "Transfer to Warehouse"
};

export const RESOLUTIONS = {
  REFUND: "Customer Refund",
  REPLACEMENT: "Product Replacement",
  SUPPLIER_CREDIT: "Supplier Credit",
  RESTOCK: "Return to Sellable Stock",
  QUARANTINE: "Quarantine / Hold",
  DISPOSE: "Dispose",
  TRANSFER: "Transfer to Warehouse"
};

export const STATUSES = ["PENDING", "APPROVED", "REJECTED", "COMPLETED"];

export const ReturnTransaction = sequelize.define("ReturnTransaction", {
  transactionCode: { type: DataTypes.STRING(30), allowNull: false, unique: true },
  returnType: { type: DataTypes.STRING(30), allowNull: false, validate: { isIn: [Object.keys(RETURN_TYPES)] } },
  sourceReference: { type: DataTypes.STRING(100), allowNull: true },
  sourceSystem: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "RETURNS" },
  customerName: { type: DataTypes.STRING(150), allowNull: true },
  supplierName: { type: DataTypes.STRING(150), allowNull: true },
  reason: { type: DataTypes.TEXT, allowNull: false },
  resolution: { type: DataTypes.STRING(30), allowNull: true },
  notes: { type: DataTypes.TEXT, allowNull: true },
  status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "PENDING", validate: { isIn: [STATUSES] } },
  totalAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
  requestedBy: { type: DataTypes.STRING(100), allowNull: true },
  requestedById: { type: DataTypes.INTEGER, allowNull: true },
  approvedBy: { type: DataTypes.STRING(100), allowNull: true },
  approvedAt: { type: DataTypes.DATE, allowNull: true },
  completedAt: { type: DataTypes.DATE, allowNull: true },
  returnDate: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, { tableName: "return_transactions", timestamps: true });

export const ReturnItem = sequelize.define("ReturnItem", {
  productName: { type: DataTypes.STRING(150), allowNull: false },
  sku: { type: DataTypes.STRING(60), allowNull: true },
  productId: { type: DataTypes.INTEGER, allowNull: true },
  quantity: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
  unitPrice: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
  lineTotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
  condition: { type: DataTypes.STRING(20), allowNull: false },
  stockAction: { type: DataTypes.STRING(25), allowNull: false }
}, { tableName: "return_items", timestamps: true });

export const ReturnApproval = sequelize.define("ReturnApproval", {
  action: { type: DataTypes.STRING(20), allowNull: false },
  actedBy: { type: DataTypes.STRING(100), allowNull: true },
  remarks: { type: DataTypes.TEXT, allowNull: true }
}, { tableName: "return_approvals", timestamps: true });

ReturnTransaction.hasMany(ReturnItem, { as: "items", foreignKey: "transactionId", onDelete: "CASCADE" });
ReturnItem.belongsTo(ReturnTransaction, { as: "transaction", foreignKey: "transactionId" });

ReturnTransaction.hasMany(ReturnApproval, { as: "approvals", foreignKey: "transactionId", onDelete: "CASCADE" });
ReturnApproval.belongsTo(ReturnTransaction, { foreignKey: "transactionId" });

export { sequelize };