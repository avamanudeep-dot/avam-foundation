import { currentMonth, dayOfMonth, LAST_PAY_DAY } from "@/lib/month";
import { db } from "./db";

export type Winner = { id: number; club_slug: string; club_name: string; month: string; published: boolean; membership_id: string; name: string; surname: string };

export async function winnersOf(month: string): Promise<Winner[]> {
  const sql = await db();
  return sql<Winner[]>`SELECT d.id, d.club_slug, d.club_name, d.month, d.published, m.membership_id, m.name, m.surname
    FROM lucky_draws d JOIN members m ON m.id = d.member_id WHERE d.month = ${month} ORDER BY d.id`;
}

// Active members of the club whose payment for this month is approved (and on time, unless late payers are allowed).
export async function eligibleMembers(slug: string, allowLate: boolean) {
  const sql = await db();
  const rows = await sql<{ id: number; membership_id: string; submitted_at: string }[]>`SELECT m.id, m.membership_id, d.submitted_at
    FROM donations d JOIN members m ON m.id = d.member_id
    JOIN club_purchases p ON p.member_id = m.id AND p.club_slug = d.club_slug AND p.cancelled_at IS NULL
    WHERE d.club_slug = ${slug} AND d.month = ${currentMonth()} AND d.status = 'approved' AND m.status = 'Active'`;
  return allowLate ? rows : rows.filter((r) => dayOfMonth(r.submitted_at) <= LAST_PAY_DAY);
}

// The published winners of the newest month, for the public Clubs page.
export async function latestWinners(): Promise<Winner[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const sql = await db();
    const [latest] = await sql<{ month: string }[]>`SELECT month FROM lucky_draws WHERE published ORDER BY month DESC LIMIT 1`;
    return latest ? (await winnersOf(latest.month)).filter((w) => w.published) : [];
  } catch (error) {
    console.error("Could not load the lucky draw winners:", (error as Error).message);
    return [];
  }
}
