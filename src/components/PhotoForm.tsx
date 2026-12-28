"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { updatePhoto } from "@/app/actions";
import { shrink } from "@/lib/shrink";

export default function PhotoForm({ label = "Change profile photo" }: { label?: string }) {
  const [state, run, pending] = useActionState(updatePhoto, { message: "" });
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const file = data.get("photo");
    if (file instanceof File && file.size > 0) {
      // if the browser cannot read the file, send it as it is and let the server explain
      try { data.set("photo", await shrink(file)); } catch {}
    }
    startTransition(() => run(data));
  }
  return (
    <form method="post" onSubmit={onSubmit} className="mt-4 flex flex-wrap items-center gap-3 text-sm">
      <span className="font-semibold text-[#093c2c]">{label}</span>
      <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required className="text-xs" />
      <button disabled={pending} className="rounded-xl bg-brand-green px-4 py-2 font-semibold text-white disabled:opacity-60">Save photo</button>
      {state.message && <p role="status" className="text-slate-600">{state.message}</p>}
    </form>
  );
}
