import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { rupees } from "@/lib/help";
import type { PublicCase } from "@/lib/server/help";

export default function CaseCard({ item, button = true }: { item: PublicCase; button?: boolean }) {
  const percent = Math.min(100, Math.round((item.raised / item.amount_needed) * 100));
  const left = Math.max(0, item.amount_needed - item.raised);
  return (
    <article className="flex flex-col rounded-2xl border border-emerald-100 bg-white p-5 shadow-[0_5px_14px_rgba(34,68,47,.08)]">
      <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700"><ShieldCheck size={15} /> Verified by AVAM Foundation</p>
      <h3 className="mt-2 font-display text-lg font-bold text-[#093c2c]">{item.category}</h3>
      <p className="text-xs text-slate-400">{item.ref}</p>
      <p className="mt-2 flex-1 whitespace-pre-line text-sm leading-relaxed text-slate-600">{item.public_summary}</p>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-emerald-50" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Funding progress"><div className="h-full rounded-full bg-brand-green" style={{ width: `${percent}%` }} /></div>
      <dl className="mt-2 grid grid-cols-3 text-center text-xs">
        {[["Required", item.amount_needed], ["Raised", item.raised], ["Remaining", left]].map(([label, value]) => <div key={label}><dt className="text-slate-400">{label}</dt><dd className="text-sm font-bold text-slate-800">{rupees(Number(value))}</dd></div>)}
      </dl>
      {button && (left > 0
        ? <Link href={`/helping-hands/cases/${item.ref}`} className="mt-4 rounded-xl bg-brand-green px-4 py-2.5 text-center text-sm font-bold text-white">Support This Family</Link>
        : <p className="mt-4 rounded-xl bg-emerald-100 px-4 py-2.5 text-center text-sm font-bold text-emerald-900">Fully funded</p>)}
    </article>
  );
}
