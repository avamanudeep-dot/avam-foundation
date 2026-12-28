"use client";

import { updateProfile } from "@/app/actions";
import { useServerForm } from "@/components/useServerForm";
import { BLOOD_GROUPS, MARITAL_STATUSES } from "@/lib/options";
import { idText } from "@/lib/fees";
import type { Member } from "@/lib/server/members";

const input = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal";
const locked = `${input} cursor-not-allowed bg-slate-100 text-slate-500`;
const TEXT: [string, keyof Member, string][] = [["name", "name", "Name"], ["surname", "surname", "Surname"], ["gothram", "gothram", "Gothram"], ["village", "village", "Village"], ["mandal", "mandal", "Mandal"], ["district", "district", "District"], ["houseNo", "house_no", "House No."]];

export default function ProfileForm({ member }: { member: Member }) {
  const { state, pending, onSubmit } = useServerForm(updateProfile);
  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-3 text-sm font-semibold text-slate-700 sm:grid-cols-2">
      <label>Membership ID (permanent)<input value={idText(member.membership_id)} readOnly className={locked} /></label>
      <label>Mobile number (your login)<input value={member.mobile} readOnly className={locked} /></label>
      {TEXT.map(([name, key, label]) => <label key={name}>{label}<input name={name} required={name !== "surname"} maxLength={120} defaultValue={String(member[key])} className={input} /></label>)}
      <label>Pincode<input name="pincode" required inputMode="numeric" pattern="[1-9][0-9]{5}" title="Enter your 6 digit pincode" maxLength={6} defaultValue={member.pincode} className={input} /></label>
      <label>Nearby landmark<input name="landmark" maxLength={120} defaultValue={member.landmark} className={input} /></label>
      <label>Email<input name="email" type="email" required maxLength={120} defaultValue={member.email} className={input} /></label>
      <label>Date of birth<input name="dob" type="date" required min="1900-01-01" defaultValue={member.dob} className={input} /></label>
      <label>Blood group<select name="bloodGroup" defaultValue={member.blood_group} className={input}>{BLOOD_GROUPS.map((v) => <option key={v}>{v}</option>)}</select></label>
      <label>Marital status<select name="maritalStatus" defaultValue={member.marital_status} className={input}>{MARITAL_STATUSES.map((v) => <option key={v}>{v}</option>)}</select></label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="rounded-xl bg-brand-green px-6 py-2.5 text-white disabled:opacity-60">{pending ? "Please wait…" : "Save changes"}</button>
        {state.message && <p role="status" className={state.ok ? "text-emerald-700" : "text-rose-600"}>{state.message}</p>}
      </div>
    </form>
  );
}
