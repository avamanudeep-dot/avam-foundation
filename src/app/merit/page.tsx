import type { Metadata } from "next";
import Link from "next/link";
import { Award, GraduationCap } from "lucide-react";
import { card } from "@/components/MemberDetails";
import PageBanner from "@/components/PageBanner";
import SscCounter from "@/components/SscCounter";
import { sscCount } from "@/lib/server/merit";

export const metadata: Metadata = { title: "Merit & Recognition — AVAM Foundation", description: "AVAM Foundation Merit and Recognition awards for students." };
export const dynamic = "force-dynamic";
const primary = "rounded-xl bg-brand-green px-5 py-2.5 text-sm font-bold text-white";
const secondary = "rounded-xl border border-brand-green bg-white px-5 py-2.5 text-sm font-bold text-brand-green";

export default async function MeritPage() {
  const count = await sscCount();
  return (
    <>
      <PageBanner title="Merit & Recognition" subtitle="Celebrating people who inspire us." />
      <section className="mx-auto grid w-full max-w-5xl items-start gap-5 px-4 py-8 md:grid-cols-2">
        <article className={card}>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-[#b8901f]"><Award size={24} /></span>
          <h2 className="mt-3 font-display text-xl font-bold text-[#093c2c]"><span className="font-sans">₹</span>1 Lakh+ Fresher Achievement</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600"><li>You are a fresher, in your first professional job.</li><li>Monthly salary of ₹1,00,000 or above, in any field.</li><li>A valid payslip is needed for verification.</li></ul>
          <Link href="/merit/fresher" className={`${primary} mt-4 inline-block`}>Apply for Recognition</Link>
        </article>
        <article className={card}>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-brand-green"><GraduationCap size={24} /></span>
          <h2 className="mt-3 font-display text-xl font-bold text-[#093c2c]">SSC Excellence Awards 2027</h2>
          <p className="mt-2 text-sm text-slate-600">For students appearing for the 2027 SSC board examinations. Applying before the results is mandatory.</p>
          <p className="my-3 text-center"><span className="font-display text-4xl font-bold lining-nums text-brand-green">590</span><span className="text-lg font-bold text-slate-500"> / 600</span><span className="block text-xs font-semibold text-slate-500">minimum marks</span></p>
          {count !== null && <SscCounter count={count} />}
          <div className="mt-4 flex flex-wrap gap-2"><Link href="/merit/ssc" className={primary}>Register Student</Link><Link href="/merit/marksheet" className={secondary}>Upload Marksheet</Link></div>
        </article>
        <p className="text-center md:col-span-2"><Link href="/merit/track" className="text-sm font-bold text-brand-green underline">Track an application</Link></p>
      </section>
    </>
  );
}
