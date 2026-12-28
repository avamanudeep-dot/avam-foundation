"use client";

import { CheckCircle2, Search, User } from "lucide-react";
import { useState, type ReactNode } from "react";
import { enroll } from "@/app/donation-actions";
import ActionForm from "@/components/ActionForm";

const digits = (id: string) => /^\s*AVAM[\s-]*0*(\d+)\s*$/i.exec(id)?.[1];

// Only the logged in member's own details are ever sent to this page.
export default function EnrollForm({ club, amount, membershipId, details, full }: { club: string; amount: number; membershipId: string; details: ReactNode; full: boolean }) {
  const [typed, setTyped] = useState(membershipId);
  const [found, setFound] = useState<boolean>(true);
  const [agreed, setAgreed] = useState(false);
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="mid" className="text-sm font-bold text-slate-800">Membership ID <span className="text-rose-600">*</span></label>
        <div className="mt-1 flex flex-col gap-3 sm:flex-row">
          <div className="flex flex-1 items-center gap-3 rounded-xl border border-slate-300 px-4">
            <User size={20} className="text-slate-500" />
            <input id="mid" value={typed} onChange={(e) => { setTyped(e.target.value); setFound(false); }} className="min-w-0 flex-1 bg-transparent py-3 font-semibold uppercase outline-none" />
          </div>
          <button type="button" onClick={() => setFound(digits(typed) === digits(membershipId))} className="flex items-center justify-center gap-2 rounded-xl bg-green-900 px-6 py-3 text-sm font-bold text-white"><Search size={18} /> Fetch Details</button>
        </div>
      </div>
      {found ? (
        <>
          <p role="status" className="flex items-center gap-3 rounded-xl bg-green-100 px-4 py-3 text-sm text-green-900"><CheckCircle2 size={22} /> Member details fetched successfully!</p>
          {details}
        </>
      ) : digits(typed) !== digits(membershipId) && <p role="status" className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">Membership ID not found.</p>}
      <ActionForm action={enroll} submit={`Proceed to Donate ₹${amount.toLocaleString("en-IN")} →`} disabled={!found || !agreed || full} buttonClass="w-full rounded-xl bg-green-900 px-5 py-3 text-base font-bold text-white sm:mx-auto sm:block sm:w-2/3">
        <input type="hidden" name="club" value={club} />
        <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm text-slate-800">
          <input type="checkbox" name="agree" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#14572c]" />
          <span>By joining an AVAM Club, you agree to make your monthly club donation regularly on or before the 12th of every month.
            <details className="mt-1">
              <summary className="cursor-pointer font-semibold text-green-800 underline">Terms &amp; Conditions</summary>
              <span className="mt-1 block text-xs text-slate-600">The monthly donation is paid by you through UPI; nothing is debited automatically. Membership of the club starts after your first payment is verified. Club funds are used for social service activities and are not a personal cash prize. Member selection follows the foundation&apos;s eligibility rules.</span>
            </details>
          </span>
        </label>
      </ActionForm>
    </div>
  );
}
