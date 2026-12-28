"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type { FormState } from "@/app/actions";
import { getSession, requireAdmin } from "@/lib/server/auth";
import { db, isDuplicate } from "@/lib/server/db";
import { emailBody, sendEmail, siteUrl } from "@/lib/server/email";
import { getSettings, paymentsReady } from "@/lib/server/settings";
import { utrTaken } from "@/lib/server/utr";

const text = (data: FormData, name: string, max = 100) => String(data.get(name) ?? "").trim().slice(0, max);
const now = () => new Date().toISOString();

// The amount is never taken from the form: it was fixed when the member number was given.
export async function sendMembershipFee(_: FormState, data: FormData): Promise<FormState> {
  const session = await getSession();
  if (session?.role !== "member") return { message: "Please log in again." };
  const utr = text(data, "utr", 40).replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z0-9]{10,25}$/.test(utr)) return { message: "Enter the UTR / transaction number from your receipt (10 to 25 letters or numbers)." };
  if (!paymentsReady(await getSettings())) return { message: "Online payments are not open yet. Please try again later." };
  const used = { message: "This UTR number was already submitted." };
  const sql = await db();
  let row;
  try {
    const result = await sql.begin(async (tx) => {
      if (await utrTaken(tx, utr)) return "used" as const;
      const [found] = await tx`UPDATE members SET fee_status = 'pending', fee_utr = ${utr}, fee_reason = NULL, fee_submitted_at = ${now()}
        WHERE id = ${session.userId} AND fee_status IN ('due','rejected') RETURNING membership_id, name, surname, mobile, fee`;
      return found;
    });
    if (result === "used") return used;
    row = result;
  } catch (error) {
    if (isDuplicate(error)) return used;
    throw error;
  }
  if (!row) return { message: "This payment is already submitted." };
  after(async () => sendEmail((await getSettings()).admin_email || process.env.ADMIN_EMAIL || "", `New membership payment – ${row.membership_id}`,
    emailBody("Membership payment to verify", [["Membership ID", row.membership_id], ["Name", `${row.name} ${row.surname}`], ["Mobile", row.mobile], ["Amount", `₹${row.fee}`], ["UTR number", utr]],
      [["Verify payment", `${siteUrl()}/admin/memberships`, "#0b4a24"]])));
  revalidatePath("/membership");
  return { message: "Payment submitted for verification.", ok: true };
}

export async function verifyMembershipFee(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = Number(data.get("memberId"));
  const approve = data.get("decision") === "approve";
  const reason = text(data, "reason", 300);
  if (!Number.isInteger(id)) return { message: "Member not found." };
  if (approve && data.get("checked") !== "on") return { message: "Tick the box to confirm you saw this money in the bank account." };
  if (!approve && !reason) return { message: "Write the reason for rejecting." };
  const sql = await db();
  // only a waiting payment changes, so pressing twice does nothing
  const [row] = await sql`UPDATE members SET fee_status = ${approve ? "approved" : "rejected"}, status = ${approve ? "Active" : "Inactive"},
    fee_reason = ${approve ? null : reason}, fee_decided_at = ${now()}, fee_decided_by = ${admin.userId}
    WHERE id = ${id} AND fee_status = 'pending' RETURNING membership_id, email, fee, fee_utr`;
  if (!row) return { message: "This payment is not waiting for verification." };
  await sql`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, ${approve ? "Approved membership fee" : "Rejected membership fee"},
    ${`${row.membership_id} · ₹${row.fee} · UTR ${row.fee_utr}${approve ? "" : ` · ${reason}`}`}, ${now()})`;
  after(() => sendEmail(row.email, approve ? `Your membership is active – ${row.membership_id}` : `Membership payment not verified – ${row.membership_id}`,
    emailBody(approve ? "Welcome to AVAM Foundation" : "We could not verify your payment", [["Membership ID", row.membership_id], ...(approve ? [] : [["Reason", reason] as [string, string]])],
      [["Open my membership", `${siteUrl()}/membership`, "#0b4a24"]])));
  revalidatePath("/admin/memberships");
  return { message: approve ? `${row.membership_id} is now active.` : "Payment rejected.", ok: true };
}
