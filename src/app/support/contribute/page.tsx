import type { Metadata } from "next";
import Link from "next/link";
import { startContribution } from "@/app/special-actions";
import ActionForm from "@/components/ActionForm";
import { card } from "@/components/MemberDetails";
import { OCCASIONS, SPECIAL_AMOUNT } from "@/lib/special";

export const metadata: Metadata = { title: "Special Day Donation — AVAM Foundation" };
const input = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-normal";

export default function ContributePage() {
  return (
    <section className="mx-auto w-full max-w-lg px-4 py-8">
      <Link href="/support" className="text-sm font-semibold text-brand-green">← Back to Support</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-[#073c2c]">Celebrate with ₹{SPECIAL_AMOUNT}</h1>
      <p className="mb-4 mt-1 font-display italic text-brand-green">Your celebration. Someone else&apos;s smile.</p>
      <ActionForm action={startContribution} submit={`Contribute ₹${SPECIAL_AMOUNT}`} className={`${card} space-y-3`} buttonClass="w-full rounded-xl bg-[#0a6b3a] px-5 py-3 text-sm font-bold text-white">
        <label className="block text-sm font-semibold">Your name<input name="name" required maxLength={100} autoComplete="name" className={input} /></label>
        <label className="block text-sm font-semibold">Occasion
          <select name="occasion" required defaultValue="" className={input}><option value="" disabled>Choose the occasion</option>{OCCASIONS.map((o) => <option key={o}>{o}</option>)}</select>
        </label>
        <label className="block text-sm font-semibold">Special occasion date<input type="date" name="occasion_date" required min="1900-01-01" max="2099-12-31" className={input} /></label>
        <label className="block text-sm font-semibold">Mobile number<input type="tel" name="mobile" required inputMode="numeric" pattern="[6-9][0-9]{9}" title="10 digit mobile number" autoComplete="tel-national" className={input} /></label>
      </ActionForm>
    </section>
  );
}
