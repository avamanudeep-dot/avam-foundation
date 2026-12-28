import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  // payment screenshots are for admins only
  if ((await getSession())?.role !== "admin") return new Response("Not allowed", { status: 403 });
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const sql = await db();
  const [row] = await sql`SELECT fee_proof, fee_proof_type FROM members WHERE id = ${id}`;
  if (!row?.fee_proof) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.fee_proof), {
    headers: { "Content-Type": row.fee_proof_type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
