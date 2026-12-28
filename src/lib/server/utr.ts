import type { TransactionSql } from "postgres";

// One bank transaction can be used once, whichever kind of donation it is for.
export async function utrTaken(tx: TransactionSql, utr: string) {
  await tx`SELECT pg_advisory_xact_lock(hashtext(${"utr:" + utr}))`;
  const rows = await tx`SELECT 1 FROM donations WHERE upper(utr) = ${utr} AND status IN ('pending','approved')
    UNION ALL SELECT 1 FROM special_donations WHERE upper(utr) = ${utr} AND status IN ('pending','approved')
    UNION ALL SELECT 1 FROM help_donations WHERE upper(utr) = ${utr} AND status IN ('pending','approved')
    UNION ALL SELECT 1 FROM members WHERE upper(fee_utr) = ${utr} AND fee_status IN ('pending','approved')`;
  return rows.length > 0;
}
