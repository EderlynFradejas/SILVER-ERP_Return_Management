// =====================================================
// SILVER-ERP shared configuration
// Lists the 6 subsystems and how this Return subsystem talks to them.
// To connect a subsystem, set its URL in the environment, e.g.
//   FINANCE_URL=http://localhost:4005
// =====================================================

import "./env.js";

export const API_KEY = process.env.SILVER_API_KEY || "silver-erp-dev-key";

export const SUBSYSTEMS = [
  { key: "SILVERCHECKOUT", name: "SILVERCHECKOUT", description: "Point-of-Sale (POS) and Digital Payment Management System", env: "SILVERCHECKOUT_URL" },
  { key: "HR",             name: "Human Resource Management", description: "Human Resource Management and Information System", env: "HR_URL" },
  { key: "RETURNS",        name: "Return Management", description: "Return Merchandising, Stock Return, and Damaged Goods Management", env: null, isThis: true },
  { key: "FLEET",          name: "Fleet Logistics", description: "Fleet Logistics and Store Replenishment Dispatch Subsystem", env: "FLEET_URL" },
  { key: "FINANCE",        name: "Finance and Operations", description: "Financial accounting, cash auditing, and executive analytics", env: "FINANCE_URL" },
  { key: "FEEDBACK",       name: "Customer Feedback", description: "Customer Satisfaction and Feedback Management System", env: "FEEDBACK_URL" }
];

export const EXTERNAL_TARGETS = SUBSYSTEMS.filter(s => !s.isThis);

export const getTargetUrl = (key) => {
  const sub = SUBSYSTEMS.find(s => s.key === key);
  return sub && sub.env ? (process.env[sub.env] || "").replace(/\/+$/, "") : "";
};

export const subsystemStatus = () =>
  SUBSYSTEMS.map(s => ({
    ...s,
    url: s.isThis ? "/returns" : getTargetUrl(s.key),
    connected: s.isThis ? true : Boolean(getTargetUrl(s.key))
  }));
