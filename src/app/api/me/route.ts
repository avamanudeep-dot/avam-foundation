import { getSession } from "@/lib/server/auth";
import { getMember } from "@/lib/server/members";

export async function GET() {
  const session = await getSession();
  const user = !session ? null : session.role === "admin"
    ? { role: "admin", label: "Admin" }
    : { role: "member", label: (await getMember(session.userId))?.name ?? "Member" };
  return Response.json({ user }, { headers: { "Cache-Control": "no-store" } });
}
