"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/actions";
import { validDob } from "@/lib/dob";
import { CARD_TYPES } from "@/lib/member-options";
import { BLOOD_GROUPS, MARITAL_STATUSES } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { db, isDuplicate } from "@/lib/server/db";
import { audit, changeId, readNumber, Refused } from "@/lib/server/ids";
import { lockJoining } from "@/lib/server/joining";
import { hashPassword } from "@/lib/server/password";
import { readPhoto } from "@/lib/server/photo";

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();

// The admin may change every detail of a member, including the membership ID. Payment records are not edited here.
// Older members have some boxes empty, so only name and mobile are compulsory.
export async function adminSaveMember(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = Number(data.get("memberId"));
  if (!Number.isInteger(id)) return { message: "Member not found." };
  const chosen = text(data, "designation");
  const row = {
    name: text(data, "name"), surname: text(data, "surname"), mobile: text(data, "mobile"), email: text(data, "email").toLowerCase(),
    dob: text(data, "dob"), blood_group: text(data, "bloodGroup"), marital_status: text(data, "maritalStatus"),
    gothram: text(data, "gothram"), village: text(data, "village"), mandal: text(data, "mandal"), district: text(data, "district"),
    house_no: text(data, "houseNo"), landmark: text(data, "landmark"), pincode: text(data, "pincode"), referred_by: text(data, "referredBy"),
    designation: chosen === "custom" ? text(data, "customDesignation") : chosen,
    card_type: text(data, "cardType"),
  };
  if (!row.name) return { message: "Enter the name." };
  if (Object.values(row).some((value) => value.length > 120)) return { message: "One of the entries is too long." };
  if (row.designation.length > 30) return { message: "Keep the designation under 30 letters." };
  if (chosen === "custom" && !row.designation) return { message: "Type the designation." };
  if (row.card_type && !(row.card_type in CARD_TYPES)) return { message: "Choose a card type." };
  if (!/^[6-9]\d{9}$/.test(row.mobile)) return { message: "Enter a valid 10 digit mobile number." };
  if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(row.email)) return { message: "Enter a valid email address." };
  if (row.pincode && !/^[1-9]\d{5}$/.test(row.pincode)) return { message: "Enter a 6 digit pincode." };
  if (row.dob && !validDob(row.dob)) return { message: "Enter a real date of birth." };
  if (!BLOOD_GROUPS.includes(row.blood_group) || !MARITAL_STATUSES.includes(row.marital_status)) return { message: "Choose the blood group and marital status." };
  const typedId = text(data, "number");
  const number = readNumber(typedId);
  if (typedId && !number) return { message: "Write the membership ID like AVAM7 or just 7." };
  const status = text(data, "status") === "Active" ? "Active" : "Inactive";
  const password = String(data.get("password") ?? "");
  if (password && (password.length < 6 || password.length > 100)) return { message: "The new password must be 6 to 100 characters." };
  const picture = await readPhoto(data.get("photo"));
  if ("error" in picture) return { message: picture.error! };

  const takenMobile = "That mobile number is already used by another account.";
  const sql = await db();
  const [other] = await sql`SELECT 1 FROM admins WHERE mobile = ${row.mobile}`;
  if (other) return { message: takenMobile };

  let newId = "";
  try {
    await sql.begin(async (tx) => {
      await lockJoining(tx);
      const [member] = await tx`SELECT membership_id, fee_status, status FROM members WHERE id = ${id} FOR UPDATE`;
      if (!member) throw new Refused("Member not found.");
      const joined = member.fee_status === "free" || member.fee_status === "approved";
      await tx`UPDATE members SET ${tx(row)} WHERE id = ${id}`;
      // a refusal from here undoes the whole save
      newId = number ? await changeId(tx, id, number, admin.userId) : "";
      // giving an ID to someone who had not joined makes them an Active free member
      if (joined || !newId) {
        if (status === "Active" && !joined) throw new Refused("They have not finished joining, so they cannot be Active yet.");
        await tx`UPDATE members SET status = ${status} WHERE id = ${id}`;
      }
      if (picture.photo) await tx`UPDATE members SET photo = ${picture.photo}, photo_type = ${picture.photo_type} WHERE id = ${id}`;
      if (password) {
        await tx`UPDATE members SET password_hash = ${hashPassword(password)} WHERE id = ${id}`;
        // whoever was logged in with the old password is logged out
        await tx`DELETE FROM sessions WHERE role = 'member' AND user_id = ${id}`;
      }
      const note = [newId || member.membership_id, row.name, row.designation, row.card_type && CARD_TYPES[row.card_type as keyof typeof CARD_TYPES], status !== member.status && status, password && "new password"];
      await audit(tx, admin.userId, "Edited member", note.filter(Boolean).join(" · "));
    });
  } catch (error) {
    if (error instanceof Refused) return { message: error.message };
    if (isDuplicate(error)) return { message: takenMobile };
    throw error;
  }
  revalidatePath("/", "layout");
  // the member's own page has the ID in its address
  if (newId && data.get("onMemberPage")) redirect(`/admin/members/${newId}`);
  return { message: "Saved.", ok: true };
}
