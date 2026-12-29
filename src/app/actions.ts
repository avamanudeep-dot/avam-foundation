"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CLUBS } from "@/lib/clubs";
import { validDob } from "@/lib/dob";
import { BLOOD_GROUPS, MARITAL_STATUSES } from "@/lib/options";
import { ADMIN_SITE } from "@/lib/site";
import { createSession, destroySession, getSession, requireAdmin } from "@/lib/server/auth";
import { db, isDuplicate } from "@/lib/server/db";
import { getMemberByMembershipId, insertMember } from "@/lib/server/members";
import { checkPassword, hashPassword } from "@/lib/server/password";
import { readPhoto } from "@/lib/server/photo";

export type FormState = { message: string; ok?: boolean };

// only these pages may be opened after logging in
const nextPage = (data: FormData) => {
  const next = String(data.get("next") ?? "");
  return /^\/(clubs\/[a-z]+(\/members)?|admin\/donations\/[A-Z0-9-]+|admin\/special-days|admin\/helping-hands(\/AVAM-HH-\d+)?|helping-hands\/apply|volunteer|admin\/merit(\/AVAM-[A-Z0-9-]+)?)$/.test(next) ? next : null;
};

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
const MOBILE = /^[6-9]\d{9}$/;
const PINCODE = /^[1-9]\d{5}$/;

const NOT_CONNECTED = { message: "The database is not connected yet. Please try later." };

// shows only the first name, to confirm the right person was typed
export async function findReferrer(id: string): Promise<FormState> {
  const member = process.env.DATABASE_URL ? await getMemberByMembershipId(String(id).slice(0, 20)) : undefined;
  if (!member || member.membership_id.startsWith("NEW-")) return { message: "No member has that ID. Check it, or leave it empty." };
  return { message: `✓ ${member.membership_id} accepted – ${member.name.split(/\s+/)[0]}`, ok: true };
}

