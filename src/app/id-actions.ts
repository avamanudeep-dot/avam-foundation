"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/actions";
import { makeId } from "@/lib/fees";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { audit, changeId, readNumber, Refused } from "@/lib/server/ids";
import { lockJoining } from "@/lib/server/joining";
import { getMemberByMembershipId } from "@/lib/server/members";

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
const MOST = 10000;

// "5, 7, 10-20" becomes a list of numbers. Returns null if any part cannot be read.
function readList(value: string) {
  const numbers = new Set<number>();
  for (const part of value.split(/[,\n]+/).map((p) => p.trim()).filter(Boolean)) {
    const ends = part.split(/\s*(?:–|\bto\b|(?<=\d)\s*-\s*(?=(?:AVAM)?\d))\s*/i);
    const from = readNumber(ends[0]), to = readNumber(ends[ends.length - 1]);
    if (ends.length > 2 || !from || !to || to < from || to - from >= MOST) return null;
    for (let n = from; n <= to; n++) numbers.add(n);
    if (numbers.size > MOST) return null;
  }
  return [...numbers].sort((a, b) => a - b);
}

// 1,2,3,7 is written as AVAM1–AVAM3, AVAM7
function summary(numbers: number[]) {
  const parts: string[] = [];
  for (let i = 0; i < numbers.length; i++) {
    const start = i;
    while (numbers[i + 1] === numbers[i] + 1) i++;
    parts.push(i > start ? `${makeId(numbers[start])}–${makeId(numbers[i])}` : makeId(numbers[i]));
  }
  return parts.length > 12 ? `${parts.slice(0, 12).join(", ")} and more` : parts.join(", ");
}

const done = (message: string): FormState => {
  revalidatePath("/", "layout");
  return { message, ok: true };
};

// block, reserve or unblock: one number, the ticked ones, or a typed list and range
export async function changeBlocks(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  // a button on one row sends "block:7"
  const [one, only] = text(data, "only").split(":");
  const action = one || text(data, "action");
  if (!["block", "reserve", "unblock"].includes(action)) return { message: "Choose block, reserve or unblock." };
  const typed = only || [...data.getAll("n"), text(data, "list")].join(",");
  const numbers = readList(typed);
  if (!numbers) return { message: `Write numbers like 7, 11, 20-30. At most ${MOST.toLocaleString("en-IN")} at once.` };
  if (!numbers.length) return { message: "Tick or type at least one ID." };
  const reason = text(data, "reason").slice(0, 120);
  const sql = await db();

  return sql.begin(async (tx) => {
    await lockJoining(tx);
    if (action === "unblock") {
      const gone = await tx<{ number: number }[]>`DELETE FROM id_blocks WHERE number IN ${tx(numbers)} RETURNING number`;
      if (!gone.length) return { message: "None of those IDs is blocked or reserved." };
      await audit(tx, admin.userId, "Unblocked IDs", summary(gone.map((r) => r.number).sort((a, b) => a - b)));
      return done(`${gone.length} released.`);
    }
    const members = await tx<{ n: number | null; wanted_no: number | null; fee_status: string; wanted_until: string | null }[]>`
      SELECT CASE WHEN membership_id ~ '^AVAM-?[0-9]{1,9}$' THEN regexp_replace(membership_id, '^AVAM-?', '')::int END AS n, wanted_no, fee_status, wanted_until FROM members`;
    const assigned = new Set(members.map((m) => m.n));
    const pending = new Set(members.filter((m) => m.fee_status === "pending" || m.fee_status === "correction").map((m) => m.wanted_no));
    const paying = new Set(members.filter((m) => m.wanted_until && m.wanted_until > new Date().toISOString()).map((m) => m.wanted_no));
    const free = numbers.filter((n) => !assigned.has(n) && !pending.has(n) && !paying.has(n));
    const skipped = [
      [numbers.filter((n) => assigned.has(n)).length, "already assigned"],
      [numbers.filter((n) => !assigned.has(n) && pending.has(n)).length, "with a payment waiting"],
      [numbers.filter((n) => !assigned.has(n) && !pending.has(n) && paying.has(n)).length, "being paid for right now"],
    ].filter(([n]) => n).map(([n, why]) => `${n} ${why}`).join(", ");
    if (!free.length) return { message: `Nothing changed: ${skipped}.` };

    const kind = action === "block" ? "blocked" : "reserved";
    const at = new Date().toISOString();
    await tx`INSERT INTO id_blocks ${tx(free.map((number) => ({ number, kind, reason, admin_id: admin.userId, at })))}
      ON CONFLICT (number) DO UPDATE SET kind = EXCLUDED.kind, reason = EXCLUDED.reason, admin_id = EXCLUDED.admin_id, at = EXCLUDED.at`;
    await tx`UPDATE members SET wanted_no = NULL, wanted_until = NULL WHERE wanted_no IN ${tx(free)}`;
    await audit(tx, admin.userId, kind === "blocked" ? "Blocked IDs" : "Reserved IDs", `${summary(free)}${reason ? ` · ${reason}` : ""}`);
    return done(`${free.length} ${kind}.${skipped ? ` Skipped: ${skipped}.` : ""}`);
  });
}

