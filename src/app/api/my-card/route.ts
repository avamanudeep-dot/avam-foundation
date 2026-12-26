import { getSession } from "@/lib/server/auth";
import { getMember } from "@/lib/server/members";

// The logged in member's own details, for the card on the Home and Membership pages.
export async function GET() {
  const session = await getSession();
  const member = session?.role === "member" ? await getMember(session.userId) : undefined;
  return Response.json({ member: member ?? null }, { headers: { "Cache-Control": "no-store" } });
}
