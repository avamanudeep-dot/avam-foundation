"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/actions";
import { validDob } from "@/lib/dob";
import { makeId } from "@/lib/fees";
import { BLOOD_GROUPS, MARITAL_STATUSES } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { db, isDuplicate } from "@/lib/server/db";
import { lockJoining } from "@/lib/server/joining";
import { hashPassword } from "@/lib/server/password";
import { readPhoto } from "@/lib/server/photo";

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();

// The admin may change every detail a member gave. Older members have some boxes empty, so only name and mobile are compulsory.
export async function adminSaveMember(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = Number(data.get("memberId"));
  if (!Number.isInteger(id)) return { message: "Member not found." };
  const row = {
    name: text(data, "name"), surname: text(data, "surname"), mobile: text(data, "mobile"), email: text(data, "email").toLowerCase(),
    dob: text(data, "dob"), blood_group: text(data, "bloodGroup"), marital_status: text(data, "maritalStatus"),
    gothram: text(data, "gothram"), village: text(data, "village"), mandal: text(data, "mandal"), district: text(data, "district"),
    house_no: text(data, "houseNo"), landmark: text(data, "landmark"), pincode: text(data, "pincode"), referred_by: text(data, "referredBy"),
  };
  if (!row.name) return { message: "Enter the name." };
  if (Object.values(row).some((value) => value.length > 120)) return { message: "One of the entries is too long." };
  if (!/^[6-9]\d{9}$/.test(row.mobile)) return { message: "Enter a valid 10 digit mobile number." };
  if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(row.email)) return { message: "Enter a valid email address." };
  if (row.pincode && !/^[1-9]\d{5}$/.test(row.pincode)) return { message: "Enter a 6 digit pincode." };
  if (row.dob && !validDob(row.dob)) return { message: "Enter a real date of birth." };
  if (!BLOOD_GROUPS.includes(row.blood_group) || !MARITAL_STATUSES.includes(row.marital_status)) return { message: "Choose the blood group and marital status." };
  const password = String(data.get("password") ?? "");
  if (password && (password.length < 6 || password.length > 100)) return { message: "The new password must be 6 to 100 characters." };
  const picture = await readPhoto(data.get("photo"));
  if ("error" in picture) return { message: picture.error! };

  const taken = { message: "That mobile number is already used by another account." };
  const sql = await db();
  const [other] = await sql`SELECT 1 FROM admins WHERE mobile = ${row.mobile}`;
  if (other) return taken;
  try {
    const found = await sql.begin(async (tx) => {
      const [member] = await tx`UPDATE members SET ${tx(row)} WHERE id = ${id} RETURNING membership_id`;
      if (!member) return false;
      if (picture.photo) await tx`UPDATE members SET photo = ${picture.photo}, photo_type = ${picture.photo_type} WHERE id = ${id}`;
      if (password) {
        await tx`UPDATE members SET password_hash = ${hashPassword(password)} WHERE id = ${id}`;
        // whoever was logged in with the old password is logged out
        await tx`DELETE FROM sessions WHERE role = 'member' AND user_id = ${id}`;
      }
      await tx`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, 'Edited member',
        ${`${member.membership_id} · ${row.name}${password ? " · new password" : ""}`}, ${new Date().toISOString()})`;
      return true;
    });
    if (!found) return { message: "Member not found." };
  } catch (error) {
    if (isDuplicate(error)) return taken;
    throw error;
  }
  revalidatePath("/", "layout");
  return { message: "Saved.", ok: true };
}

// The admin gives any unused number to anyone. Someone who had not joined becomes a free member.
export async function assignId(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = Number(data.get("memberId"));
  const typed = /^(?:AVAM)?-?\s*(\d{1,6})$/i.exec(text(data, "number"));
  const number = Number(typed?.[1]);
  if (!Number.isInteger(id) || !number) return { message: "Type a number, for example 7." };
  const next = makeId(number);
  const sql = await db();
  const problem = await sql.begin(async (tx) => {
    await lockJoining(tx);
    const [member] = await tx`SELECT membership_id, fee_status FROM members WHERE id = ${id} FOR UPDATE`;
    if (!member) return "Member not found.";
    if (member.fee_status === "pending" || member.fee_status === "correction") return "Their payment is waiting. Approve or reject it in Membership Payments first.";
    const same = `^AVAM-?0*${number}$`;
    const [owner] = await tx`SELECT name FROM members WHERE membership_id ~ ${same} AND id <> ${id}`;
    if (owner) return `${next} already belongs to ${owner.name}.`;
    const [waiting] = await tx`SELECT name FROM members WHERE wanted_no = ${number} AND id <> ${id} AND fee_status IN ('pending','correction')`;
    if (waiting) return `${waiting.name} has paid for ${next} and is waiting for verification.`;
    // someone who is only holding it, without paying, loses the hold
    await tx`UPDATE members SET wanted_no = NULL, wanted_until = NULL WHERE wanted_no = ${number} AND id <> ${id}`;
    // the ID is locked for everything except this
    await tx`SELECT set_config('avam.allow_id_change', 'on', true)`;
    await tx`UPDATE members SET membership_id = ${next}, wanted_no = NULL, wanted_until = NULL WHERE id = ${id}`;
    if (member.fee_status !== "free" && member.fee_status !== "approved") {
      await tx`UPDATE members SET fee = 0, fee_status = 'free', fee_utr = NULL, fee_reason = NULL, status = 'Active' WHERE id = ${id}`;
    }
    if (!member.membership_id.startsWith("NEW-")) await tx`UPDATE members SET referred_by = ${next} WHERE referred_by = ${member.membership_id}`;
    await tx`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, 'Gave membership ID', ${`${member.membership_id} to ${next}`}, ${new Date().toISOString()})`;
  });
  if (problem) return { message: problem };
  revalidatePath("/", "layout");
  redirect(`/admin/members/${next}`);
}
