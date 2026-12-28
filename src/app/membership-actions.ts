"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { FormState } from "@/app/actions";
import { getSession, requireAdmin } from "@/lib/server/auth";
import { db, isDuplicate } from "@/lib/server/db";
import { emailBody, sendEmail, siteUrl } from "@/lib/server/email";
import { LAST_A, LAST_B, PRICE_A } from "@/lib/fees";
import { lockJoining, nextId, offer } from "@/lib/server/joining";
import { getSettings, paymentsReady } from "@/lib/server/settings";
import { utrTaken } from "@/lib/server/utr";

const text = (data: FormData, name: string, max = 100) => String(data.get(name) ?? "").trim().slice(0, max);
const now = () => new Date().toISOString();

// only people who have not joined, and have no payment being checked, may choose or switch
const OPEN = ["choose", "due", "rejected"];

export async function joinFree(): Promise<FormState> {
  const session = await getSession();
  if (session?.role !== "member") return { message: "Please log in again." };
  const sql = await db();
  const done = await sql.begin(async (tx) => {
    await lockJoining(tx);
    const [row] = await tx`SELECT membership_id, fee_status FROM members WHERE id = ${session.userId} FOR UPDATE`;
    if (!row || !OPEN.includes(row.fee_status)) return false;
    // someone given an ID before this change keeps it
    const id = row.membership_id.startsWith("NEW-") ? (await nextId(tx, "free")).id : row.membership_id;
    await tx`UPDATE members SET membership_id = ${id}, fee = 0, fee_status = 'free', fee_utr = NULL, fee_reason = NULL, status = 'Active' WHERE id = ${session.userId}`;
    return true;
  });
  if (!done) return { message: "You have already joined, or a payment is being verified." };
  revalidatePath("/", "layout");
  redirect("/membership?welcome=1");
}

export async function chooseContribute(): Promise<FormState> {
  const session = await getSession();
  if (session?.role !== "member") return { message: "Please log in again." };
  const { fee } = await offer();
  if (fee === null) return { message: "No contributing place is open right now. Please join free, or try again later." };
  const sql = await db();
  await sql`UPDATE members SET fee = ${fee}, fee_status = 'due' WHERE id = ${session.userId} AND fee_status IN ('choose','due')`;
  revalidatePath("/membership");
  return { message: "", ok: true };
}

export async function changeOption(): Promise<FormState> {
  const session = await getSession();
  if (session?.role !== "member") return { message: "Please log in again." };
  const sql = await db();
  await sql`UPDATE members SET fee = 0, fee_status = 'choose', fee_utr = NULL, fee_reason = NULL WHERE id = ${session.userId} AND fee_status IN ('due','rejected')`;
  revalidatePath("/membership");
  return { message: "", ok: true };
}

// The amount is never taken from the form: it was fixed when they chose to contribute.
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
      await lockJoining(tx);
      const [mine] = await tx`SELECT fee FROM members WHERE id = ${session.userId} AND fee_status IN ('due','rejected')`;
      if (!mine) return undefined;
      // the price may have moved on since they opened the page
      const current = (await offer(tx)).fee;
      if (current === null) return "full" as const;
      if (mine.fee === PRICE_A && current !== PRICE_A) {
        await tx`UPDATE members SET fee = ${current} WHERE id = ${session.userId}`;
        return "moved" as const;
      }
      if (await utrTaken(tx, utr)) return "used" as const;
      const [found] = await tx`UPDATE members SET fee_status = 'pending', fee_utr = ${utr}, fee_reason = NULL, fee_submitted_at = ${now()}
        WHERE id = ${session.userId} AND fee_status IN ('due','rejected') RETURNING name, surname, mobile, fee`;
      return found;
    });
    if (result === "used") return used;
    if (result === "full") return { message: "No contributing place is open right now. Please join free, or contact AVAM Foundation if you already paid." };
    if (result === "moved") { revalidatePath("/membership"); return { message: "The ₹1,000 places have just filled. The contribution is now lower. If you already paid ₹1,000, please contact AVAM Foundation." }; }
    row = result;
  } catch (error) {
    if (isDuplicate(error)) return used;
    throw error;
  }
  if (!row) return { message: "This payment is already submitted." };
  after(async () => sendEmail((await getSettings()).admin_email || process.env.ADMIN_EMAIL || "", `New membership payment – ${row.name}`,
    emailBody("Membership payment to verify", [["Name", `${row.name} ${row.surname}`], ["Mobile", row.mobile], ["Amount", `₹${row.fee}`], ["UTR number", utr]],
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
  const row = await sql.begin(async (tx) => {
    await lockJoining(tx);
    const [m] = await tx`SELECT membership_id, email, fee, fee_utr FROM members WHERE id = ${id} AND fee_status = 'pending' FOR UPDATE`;
    if (!m) return { error: "This payment is not waiting for verification." };
    // the permanent ID is given only now, after the money is confirmed
    if (approve && m.membership_id.startsWith("NEW-")) {
      const band = m.fee === PRICE_A ? "contrib_a" : "contrib_b";
      const [used] = await tx`SELECT value FROM counters WHERE name = ${band}`;
      if ((used?.value ?? 0) >= (band === "contrib_a" ? LAST_A : LAST_B)) return { error: "All places in this price band are filled. Reject and refund." };
      m.membership_id = (await nextId(tx, band)).id;
    }
    await tx`UPDATE members SET membership_id = ${m.membership_id}, fee_status = ${approve ? "approved" : "rejected"}, status = ${approve ? "Active" : "Inactive"},
      fee_reason = ${approve ? null : reason}, fee_decided_at = ${now()}, fee_decided_by = ${admin.userId} WHERE id = ${id}`;
    await tx`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, ${approve ? "Approved membership fee" : "Rejected membership fee"},
      ${`${m.membership_id} · ₹${m.fee} · UTR ${m.fee_utr}${approve ? "" : ` · ${reason}`}`}, ${now()})`;
    return { membership_id: m.membership_id as string, email: m.email as string };
  });
  if ("error" in row) return { message: row.error! };
  after(() => sendEmail(row.email, approve ? `Your membership is active – ${row.membership_id}` : "Membership payment not verified",
    emailBody(approve ? "Welcome to AVAM Foundation" : "We could not verify your payment", approve ? [["Membership ID", row.membership_id]] : [["Reason", reason]],
      [["Open my membership", `${siteUrl()}/membership`, "#0b4a24"]])));
  revalidatePath("/admin/memberships");
  return { message: approve ? `${row.membership_id} is now active.` : "Payment rejected.", ok: true };
}