// a member is named by their current ID or their mobile number
async function findMember(value: string) {
  if (/^[6-9]\d{9}$/.test(value)) {
    const sql = await db();
    return (await sql<{ id: number; name: string }[]>`SELECT id, name FROM members WHERE mobile = ${value}`)[0];
  }
  return getMemberByMembershipId(value.slice(0, 20));
}

async function inTransaction(work: Parameters<Awaited<ReturnType<typeof db>>["begin"]>[1]): Promise<FormState> {
  const sql = await db();
  try {
    const message = await sql.begin(async (tx) => {
      await lockJoining(tx);
      return work(tx);
    });
    return done(message as string);
  } catch (error) {
    if (error instanceof Refused) return { message: error.message };
    throw error;
  }
}

export async function giveId(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const number = readNumber(text(data, "number"));
  if (!number) return { message: "Write the new ID like AVAM7 or 7." };
  const member = await findMember(text(data, "member"));
  if (!member) return { message: "No member has that ID or mobile number." };
  return inTransaction(async (tx) => {
    const next = await changeId(tx, member.id, number, admin.userId);
    return next ? `${member.name} now has ${next}.` : `${member.name} already has that ID.`;
  });
}

export async function swapIds(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const first = await findMember(text(data, "first"));
  const second = await findMember(text(data, "second"));
  if (!first || !second) return { message: "Both boxes need the ID or mobile number of a member." };
  if (first.id === second.id) return { message: "Choose two different members." };
  return inTransaction(async (tx) => {
    const rows = await tx<{ id: number; name: string; membership_id: string }[]>`SELECT id, name, membership_id FROM members WHERE id IN ${tx([first.id, second.id])} FOR UPDATE`;
    const a = rows.find((r) => r.id === first.id), b = rows.find((r) => r.id === second.id);
    if (!a || !b || a.membership_id.startsWith("NEW-") || b.membership_id.startsWith("NEW-")) throw new Refused("Both members must already have an ID.");
    await tx`SELECT set_config('avam.allow_id_change', 'on', true)`;
    const park = `SWAP-${a.id}`;
    await tx`UPDATE members SET membership_id = ${park} WHERE id = ${a.id}`;
    await tx`UPDATE members SET membership_id = ${a.membership_id} WHERE id = ${b.id}`;
    await tx`UPDATE members SET membership_id = ${b.membership_id} WHERE id = ${a.id}`;
    // referrals follow the person
    await tx`UPDATE members SET referred_by = ${park} WHERE referred_by = ${a.membership_id}`;
    await tx`UPDATE members SET referred_by = ${a.membership_id} WHERE referred_by = ${b.membership_id}`;
    await tx`UPDATE members SET referred_by = ${b.membership_id} WHERE referred_by = ${park}`;
    await audit(tx, admin.userId, "Swapped membership IDs", `${a.name} ${a.membership_id} to ${b.membership_id} · ${b.name} ${b.membership_id} to ${a.membership_id}`);
    return `Swapped: ${a.name} now has ${b.membership_id}, ${b.name} has ${a.membership_id}.`;
  });
}
