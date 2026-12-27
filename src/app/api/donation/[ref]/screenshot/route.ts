import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export async function GET(_: Request, { params }: { params: Promise<{ ref: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Not allowed", { status: 403 });
  const sql = await db();
  const [row] = await sql`SELECT member_id, screenshot, screenshot_type FROM donations WHERE ref = ${(await params).ref}`;
  // only the member who paid, or an admin
  if (!row || (session.role !== "admin" && session.userId !== row.member_id)) return new Response("Not allowed", { status: 403 });
  if (!row.screenshot) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.screenshot), { headers: { "Content-Type": row.screenshot_type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
