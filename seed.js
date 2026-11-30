import bcrypt from "bcrypt";
import { sequelize } from "./models/db.js";
import { User } from "./models/userModel.js";
import "./models/returnModels.js";

try {
  await sequelize.sync();
  await User.sync();

  await User.update({ role: "staff" }, { where: {} });
  await User.sync({ alter: true });

  const email = "staff@silver.com";
  const hash = await bcrypt.hash("staff123", 10);
  const exists = await User.findOne({ where: { email } });

  if (exists) {
    await exists.update({ name: "SILVER Staff", password: hash, role: "staff" });
    console.log(`🔄 Updated ${email} / staff123`);
  } else {
    await User.create({ name: "SILVER Staff", email, password: hash, role: "staff" });
    console.log(`✅ Created staff: ${email} / staff123`);
  }
} catch (err) {
  console.error("❌ Seed failed:", err.message);
} finally {
  process.exit();
}