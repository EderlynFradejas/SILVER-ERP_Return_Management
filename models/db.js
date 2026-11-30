// import "../config/env.js";
// try { process.loadEnvFile(); } catch { }
// import { Sequelize } from "sequelize";

// // Change these (or set environment variables) if your MySQL setup is different.
// // If the other SILVER-ERP subsystems share one database, use the same DB_NAME for all of them.
// export const DB_DIALECT = process.env.DB_DIALECT || "mysql";
// export const DB_HOST = process.env.DB_HOST || "localhost";
// export const DB_NAME = process.env.DB_NAME || "Individual_Project";
// export const DB_USER = process.env.DB_USER || "root";
// export const DB_PASS = process.env.DB_PASS ?? "RABI";

// export const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
//   host: DB_HOST, 
//   dialect: DB_DIALECT,
//   logging: false
// });

import "../config/env.js";
import { Sequelize } from "sequelize";

export const DB_DIALECT = process.env.DB_DIALECT || "mysql";
export const DB_HOST = process.env.DB_HOST || "localhost";
export const DB_NAME = process.env.DB_NAME || "Individual_Project";
export const DB_USER = process.env.DB_USER || "root";
export const DB_PASS = process.env.DB_PASS ?? "RABI";

console.log(`🗄️  Database: ${DB_USER}@${DB_HOST} / ${DB_NAME} (password: ${DB_PASS ? "yes" : "none"})`);

export const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
  host: DB_HOST,
  dialect: DB_DIALECT,
  logging: false
});
