import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { PrintButton } from "@/components/DonateBits";
import { formatDate } from "@/components/MemberDetails";
import { monthName } from "@/lib/month";
import { getSession } from "@/lib/server/auth";
import { getDonation } from "@/lib/server/donations";

export const metadata: Metadata = { title: "Donation Receipt — AVAM Foundation" };

export default async function ReceiptPage({ params }: { params: Promise<{ ref: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const d = await getDonation((await params).ref);
  if (!d || d.status !== "approved" || (session.role !== "admin" && d.member_id !== session.userId)) notFound();

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-8 text-center">
      <div className="rounded-2xl border-2 border-green-800 bg-white p-6">
        <Image src="/images/logo.png" alt="" width={72} height={72} className="mx-auto" />
        <h1 className="font-display text-2xl font-bold text-green-900">AVAM FOUNDATION</h1>
        <p className="text-sm font-semibold text-slate-600">Donation Receipt</p>
        <dl className="mt-4 text-left text-sm">
          {[["Receipt number", d.receipt_no], ["Membership ID", d.membership_id], ["Member name", `${d.name} ${d.surname}`], ["Club", d.club_name],
            ["Amount paid", `₹${d.amount.toLocaleString("en-IN")}`], ["Donation month", monthName(d.month)], ["Payment date", formatDate(d.submitted_at!)],
            ["Verified on", formatDate(d.decided_at!)], ["UTR number", d.utr], ["Reference ID", d.ref]].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 border-b border-slate-100 py-2"><dt className="text-slate-500">{label}</dt><dd className="break-all text-right font-semibold">{value}</dd></div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-slate-500">Thank you for your contribution.</p>
      </div>
      <div className="mt-4"><PrintButton /></div>
    </section>
  );
}
