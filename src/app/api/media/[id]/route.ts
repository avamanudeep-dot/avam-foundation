import { db } from "@/lib/server/db";

// Gallery photos are public.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return new Response("Not found", { status: 404 });
  const sql = await db();
  const [row] = await sql`SELECT data, data_type FROM media WHERE id = ${id}`;
  if (!row?.data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: { "Content-Type": row.data_type, "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" },
  });
}
