import { db } from "@/lib/server/db";
import { accessTo, getRequest } from "@/lib/server/help";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const sql = await db();
  const [row] = await sql`SELECT f.data, f.data_type, f.name, r.ref FROM help_files f JOIN help_requests r ON r.id = f.request_id WHERE f.id = ${id}`;
  if (!row || !(await accessTo((await getRequest(row.ref))!))) return new Response("Not allowed", { status: 403 });
  return new Response(new Uint8Array(row.data), { headers: {
    "Content-Type": row.data_type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `${row.data_type === "application/pdf" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(row.name)}`,
  } });
}
