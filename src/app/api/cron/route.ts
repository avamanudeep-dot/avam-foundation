import { currentMonth, dayOfMonth, LAST_PAY_DAY, monthName } from "@/lib/month";
import { db } from "@/lib/server/db";
import { createMonthRecords, listDonations } from "@/lib/server/donations";
import { emailBody, sendEmail, siteUrl } from "@/lib/server/email";
import { getSettings } from "@/lib/server/settings";

// Run once a day by Vercel (see vercel.json). Creates the month's records and sends each reminder once.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Not allowed", { status: 401 });
  await createMonthRecords();
  const settings = await getSettings();
  let reminded = 0;
  const day = dayOfMonth();
  if (settings.reminders === "on" && day >= Number(settings.reminder_day) && day <= LAST_PAY_DAY) {
    const sql = await db();
    for (const d of (await listDonations({ status: "due" })).filter((x) => x.month === currentMonth())) {
      const claimed = await sql`UPDATE donations SET reminded_at = ${new Date().toISOString()} WHERE ref = ${d.ref} AND reminded_at IS NULL RETURNING id`;
      if (!claimed.length) continue;
      await sendEmail(d.email, `Reminder – ${d.club_name} donation for ${monthName(d.month)}`, emailBody("Your monthly club donation is due", [
        ["Club", d.club_name], ["Amount", `₹${d.amount}`], ["Pay by", `${LAST_PAY_DAY} ${monthName(d.month)}`],
      ], [["Open My Club", `${siteUrl()}/my-club`, "#0b4a24"]]));
      reminded++;
    }
  }
  return Response.json({ ok: true, reminded });
}