export async function register(_: FormState, data: FormData): Promise<FormState> {
  if (!process.env.DATABASE_URL) return NOT_CONNECTED;
  const required = { name: "Name and surname", gothram: "Gothram", place: "Village and mandal", district: "District", houseNo: "House number" };
  for (const [field, label] of Object.entries(required)) {
    if (!text(data, field)) return { message: `${label} is required.` };
  }
  // one box for both: "Village, Mandal"
  const [village, ...rest] = text(data, "place").split(",").map((part) => part.trim());
  const mandal = rest.join(", ");
  if (!village || !mandal) return { message: "Write the village, then a comma, then the mandal." };
  if (text(data, "name").split(/\s+/).length < 2) return { message: "Enter your name and surname." };
  if ([...Object.keys(required), "landmark", "email"].some((field) => text(data, field).length > 120)) return { message: "One of the entries is too long." };

  const mobile = text(data, "mobile");
  const email = text(data, "email").toLowerCase();
  const password = String(data.get("password") ?? "");
  if (!MOBILE.test(mobile)) return { message: "Enter a valid 10 digit mobile number." };
  if (!PINCODE.test(text(data, "pincode"))) return { message: "Enter your 6 digit pincode." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { message: "Enter a valid email address." };
  if (!BLOOD_GROUPS.includes(text(data, "bloodGroup"))) return { message: "Choose your blood group." };
  if (!validDob(text(data, "dob"))) return { message: "Enter your date of birth." };
  if (!MARITAL_STATUSES.includes(text(data, "maritalStatus"))) return { message: "Choose your marital status." };
  if (password.length < 6 || password.length > 100) return { message: "The password must be 6 to 100 characters." };
  if (password !== data.get("confirm")) return { message: "The two passwords do not match." };

  const picture = await readPhoto(data.get("photo"));
  if ("error" in picture) return { message: picture.error! };

  const referral = text(data, "referral").slice(0, 20);
  const referrer = referral ? await getMemberByMembershipId(referral) : undefined;
  if (referral && !referrer) return { message: "That referral ID was not found. Check it, or leave it empty." };

  const taken = { message: "This mobile number is already registered. Please log in." };
  const sql = await db();
  const [existing] = await sql`SELECT 1 FROM members WHERE mobile = ${mobile} UNION SELECT 1 FROM admins WHERE mobile = ${mobile}`;
  if (existing) return taken;

  let id: number;
  try {
    id = await insertMember({
      name: text(data, "name"), surname: "", dob: text(data, "dob"), mobile, email,
      blood_group: text(data, "bloodGroup"), marital_status: text(data, "maritalStatus"),
      gothram: text(data, "gothram"), mandal, district: text(data, "district"),
      village, house_no: text(data, "houseNo"), landmark: text(data, "landmark"), pincode: text(data, "pincode"),
      referred_by: referrer?.membership_id ?? "", password_hash: hashPassword(password), ...picture,
    });
  } catch (error) {
    if (isDuplicate(error)) return taken;
    throw error;
  }
  await createSession({ role: "member", userId: id }, false);
  // next step: choose Contribute & Join, or Join for Free
  redirect("/membership");
}

// Slows down password guessing: 5 wrong tries locks that number for 15 minutes.
const failures = new Map<string, { count: number; until: number }>();
const DUMMY_HASH = hashPassword("not-a-real-password");

export async function login(_: FormState, data: FormData): Promise<FormState> {
  if (!process.env.DATABASE_URL) return NOT_CONNECTED;
  const mobile = text(data, "mobile");
  const password = String(data.get("password") ?? "").slice(0, 100);
  const failed = failures.get(mobile);
  if (failed && failed.until > Date.now() && failed.count >= 5) return { message: "Too many wrong tries. Please wait 15 minutes." };

  const sql = await db();
  const [admin] = await sql`SELECT id, password_hash FROM admins WHERE mobile = ${mobile}`;
  const user = admin ?? (await sql`SELECT id, password_hash FROM members WHERE mobile = ${mobile}`)[0];
  if (!checkPassword(password, user?.password_hash ?? DUMMY_HASH) || !user) {
    const count = failed && failed.until > Date.now() ? failed.count + 1 : 1;
    failures.set(mobile, { count, until: Date.now() + 15 * 60 * 1000 });
    return { message: "Wrong mobile number or password." };
  }
  failures.delete(mobile);
  if (ADMIN_SITE && !admin) return { message: "Only administrators can log in here." };
  await createSession({ role: admin ? "admin" : "member", userId: user.id }, data.get("remember") === "on");
  redirect(ADMIN_SITE ? "/admin/media" : nextPage(data) ?? (admin ? "/admin" : "/membership"));
}

export async function logout() {
  await destroySession();
  redirect(ADMIN_SITE ? "/login" : "/");
}

export async function saveMissingDetails(_: FormState, data: FormData): Promise<FormState> {
  const session = await getSession();
  if (session?.role !== "member") return { message: "Please log in again." };
  const surname = text(data, "surname");
  const dob = text(data, "dob");
  if (data.has("surname") && (!surname || surname.length > 60)) return { message: "Enter your surname." };
  if (data.has("dob") && !validDob(dob)) return { message: "Enter your date of birth." };
  const sql = await db();
  // only fills what is still empty
  if (surname) await sql`UPDATE members SET surname = ${surname} WHERE id = ${session.userId} AND surname = ''`;
  if (dob) await sql`UPDATE members SET dob = ${dob} WHERE id = ${session.userId} AND dob = ''`;
  revalidatePath("/", "layout");
  return { message: "Saved.", ok: true };
}

// The membership ID and the login mobile number are never changed here.
export async function updateProfile(_: FormState, data: FormData): Promise<FormState> {
  const session = await getSession();
  if (session?.role !== "member") return { message: "Please log in again." };
  const row = {
    name: text(data, "name"), surname: text(data, "surname"), gothram: text(data, "gothram"), village: text(data, "village"), mandal: text(data, "mandal"),
    district: text(data, "district"), house_no: text(data, "houseNo"), landmark: text(data, "landmark"), pincode: text(data, "pincode"), email: text(data, "email").toLowerCase(),
    dob: text(data, "dob"), blood_group: text(data, "bloodGroup"), marital_status: text(data, "maritalStatus"),
  };
  if (Object.entries(row).some(([key, value]) => key !== "landmark" && key !== "surname" && !value)) return { message: "Please fill every box." };
  if (Object.values(row).some((value) => value.length > 120)) return { message: "One of the entries is too long." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(row.email)) return { message: "Enter a valid email address." };
  if (!PINCODE.test(row.pincode)) return { message: "Enter your 6 digit pincode." };
  if (!validDob(row.dob)) return { message: "Enter your date of birth." };
  if (!BLOOD_GROUPS.includes(row.blood_group) || !MARITAL_STATUSES.includes(row.marital_status)) return { message: "Choose your blood group and marital status." };
  const sql = await db();
  await sql`UPDATE members SET ${sql(row)} WHERE id = ${session.userId}`;
  revalidatePath("/", "layout");
  return { message: "Profile saved.", ok: true };
}

export async function updatePhoto(_: FormState, data: FormData): Promise<FormState> {
  const session = await getSession();
  if (session?.role !== "member") return { message: "Please log in again." };
  const picture = await readPhoto(data.get("photo"));
  if ("error" in picture) return { message: picture.error! };
  if (!picture.photo) return { message: "Choose a photo first." };
  const sql = await db();
  await sql`UPDATE members SET photo = ${picture.photo}, photo_type = ${picture.photo_type} WHERE id = ${session.userId}`;
  revalidatePath("/", "layout");
  return { message: "Photo saved.", ok: true };
}

export async function recordPurchase(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const member = await getMemberByMembershipId(text(data, "membershipId"));
  const club = CLUBS.find((c) => c.slug === text(data, "club"));
  if (!member) return { message: "No member has that membership ID." };
  if (!club) return { message: "Choose a club." };
  if (data.get("verified") !== "on") return { message: "Tick the box to confirm you checked the member's details." };
  if (member.status !== "Active") return { message: "This membership is inactive. Activate it first." };
  try {
    const sql = await db();
    const full = await sql.begin(async (tx) => {
      await tx`SELECT pg_advisory_xact_lock(hashtext(${"club:" + club.slug}))`;
      const [{ n }] = await tx`SELECT count(*)::int AS n FROM club_purchases WHERE club_slug = ${club.slug} AND cancelled_at IS NULL`;
      if (n >= club.limit) return true;
      await tx`INSERT INTO club_purchases (member_id, club_slug, club_name, amount, purchased_at, recorded_by)
        VALUES (${member.id}, ${club.slug}, ${club.name}, ${club.amount}, ${new Date().toISOString()}, ${admin.userId})`;
      return false;
    });
    if (full) return { message: `${club.name} is full (${club.limit} members).` };
  } catch (error) {
    if (isDuplicate(error)) return { message: `${member.name} already has ${club.name}.` };
    throw error;
  }
  revalidatePath(`/admin/members/${member.membership_id}`);
  return { message: `${club.name} added to ${member.membership_id}.`, ok: true };
}

export async function cancelPurchase(data: FormData) {
  await requireAdmin();
  const id = Number(data.get("purchaseId"));
  if (!Number.isInteger(id)) return;
  const sql = await db();
  await sql`UPDATE club_purchases SET cancelled_at = ${new Date().toISOString()} WHERE id = ${id} AND cancelled_at IS NULL`;
  revalidatePath("/admin/members/[id]", "page");
}

export async function setStatus(data: FormData) {
  const admin = await requireAdmin();
  const id = Number(data.get("memberId"));
  const status = data.get("status") === "Inactive" ? "Inactive" : "Active";
  if (!Number.isInteger(id)) return;
  const sql = await db();
  const [changed] = await sql`UPDATE members SET status = ${status} WHERE id = ${id} AND (${status} = 'Inactive' OR fee_status IN ('free','approved')) RETURNING membership_id, name`;
  if (changed) await sql`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, ${`Marked ${status}`}, ${`${changed.membership_id} · ${changed.name}`}, ${new Date().toISOString()})`;
  revalidatePath("/admin/members/[id]", "page");
}

// Removes the person and their login. Club purchases, club donations and draw wins go with them;
// Helping Hands, merit and special day records stay without the link. The activity log keeps a line.
export async function deleteMember(data: FormData) {
  const admin = await requireAdmin();
  const id = Number(data.get("memberId"));
  if (!Number.isInteger(id)) return;
  const sql = await db();
  await sql.begin(async (tx) => {
    const [gone] = await tx`DELETE FROM members WHERE id = ${id} RETURNING membership_id, name, mobile, fee, fee_status, fee_utr`;
    if (!gone) return;
    await tx`DELETE FROM sessions WHERE role = 'member' AND user_id = ${id}`;
    await tx`INSERT INTO audit_log (admin_id, action, detail, at) VALUES (${admin.userId}, 'Deleted member',
      ${`${gone.membership_id} · ${gone.name} · ${gone.mobile} · fee Rs ${gone.fee} ${gone.fee_status}${gone.fee_utr ? ` · UTR ${gone.fee_utr}` : ""}`}, ${new Date().toISOString()})`;
  });
  revalidatePath("/", "layout");
  redirect("/admin");
}
