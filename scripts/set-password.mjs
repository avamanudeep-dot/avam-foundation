// Usage: npm run set-password
// Asks for the database password, saves it in .env.local and checks the connection.
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { openDatabase } from "../src/lib/server/connect.mjs";

const input = createInterface({ input: process.stdin, output: process.stdout });
const password = await new Promise((resolve) => {
  input.question("Type your Supabase database password, then press Enter: ", resolve);
  input._writeToOutput = () => {}; // keep the password off the screen
});
input.close();
console.log();
if (!password) {
  console.error("Nothing typed. Run the command again.");
  process.exit(1);
}

const file = readFileSync(".env.local", "utf8");
const line = /^(DATABASE_URL=postgres(?:ql)?:\/\/[^:\n]+:).*(@[^@\n]+)$/m;
if (!line.test(file)) {
  console.error("No DATABASE_URL connection string found in .env.local.");
  process.exit(1);
}
// encoded so symbols like @ or # in the password do not break the address
const saved = file.replace(line, (_, start, end) => start + encodeURIComponent(password) + end);
writeFileSync(".env.local", saved);

process.env.DATABASE_URL = /^DATABASE_URL=(.*?)\r?$/m.exec(saved)[1];
try {
  const sql = await openDatabase();
  await sql.end();
  console.log("CONNECTED. The database is ready.");
} catch (error) {
  console.error(error.code === "28P01" ? "Wrong password. Run the command again." : `Could not connect: ${error.code ?? ""} ${error.message}`);
  process.exitCode = 1;
}
