"use client";

import { saveSurname } from "@/app/actions";
import { useServerForm } from "@/components/useServerForm";

// For members who joined before the sign up form asked for a surname.
export default function SurnameForm() {
  const { state, pending, onSubmit } = useServerForm(saveSurname);
  return (
    <form method="post" onSubmit={onSubmit} className="flex flex-wrap items-center gap-3 text-sm">
      <span className="font-semibold text-[#093c2c]">Add your surname to complete your card</span>
      <input name="surname" required maxLength={60} autoComplete="family-name" aria-label="Surname" placeholder="Surname" className="rounded-xl border border-slate-300 bg-white px-3 py-2" />
      <button disabled={pending} className="rounded-xl bg-brand-green px-4 py-2 font-semibold text-white disabled:opacity-60">Save</button>
      {state.message && <p role="status" className="text-slate-600">{state.message}</p>}
    </form>
  );
}
