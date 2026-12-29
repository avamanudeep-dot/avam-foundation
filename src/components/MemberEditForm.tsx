"use client";

import { useState, type FormEvent } from "react";
import { adminSaveMember } from "@/app/admin-actions";
import { useServerForm } from "@/components/useServerForm";
import { CARD_TYPES, DESIGNATIONS } from "@/lib/member-options";
import { BLOOD_GROUPS, MARITAL_STATUSES } from "@/lib/options";
import type { Member } from "@/lib/server/members";
import { shrink } from "@/lib/shrink";

const input = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal";
const TEXT: [string, keyof Member, string][] = [["surname", "surname", "Surname"], ["gothram", "gothram", "Gothram"], ["houseNo", "house_no", "House No."], ["village", "village", "Village"], ["mandal", "mandal", "Mandal"], ["district", "district", "District"], ["pincode", "pincode", "Pincode"], ["landmark", "landmark", "Nearby landmark"], ["referredBy", "referred_by", "Referred by (ID)"]];

export default function MemberEditForm({ member, onMemberPage = false }: { member: Member; onMemberPage?: boolean }) {
  const { state, pending, onSubmit } = useServerForm(adminSaveMember);
  const custom = member.designation !== "" && !DESIGNATIONS.includes(member.designation);
  const [designation, setDesignation] = useState(custom ? "custom" : member.designation);

  // a large phone photo is made smaller before it is sent
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const picker = form.elements.namedItem("photo") as HTMLInputElement;
    const file = picker.files?.[0];
    if (file) {
      try {
        const small = new DataTransfer();
        small.items.add(await shrink(file));
        picker.files = small.files;
      } catch {} // if the browser cannot read it, the server explains
    }
    onSubmit({ preventDefault() {}, currentTarget: form } as FormEvent<HTMLFormElement>);
  }

  return (
    <form method="post" onSubmit={save} className="grid gap-3 text-left text-sm font-semibold text-slate-700 sm:grid-cols-2">
      <input type="hidden" name="memberId" value={member.id} />
      {onMemberPage && <input type="hidden" name="onMemberPage" value="1" />}
      <label>Name<input name="name" required maxLength={120} defaultValue={member.name} className={input} /></label>
      <label>Membership ID<input name="number" maxLength={12} defaultValue={member.membership_id.startsWith("NEW-") ? "" : member.membership_id} placeholder="Not given yet. Type a number, e.g. 7" className={input} /></label>
      <label>Designation
        <select name="designation" value={designation} onChange={(e) => setDesignation(e.target.value)} className={input}>
          <option value="">None</option>
          {DESIGNATIONS.map((v) => <option key={v}>{v}</option>)}
          <option value="custom">Custom…</option>
        </select>
      </label>
      {designation === "custom" && <label>Custom designation<input name="customDesignation" required maxLength={30} defaultValue={custom ? member.designation : ""} className={input} /></label>}
      <label>Card type
        <select name="cardType" defaultValue={member.card_type} className={input}>
          <option value="">Automatic (by payment)</option>
          {Object.entries(CARD_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>Membership status<select name="status" defaultValue={member.status} className={input}><option>Active</option><option>Inactive</option></select></label>
      <label>Mobile number (their login)<input name="mobile" required inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} defaultValue={member.mobile} className={input} /></label>
      <label>Email<input name="email" type="email" maxLength={120} defaultValue={member.email} className={input} /></label>
      <label>Date of birth<input name="dob" type="date" min="1900-01-01" defaultValue={member.dob} className={input} /></label>
      <label>Blood group<select name="bloodGroup" defaultValue={member.blood_group} className={input}>{BLOOD_GROUPS.map((v) => <option key={v}>{v}</option>)}</select></label>
      <label>Marital status<select name="maritalStatus" defaultValue={member.marital_status} className={input}>{MARITAL_STATUSES.map((v) => <option key={v}>{v}</option>)}</select></label>
      {TEXT.map(([name, key, label]) => <label key={name}>{label}<input name={name} maxLength={120} defaultValue={String(member[key])} className={input} /></label>)}
      <label className="sm:col-span-2">Profile photo
        <span className="mt-1 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- private photo, only the admin can load it */}
          {member.has_photo && <img src={`/api/photo/${member.id}`} alt={`Photo of ${member.name}`} className="h-16 w-14 rounded-lg object-cover" />}
          <input name="photo" type="file" accept="image/*" className={input} />
        </span>
      </label>
      <label>New password (leave empty to keep)<input name="password" minLength={6} maxLength={100} autoComplete="off" className={input} /></label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="rounded-xl bg-brand-green px-6 py-2.5 text-white disabled:opacity-60">{pending ? "Please wait…" : "Save changes"}</button>
        {state.message && <p role="status" className={state.ok ? "text-emerald-700" : "text-rose-600"}>{state.message}</p>}
      </div>
    </form>
  );
}
