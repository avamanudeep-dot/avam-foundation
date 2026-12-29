import type { TransactionSql } from "postgres";
import { makeId } from "@/lib/fees";

// Thrown inside a transaction to undo it and show the message.
export class Refused extends Error {}

// "AVAM7", "AVAM-00007" and "7" are the same number. 0 means it could not be read.
export const readNumber = (text: string) => Number(/^\s*(?:AVAM)?-?\s*(\d{1,6})\s*$/i.exec(text)?.[1] ?? 0);

export const ID_ACTIONS = ["Changed membership ID", "Swapped membership IDs", "Blocked IDs", "Reserved IDs", "Unblocked IDs"];

export const audit = (tx: TransactionSql, adminId: number, action: string, detail: string) =>
  tx`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${adminId}, ${action}, ${detail}, ${new Date().toISOString()})`;

// Gives a member a number, even a blocked or reserved one. It never takes a number from someone else.
// Call only after lockJoining. Returns the new ID, or "" if they already have that number.
export async function changeId(tx: TransactionSql, memberId: number, number: number, adminId: number) {
  const [member] = await tx`SELECT membership_id, name, fee_status FROM members WHERE id = ${memberId} FOR UPDATE`;
  if (!member) throw new Refused("Member not found.");
  if (number === Number(/^AVAM-?(\d+)$/.exec(member.membership_id)?.[1])) return "";
  if (member.fee_status === "pending" || member.fee_status === "correction") throw new Refused("Their payment is waiting. Approve or reject it in Membership Payments first.");
  const next = makeId(number);
  const [owner] = await tx`SELECT name FROM members WHERE membership_id ~ ${`^AVAM-?0*${number}$`} AND id <> ${memberId}`;
  if (owner) throw new Refused(`${next} already belongs to ${owner.name}. Swap the two IDs, or give them another ID first.`);
  const [waiting] = await tx`SELECT name FROM members WHERE wanted_no = ${number} AND id <> ${memberId} AND fee_status IN ('pending','correction')`;
  if (waiting) throw new Refused(`${waiting.name} has paid for ${next} and is waiting for verification.`);

  await tx`DELETE FROM id_blocks WHERE number = ${number}`;
  // someone who is only holding the number, without paying, loses the hold
  await tx`UPDATE members SET wanted_no = NULL, wanted_until = NULL WHERE wanted_no = ${number} AND id <> ${memberId}`;
  // the ID is locked for everything except this
  await tx`SELECT set_config('avam.allow_id_change', 'on', true)`;
  await tx`UPDATE members SET membership_id = ${next}, wanted_no = NULL, wanted_until = NULL WHERE id = ${memberId}`;
  // someone who had not joined becomes a free member
  if (member.fee_status !== "free" && member.fee_status !== "approved") {
    await tx`UPDATE members SET fee = 0, fee_status = 'free', fee_utr = NULL, fee_reason = NULL, status = 'Active' WHERE id = ${memberId}`;
  }
  if (!member.membership_id.startsWith("NEW-")) await tx`UPDATE members SET referred_by = ${next} WHERE referred_by = ${member.membership_id}`;
  await audit(tx, adminId, "Changed membership ID", `${member.name} · ${member.membership_id} to ${next}`);
  return next;
}
