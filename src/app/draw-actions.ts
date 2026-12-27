"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/actions";
import { CLUBS } from "@/lib/clubs";
import { currentMonth, LAST_PAY_DAY, monthName } from "@/lib/month";
import { requireAdmin } from "@/lib/server/auth";
import { db, isDuplicate } from "@/lib/server/db";
import { eligibleMembers } from "@/lib/server/draw";
import { getSettings } from "@/lib/server/settings";

export async function runDraw(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const club = CLUBS.find((c) => c.slug === data.get("club"));
  if (!club) return { message: "Choose a club." };
  const month = currentMonth();
  const done = { message: `${club.name} already has a winner for ${monthName(month)}.` };
  const sql = await db();
  const [drawn] = await sql`SELECT 1 FROM lucky_draws WHERE club_slug = ${club.slug} AND month = ${month}`;
  if (drawn) return done;

  const settings = await getSettings();
  if (settings.lucky_draw !== "on") return { message: "The lucky draw is switched off in Payment Settings." };
  const entries = await eligibleMembers(club.slug, settings.late_eligible === "on");
  if (!entries.length) return { message: `No member of ${club.name} has an approved payment for this month${settings.late_eligible === "on" ? "" : ` made by the ${LAST_PAY_DAY}th`}.` };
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
