import type { Metadata } from "next";
import Link from "next/link";
import HelpForm from "@/components/HelpForm";
import { getSession } from "@/lib/server/auth";
import { getMember } from "@/lib/server/members";

export const metadata: Metadata = { title: "Request Support — AVAM Foundation" };

export default async function ApplyPage() {
  const session = await getSession();
  const m = session?.role === "member" ? await getMember(session.userId) : undefined;
  const age = m?.dob ? String(Math.floor((new Date().getTime() - Date.parse(m.dob)) / 31_557_600_000)) : "";
  const prefill = m ? { firstName: m.name, surname: m.surname, gothram: m.gothram, age, mobile: m.mobile, email: m.email, mandal: m.mandal, district: m.district,
    address: [m.house_no, m.village, m.landmark].filter(Boolean).join(", "), membershipId: m.membership_id } : null;
  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-8">
      <h1 className="font-display text-2xl font-bold text-[#093c2c] sm:text-3xl">AVAM Helping Hands — Support Request</h1>
      <p className="mb-4 mt-1 text-sm text-slate-600">Your details are seen only by AVAM Foundation and its assigned volunteer.
        {!session && <> Already a member? <Link href="/login?next=/helping-hands/apply" className="font-bold text-brand-green underline">Log in to fill your details</Link>.</>}</p>
      <HelpForm prefill={prefill} />
    </section>
  );
}
