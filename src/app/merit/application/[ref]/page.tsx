import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Check, CheckCircle2 } from "lucide-react";
import { uploadExtra, uploadMarksheet } from "@/app/merit-actions";
import ActionForm from "@/components/ActionForm";
import { card, formatDate } from "@/components/MemberDetails";
import MeritDetails from "@/components/MeritDetails";
import RedactUpload from "@/components/RedactUpload";
import { DELIVERY_FIELDS, KINDS, METHODS, STEPS, statusName } from "@/lib/merit";
import { db } from "@/lib/server/db";
import { accessToMerit, getApplication } from "@/lib/server/merit";
import { getSettings } from "@/lib/server/settings";

export const metadata: Metadata = { title: "My Application — AVAM Foundation" };
const input = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-normal";

export default async function ApplicationPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ new?: string }> }) {
  const a = await getApplication((await params).ref);
  const access = a && (await accessToMerit(a));
  if (!a || (access !== "applicant" && access !== "admin")) redirect("/merit/track");
  const sql = await db();
  const log = await sql<{ id: number; action: string; at: string }[]>`SELECT id, action, at FROM merit_log WHERE application_id = ${a.id} AND public ORDER BY id DESC`;
  const steps = STEPS[a.kind];
  const special = a.status === "more_docs" || a.status === "not_eligible";
  const marksheetOpen = (await getSettings()).ssc_marksheets === "on";
  const canUpload = access === "applicant" && a.kind === "ssc" && ["awaiting", "not_eligible"].includes(a.status);

  return (
    <section className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8">
      {(await searchParams).new && (
        <div className={`${card} text-center`}>
          <CheckCircle2 size={60} className="mx-auto text-green-600" />
          <h1 className="mt-2 text-2xl font-extrabold text-green-800">{a.kind === "ssc" ? "Registration Successful" : "Application Submitted"}</h1>
          <p className="text-sm text-slate-600">Keep this ID. You need it with your mobile number to track the application.</p>
          <p className="mt-2 font-display text-2xl font-bold lining-nums text-brand-green sm:text-3xl">{a.ref}</p>
        </div>
      )}
      <div className={card}>
        <h2 className="font-bold text-[#093c2c]">{a.details.name} · {KINDS[a.kind]}</h2>
        <p className="text-sm text-slate-500">{a.ref} · {formatDate(a.created_at)}</p>
        {special && <p className="mt-3 rounded-xl bg-amber-100 px-4 py-3 text-sm font-semibold text-amber-900">{log.find((l) => l.action.startsWith(statusName(a.kind, a.status)))?.action ?? statusName(a.kind, a.status)}</p>}
        <ol className="mt-4">
          {steps.map(([key, label], i) => {
            const done = i <= a.stage;
            return (
              <li key={key} className="relative flex gap-3 pb-5 last:pb-0">
                {i < steps.length - 1 && <span aria-hidden className={`absolute left-[13px] top-7 h-full w-0.5 ${i < a.stage ? "bg-brand-green" : "bg-slate-200"}`} />}
                <span className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${done ? "bg-brand-green text-white" : "border-2 border-slate-200 bg-white text-slate-400"}`}>{done ? <Check size={15} /> : i + 1}</span>
                <span className={`pt-1 text-sm ${i === a.stage && !special ? "font-bold text-[#093c2c]" : done ? "text-slate-700" : "text-slate-400"}`}>{label}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {a.method && (
        <div className={card}>
          <h2 className="font-bold text-[#093c2c]">{METHODS[a.method]}</h2>
          {DELIVERY_FIELDS[a.method].map(([key, label]) => a.delivery[key] && <p key={key} className="mt-1 text-sm"><span className="text-slate-500">{label}:</span> <b>{a.delivery[key]}</b></p>)}
        </div>
      )}

      {canUpload && (marksheetOpen ? (
        <ActionForm action={uploadMarksheet} submit="Submit Marksheet" className={`${card} grid gap-3 sm:grid-cols-2`} buttonClass="rounded-xl bg-brand-green px-5 py-3 text-sm font-bold text-white sm:col-span-2">
          <h2 className="font-bold text-[#093c2c] sm:col-span-2">Upload Marksheet — minimum 590 / 600</h2>
          <input type="hidden" name="ref" value={a.ref} />
          <label className="block text-sm font-semibold">School name<input name="school" required defaultValue={a.details.school} className={input} /></label>
          <label className="block text-sm font-semibold">SSC board name<input name="board" required defaultValue={a.details.board} className={input} /></label>
          <label className="block text-sm font-semibold">Hall ticket number<input name="hallTicket" required defaultValue={a.details.hallTicket} className={input} /></label>
          <label className="block text-sm font-semibold">Total marks out of 600<input name="marks" type="number" min={0} max={600} required className={input} /></label>
          <div className="sm:col-span-2"><RedactUpload name="marksheet" label="Official marksheet" /></div>
        </ActionForm>
      ) : <p className={card}>Marksheet upload opens after the 2027 SSC results are officially released.</p>)}

      {access === "applicant" && a.status === "more_docs" && (
        <ActionForm action={uploadExtra} submit="Upload document" className={`${card} space-y-3`}>
          <input type="hidden" name="ref" value={a.ref} />
          <RedactUpload name="document" label="Requested document" />
        </ActionForm>
      )}
      <MeritDetails a={a} />
    </section>
  );
}
