import { randomBytes } from "node:crypto";
import type { TransactionSql } from "postgres";
import { CLUBS, type ClubSlug } from "@/lib/clubs";
import { currentMonth, dayOfMonth, LAST_PAY_DAY } from "@/lib/month";
import { db, isDuplicate } from "./db";
import { getSettings } from "./settings";

export type Status = "reserved" | "due" | "pending" | "approved" | "rejected";
export type Donation = {
  id: number; ref: string; member_id: number; club_slug: ClubSlug; club_name: string; amount: number; month: string;
  status: Status; utr: string | null; has_screenshot: boolean; expires_at: string; expired: boolean; submitted_at: string | null; decided_at: string | null;
  reject_reason: string | null; receipt_no: string | null;
  membership_id: string; name: string; surname: string; mobile: string; email: string;
};

export const findClub = (slug: unknown) => CLUBS.find((c) => c.slug === slug);
const now = () => new Date().toISOString();
const newRef = () => `DN${currentMonth().replace("-", "")}-${randomBytes(5).toString("hex").toUpperCase()}`;

const FIELDS = `d.id, d.ref, d.member_id, d.club_slug, d.club_name, d.amount, d.month, d.status, d.utr, d.screenshot IS NOT NULL AS has_screenshot,
  d.status = 'reserved' AND d.expires_at < extract(epoch FROM now()) * 1000 AS expired,
  d.expires_at, d.submitted_at, d.decided_at, d.reject_reason, d.receipt_no, m.membership_id, m.name, m.surname, m.mobile, m.email`;

export async function getDonation(ref: string): Promise<Donation | undefined> {
  const sql = await db();
  const [row] = await sql<Donation[]>`SELECT ${sql.unsafe(FIELDS)} FROM donations d JOIN members m ON m.id = d.member_id WHERE d.ref = ${ref}`;
  return row;
}

export async function listDonations(filter: { memberId?: number; search?: string; status?: string } = {}): Promise<Donation[]> {
  const sql = await db();
  const like = `%${(filter.search ?? "").trim().replace(/[\\%_]/g, "\\$&")}%`;
  return sql<Donation[]>`SELECT ${sql.unsafe(FIELDS)} FROM donations d JOIN members m ON m.id = d.member_id
    WHERE d.status <> 'reserved'
    ${filter.memberId ? sql`AND d.member_id = ${filter.memberId}` : sql``}
    ${filter.status ? sql`AND d.status = ${filter.status}` : sql``}
    AND (m.membership_id ILIKE ${like} OR concat_ws(' ', m.name, m.surname) ILIKE ${like} OR d.club_name ILIKE ${like} OR coalesce(d.utr, '') ILIKE ${like} OR d.ref ILIKE ${like})
    ORDER BY d.month DESC, d.submitted_at DESC NULLS LAST, d.id DESC`;
}

// A place is taken by each member of the club, and held for people who are paying or waiting to be checked.
async function placesTaken(tx: TransactionSql, slug: string, exceptMember = 0) {
  const [{ n }] = await tx<{ n: number }[]>`SELECT count(*)::int AS n FROM (
      SELECT member_id FROM club_purchases WHERE club_slug = ${slug} AND cancelled_at IS NULL
      UNION
      SELECT member_id FROM donations WHERE club_slug = ${slug} AND (status = 'pending' OR (status = 'reserved' AND expires_at > ${Date.now()}))
    ) taken WHERE member_id <> ${exceptMember}`;
  return n;
}

// only one change at a time for a club, so it can never be over filled
const lockClub = (tx: TransactionSql, slug: string) => tx`SELECT pg_advisory_xact_lock(hashtext(${"club:" + slug}))`;

const isMember = async (tx: TransactionSql, memberId: number, slug: string) =>
  (await tx`SELECT 1 FROM club_purchases WHERE member_id = ${memberId} AND club_slug = ${slug} AND cancelled_at IS NULL`).length > 0;

export async function availableSlots(): Promise<Record<string, number> | null> {
  if (!process.env.DATABASE_URL) return null;
  try {
    const sql = await db();
    // one question for all six clubs, so the page does not wait for six answers
    const rows = await sql<{ club_slug: string; n: number }[]>`SELECT club_slug, count(*)::int AS n FROM (
        SELECT club_slug, member_id FROM club_purchases WHERE cancelled_at IS NULL
        UNION
        SELECT club_slug, member_id FROM donations WHERE status = 'pending' OR (status = 'reserved' AND expires_at > ${Date.now()})
      ) taken GROUP BY club_slug`;
    const taken = new Map(rows.map((r) => [r.club_slug, r.n]));
    return Object.fromEntries(CLUBS.map((c) => [c.slug, Math.max(0, c.limit - (taken.get(c.slug) ?? 0))]));
  } catch (error) {
    console.error("Could not count club places:", (error as Error).message);
    return null;
  }
}

