"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { FormState } from "@/app/actions";
import { monthName } from "@/lib/month";
import { getSession, requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { decide, findClub, getDonation, reserve, submitPayment } from "@/lib/server/donations";
import { emailBody, sendEmail, siteUrl } from "@/lib/server/email";
import { readPhoto } from "@/lib/server/photo";
import { getSettings, paymentsReady, putSettings } from "@/lib/server/settings";
import { youtubeId } from "@/lib/youtube";

const text = (data: FormData, name: string, max = 200) => String(data.get(name) ?? "").trim().slice(0, max);
const LOGIN_AGAIN = { message: "Please log in as a member again." };

async function memberId() {
  const session = await getSession();
  return session?.role === "member" ? session.userId : null;
}

function refresh() {
  revalidatePath("/clubs");
  revalidatePath("/");
}

export async function enroll(_: FormState, data: FormData): Promise<FormState> {
  const id = await memberId();
  if (!id) return LOGIN_AGAIN;
  const club = findClub(data.get("club"));
  if (!club) return { message: "Choose a club." };
  if (data.get("agree") !== "on") return { message: "Please tick the monthly donation agreement." };
  const sql = await db();
  const [member] = await sql`SELECT status, fee_status, photo IS NOT NULL AS has_photo FROM members WHERE id = ${id}`;
  if (member && (member.fee_status === "choose" || member.fee_status === "due" || member.fee_status === "pending" || member.fee_status === "correction" || member.fee_status === "rejected")) return { message: "Please finish joining first, on the Membership page." };
  if (member?.status !== "Active") return { message: "Your membership is inactive. Please contact AVAM Foundation." };
  // club members are listed with their photo
  if (!member.has_photo) return { message: "Add your photo first. It is shown in the club members list." };
  if (!paymentsReady(await getSettings())) return { message: "Online donations are not open yet. Please try again later." };
  const result = await reserve(id, club.slug);
  if ("error" in result) return { message: result.error };
  refresh();
  redirect(`/donate/${result.ref}`);
}

export async function sendPayment(_: FormState, data: FormData): Promise<FormState> {
  const id = await memberId();
  if (!id) return LOGIN_AGAIN;
  const ref = text(data, "ref", 40);
  const utr = text(data, "utr", 40).replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z0-9]{10,25}$/.test(utr)) return { message: "Enter the UTR / transaction number from your receipt (10 to 25 letters or numbers)." };
  const picture = await readPhoto(data.get("screenshot"));
  if ("error" in picture) return { message: picture.error! };
  const error = await submitPayment(id, ref, utr, picture.photo, picture.photo_type);
  if (error) return { message: error };

  after(async () => {
    const d = (await getDonation(ref))!;
    const to = (await getSettings()).admin_email || process.env.ADMIN_EMAIL || "";
    const page = `${siteUrl()}/admin/donations/${d.ref}`;
    await sendEmail(to, `New Donation Verification Request – ${d.membership_id} – ${d.club_name}`, emailBody("New donation to verify", [
      ["Member name", `${d.name} ${d.surname}`], ["Membership ID", d.membership_id], ["Mobile number", d.mobile], ["Email", d.email],
      ["Club", d.club_name], ["Amount", `₹${d.amount}`], ["Donation month", monthName(d.month)], ["UTR number", d.utr],
      ["Date and time", new Date(d.submitted_at!).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })], ["Reference ID", d.ref],
    ], [["Approve Payment", `${page}?action=approve`, "#0b4a24"], ["Reject Payment", `${page}?action=reject`, "#b91c1c"]]),
    picture.photo ? { filename: `payment-${d.ref}.${picture.photo_type!.split("/")[1]}`, content: picture.photo } : undefined);
  });
  refresh();
  revalidatePath(`/donate/${ref}`);
  return { message: "Payment submitted.", ok: true };
}

export async function verifyPayment(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const ref = text(data, "ref", 40);
  const approve = data.get("decision") === "approve";
  const reason = text(data, "reason", 300);
  if (approve && data.get("checked") !== "on") return { message: "Tick the box to confirm you saw this money in the bank account." };
  if (!approve && !reason) return { message: "Write the reason for rejecting." };
  const error = await decide(admin.userId, ref, approve, reason);
  if (error) return { message: error };
  after(async () => {
    const d = (await getDonation(ref))!;
    await sendEmail(d.email, approve ? `Payment confirmed – ${d.club_name}` : `Payment not verified – ${d.club_name}`, emailBody(
      approve ? "Thank you! Your donation is verified." : "We could not verify your donation", [
        ["Membership ID", d.membership_id], ["Club", d.club_name], ["Amount", `₹${d.amount}`], ["Month", monthName(d.month)], ["UTR number", d.utr],
        approve ? ["Receipt number", d.receipt_no] : ["Reason", reason],
      ], [["Open My Club", `${siteUrl()}/my-club`, "#0b4a24"]]));
  });
  refresh();
  revalidatePath(`/admin/donations/${ref}`);
  return { message: approve ? "Payment approved." : "Payment rejected.", ok: true };
}

