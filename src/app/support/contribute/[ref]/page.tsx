/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import { sendContribution } from "@/app/special-actions";
import ActionForm from "@/components/ActionForm";
import { CopyButton, PrintButton, StatusCheck } from "@/components/DonateBits";
import { card, formatDate } from "@/components/MemberDetails";
import { db } from "@/lib/server/db";
import { getSettings, paymentsReady } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Pay — AVAM Foundation" };

export default async function PayContribution({ params }: { params: Promise<{ ref: string }> }) {
  const sql = await db();
  const [d] = await sql`SELECT ref, name, occasion, amount, status, utr, reject_reason, decided_at FROM special_donations WHERE ref = ${(await params).ref}`;
  if (!d) notFound();
  const settings = await getSettings();

  return (
    <section className="mx-auto w-full max-w-lg space-y-4 px-4 py-8 text-center">
      <p className="text-sm text-slate-600">{d.name} · {d.occasion} · Reference <b className="break-all">{d.ref}</b></p>
      {d.status === "approved" ? (
        <div className={card}>
          <CheckCircle2 size={72} className="mx-auto text-green-600" />
          <h1 className="mt-2 text-2xl font-extrabold text-green-800">Thank you!</h1>
          <p className="text-sm text-slate-600">Your ₹{d.amount} is verified. Once 10–15 donors contribute, AVAM Foundation will conduct a collective charitable activity in honour of all participating donors.</p>
          <dl className="mt-4 text-left text-sm">{[["Donor", d.name], ["Occasion", d.occasion], ["Amount", `₹${d.amount}`], ["UTR number", d.utr], ["Reference ID", d.ref], ["Verified on", d.decided_at ? formatDate(d.decided_at) : "—"]].map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-b border-slate-100 py-2"><dt className="text-slate-500">{label}</dt><dd className="break-all text-right font-semibold">{value}</dd></div>)}</dl>
          <div className="mt-3"><PrintButton /></div>
        </div>
      ) : d.status === "pending" ? (
        <div className={card}>
          <Clock size={60} className="mx-auto text-amber-500" />
          <h1 className="mt-2 text-xl font-extrabold text-[#06331f]">Payment Submitted</h1>
          <p className="mb-3 text-sm text-slate-600">UTR {d.utr} is waiting for verification by AVAM Foundation. Save this page to check later.</p>
          <StatusCheck />
        </div>
      ) : !paymentsReady(settings) ? (
        <div className={card}>Online donations are not open yet.</div>
      ) : (
        <div className={card}>
          {d.status === "rejected" && <p className="mb-3 rounded-xl bg-rose-100 px-4 py-3 text-sm text-rose-900">Your last submission was rejected: {d.reject_reason}</p>}
          <img src={`data:${settings.qr_type};base64,${settings.qr}`} alt="AVAM Foundation official payment QR code" className="mx-auto w-64 max-w-full rounded-xl border border-slate-200" />
          <p className="mt-2 font-bold">{settings.account_name}</p>
          <p className="flex items-center justify-center gap-2 text-sm"><span className="break-all font-semibold">{settings.upi_id}</span><CopyButton text={settings.upi_id} /></p>
          <p className="mt-2 text-3xl font-extrabold text-green-900">₹{d.amount}</p>
          <p className="text-xs text-slate-500">Scan with any UPI app, pay exactly this amount, then enter the UTR number.</p>
          <ActionForm action={sendContribution} submit="Submit Payment for Verification" className="mt-4 space-y-3 text-left" buttonClass="w-full rounded-xl bg-[#0a6b3a] px-5 py-3 text-sm font-bold text-white">
            <input type="hidden" name="ref" value={d.ref} />
            <label className="block text-sm font-bold">UTR / Transaction Reference Number *<input name="utr" required minLength={10} maxLength={30} autoComplete="off" className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal uppercase" /></label>
          </ActionForm>
        </div>
      )}
      <Link href="/support" className="inline-block text-sm font-semibold text-brand-green underline">Back to Support</Link>
    </section>
  );
}
