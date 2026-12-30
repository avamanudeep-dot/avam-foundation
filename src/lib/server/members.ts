import { makeId } from "@/lib/fees";
import { db } from "./db";

export type Member = {
  id: number; membership_id: string; name: string; surname: string; dob: string; mobile: string; email: string;
  blood_group: string; marital_status: string; gothram: string; mandal: string;
  district: string; village: string; house_no: string; landmark: string; pincode: string;
  referred_by: string; fee: number; fee_status: "free" | "choose" | "due" | "pending" | "correction" | "approved" | "rejected"; fee_utr: string | null; fee_reason: string | null; wanted_no: number | null; wanted_until: string | null; has_photo: boolean; designation: string; card_type: "" | "gold" | "silver" | "green"; status: "Active" | "Inactive"; joined_at: string;
};
export type Purchase = { id: number; club_slug: string; club_name: string; amount: number; purchased_at: string; cancelled_at: string | null };
export type NewMember = Omit<Member, "id" | "membership_id" | "has_photo" | "status" | "joined_at" | "fee" | "fee_status" | "fee_utr" | "fee_reason" | "wanted_no" | "wanted_until" | "designation" | "card_type"> & {
  password_hash: string; photo: Uint8Array | null; photo_type: string | null;
};

// password_hash and the photo bytes are never part of a member object
const COLUMNS = "id, membership_id, name, surname, dob, mobile, email, blood_group, marital_status, gothram, mandal, district, village, house_no, landmark, pincode, referred_by, designation, card_type, fee, fee_status, fee_utr, fee_reason, wanted_no, wanted_until, photo IS NOT NULL AS has_photo, status, joined_at";

// Sign up saves the person only. The permanent membership ID is given when they join, in joining.ts.
export async function insertMember(m: NewMember): Promise<number> {
  const sql = await db();
  return sql.begin(async (tx) => {
    // the row lock makes simultaneous sign ups wait their turn
    const [{ value }] = await tx`INSERT INTO counters (name, value) VALUES ('member', 1)
      ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`;
    await tx`INSERT INTO members ${tx({ ...m, id: value, membership_id: `NEW-${value}`, joined_at: new Date().toISOString(), fee: 0, fee_status: "choose", status: "Inactive" })}`;
    return value as number;
  });
}

// everyone who signed up, and how many of them have finished joining
export async function memberTotals() {
  const sql = await db();
  const [totals] = await sql<{ registered: number; joined: number }[]>`SELECT count(*)::int AS registered,
    count(*) FILTER (WHERE fee_status IN ('free','approved'))::int AS joined FROM members`;
  return totals;
}

export async function getMember(id: number): Promise<Member | undefined> {
  const sql = await db();
  const [member] = await sql<Member[]>`SELECT ${sql.unsafe(COLUMNS)} FROM members WHERE id = ${id}`;
  return member;
}

// Accepts AVAM10001, avam10001, 10001, AVAM01, AVAM1 or just 1. IDs look like AVAM1; some have AVAM01 or AVAM-00001.
export async function getMemberByMembershipId(membershipId: string) {
  const typed = membershipId.replace(/\s/g, "").toUpperCase();
  const number = /^(?:AVAM)?-?(\d{1,9})$/.exec(typed);
  let ids = /^NEW-\d+$/.test(typed) ? [typed] : [];
  if (number) {
    const n = Number(number[1]);
    ids = [makeId(n), `AVAM${String(n).padStart(2, "0")}`, `AVAM-${String(n).padStart(5, "0")}`];
  }
  const sql = await db();
  for (const id of ids) {
    const [member] = await sql<Member[]>`SELECT ${sql.unsafe(COLUMNS)} FROM members WHERE membership_id = ${id}`;
    if (member) return member;
  }
  return undefined;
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
