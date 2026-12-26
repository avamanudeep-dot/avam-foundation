import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const session = await getSession();
  // only the member themselves or an admin
  if (!session || (session.role !== "admin" && session.userId !== id)) return new Response("Not allowed", { status: 403 });
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const sql = await db();
  const [row] = await sql`SELECT photo, photo_type FROM members WHERE id = ${id}`;
  if (!row?.photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.photo), {
    headers: { "Content-Type": row.photo_type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
