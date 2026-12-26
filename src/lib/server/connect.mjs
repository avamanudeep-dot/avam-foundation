// Shared by the website and scripts/create-admin.mjs.
import { readFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";

export async function openDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is empty. Paste your Supabase connection string into .env.local.");
  const local = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
  // prepare: false is required by Supabase's transaction pooler
  const sql = postgres(url, { ssl: local ? false : "require", prepare: false, max: 5, connect_timeout: 15, onnotice: () => {} });
  const schema = readFileSync(path.join(process.cwd(), "src", "lib", "server", "schema.sql"), "utf8");
  try {
    await sql.begin(async (tx) => {
      // only one process at a time may set up the tables
      await tx`SELECT pg_advisory_xact_lock(727274)`;
      await tx.unsafe(schema);
    });
  } catch (error) {
    await sql.end({ timeout: 1 });
    throw error;
  }
  return sql;
}
