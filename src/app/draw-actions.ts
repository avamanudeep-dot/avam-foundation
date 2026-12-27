"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/actions";
import { CLUBS } from "@/lib/clubs";
import { currentMonth, monthName } from "@/lib/month";
import { requireAdmin } from "@/lib/server/auth";
import { db, isDuplicate } from "@/lib/server/db";

export async function runDraw(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const club = CLUBS.find((c) => c.slug === data.get("club"));
  if (!club) return { message: "Choose a club." };
  const month = currentMonth();
  const done = { message: `${club.name} already has a winner for ${monthName(month)}.` };
  const sql = await db();
  const [drawn] = await sql`SELECT 1 FROM lucky_draws WHERE club_slug = ${club.slug} AND month = ${month}`;
  if (drawn) return done;

  const entries = await sql<{ id: number; membership_id: string }[]>`SELECT m.id, m.membership_id
    FROM club_purchases p JOIN members m ON m.id = p.member_id
    WHERE p.club_slug = ${club.slug} AND p.cancelled_at IS NULL AND m.status = 'Active'`;
  if (!entries.length) return { message: `No member has joined ${club.name} yet.` };
  const winner = entries[randomInt(entries.length)];
  try {
    await sql`INSERT INTO lucky_draws (club_slug, club_name, month, member_id, drawn_at, drawn_by)
      VALUES (${club.slug}, ${club.name}, ${month}, ${winner.id}, ${new Date().toISOString()}, ${admin.userId})`;
  } catch (error) {
    if (isDuplicate(error)) return done;
    throw error;
  }
  revalidatePath("/admin/draw");
  revalidatePath("/clubs");
  return { message: `Winner: ${winner.membership_id}`, ok: true };
}
