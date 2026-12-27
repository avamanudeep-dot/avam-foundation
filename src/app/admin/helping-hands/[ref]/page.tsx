import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { updateCase, verifyHelpDonation } from "@/app/help-actions";
import ActionForm from "@/components/ActionForm";
import CaseDetails from "@/components/CaseDetails";
import LetterDownload from "@/components/LetterDownload";
import { card, formatDate } from "@/components/MemberDetails";
import { STATUSES, rupees } from "@/lib/help";
import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getRequest } from "@/lib/server/help";
import { getMember } from "@/lib/server/members";

export const metadata: Metadata = { title: "Case — AVAM Foundation" };
const input = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm";

export default async function CasePage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  if ((await getSession())?.role !== "admin") redirect(`/login?next=/admin/helping-hands/${encodeURIComponent(ref)}`);
  const r = await getRequest(ref);
  if (!r) notFound();
  const sql = await db();
  const [log, donations, volunteer] = await Promise.all([
    sql<{ id: number; actor: string; action: string; at: string }[]>`SELECT id, actor, action, at FROM help_log WHERE request_id = ${r.id} ORDER BY id DESC`,
    sql`SELECT ref, name, mobile, amount, utr, status, receipt_no, reject_reason, created_at FROM help_donations WHERE request_id = ${r.id} ORDER BY id DESC`,
    r.volunteer_id ? getMember(r.volunteer_id) : undefined,
  ]);
  const form = (title: string, what: string, button: string, children: ReactNode) => (
    <ActionForm action={updateCase} submit={button} className={`${card} space-y-3`}>
      <h2 className="font-bold text-[#093c2c]">{title}</h2>
      <input type="hidden" name="ref" value={r.ref} /><input type="hidden" name="what" value={what} />
      {children}
    </ActionForm>
  );

  return (
    <section className="mx-auto w-full max-w-4xl space-y-4 px-4 py-8">
      <Link href="/admin/helping-hands" className="text-sm font-semibold text-brand-green">← Helping Hands</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-display text-2xl font-bold lining-nums text-[#073c2c]">{r.ref}</h1><p className="text-sm text-slate-600">{STATUSES[r.status]} · Raised {rupees(r.raised)} of {rupees(r.amount_needed)}</p></div>
        <LetterDownload requestId={r.ref} date={formatDate(r.created_at)} mobile={r.mobile} category={r.category} amount={r.amount_needed} details={r.details} signature={r.signature} />
      </div>
      <CaseDetails r={r} />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {form("Update status", "status", "Update status", <>
          <select name="status" aria-label="Status" defaultValue={r.status} className={input}>{Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{k === "more_info" ? "Request additional documents" : k === "rejected" ? "Reject application" : v}</option>)}</select>
          <textarea name="note" placeholder="Message to the applicant (needed to reject or ask for documents)" className={input} />
        </>)}
        {form("Volunteer and home enquiry", "volunteer", "Save", <>
          <label className="block text-sm">Volunteer&apos;s Membership ID<input name="membershipId" defaultValue={volunteer?.membership_id} placeholder="AVAM02" className={input} /></label>
          <label className="block text-sm">Home enquiry date<input type="date" name="enquiry_date" defaultValue={r.enquiry_date} className={input} /></label>
        </>)}
        {form("Internal note", "note", "Add note", <textarea name="note" required placeholder="Verification notes (never shown to the applicant)" className={input} />)}
        {form("Assigned donor", "donor", "Save donor", <input name="note" defaultValue={r.assigned_donor} aria-label="Donor name and contact" placeholder="Donor name and contact" className={input} />)}
        {form("Record assistance delivered", "delivered", "Mark delivered", <>
          <input name="amount" type="number" min={1} required aria-label="Amount given" placeholder="Amount given (₹)" className={input} />
          <textarea name="note" required placeholder="What was delivered, and to whom" className={input} />
        </>)}
        {form("Public donor listing", "publish", "Save listing", <>
          <textarea name="summary" rows={4} maxLength={600} defaultValue={r.public_summary} aria-label="Public description" placeholder="Short description WITHOUT names, phone, address or children's details" className={input} />
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="publish" defaultChecked={r.published} className="mt-1" /> Publish on the website {!r.details.publicConsent && <b className="text-rose-700">(applicant did not consent)</b>}</label>
        </>)}
      </div>
      <div className={card}>
        <h2 className="mb-2 font-bold text-[#093c2c]">Donations</h2>
        {donations.length === 0 && <p className="text-sm text-slate-500">No donations yet.</p>}
        {donations.map((d) => (
          <div key={d.ref} className="border-t border-emerald-50 py-3 text-sm">
            <p><b>{d.name}</b> · {d.mobile} · {rupees(d.amount)} · UTR <b>{d.utr}</b> · {formatDate(d.created_at)}</p>
            <p className="text-slate-600">{d.status === "pending" ? "Pending verification" : d.status === "approved" ? `Confirmed · ${d.receipt_no}` : `Rejected · ${d.reject_reason}`}</p>
            {d.status === "pending" && (
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <ActionForm action={verifyHelpDonation} submit="Confirm payment" className="space-y-2">
                  <input type="hidden" name="ref" value={d.ref} /><input type="hidden" name="decision" value="approve" />
                  <label className="block">Amount seen in the bank (₹)<input name="amount" type="number" min={1} required defaultValue={d.amount} className={input} /></label>
                  <label className="flex items-start gap-2"><input type="checkbox" name="checked" required className="mt-1" /> I saw this money with this UTR in the bank account.</label>
                </ActionForm>
                <ActionForm action={verifyHelpDonation} submit="Reject payment" buttonClass="rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white" className="space-y-2">
                  <input type="hidden" name="ref" value={d.ref} /><input type="hidden" name="decision" value="reject" />
                  <input name="reason" required placeholder="Reason" className={input} />
                </ActionForm>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className={card}>
        <h2 className="mb-2 font-bold text-[#093c2c]">Audit history</h2>
        {log.map((l) => <p key={l.id} className="border-t border-emerald-50 py-1.5 text-xs"><span className="text-slate-400">{new Date(l.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</span> · <b>{l.actor}</b> · {l.action}</p>)}
      </div>
    </section>
  );
}
