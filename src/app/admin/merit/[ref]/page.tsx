import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { updateMerit } from "@/app/merit-actions";
import ActionForm from "@/components/ActionForm";
import { card } from "@/components/MemberDetails";
import MeritDetails from "@/components/MeritDetails";
import { DELIVERY_FIELDS, KINDS, METHODS, OTHER_STATUSES, STEPS, statusName } from "@/lib/merit";
import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getApplication } from "@/lib/server/merit";
import { getMember } from "@/lib/server/members";

export const metadata: Metadata = { title: "Application — AVAM Foundation" };
const input = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm";

export default async function MeritCase({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  if ((await getSession())?.role !== "admin") redirect(`/login?next=/admin/merit/${encodeURIComponent(ref)}`);
  const a = await getApplication(ref);
  if (!a) notFound();
  const sql = await db();
  const log = await sql<{ id: number; actor: string; action: string; at: string }[]>`SELECT id, actor, action, at FROM merit_log WHERE application_id = ${a.id} ORDER BY id DESC`;
  const volunteer = a.volunteer_id ? await getMember(a.volunteer_id) : undefined;
  const form = (title: string, what: string, button: string, children: ReactNode) => (
    <ActionForm action={updateMerit} submit={button} className={`${card} space-y-3`}>
      <h2 className="font-bold text-[#093c2c]">{title}</h2>
      <input type="hidden" name="ref" value={a.ref} /><input type="hidden" name="what" value={what} />
      {children}
    </ActionForm>
  );

  return (
    <section className="mx-auto w-full max-w-4xl space-y-4 px-4 py-8">
      <Link href={`/admin/merit?tab=${a.kind}`} className="text-sm font-semibold text-brand-green">← {KINDS[a.kind]}</Link>
      <div><h1 className="font-display text-2xl font-bold lining-nums text-[#073c2c]">{a.ref}</h1><p className="text-sm text-slate-600">{statusName(a.kind, a.status)}</p></div>
      <MeritDetails a={a} />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {form("Verification", "status", "Update status", <>
          <select name="status" aria-label="Status" defaultValue={a.status} className={input}>{[...STEPS[a.kind], ...OTHER_STATUSES].map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="checked" className="mt-1" /> I checked the documents (needed to mark as verified)</label>
          <textarea name="note" placeholder="Message to the applicant (needed to ask for documents or reject)" className={input} />
        </>)}
        {form("Appreciation", "appreciation", "Save appreciation", <>
          <select name="method" aria-label="Method" defaultValue={a.method} className={input}><option value="" disabled>Choose the method</option>{Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          {(Object.keys(METHODS) as (keyof typeof METHODS)[]).map((m) => (
            <details key={m} open={a.method === m} className="rounded-xl border border-slate-200 p-2">
              <summary className="cursor-pointer text-sm font-semibold capitalize">{m} details</summary>
              {DELIVERY_FIELDS[m].map(([key, label, type]) => <label key={key} className="mt-2 block text-sm">{label}<input type={type} name={`${m}_${key}`} defaultValue={a.method === m ? a.delivery[key] : ""} className={input} /></label>)}
            </details>
          ))}
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="completed" defaultChecked={a.status === "completed"} className="mt-1" /> Appreciation completed</label>
        </>)}
        {form("Volunteer", "volunteer", "Save volunteer", <input name="membershipId" defaultValue={volunteer?.membership_id} aria-label="Volunteer membership ID" placeholder="Volunteer's Membership ID" className={input} />)}
        {form("Internal note", "note", "Add note", <textarea name="note" required placeholder="Never shown to the applicant" className={input} />)}
      </div>
      <div className={card}>
        <h2 className="mb-2 font-bold text-[#093c2c]">History</h2>
        {log.map((l) => <p key={l.id} className="border-t border-emerald-50 py-1.5 text-xs"><span className="text-slate-400">{new Date(l.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</span> · <b>{l.actor}</b> · {l.action}</p>)}
      </div>
    </section>
  );
}
