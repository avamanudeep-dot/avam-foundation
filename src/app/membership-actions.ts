"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { FormState } from "@/app/actions";
import { getSession, requireAdmin } from "@/lib/server/auth";
import { db, isDuplicate } from "@/lib/server/db";
import { emailBody, sendEmail, siteUrl } from "@/lib/server/email";
import { band, makeId } from "@/lib/fees";
import { holdNumber, lockJoining, nextFreeId } from "@/lib/server/joining";
import { readPhoto } from "@/lib/server/photo";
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
    const id = row.membership_id.startsWith("NEW-") ? await nextFreeId(tx) : row.membership_id;
    await tx`UPDATE members SET membership_id = ${id}, fee = 0, fee_status = 'free', fee_utr = NULL, fee_reason = NULL, wanted_no = NULL, wanted_until = NULL, status = 'Active' WHERE id = ${session.userId}`;
    return true;
  });
  if (!done) return { message: "You have already joined, or a payment is being verified." };
  revalidatePath("/", "layout");
  redirect("/membership?welcome=1");
}

export async function chooseNumber(_: FormState, data: FormData): Promise<FormState> {
  const session = await getSession();
  if (session?.role !== "member") return { message: "Please log in again." };
  // only the two real amounts, and only a number inside that amount's range
  const fee = Number(data.get("fee"));
  const range = band(fee);
  const number = Number(data.get("number"));
  if (!range || !Number.isInteger(number) || number < range[0] || number > range[1]) return { message: "Choose a number from the list." };
  const sql = await db();
  const problem = await sql.begin(async (tx) => {
    await lockJoining(tx);
    const [row] = await tx`SELECT fee_status FROM members WHERE id = ${session.userId} FOR UPDATE`;
    if (!row || !OPEN.includes(row.fee_status)) return "You have already joined, or a payment is being verified.";
    if (!(await holdNumber(tx, session.userId, number))) return `${makeId(number)} is already taken. Please choose another number.`;
    await tx`UPDATE members SET fee = ${fee}, fee_status = 'due', fee_utr = NULL, fee_reason = NULL WHERE id = ${session.userId}`;
    return "";
  });
  if (problem) return { message: problem };
  revalidatePath("/", "layout");
  redirect("/membership");
}

export async function changeOption(): Promise<FormState> {
  const session = await getSession();
  if (session?.role !== "member") return { message: "Please log in again." };
  const sql = await db();
  await sql`UPDATE members SET fee = 0, fee_status = 'choose', fee_utr = NULL, fee_reason = NULL, wanted_no = NULL, wanted_until = NULL WHERE id = ${session.userId} AND fee_status IN ('due','rejected')`;
  revalidatePath("/membership");
  return { message: "", ok: true };
}

