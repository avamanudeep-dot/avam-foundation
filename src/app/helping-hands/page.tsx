import type { Metadata } from "next";
import Link from "next/link";
import CaseCard from "@/components/CaseCard";
import PageBanner from "@/components/PageBanner";
import { publicCases } from "@/lib/server/help";

export const metadata: Metadata = { title: "Helping Hands — AVAM Foundation", description: "AVAM Helping Hands: request support, or help a family in need." };
export const dynamic = "force-dynamic";

export default async function HelpingHands() {
  const cases = await publicCases();
  return (
    <>
      <PageBanner title="AVAM Helping Hands" subtitle="Support for Families & Children — a helping hand, when it matters most." />
      <section className="mx-auto w-full max-w-6xl px-4 py-8">
        <div className="flex flex-wrap gap-3">
          <Link href="/helping-hands/apply" className="rounded-xl bg-brand-green px-5 py-2.5 text-sm font-bold text-white">Request Support →</Link>
          <Link href="/helping-hands/track" className="rounded-xl border border-brand-green bg-white px-5 py-2.5 text-sm font-bold text-brand-green">Track Your Request</Link>
        </div>
        <h2 className="mt-8 font-display text-2xl font-bold text-[#093c2c] sm:text-3xl">Together, We Can Change Lives</h2>
        <p className="mt-1 text-sm text-slate-600">Support verified families and help bring hope to those who need it most.</p>
        {cases.length === 0 ? <p className="mt-5 rounded-2xl border border-emerald-100 bg-white p-6 text-sm text-slate-500">No families are listed for donations right now. Please check again soon.</p>
          : <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cases.map((c) => <CaseCard key={c.ref} item={c} />)}</div>}
      </section>
    </>
  );
}
