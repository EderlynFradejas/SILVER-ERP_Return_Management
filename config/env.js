// // Loads the .env file (Node 20.12+ built-in, no package needed). Safe if .env is missing.
// try { process.loadEnvFile(); } catch { /* no .env file: defaults are used */ }
import fs from "fs";

try {
  const text = fs.readFileSync(".env", "utf8");
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith("#")) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch { }