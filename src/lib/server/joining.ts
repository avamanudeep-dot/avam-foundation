import type { TransactionSql } from "postgres";
import { LAST_A, LAST_B, makeId, FIRST_FREE, PRICE_A, PRICE_B } from "@/lib/fees";
import { db } from "./db";

// everyone who joins or pays waits here, so two people can never get the same number or the last place
export const lockJoining = (tx: TransactionSql) => tx`SELECT pg_advisory_xact_lock(hashtext('joining'))`;

// Places used in each price band: numbers already given, plus payments waiting to be verified.
async function used(sql: TransactionSql) {
  const [row] = await sql<{ a: number; b: number; done: number }[]>`SELECT
    coalesce((SELECT value FROM counters WHERE name = 'contrib_a'), 0)::int AS done,
    (coalesce((SELECT value FROM counters WHERE name = 'contrib_a'), 0) + (SELECT count(*) FROM members WHERE fee_status = 'pending' AND fee = ${PRICE_A}))::int AS a,
    (coalesce((SELECT value FROM counters WHERE name = 'contrib_b'), ${LAST_A}) - ${LAST_A} + (SELECT count(*) FROM members WHERE fee_status = 'pending' AND fee = ${PRICE_B}))::int AS b`;
  return row;
}

export type Offer = { fee: number | null; leftA: number; leftB: number; checking: boolean };

// the contribution asked of the next person, or null when every contributing place is taken
export async function offer(tx?: TransactionSql): Promise<Offer> {
  const { a, b, done } = tx ? await used(tx) : await (await db()).begin(used);
  const leftA = Math.max(0, LAST_A - a), leftB = Math.max(0, LAST_B - LAST_A - b);
  // ₹365 opens only when the first 100 are verified; until then a full first band means waiting
  const open = done >= LAST_A;
  return { fee: leftA ? PRICE_A : leftB && open ? PRICE_B : null, leftA, leftB, checking: !leftA && !open };
}

// the next number of one sequence; the counter only goes up
export async function nextId(tx: TransactionSql, counter: "contrib_a" | "contrib_b" | "free") {
  const start = { contrib_a: 1, contrib_b: LAST_A + 1, free: FIRST_FREE }[counter];
  const [{ value }] = await tx<{ value: number }[]>`INSERT INTO counters (name, value) VALUES (${counter}, ${start})
    ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`;
  return { number: value, id: makeId(value) };
}

export async function joinedCount(): Promise<number> {
  const sql = await db();
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM members WHERE fee_status IN ('free','approved')`;
  return n;
}
