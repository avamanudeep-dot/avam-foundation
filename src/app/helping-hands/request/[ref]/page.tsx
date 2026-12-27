import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Check, CheckCircle2 } from "lucide-react";
import { addDocument } from "@/app/help-actions";
import ActionForm from "@/components/ActionForm";
import LetterDownload from "@/components/LetterDownload";
import { card, formatDate } from "@/components/MemberDetails";
import { STATUSES, STEPS, rupees } from "@/lib/help";
import { db } from "@/lib/server/db";
import { accessTo, getRequest } from "@/lib/server/help";

export const metadata: Metadata = { title: "My Request — AVAM Foundation" };

export default async function RequestPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ new?: string }> }) {
  const r = await getRequest((await params).ref);
  const access = r && (await accessTo(r));
  if (!r || (access !== "applicant" && access !== "admin")) redirect("/helping-hands/track");
  const sql = await db();
  const log = await sql<{ id: number; action: string; at: string }[]>`SELECT id, action, at FROM help_log WHERE request_id = ${r.id} AND public ORDER BY id DESC`;
  const special = r.status === "rejected" || r.status === "more_info";

  return (
    <section className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8">
      {(await searchParams).new && (
        <div className={`${card} text-center`}>
          <CheckCircle2 size={64} className="mx-auto text-green-600" />
          <h1 className="mt-2 text-2xl font-extrabold text-green-800">Request Submitted</h1>
          <p className="text-sm text-slate-600">Keep this Request ID. You need it with your mobile number to track your application.</p>
          <p className="mt-2 font-display text-3xl font-bold lining-nums text-brand-green">{r.ref}</p>
        </div>
      )}
      <div className={card}>
        <h2 className="font-bold text-[#093c2c]">{r.ref} · {r.category}</h2>
        <p className="text-sm text-slate-500">{rupees(r.amount_needed)} requested on {formatDate(r.created_at)}</p>
        {special && <p className={`mt-3 rounded-xl px-4 py-3 text-sm font-semibold ${r.status === "rejected" ? "bg-rose-100 text-rose-900" : "bg-amber-100 text-amber-900"}`}>{STATUSES[r.status]}{log[0] && ` — ${log.find((l) => l.action.startsWith(STATUSES[r.status]))?.action.split(": ").slice(1).join(": ")}`}</p>}
        <ol className="mt-4">
          {STEPS.map((step, i) => {
            const done = i <= r.stage;
            return (
              <li key={step} className="relative flex gap-3 pb-5 last:pb-0">
                {i < STEPS.length - 1 && <span aria-hidden className={`absolute left-[13px] top-7 h-full w-0.5 ${i < r.stage ? "bg-brand-green" : "bg-slate-200"}`} />}
                <span className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${done ? "bg-brand-green text-white" : "border-2 border-slate-200 bg-white text-slate-400"}`}>{done ? <Check size={15} /> : i + 1}</span>
                <span className={`pt-1 text-sm ${i === r.stage && !special ? "font-bold text-[#093c2c]" : done ? "text-slate-700" : "text-slate-400"}`}>{STATUSES[step]}</span>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-xs text-slate-500">Financial assistance is not guaranteed until the case is approved and funds are available.</p>
      </div>
      <div className={card}>
        <h2 className="mb-2 font-bold text-[#093c2c]">Updates</h2>
        {log.map((l) => <p key={l.id} className="border-t border-emerald-50 py-2 text-sm"><span className="text-xs text-slate-400">{formatDate(l.at)}</span><br />{l.action}</p>)}
      </div>
      {access === "applicant" && r.status !== "rejected" && r.status !== "delivered" && (
        <ActionForm action={addDocument} submit="Upload document" className={`${card} space-y-3`}>
          <h2 className="font-bold text-[#093c2c]">Add a document</h2>
          <input type="hidden" name="ref" value={r.ref} />
          <input type="file" name="documents" required accept="image/jpeg,image/png,image/webp,application/pdf" aria-label="Document" className="block w-full text-xs" />
          <p className="text-xs text-slate-500">JPG, PNG, WebP or PDF, up to 2 MB.</p>
        </ActionForm>
      )}
      <LetterDownload requestId={r.ref} date={formatDate(r.created_at)} mobile={r.mobile} category={r.category} amount={r.amount_needed} details={r.details} signature={r.signature} />
    </section>
  );
}
