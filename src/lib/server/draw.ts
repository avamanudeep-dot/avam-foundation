import { db } from "./db";

export type Winner = { club_slug: string; club_name: string; month: string; membership_id: string; name: string; surname: string };

export async function winnersOf(month: string): Promise<Winner[]> {
  const sql = await db();
  return sql<Winner[]>`SELECT d.club_slug, d.club_name, d.month, m.membership_id, m.name, m.surname
    FROM lucky_draws d JOIN members m ON m.id = d.member_id WHERE d.month = ${month} ORDER BY d.id`;
}

// How many members can win in each club: active members who have joined it.
export async function eligibleCounts(): Promise<Record<string, number>> {
  const sql = await db();
  const rows = await sql<{ club_slug: string; count: number }[]>`SELECT p.club_slug, count(*)::int AS count
    FROM club_purchases p JOIN members m ON m.id = p.member_id
    WHERE p.cancelled_at IS NULL AND m.status = 'Active' GROUP BY p.club_slug`;
  return Object.fromEntries(rows.map((r) => [r.club_slug, r.count]));
}

// The winners of the newest month that has any, for the public Clubs page.
export async function latestWinners(): Promise<Winner[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const sql = await db();
    const [latest] = await sql<{ month: string }[]>`SELECT month FROM lucky_draws ORDER BY month DESC LIMIT 1`;
    return latest ? await winnersOf(latest.month) : [];
  } catch (error) {
    console.error("Could not load the lucky draw winners:", (error as Error).message);
    return [];
  }
}
