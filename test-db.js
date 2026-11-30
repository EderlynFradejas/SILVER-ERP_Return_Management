    import { connectDatabase } from "./models/db.js";

async function test() {
  try {
    await connectDatabase();
    process.exitCode = 0;
  } catch (error) {
    process.exitCode = 1;
  }
}

test();