// Holds a place and returns the donation to pay.
export async function reserve(memberId: number, slug: ClubSlug): Promise<{ ref: string } | { error: string }> {
  const club = findClub(slug)!;
  const minutes = Number((await getSettings()).reservation_minutes) || 30;
  const month = currentMonth();
  const sql = await db();
  return sql.begin(async (tx) => {
    await lockClub(tx, slug);
    const member = await isMember(tx, memberId, slug);
    const [row] = await tx<{ ref: string; status: Status }[]>`SELECT ref, status FROM donations WHERE member_id = ${memberId} AND club_slug = ${slug} AND month = ${month}`;
    if (row?.status === "approved" || row?.status === "pending") return { ref: row.ref };
    if (!member && (await placesTaken(tx, slug, memberId)) >= club.limit) return { error: "Club Full. No places are left in this club." };
    const expires = member ? 0 : Date.now() + minutes * 60 * 1000;
    const status: Status = member ? "due" : "reserved";
    if (row) {
      await tx`UPDATE donations SET expires_at = ${expires}, status = ${row.status === "rejected" ? "rejected" : status} WHERE ref = ${row.ref}`;
      return { ref: row.ref };
    }
    const ref = newRef();
    await tx`INSERT INTO donations (ref, member_id, club_slug, club_name, amount, month, status, expires_at, created_at)
      VALUES (${ref}, ${memberId}, ${slug}, ${club.name}, ${club.amount}, ${month}, ${status}, ${expires}, ${now()})`;
    return { ref };
  });
}

export async function submitPayment(memberId: number, ref: string, utr: string, shot: Uint8Array | null, shotType: string | null): Promise<string | null> {
  const found = await getDonation(ref);
  if (!found || found.member_id !== memberId) return "Donation not found.";
  const club = findClub(found.club_slug)!;
  const sql = await db();
  try {
    return await sql.begin(async (tx) => {
      await lockClub(tx, found.club_slug);
      const [row] = await tx<{ status: Status }[]>`SELECT status FROM donations WHERE ref = ${ref} FOR UPDATE`;
      if (row.status === "approved" || row.status === "pending") return "This payment is already submitted.";
      if (!(await isMember(tx, memberId, found.club_slug)) && (await placesTaken(tx, found.club_slug, memberId)) >= club.limit) {
        return "Your place expired and the club is now full. If you already paid, please contact AVAM Foundation.";
      }
      if ((await tx`SELECT 1 FROM special_donations WHERE upper(utr) = ${utr} AND status IN ('pending','approved')`).length) return "This UTR number was already submitted.";
      await tx`UPDATE donations SET status = 'pending', utr = ${utr}, screenshot = ${shot}, screenshot_type = ${shotType},
        submitted_at = ${now()}, decided_at = NULL, decided_by = NULL, reject_reason = NULL WHERE ref = ${ref}`;
      return null;
    });
  } catch (error) {
    if (isDuplicate(error)) return "This UTR number was already submitted.";
    throw error;
  }
}

// Approve or reject once; asking again changes nothing.
export async function decide(adminId: number, ref: string, approve: boolean, reason: string): Promise<string | null> {
  const found = await getDonation(ref);
  if (!found) return "Donation not found.";
  const club = findClub(found.club_slug)!;
  const sql = await db();
  return sql.begin(async (tx) => {
    await lockClub(tx, found.club_slug);
    const [row] = await tx<{ status: Status; utr: string }[]>`SELECT status, utr FROM donations WHERE ref = ${ref} FOR UPDATE`;
    if (row.status !== "pending") return "This payment is not waiting for verification.";
    let receipt: string | null = null;
    if (approve) {
      if (!(await isMember(tx, found.member_id, found.club_slug))) {
        const [{ n }] = await tx<{ n: number }[]>`SELECT count(*)::int AS n FROM club_purchases WHERE club_slug = ${found.club_slug} AND cancelled_at IS NULL`;
        if (n >= club.limit) return "This club is already full. Reject the payment and refund the donor.";
        await tx`INSERT INTO club_purchases (member_id, club_slug, club_name, amount, purchased_at, recorded_by)
          VALUES (${found.member_id}, ${found.club_slug}, ${found.club_name}, ${found.amount}, ${now()}, ${adminId})`;
      }
      const [{ value }] = await tx`INSERT INTO counters (name, value) VALUES ('receipt', 1)
        ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`;
      receipt = `AVAM-R${String(value).padStart(5, "0")}`;
    }
    await tx`UPDATE donations SET status = ${approve ? "approved" : "rejected"}, receipt_no = ${receipt}, decided_at = ${now()},
      decided_by = ${adminId}, reject_reason = ${approve ? null : reason}, expires_at = 0 WHERE ref = ${ref}`;
    await tx`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${adminId}, ${approve ? "Approved payment" : "Rejected payment"},
      ${`${ref} · ${found.membership_id} · ${found.club_name} · UTR ${row.utr}${approve ? ` · ${receipt}` : ` · ${reason}`}`}, ${now()})`;
    return null;
  });
}

// This month's "due" record for everyone who is already in a club. No money is taken automatically.
export async function createMonthRecords() {
  const sql = await db();
  const month = currentMonth();
  await sql`INSERT INTO donations (ref, member_id, club_slug, club_name, amount, month, status, created_at)
    SELECT ${"DN" + month.replace("-", "") + "-"} || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
      p.member_id, p.club_slug, p.club_name, p.amount, ${month}, 'due', ${now()}
    FROM club_purchases p JOIN members m ON m.id = p.member_id WHERE p.cancelled_at IS NULL AND m.status = 'Active'
    ON CONFLICT (member_id, club_slug, month) DO NOTHING`;
  // a hold that became a membership another way is simply due
  await sql`UPDATE donations d SET status = 'due', expires_at = 0 WHERE d.status = 'reserved' AND EXISTS
    (SELECT 1 FROM club_purchases p WHERE p.member_id = d.member_id AND p.club_slug = d.club_slug AND p.cancelled_at IS NULL)`;
}

export function statusLabel(d: Pick<Donation, "status" | "month">) {
  if (d.status === "approved") return "Paid";
  if (d.status === "pending") return "Pending Verification";
  if (d.status === "rejected") return "Rejected";
  return d.month < currentMonth() || dayOfMonth() > LAST_PAY_DAY ? "Overdue" : "Due";
}
