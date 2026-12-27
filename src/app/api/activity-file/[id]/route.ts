import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  const id = Number((await params).id);
  if (!session || !Number.isInteger(id)) return new Response("Not allowed", { status: 403 });
  const sql = await db();
  const [row] = await sql`SELECT f.data, f.data_type, d.member_id FROM activity_files f
    JOIN activities a ON a.id = f.activity_id JOIN lucky_draws d ON d.id = a.draw_id WHERE f.id = ${id}`;
  if (!row || (session.role !== "admin" && session.userId !== row.member_id)) return new Response("Not allowed", { status: 403 });
  return new Response(new Uint8Array(row.data), { headers: { "Content-Type": row.data_type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
