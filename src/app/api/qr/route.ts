import { getSession } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/settings";

export async function GET() {
  if (!(await getSession())) return new Response("Not allowed", { status: 403 });
  const { qr, qr_type } = await getSettings();
  if (!qr) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(Buffer.from(qr, "base64")), { headers: { "Content-Type": qr_type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
