"use client";

import { updatePhoto } from "@/app/actions";
import { useServerForm } from "@/components/useServerForm";

export default function PhotoForm() {
  const { state, pending, onSubmit } = useServerForm(updatePhoto);
  return (
    <form method="post" onSubmit={onSubmit} className="mt-4 flex flex-wrap items-center gap-3 text-sm">
      <span className="font-semibold text-[#093c2c]">Change profile photo</span>
      <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required className="text-xs" />
      <button disabled={pending} className="rounded-xl bg-brand-green px-4 py-2 font-semibold text-white disabled:opacity-60">Save photo</button>
      {state.message && <p role="status" className="text-slate-600">{state.message}</p>}
    </form>
  );
}
