"use client";

import { recordPurchase } from "@/app/actions";
import { useServerForm } from "@/components/useServerForm";
import { CLUBS } from "@/lib/clubs";

export default function PurchaseForm({ membershipId, owned }: { membershipId: string; owned: string[] }) {
  const { state, pending, onSubmit } = useServerForm(recordPurchase);
  return (
    <form method="post" onSubmit={(event) => { onSubmit(event); event.currentTarget.reset(); }} className="space-y-3">
      <input type="hidden" name="membershipId" value={membershipId} />
      <select name="club" aria-label="Club" required defaultValue="" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm">
        <option value="" disabled>Choose a club</option>
        {CLUBS.map((club) => (
          <option key={club.slug} value={club.slug} disabled={owned.includes(club.slug)}>
            {club.name} — ₹{club.amount.toLocaleString("en-IN")}/month{owned.includes(club.slug) ? " (already joined)" : ""}
          </option>
        ))}
      </select>
      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="verified" required className="mt-1 accent-[#1f6b3a]" />
        I have checked this member&apos;s details and received the payment.
      </label>
      <button disabled={pending} className="rounded-xl bg-brand-green px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">Complete club purchase</button>
      {state.message && <p role="status" className={`rounded-xl px-4 py-2 text-sm ${state.ok ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>{state.message}</p>}
    </form>
  );
}
