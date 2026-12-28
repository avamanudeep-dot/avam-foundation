import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const session = await getSession();
  if (!session) return new Response("Not allowed", { status: 403 });
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const sql = await db();
  // the member themselves or an admin; other logged in people only for someone listed as a club member
  if (session.role !== "admin" && session.userId !== id) {
    const [listed] = await sql`SELECT 1 FROM club_purchases p JOIN members m ON m.id = p.member_id
      WHERE p.member_id = ${id} AND p.cancelled_at IS NULL AND m.status = 'Active' LIMIT 1`;
    if (!listed) return new Response("Not allowed", { status: 403 });
  }
  const [row] = await sql`SELECT photo, photo_type FROM members WHERE id = ${id}`;
  if (!row?.photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.photo), {
    headers: { "Content-Type": row.photo_type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
