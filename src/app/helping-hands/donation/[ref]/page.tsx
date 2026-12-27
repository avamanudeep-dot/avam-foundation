import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { PrintButton, StatusCheck } from "@/components/DonateBits";
import { card, formatDate } from "@/components/MemberDetails";
import { rupees } from "@/lib/help";
import { db } from "@/lib/server/db";

export const metadata: Metadata = { title: "Donation Status — AVAM Foundation" };

// the long random reference in the address is what keeps this page private
export default async function HelpDonation({ params }: { params: Promise<{ ref: string }> }) {
  const sql = await db();
  const [d] = await sql`SELECT d.ref, d.name, d.amount, d.utr, d.status, d.reject_reason, d.receipt_no, d.created_at, r.ref AS case_ref
    FROM help_donations d JOIN help_requests r ON r.id = d.request_id WHERE d.ref = ${(await params).ref}`;
  if (!d) notFound();
  const approved = d.status === "approved";
  const rows = [["Donor", d.name], ["Request ID", d.case_ref], ["Amount", rupees(d.amount)], ["UTR number", d.utr], ["Date", formatDate(d.created_at)],
    ...(approved ? [["Acknowledgement number", d.receipt_no]] : [])];
  return (
    <section className="mx-auto w-full max-w-md px-4 py-8 text-center">
      <div className={card}>
        {approved ? <CheckCircle2 size={60} className="mx-auto text-green-600" /> : d.status === "rejected" ? <XCircle size={60} className="mx-auto text-rose-600" /> : <Clock size={60} className="mx-auto text-amber-500" />}
        <h1 className="mt-2 text-xl font-extrabold text-[#06331f]">{approved ? "AVAM Helping Hands — Donation Acknowledgement" : d.status === "rejected" ? "Payment rejected" : "Pending verification"}</h1>
        <p className="text-sm text-slate-600">{approved ? "Your payment is confirmed. Thank you for your kindness." : d.status === "rejected" ? d.reject_reason : "AVAM Foundation will check your payment. Save this page to see the result."}</p>
        <dl className="mt-4 text-left text-sm">{rows.map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-b border-slate-100 py-2"><dt className="text-slate-500">{label}</dt><dd className="break-all text-right font-semibold">{value}</dd></div>)}</dl>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-3 print:hidden">
        {approved ? <PrintButton /> : d.status === "pending" && <StatusCheck />}
        <Link href="/helping-hands" className="rounded-xl border border-brand-green px-5 py-2.5 text-sm font-bold text-brand-green">Back</Link>
      </div>
    </section>
  );
}
