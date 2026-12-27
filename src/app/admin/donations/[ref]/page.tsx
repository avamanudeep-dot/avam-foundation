/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { verifyPayment } from "@/app/donation-actions";
import ActionForm from "@/components/ActionForm";
import { card } from "@/components/MemberDetails";
import { monthName } from "@/lib/month";
import { getSession } from "@/lib/server/auth";
import { getDonation, statusLabel } from "@/lib/server/donations";

export const metadata: Metadata = { title: "Verify Payment — AVAM Foundation" };

// Opening this page changes nothing: the admin must log in and press a button.
export default async function VerifyPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ action?: string }> }) {
  const { ref } = await params;
  if ((await getSession())?.role !== "admin") redirect(`/login?next=/admin/donations/${encodeURIComponent(ref)}`);
  const d = await getDonation(ref);
  if (!d) notFound();
  const action = (await searchParams).action;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8">
      <Link href="/admin/donations" className="text-sm font-semibold text-brand-green">← Club Donations</Link>
      <div className={card}>
        <h1 className="text-2xl font-extrabold text-[#06331f]">{d.membership_id} · {d.club_name}</h1>
        <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
          {[["Member", `${d.name} ${d.surname}`], ["Mobile", d.mobile], ["Email", d.email], ["Amount", `₹${d.amount}`], ["Month", monthName(d.month)], ["UTR", d.utr ?? "—"],
            ["Submitted", d.submitted_at ? new Date(d.submitted_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "—"], ["Reference", d.ref], ["Status", statusLabel(d)],
            ["Receipt", d.receipt_no ?? "—"], ["Reject reason", d.reject_reason ?? "—"]].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b border-slate-100 py-2 text-sm"><dt className="text-slate-500">{label}</dt><dd className="break-all text-right font-semibold">{value}</dd></div>
          ))}
        </dl>
        {d.has_screenshot ? <a href={`/api/donation/${d.ref}/screenshot`} target="_blank"><img src={`/api/donation/${d.ref}/screenshot`} alt="Payment screenshot" className="mt-4 max-h-96 rounded-xl border" /></a> : <p className="mt-3 text-sm text-slate-500">No screenshot uploaded.</p>}
      </div>
      {d.status === "pending" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <ActionForm action={verifyPayment} submit="Approve Payment" className={`${card} space-y-3 ${action === "approve" ? "ring-2 ring-green-700" : ""}`}>
            <input type="hidden" name="ref" value={d.ref} /><input type="hidden" name="decision" value="approve" />
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="checked" required className="mt-1" /> I checked the bank account and ₹{d.amount} with UTR {d.utr} was received.</label>
          </ActionForm>
          <ActionForm action={verifyPayment} submit="Reject Payment" buttonClass="rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white" className={`${card} space-y-3 ${action === "reject" ? "ring-2 ring-rose-600" : ""}`}>
            <input type="hidden" name="ref" value={d.ref} /><input type="hidden" name="decision" value="reject" />
            <textarea name="reason" required placeholder="Reason for rejecting" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </ActionForm>
        </div>
      )}
    </section>
  );
}
