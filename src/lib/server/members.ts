import { phaseFor } from "@/lib/fees";
import { db } from "./db";

export type Member = {
  id: number; membership_id: string; name: string; surname: string; dob: string; mobile: string; email: string;
  blood_group: string; marital_status: string; gothram: string; mandal: string;
  district: string; village: string; house_no: string; landmark: string;
  referred_by: string; fee: number; fee_status: "free" | "due" | "pending" | "approved" | "rejected"; fee_utr: string | null; fee_reason: string | null; has_photo: boolean; status: "Active" | "Inactive"; joined_at: string;
};
export type Purchase = { id: number; club_slug: string; club_name: string; amount: number; purchased_at: string; cancelled_at: string | null };
export type NewMember = Omit<Member, "id" | "membership_id" | "has_photo" | "status" | "joined_at" | "fee" | "fee_status" | "fee_utr" | "fee_reason"> & {
  password_hash: string; photo: Uint8Array | null; photo_type: string | null;
};

// password_hash and the photo bytes are never part of a member object
const COLUMNS = "id, membership_id, name, surname, dob, mobile, email, blood_group, marital_status, gothram, mandal, district, village, house_no, landmark, referred_by, fee, fee_status, fee_utr, fee_reason, photo IS NOT NULL AS has_photo, status, joined_at";

// the last membership number handed out; it only goes up
export async function lastMemberNumber(): Promise<number> {
  const sql = await db();
  const [row] = await sql`SELECT value FROM counters WHERE name = 'member'`;
  return row?.value ?? 0;
}

export async function insertMember(m: NewMember): Promise<{ id: number; fee: number }> {
  const sql = await db();
  return sql.begin(async (tx) => {
    // the row lock makes simultaneous sign ups wait their turn; a failed insert rolls the number back
    const [{ value }] = await tx`INSERT INTO counters (name, value) VALUES ('member', 1)
      ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`;
    // the fee follows the number given, so two people can never both get the last cheaper or dearer place
    const { fee } = phaseFor(value);
    // AVAM01, AVAM02 ... AVAM99, AVAM100
    await tx`INSERT INTO members ${tx({ ...m, id: value, membership_id: `AVAM${String(value).padStart(2, "0")}`, joined_at: new Date().toISOString(), fee, fee_status: fee ? "due" : "free", status: fee ? "Inactive" : "Active" })}`;
    return { id: value as number, fee };
  });
}

export async function getMember(id: number): Promise<Member | undefined> {
  const sql = await db();
  const [member] = await sql<Member[]>`SELECT ${sql.unsafe(COLUMNS)} FROM members WHERE id = ${id}`;
  return member;
}

export async function getMemberByMembershipId(membershipId: string) {
  // accepts avam2, AVAM02 or AVAM002
  const match = /^\s*AVAM\s*0*(\d{1,9})\s*$/i.exec(membershipId);
  return match ? getMember(Number(match[1])) : undefined;
}

export async function searchMembers(query: string): Promise<Member[]> {
  const text = query.trim();
  const byId = await getMemberByMembershipId(text);
  if (byId) return [byId];
  const sql = await db();
  const like = `%${text.replace(/[\\%_]/g, "\\$&")}%`;
  return sql<Member[]>`SELECT ${sql.unsafe(COLUMNS)} FROM members
    WHERE membership_id ILIKE ${like} OR name ILIKE ${like} OR surname ILIKE ${like} OR concat_ws(' ', name, surname) ILIKE ${like} OR concat_ws(' ', surname, name) ILIKE ${like} OR mobile ILIKE ${like} OR email ILIKE ${like}
    ORDER BY id DESC LIMIT 100`;
}

export async function getPurchases(memberId: number): Promise<Purchase[]> {
  const sql = await db();
  return sql<Purchase[]>`SELECT id, club_slug, club_name, amount, purchased_at, cancelled_at FROM club_purchases WHERE member_id = ${memberId} ORDER BY id DESC`;
}
