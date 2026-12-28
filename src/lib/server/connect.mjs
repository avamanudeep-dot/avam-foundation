// Shared by the website and scripts/create-admin.mjs.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";

export async function openDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is empty. Paste your Supabase connection string into .env.");
  const local = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
  // Vercel runs many copies of the website. Supabase's session pooler (port 5432) allows only 15
  // connections in all, so the transaction pooler (6543) is used instead, even if 5432 was pasted.
  const address = url.replace(/(\.pooler\.supabase\.com):5432\//, "$1:6543/");
  // prepare: false is required by Supabase's transaction pooler; idle connections are closed
  // max_pipeline: 1 sends one query at a time on a connection; with more, that pooler freezes
  const sql = postgres(address, { ssl: local ? false : "require", prepare: false, max_pipeline: 1, max: 5, idle_timeout: 20, connect_timeout: 15, onnotice: () => {} });
  const schema = readFileSync(path.join(process.cwd(), "src", "lib", "server", "schema.sql"), "utf8");
  const version = createHash("sha256").update(schema).digest("hex");
  try {
    // setting up the tables is slow and locks them, so it is done only when schema.sql has changed
    const current = await sql`SELECT value FROM settings WHERE key = 'schema_version'`.catch(() => []);
    if (current[0]?.value !== version) {
      await sql.begin(async (tx) => {
        // only one process at a time may set up the tables
        await tx`SELECT pg_advisory_xact_lock(727274)`;
        await tx.unsafe(schema);
        await tx`INSERT INTO settings (key, value) VALUES ('schema_version', ${version}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
      });
    }
  } catch (error) {
    await sql.end({ timeout: 1 });
    throw error;
  }
  return sql;
}
