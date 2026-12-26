import { openDatabase } from "./src/lib/server/connect.mjs";
const sql = await openDatabase();
const [n] = await sql`SELECT (SELECT count(*) FROM admins) AS admins, (SELECT count(*) FROM members) AS members`;
console.log("admins", n.admins, "members", n.members);
await sql.end();
