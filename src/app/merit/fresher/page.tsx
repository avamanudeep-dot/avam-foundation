import type { Metadata } from "next";
import { applyFresher } from "@/app/merit-actions";
import ActionForm from "@/components/ActionForm";
import { card } from "@/components/MemberDetails";
import RedactUpload from "@/components/RedactUpload";
import { LABELS } from "@/lib/merit";

export const metadata: Metadata = { title: "Fresher Achievement — AVAM Foundation" };
const input = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-normal";
const FIELDS: [string, string][] = [["name", "text"], ["dob", "date"], ["mobile", "tel"], ["email", "email"], ["qualification", "text"], ["company", "text"], ["designation", "text"], ["joiningDate", "date"], ["salary", "number"], ["pin", "text"], ["state", "text"]];

export default function FresherPage() {
  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-8">
      <h1 className="font-display text-2xl font-bold text-[#093c2c] sm:text-3xl"><span className="font-sans">₹</span>1 Lakh+ Fresher Achievement</h1>
      <p className="mb-4 mt-1 text-sm text-slate-600">For your first professional job with a monthly salary of ₹1,00,000 or above. Your details are seen only by the AVAM Foundation team.</p>
      <ActionForm action={applyFresher} submit="Apply for Recognition" className={`${card} grid gap-3 sm:grid-cols-2`} buttonClass="rounded-xl bg-brand-green px-5 py-3 text-sm font-bold text-white sm:col-span-2">
        {FIELDS.map(([name, type]) => (
          <label key={name} className="block text-sm font-semibold text-slate-700">{name === "mobile" ? "Mobile number" : LABELS[name]}
            <input name={name} type={type} required min={name === "salary" ? 100000 : undefined} pattern={name === "mobile" ? "[6-9][0-9]{9}" : name === "pin" ? "[1-9][0-9]{5}" : undefined} className={input} />
          </label>
        ))}
        <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">Residential address<textarea name="address" required rows={2} maxLength={400} className={input} /></label>
        <div className="sm:col-span-2"><RedactUpload name="payslip" label="Payslip" /></div>
        <label className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-2"><input type="checkbox" name="firstJob" required className="mt-1 h-4 w-4 shrink-0 accent-[#14572c]" />I declare that I am a fresher, this is my first professional job, and the information given is true.</label>
      </ActionForm>
    </section>
  );
}
