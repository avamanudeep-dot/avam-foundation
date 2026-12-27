"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { FormState } from "@/app/actions";
import { validDob as validDate } from "@/lib/dob";
import { OCCASIONS, SPECIAL_AMOUNT } from "@/lib/special";
import { getSession, requireAdmin } from "@/lib/server/auth";
import { db, isDuplicate } from "@/lib/server/db";
import { emailBody, sendEmail, siteUrl } from "@/lib/server/email";
import { getSettings, paymentsReady } from "@/lib/server/settings";
import { utrTaken } from "@/lib/server/utr";

const text = (data: FormData, name: string, max = 100) => String(data.get(name) ?? "").trim().slice(0, max);

export async function startContribution(_: FormState, data: FormData): Promise<FormState> {
  const name = text(data, "name");
  const mobile = text(data, "mobile");
  const occasion = text(data, "occasion");
  const date = text(data, "occasion_date", 10);
  if (name.length < 2) return { message: "Enter your name." };
  if (!/^[6-9]\d{9}$/.test(mobile)) return { message: "Enter a valid 10 digit mobile number." };
  if (!OCCASIONS.includes(occasion)) return { message: "Choose the occasion." };
  // the special day may be in the past or still to come
  if (!/^(19|20)\d\d-\d\d-\d\d$/.test(date) || (date <= new Date().toISOString().slice(0, 10) && !validDate(date)) || Number.isNaN(Date.parse(date))) return { message: "Enter the date of your special day." };
  if (!paymentsReady(await getSettings())) return { message: "Online donations are not open yet. Please try again later." };

  const ref = `SD-${randomBytes(8).toString("hex").toUpperCase()}`;
  const session = await getSession();
  const sql = await db();
  await sql`INSERT INTO special_donations (ref, name, mobile, occasion, occasion_date, amount, created_at, member_id)
    VALUES (${ref}, ${name}, ${mobile}, ${occasion}, ${date}, ${SPECIAL_AMOUNT}, ${new Date().toISOString()}, ${session?.role === "member" ? session.userId : null})`;
  redirect(`/support/contribute/${ref}`);
}

export async function sendContribution(_: FormState, data: FormData): Promise<FormState> {
  const ref = text(data, "ref", 40);
  const utr = text(data, "utr", 40).replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z0-9]{10,25}$/.test(utr)) return { message: "Enter the UTR / transaction number from your receipt (10 to 25 letters or numbers)." };
  const sql = await db();
  const used = { message: "This UTR number was already submitted." };
  let row;
  try {
    const result = await sql.begin(async (tx) => {
      if (await utrTaken(tx, utr)) return "used" as const;
      const [found] = await tx`UPDATE special_donations SET status = 'pending', utr = ${utr}, submitted_at = ${new Date().toISOString()}, reject_reason = NULL
        WHERE ref = ${ref} AND status IN ('due','rejected') RETURNING name, mobile, occasion, occasion_date, amount`;
      return found;
    });
    if (result === "used") return used;
    row = result;
  } catch (error) {
    if (isDuplicate(error)) return used;
    throw error;
  }
  if (!row) return { message: "This payment is already submitted." };
  after(async () => {
    const to = (await getSettings()).admin_email || process.env.ADMIN_EMAIL || "";
    await sendEmail(to, `New Special Day Donation – ${row.occasion}`, emailBody("Special day donation to verify", [
      ["Donor", row.name], ["Mobile number", row.mobile], ["Occasion", row.occasion], ["Special day", row.occasion_date],
      ["Amount", `₹${row.amount}`], ["UTR number", utr], ["Reference ID", ref],
    ], [["Verify Payment", `${siteUrl()}/admin/special-days`, "#0b4a24"]]));
  });
  revalidatePath(`/support/contribute/${ref}`);
  return { message: "Payment submitted.", ok: true };
}

export async function verifyContribution(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const ref = text(data, "ref", 40);
  const approve = data.get("decision") === "approve";
  const reason = text(data, "reason", 300);
  if (approve && data.get("checked") !== "on") return { message: "Tick the box to confirm you saw this money in the bank account." };
  if (!approve && !reason) return { message: "Write the reason for rejecting." };
  const sql = await db();
  const [row] = await sql`UPDATE special_donations SET status = ${approve ? "approved" : "rejected"}, reject_reason = ${approve ? null : reason},
    decided_at = ${new Date().toISOString()}, decided_by = ${admin.userId} WHERE ref = ${ref} AND status = 'pending' RETURNING utr`;
  if (!row) return { message: "This payment is not waiting for verification." };
  await sql`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, ${approve ? "Approved special day payment" : "Rejected special day payment"},
    ${`${ref} · UTR ${row.utr}${approve ? "" : ` · ${reason}`}`}, ${new Date().toISOString()})`;
  revalidatePath("/admin/special-days");
  return { message: approve ? "Payment approved." : "Payment rejected.", ok: true };
}