// The amount is never taken from the form: it was fixed when they chose to contribute.
export async function sendMembershipFee(_: FormState, data: FormData): Promise<FormState> {
  const session = await getSession();
  if (session?.role !== "member") return { message: "Please log in again." };
  const utr = text(data, "utr", 40).replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z0-9]{10,25}$/.test(utr)) return { message: "Enter the UTR / transaction number from your receipt (10 to 25 letters or numbers)." };
  const proof = await readPhoto(data.get("screenshot"));
  if ("error" in proof) return { message: proof.error! };
  if (!proof.photo) return { message: "Add the payment screenshot." };
  if (!paymentsReady(await getSettings())) return { message: "Online payments are not open yet. Please try again later." };
  const used = { message: "This UTR number was already submitted." };
  const sql = await db();
  let row;
  try {
    const result = await sql.begin(async (tx) => {
      await lockJoining(tx);
      const [mine] = await tx`SELECT wanted_no FROM members WHERE id = ${session.userId} AND fee_status IN ('due','rejected','correction')`;
      if (!mine) return undefined;
      // empty when the hold ran out and someone else chose the number
      if (!mine.wanted_no) return "gone" as const;
      if (await utrTaken(tx, utr)) return "used" as const;
      const [found] = await tx`UPDATE members SET fee_status = 'pending', fee_utr = ${utr}, fee_reason = NULL, fee_submitted_at = ${now()},
        fee_proof = ${proof.photo}, fee_proof_type = ${proof.photo_type}, fee_number = wanted_no
        WHERE id = ${session.userId} AND fee_status IN ('due','rejected','correction') RETURNING name, surname, mobile, fee`;
      return found;
    });
    if (result === "used") return used;
    if (result === "gone") return { message: "Your hold ended and the number was taken. Choose another number, then enter your UTR. Do not pay twice." };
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
  const decision = String(data.get("decision"));
  const approve = decision === "approve";
  const correction = decision === "correction";
  const reason = text(data, "reason", 300);
  if (!Number.isInteger(id)) return { message: "Member not found." };
  if (approve && data.get("checked") !== "on") return { message: "Tick the box to confirm you saw this money in the bank account." };
  if (!approve && !correction && decision !== "reject") return { message: "Choose an action." };
  if (!approve && !reason) return { message: correction ? "Write what they need to correct." : "Write the reason for rejecting." };
  const status = approve ? "approved" : correction ? "correction" : "rejected";
  const sql = await db();
  // only a waiting payment changes, so pressing twice does nothing
  const row = await sql.begin(async (tx) => {
    await lockJoining(tx);
    const [m] = await tx`SELECT membership_id, email, fee, fee_utr, wanted_no FROM members WHERE id = ${id}
      AND (fee_status = 'pending' OR (${decision === "reject"} AND fee_status = 'correction')) FOR UPDATE`;
    if (!m) return { error: "This payment is not waiting for verification." };
    // the permanent ID is given only now, after the money is confirmed
    if (approve && m.membership_id.startsWith("NEW-")) {
      if (!m.wanted_no) return { error: "No ID number was chosen for this payment. Reject it and ask them to choose one." };
      // an older member can have the same number written another way, like AVAM07 for AVAM7
      const [owner] = await tx`SELECT membership_id FROM members WHERE membership_id ~ ${`^AVAM-?0*${m.wanted_no}$`}`;
      if (owner) return { error: `${owner.membership_id} already belongs to another member. Send it back or reject it so they can choose another number.` };
      m.membership_id = makeId(m.wanted_no);
    }
    await tx`UPDATE members SET membership_id = ${m.membership_id}, fee_status = ${status}, status = ${approve ? "Active" : "Inactive"},
      fee_reason = ${approve ? null : reason}, wanted_no = ${correction ? m.wanted_no : null}, wanted_until = NULL, fee_decided_at = ${now()}, fee_decided_by = ${admin.userId} WHERE id = ${id}`;
    await tx`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, ${approve ? "Approved membership fee" : correction ? "Asked to correct membership payment" : "Rejected membership fee"},
      ${`${m.membership_id} · ₹${m.fee} · UTR ${m.fee_utr}${approve ? "" : ` · ${reason}`}`}, ${now()})`;
    return { membership_id: m.membership_id as string, email: m.email as string };
  });
  if ("error" in row) return { message: row.error! };
  after(() => sendEmail(row.email, approve ? `Your membership is active – ${row.membership_id}` : correction ? "Please correct your payment details" : "Membership payment not verified",
    emailBody(approve ? "Welcome to AVAM Foundation" : correction ? "Please correct your payment details" : "We could not verify your payment", approve ? [["Membership ID", row.membership_id]] : [[correction ? "What to correct" : "Reason", reason]],
      [["Open my membership", `${siteUrl()}/membership`, "#0b4a24"]])));
  revalidatePath("/admin/memberships");
  return { message: approve ? `${row.membership_id} is now active.` : correction ? "Sent back for correction." : "Payment rejected.", ok: true };
}
