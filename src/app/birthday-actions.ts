"use server";

import { revalidatePath } from "next/cache";
import { todayIST } from "@/lib/birthdays";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

// One notification per member per year, so reading it is stored by member and year.
export async function markBirthdaysRead(data: FormData) {
  await requireAdmin();
  const ids = data.getAll("memberId").map(Number).filter((id) => Number.isInteger(id) && id > 0);
  if (!ids.length) return;
  const year = Number(todayIST().slice(0, 4));
  const sql = await db();
  await sql`INSERT INTO birthday_reads (member_id, year, read_at)
    SELECT id, ${year}, ${new Date().toISOString()} FROM members WHERE id IN ${sql(ids)}
    ON CONFLICT (member_id, year) DO NOTHING`;
  revalidatePath("/admin");
}