export async function savePaymentSettings(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const minutes = Number(text(data, "reservation_minutes"));
  const day = Number(text(data, "reminder_day"));
  const upi = text(data, "upi_id", 80);
  const email = text(data, "admin_email", 120);
  if (upi && !/^[\w.-]{2,}@[A-Za-z][\w.-]+$/.test(upi)) return { message: "The UPI ID should look like name@bank." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { message: "Enter a valid admin email address." };
  if (!(minutes >= 5 && minutes <= 1440)) return { message: "Place holding time must be 5 to 1440 minutes." };
  if (!(day >= 1 && day <= 12)) return { message: "Reminder day must be from 1 to 12." };
  const picture = await readPhoto(data.get("qr"));
  if ("error" in picture) return { message: picture.error! };
  const on = (name: string) => (data.get(name) === "on" ? "on" : "off");
  await putSettings({
    upi_id: upi, account_name: text(data, "account_name", 100), admin_email: email,
    reservation_minutes: String(minutes), reminder_day: String(day),
    reminders: on("reminders"), late_eligible: on("late_eligible"), lucky_draw: on("lucky_draw"),
    ...(picture.photo ? { qr: Buffer.from(picture.photo).toString("base64"), qr_type: picture.photo_type! } : {}),
  });
  const sql = await db();
  await sql`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, 'Changed payment settings', ${`UPI ${upi || "—"} · lucky draw ${on("lucky_draw")}${picture.photo ? " · new QR code" : ""}`}, ${new Date().toISOString()})`;
  revalidatePath("/admin/payment-settings");
  return { message: "Saved.", ok: true };
}

export async function publishWinner(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = Number(data.get("drawId"));
  if (!Number.isInteger(id)) return { message: "Not found." };
  if ((await getSettings()).lucky_draw !== "on") return { message: "The lucky draw is switched off." };
  const sql = await db();
  await sql`UPDATE lucky_draws SET published = true WHERE id = ${id}`;
  await sql`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, 'Published winner', ${`draw ${id}`}, ${new Date().toISOString()})`;
  revalidatePath("/admin/draw");
  refresh();
  return { message: "Published.", ok: true };
}

export async function saveActivity(_: FormState, data: FormData): Promise<FormState> {
  const id = await memberId();
  if (!id) return LOGIN_AGAIN;
  const drawId = Number(data.get("drawId"));
  const sql = await db();
  const [draw] = Number.isInteger(drawId) ? await sql`SELECT id FROM lucky_draws WHERE id = ${drawId} AND member_id = ${id} AND published` : [];
  if (!draw) return { message: "This activity is not yours." };
  const fields = { title: text(data, "title", 150), description: text(data, "description", 2000), location: text(data, "location", 200),
    activity_date: text(data, "activity_date", 10), expenses: text(data, "expenses", 3000), report: text(data, "report", 5000) };
  const budget = Number(text(data, "budget"));
  const video = text(data, "video_link", 300);
  if (Object.values(fields).some((v) => !v)) return { message: "Please fill every box." };
  if (!Number.isInteger(budget) || budget < 0 || budget > 10_000_000) return { message: "Enter the budget in rupees." };
  if (video && !youtubeId(video)) return { message: "The video link must be a YouTube link." };
  const picture = await readPhoto(data.get("file"));
  if ("error" in picture) return { message: picture.error! };

  const row = { ...fields, draw_id: drawId, budget, video_link: video, status: "Submitted", updated_at: new Date().toISOString() };
  const [saved] = await sql`INSERT INTO activities ${sql(row)} ON CONFLICT (draw_id) DO UPDATE SET ${sql(row)}
    WHERE activities.status <> 'Approved' RETURNING id`;
  if (!saved) return { message: "This report is already approved." };
  if (picture.photo) {
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM activity_files WHERE activity_id = ${saved.id}`;
    if (n >= 20) return { message: "You can add up to 20 photos and bills." };
    await sql`INSERT INTO activity_files (activity_id, data, data_type) VALUES (${saved.id}, ${picture.photo}, ${picture.photo_type})`;
  }
  revalidatePath("/my-club");
  return { message: "Report saved. To add another photo or bill, choose it and press Save again.", ok: true };
}

export async function reviewActivity(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = Number(data.get("activityId"));
  const status = data.get("status") === "Approved" ? "Approved" : "Sent back";
  if (!Number.isInteger(id)) return { message: "Not found." };
  const sql = await db();
  await sql`UPDATE activities SET status = ${status}, admin_note = ${text(data, "note", 500)} WHERE id = ${id}`;
  await sql`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, ${`Activity report: ${status}`}, ${`activity ${id}`}, ${new Date().toISOString()})`;
  revalidatePath("/admin/activities");
  return { message: status, ok: true };
}
