try { process.loadEnvFile(); } catch { }

import { Sequelize } from "sequelize";
import { sequelize } from "./models/db.js";
import "./models/returnModels.js";
import "./models/userModel.js";
import inquirer from "inquirer";

const DB_DIALECT = process.env.DB_DIALECT || "mysql";
const DB_HOST = process.env.DB_HOST || "localhost";
const DB_PORT = Number(process.env.DB_PORT || 3306);
const DB_NAME = process.env.DB_NAME || "Individual_Project";
const DB_USER = process.env.DB_USER || "root";
const DB_PASS = process.env.DB_PASS ?? "RABI";

console.log(`Using: ${DB_USER}@${DB_HOST} / database '${DB_NAME}' (password: ${DB_PASS ? "yes" : "none"})`);

const rootSequelize = new Sequelize("", DB_USER, DB_PASS, { host: DB_HOST, port: DB_PORT, dialect: DB_DIALECT, logging: false });

const { createDb } = await inquirer.prompt([
  { type: "confirm", name: "createDb", message: `Create database '${DB_NAME}' if it does not exist?`, default: true },
]);

try {
  if (createDb) {
    await rootSequelize.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;`);
    console.log("✅ Database ready");
  }
  await sequelize.authenticate();
  console.log("✅ Connected to MySQL!");
  await sequelize.sync();
  console.log("✅ Missing tables created; existing records preserved!");
} catch (err) {
  console.error("Migration failed:", err.message);
  process.exitCode = 1;
} finally {
  await Promise.allSettled([rootSequelize.close(), sequelize.close()]);
}
