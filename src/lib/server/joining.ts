import type { TransactionSql } from "postgres";
import { band, FIRST_FREE, HOLD_MINUTES, makeId, PRICE_A, PRICE_B } from "@/lib/fees";
import { db } from "./db";

// everyone who joins or pays waits here, so two people can never get the same number or the last place
export const lockJoining = (tx: TransactionSql) => tx`SELECT pg_advisory_xact_lock(hashtext('joining'))`;

// Numbers nobody else can choose: blocked or reserved by the admin, already given, waiting for verification, or held while someone pays.
export async function takenNumbers(sql: TransactionSql, memberId = 0): Promise<number[]> {
  const rows = await sql<{ n: number }[]>`SELECT regexp_replace(membership_id, '^AVAM-?', '')::int AS n FROM members WHERE membership_id ~ '^AVAM-?[0-9]{1,9}$'
    UNION SELECT wanted_no FROM members WHERE wanted_no IS NOT NULL AND id <> ${memberId} AND (fee_status IN ('pending','correction') OR wanted_until > ${new Date().toISOString()})
    UNION SELECT number FROM id_blocks`;
  return rows.map((r) => r.n);
}

// Holds a number for one member. Call only after lockJoining, so two people cannot take it together.
export async function holdNumber(tx: TransactionSql, memberId: number, number: number) {
  if ((await takenNumbers(tx, memberId)).includes(number)) return false;
  // whoever held it before ran out of time
  await tx`UPDATE members SET wanted_no = NULL, wanted_until = NULL WHERE wanted_no = ${number} AND id <> ${memberId}`;
  await tx`UPDATE members SET wanted_no = ${number}, wanted_until = ${new Date(Date.now() + HOLD_MINUTES * 60000).toISOString()} WHERE id = ${memberId}`;
  return true;
}

// both contributions are open together; each has its own places
export type Offer = { leftA: number; leftB: number };

export async function offer(): Promise<Offer> {
  const taken = await (await db()).begin((tx) => takenNumbers(tx));
  const left = (fee: number) => {
    const [from, to] = band(fee)!;
    return to - from + 1 - taken.filter((n) => n >= from && n <= to).length;
  };
  return { leftA: left(PRICE_A), leftB: left(PRICE_B) };
}

// the next free-member number; the counter only goes up
export async function nextFreeId(tx: TransactionSql) {
  // the admin may have given a number by hand, so skip any that is used
  const taken = await takenNumbers(tx);
  for (;;) {
    const [{ value }] = await tx<{ value: number }[]>`INSERT INTO counters (name, value) VALUES ('free', ${FIRST_FREE})
      ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`;
    if (!taken.includes(value)) return makeId(value);
  }
}

export async function joinedCount(): Promise<number> {
  const sql = await db();
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM members WHERE fee_status IN ('free','approved')`;
  return n;
}
