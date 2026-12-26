"use client";

import { saveMissingDetails } from "@/app/actions";
import { useServerForm } from "@/components/useServerForm";

const input = "rounded-xl border border-slate-300 bg-white px-3 py-2";

// For members who joined before the sign up form asked for these.
export default function MissingDetailsForm({ surname, dob }: { surname: boolean; dob: boolean }) {
  const { state, pending, onSubmit } = useServerForm(saveMissingDetails);
  return (
    <form method="post" onSubmit={onSubmit} className="flex flex-wrap items-center gap-3 text-sm">
      <span className="w-full font-semibold text-[#093c2c]">Please complete your details</span>
      {surname && <input name="surname" required maxLength={60} autoComplete="family-name" aria-label="Surname" placeholder="Surname" className={input} />}
      {dob && <label className="flex items-center gap-2 text-slate-600">Date of Birth <input type="date" name="dob" required min="1900-01-01" className={input} /></label>}
      <button disabled={pending} className="rounded-xl bg-brand-green px-4 py-2 font-semibold text-white disabled:opacity-60">Save</button>
      {state.message && <p role="status" className="text-slate-600">{state.message}</p>}
    </form>
  );
}
