/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import { sendPayment } from "@/app/donation-actions";
import ActionForm from "@/components/ActionForm";
import { ProgressSteps } from "@/components/ClubBits";
import { CopyButton, StatusCheck } from "@/components/DonateBits";
import { card, formatDate } from "@/components/MemberDetails";
import { monthName } from "@/lib/month";
import { getSession } from "@/lib/server/auth";
import { getDonation } from "@/lib/server/donations";
import { getSettings, paymentsReady } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Club Donation — AVAM Foundation" };

export default async function DonatePage({ params }: { params: Promise<{ ref: string }> }) {
  const session = await getSession();
  if (session?.role !== "member") redirect("/login");
  const d = await getDonation((await params).ref);
  // members see only their own payments
  if (!d || d.member_id !== session.userId) notFound();
  const settings = await getSettings();

  const facts: [string, React.ReactNode][] = [
    ["Donation reference ID", d.ref], ["Member name", `${d.name} ${d.surname}`], ["Membership ID", d.membership_id],
    ["Club name", d.club_name], ["Donation amount", `₹${d.amount.toLocaleString("en-IN")}`], ["Donation month", monthName(d.month)],
  ];
  if (d.status === "pending" || d.status === "approved") facts.push(["UTR number", d.utr], ["Submitted on", new Date(d.submitted_at!).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })]);
  if (d.status === "pending") facts.push(["Status", "Verification Pending"]);
  if (d.status === "approved") facts.push(["Payment date", formatDate(d.submitted_at!)], ["Receipt number", d.receipt_no], ["Membership status", "Active"]);
  const list = (columns: string) => (
    <dl className={`my-4 grid gap-x-8 text-left ${columns}`}>
      {facts.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3 border-b border-slate-100 py-2 text-sm"><dt className="text-slate-500">{label}</dt><dd className="break-all text-right font-semibold text-slate-900">{value}</dd></div>
      ))}
    </dl>
  );

  return (
    <section className="mx-auto w-full max-w-4xl space-y-5 px-4 py-8">
      <ProgressSteps current={d.status === "approved" ? 5 : d.status === "pending" ? 4 : 2} />
      {d.status === "approved" ? (
        <div className={`${card} text-center`}>
          <CheckCircle2 size={84} className="mx-auto animate-[pop_.6s_ease-out] text-green-600" />
          <h1 className="mt-2 text-2xl font-extrabold text-green-800">Payment Successful!</h1>
          <p className="text-sm text-slate-600">Thank you for contributing to AVAM Foundation. Your monthly club donation has been successfully verified.</p>
          {list("sm:grid-cols-2")}
          <div className="flex flex-wrap justify-center gap-3">
            <Link href={`/receipt/${d.ref}`} className="rounded-xl bg-green-900 px-5 py-2.5 text-sm font-bold text-white">Download Donation Receipt</Link>
            <Link href="/my-club" className="rounded-xl border border-green-800 px-5 py-2.5 text-sm font-bold text-green-900">Go to My Club Dashboard</Link>
          </div>
        </div>
      ) : d.status === "pending" ? (
        <div className={`${card} text-center`}>
          <Clock size={64} className="mx-auto text-amber-500" />
          <h1 className="mt-2 text-2xl font-extrabold text-[#06331f]">Payment Submitted Successfully</h1>
          <p className="text-sm text-slate-600">Your payment details have been submitted to the AVAM Foundation team. Your club donation will be confirmed after payment verification.</p>
          {list("sm:grid-cols-2")}
          <StatusCheck />
        </div>
      ) : !paymentsReady(settings) ? (
        <div className={card}><p className="text-sm text-slate-700">Online donations are not open yet. Please try again later.</p></div>
      ) : (
        <>
          <h1 className="text-2xl font-extrabold text-[#06331f]">Scan &amp; Pay</h1>
          {d.status === "rejected" && <p className="rounded-xl bg-rose-100 px-4 py-3 text-sm text-rose-900">Your last submission was rejected: {d.reject_reason}. Please check and submit again.</p>}
          {d.expired && <p className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">Your held place has expired. <Link href={`/clubs/${d.club_slug}`} className="font-bold underline">Join again</Link> before paying. If you already paid, submit the UTR below.</p>}
          <div className="grid items-start gap-5 md:grid-cols-2">
            <div className={`${card} text-center`}>
              <img src={`/api/qr?v=${settings.qr.length}`} alt="AVAM Foundation official payment QR code" className="mx-auto w-64 max-w-full rounded-xl border border-slate-200" />
              <p className="mt-3 font-bold text-[#06331f]">{settings.account_name}</p>
              <p className="mt-1 flex items-center justify-center gap-2 text-sm"><span className="break-all font-semibold">{settings.upi_id}</span><CopyButton text={settings.upi_id} /></p>
              <p className="mt-3 text-3xl font-extrabold text-green-900">₹{d.amount.toLocaleString("en-IN")}</p>
              {list("")}
            </div>
            <div className={card}>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
                <li>Scan the QR code using Google Pay, PhonePe, Paytm or any UPI application.</li>
                <li>Pay the exact donation amount.</li>
                <li>Copy the UTR or transaction reference number from the payment receipt.</li>
                <li>Enter the UTR number below.</li>
                <li>Submit your payment for verification.</li>
              </ol>
              <ActionForm action={sendPayment} submit="Submit Payment for Verification" className="mt-4 space-y-3" buttonClass="w-full rounded-xl bg-green-900 px-5 py-3 text-sm font-bold text-white">
                <input type="hidden" name="ref" value={d.ref} />
                <label className="block text-sm font-bold text-slate-800">UTR / Transaction Reference Number *
                  <input name="utr" required minLength={10} maxLength={30} autoComplete="off" className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal uppercase" />
                </label>
                <label className="block text-sm text-slate-700">Payment screenshot (optional, up to 2 MB)
                  <input type="file" name="screenshot" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-xs" />
                </label>
              </ActionForm>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
