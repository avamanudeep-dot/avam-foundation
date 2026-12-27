import type { Metadata } from "next";
import Link from "next/link";
import { registerSsc } from "@/app/merit-actions";
import ActionForm from "@/components/ActionForm";
import { card } from "@/components/MemberDetails";
import SscCounter from "@/components/SscCounter";
import { SSC_LIMIT } from "@/lib/merit";
import { sscCount } from "@/lib/server/merit";

export const metadata: Metadata = { title: "SSC Excellence Awards 2027 — AVAM Foundation" };
export const dynamic = "force-dynamic";
const input = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-normal";

export default async function SscPage() {
  const count = (await sscCount()) ?? 0;
  return (
    <section className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#093c2c] sm:text-3xl">SSC Excellence Awards 2027</h1>
        <p className="mt-1 text-sm text-slate-600"><b>Applying is mandatory:</b> only registered students are eligible for the award. The student must appear for the 2027 SSC board exams and score <b className="text-brand-green">at least 590 out of 600</b>. The marksheet is uploaded after results.</p>
      </div>
      <SscCounter count={count} />
      {count >= SSC_LIMIT ? <p className={card}>Registrations are closed. Already registered? <Link href="/merit/track" className="font-bold text-brand-green underline">Track your application</Link>.</p> : (
        <ActionForm action={registerSsc} submit="Register Student" className={`${card} grid gap-3 sm:grid-cols-2`} buttonClass="rounded-xl bg-brand-green px-5 py-3 text-sm font-bold text-white sm:col-span-2">
          <label className="block text-sm font-semibold text-slate-700">Student&apos;s full name<input name="name" required className={input} /></label>
          <label className="block text-sm font-semibold text-slate-700">Date of birth<input name="dob" type="date" required min="2005-01-01" max="2015-12-31" className={input} /></label>
          <label className="block text-sm font-semibold text-slate-700">Parent / Guardian mobile 1<input name="mobile" type="tel" pattern="[6-9][0-9]{9}" required className={input} /></label>
          <label className="block text-sm font-semibold text-slate-700">Parent / Guardian mobile 2<input name="mobile2" type="tel" pattern="[6-9][0-9]{9}" required className={input} /></label>
          <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">Complete residential address<textarea name="address" required rows={2} maxLength={400} className={input} /></label>
          <label className="block text-sm font-semibold text-slate-700">PIN code<input name="pin" inputMode="numeric" pattern="[1-9][0-9]{5}" required className={input} /></label>
          <label className="block text-sm font-semibold text-slate-700">State<input name="state" required defaultValue="Andhra Pradesh" className={input} /></label>
          <label className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-2"><input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0 accent-[#14572c]" />I am the parent or guardian. I consent to AVAM Foundation keeping these details and contacting me for this award.</label>
        </ActionForm>
      )}
    </section>
  );
}
