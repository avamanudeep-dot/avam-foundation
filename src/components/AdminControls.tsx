"use client";

import type { FormEvent } from "react";
import { adminSaveMember, assignId } from "@/app/admin-actions";
import ActionForm from "@/components/ActionForm";
import { useServerForm } from "@/components/useServerForm";
import { idText } from "@/lib/fees";
import { BLOOD_GROUPS, MARITAL_STATUSES } from "@/lib/options";
import type { Member } from "@/lib/server/members";
import { shrink } from "@/lib/shrink";

const input = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal";
const TEXT: [string, keyof Member, string][] = [["surname", "surname", "Surname"], ["gothram", "gothram", "Gothram"], ["village", "village", "Village"], ["mandal", "mandal", "Mandal"], ["district", "district", "District"], ["houseNo", "house_no", "House No."], ["landmark", "landmark", "Nearby landmark"], ["pincode", "pincode", "Pincode"], ["referredBy", "referred_by", "Referred by (ID)"]];

export default function AdminControls({ member }: { member: Member }) {
  const { state, pending, onSubmit } = useServerForm(adminSaveMember);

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
    <div className="space-y-5">
      <div>
        <h3 className="mb-2 text-sm font-bold text-[#093c2c]">Give a membership ID</h3>
        <p className="mb-2 text-sm text-slate-500">Now: {idText(member.membership_id)}. Type any number that nobody else has.</p>
        <ActionForm action={assignId} submit="Give this ID" className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="memberId" value={member.id} />
          <input name="number" required inputMode="numeric" maxLength={10} placeholder="Number, e.g. 7" aria-label="Membership number" className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
        </ActionForm>
      </div>

      <form method="post" onSubmit={save} className="grid gap-3 border-t border-emerald-100 pt-4 text-sm font-semibold text-slate-700 sm:grid-cols-2">
        <h3 className="font-bold text-[#093c2c] sm:col-span-2">Edit details</h3>
        <input type="hidden" name="memberId" value={member.id} />
        <label>Name<input name="name" required maxLength={120} defaultValue={member.name} className={input} /></label>
        <label>Mobile number (their login)<input name="mobile" required inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} defaultValue={member.mobile} className={input} /></label>
        <label>Email<input name="email" type="email" maxLength={120} defaultValue={member.email} className={input} /></label>
        <label>Date of birth<input name="dob" type="date" min="1900-01-01" defaultValue={member.dob} className={input} /></label>
        {TEXT.map(([name, key, label]) => <label key={name}>{label}<input name={name} maxLength={120} defaultValue={String(member[key])} className={input} /></label>)}
        <label>Blood group<select name="bloodGroup" defaultValue={member.blood_group} className={input}>{BLOOD_GROUPS.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label>Marital status<select name="maritalStatus" defaultValue={member.marital_status} className={input}>{MARITAL_STATUSES.map((v) => <option key={v}>{v}</option>)}</select></label>
        <label>New photo (optional)<input name="photo" type="file" accept="image/*" className={input} /></label>
        <label>New password (leave empty to keep)<input name="password" minLength={6} maxLength={100} autoComplete="off" className={input} /></label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button disabled={pending} className="rounded-xl bg-brand-green px-6 py-2.5 text-white disabled:opacity-60">{pending ? "Please wait…" : "Save changes"}</button>
          {state.message && <p role="status" className={state.ok ? "text-emerald-700" : "text-rose-600"}>{state.message}</p>}
        </div>
      </form>
    </div>
  );
}
