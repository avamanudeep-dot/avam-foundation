"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { sendMembershipFee } from "@/app/membership-actions";
import { shrink } from "@/lib/shrink";

export default function FeeProofForm() {
  const [state, run, pending] = useActionState(sendMembershipFee, { message: "" });
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const file = data.get("screenshot");
    if (file instanceof File && file.size > 0) {
      // if the browser cannot read the file, send it as it is and let the server explain
      try { data.set("screenshot", await shrink(file)); } catch {}
    }
    startTransition(() => run(data));
  }
  return (
    <form method="post" onSubmit={onSubmit} className="mt-4 space-y-3 text-left">
      <label className="block text-sm font-bold">UTR / Transaction Reference Number *<input name="utr" required minLength={10} maxLength={30} autoComplete="off" className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal uppercase" /></label>
      <label className="block text-sm font-bold">Payment screenshot *<input type="file" name="screenshot" required accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-xs font-normal" /></label>
      <button disabled={pending} className="w-full rounded-xl bg-[#0a6b3a] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{pending ? "Please wait…" : "Submit Payment for Verification"}</button>
      {state.message && <p role="status" className={`rounded-xl px-4 py-2 text-sm ${state.ok ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>{state.message}</p>}
    </form>
  );
}
