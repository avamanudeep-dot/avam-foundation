// Usage: npm run create-admin -- <10 digit mobile>
// Creates the admin, or resets its password, and prints the new password once.
import { randomBytes, scryptSync } from "node:crypto";
import { openDatabase } from "../src/lib/server/connect.mjs";

const mobile = process.argv[2];
if (!/^[6-9]\d{9}$/.test(mobile ?? "")) {
  console.error("Usage: npm run create-admin -- <10 digit mobile number>");
  process.exit(1);
}

const sql = await openDatabase();
try {
  const [member] = await sql`SELECT 1 FROM members WHERE mobile = ${mobile}`;
  if (member) {
    console.error("That number belongs to a member. Use a different number for the admin.");
    process.exitCode = 1;
  } else {
    const password = randomBytes(9).toString("base64url");
    const salt = randomBytes(16);
    const hash = `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
    await sql`INSERT INTO admins (mobile, password_hash, created_at) VALUES (${mobile}, ${hash}, ${new Date().toISOString()})
      ON CONFLICT (mobile) DO UPDATE SET password_hash = excluded.password_hash`;
    await sql`DELETE FROM sessions WHERE role = 'admin'`;
    console.log(`Admin ready.\n  Mobile:   ${mobile}\n  Password: ${password}`);
  }
} finally {
  await sql.end();
}
