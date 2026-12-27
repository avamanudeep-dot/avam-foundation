import { db } from "@/lib/server/db";
import { accessToMerit, getApplication } from "@/lib/server/merit";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const sql = await db();
  const [row] = await sql`SELECT f.data, f.data_type, a.ref FROM merit_files f JOIN merit_applications a ON a.id = f.application_id WHERE f.id = ${id}`;
  const access = row && (await accessToMerit((await getApplication(row.ref))!));
  // volunteers coordinate the visit but do not need the payslip or marksheet
  if (access !== "admin" && access !== "applicant") return new Response("Not allowed", { status: 403 });
  return new Response(new Uint8Array(row.data), { headers: {
    "Content-Type": row.data_type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Content-Disposition": row.data_type === "application/pdf" ? "attachment" : "inline",
  } });
}
