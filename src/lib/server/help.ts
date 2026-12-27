import { cookies } from "next/headers";
import type { Details, Status } from "@/lib/help";
import { getSession } from "./auth";
import { db } from "./db";

export type HelpRequest = {
  id: number; ref: string; access_key: string; member_id: number | null; details: Details; mobile: string; email: string; category: string;
  amount_needed: number; signature: string; status: Status; stage: number; volunteer_id: number | null; enquiry_date: string;
  assigned_donor: string; delivered_amount: number; public_summary: string; published: boolean; created_at: string; raised: number;
};

const SELECT = "r.*, coalesce((SELECT sum(amount) FROM help_donations d WHERE d.request_id = r.id AND d.status = 'approved'), 0)::int AS raised";

export async function getRequest(ref: string): Promise<HelpRequest | undefined> {
  const sql = await db();
  const [row] = await sql<HelpRequest[]>`SELECT ${sql.unsafe(SELECT)} FROM help_requests r WHERE r.ref = ${ref}`;
  return row;
}

export async function listRequests(where: { volunteerId?: number } = {}): Promise<HelpRequest[]> {
  const sql = await db();
  return sql<HelpRequest[]>`SELECT ${sql.unsafe(SELECT)} FROM help_requests r
    ${where.volunteerId ? sql`WHERE r.volunteer_id = ${where.volunteerId}` : sql``} ORDER BY r.id DESC`;
}

// Only what is safe for everyone to see.
export type PublicCase = { ref: string; category: string; public_summary: string; amount_needed: number; raised: number };
export async function publicCases(ref?: string): Promise<PublicCase[]> {
  if (!process.env.DATABASE_URL) return [];
  const sql = await db();
  return sql<PublicCase[]>`SELECT ref, category, public_summary, amount_needed,
      coalesce((SELECT sum(amount) FROM help_donations d WHERE d.request_id = r.id AND d.status = 'approved'), 0)::int AS raised
    FROM help_requests r WHERE published AND status IN ('approved','searching','assigned','supporting') AND (details->>'publicConsent')::boolean
    ${ref ? sql`AND ref = ${ref}` : sql``} ORDER BY id DESC`;
}

export const accessCookie = (ref: string) => `hh_${ref}`;

export async function rememberApplicant(ref: string, key: string) {
  (await cookies()).set(accessCookie(ref), key, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
    secure: process.env.NODE_ENV === "production" && process.env.AVAM_INSECURE_COOKIE !== "1",
  });
}

// Who may see a case: an admin, the assigned volunteer, or the applicant (tracked it, or applied while logged in).
export async function accessTo(r: HelpRequest): Promise<"admin" | "volunteer" | "applicant" | null> {
  const session = await getSession();
  if (session?.role === "admin") return "admin";
  if ((await cookies()).get(accessCookie(r.ref))?.value === r.access_key) return "applicant";
  if (session?.role === "member" && session.userId === r.member_id) return "applicant";
  if (session?.role === "member" && session.userId === r.volunteer_id) return "volunteer";
  return null;
}

export async function addLog(requestId: number, actor: string, action: string, isPublic = false) {
  const sql = await db();
  await sql`INSERT INTO help_log (request_id, actor, action, public, at) VALUES (${requestId}, ${actor}, ${action}, ${isPublic}, ${new Date().toISOString()})`;
}
