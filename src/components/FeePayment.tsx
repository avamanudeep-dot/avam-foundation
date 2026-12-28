/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Clock } from "lucide-react";
import { changeOption, sendMembershipFee } from "@/app/membership-actions";
import ActionForm from "@/components/ActionForm";
import { CopyButton, StatusCheck } from "@/components/DonateBits";
import { card } from "@/components/MemberDetails";
import { feeText, makeId } from "@/lib/fees";
import type { Member } from "@/lib/server/members";
import { getSettings, paymentsReady } from "@/lib/server/settings";

// Shown in place of the dashboard until a paid membership is verified.
export default async function FeePayment({ member }: { member: Member }) {
  const settings = await getSettings();
  const id = member.wanted_no ? makeId(member.wanted_no) : "";
  const until = member.wanted_until ?? "";
  const held = until > new Date().toISOString();
  const pickLink = <Link href={`/membership?pick=${member.fee}`} className="font-bold text-brand-green underline">{id ? "Change number" : "Choose your number"}</Link>;
  return (
    <section className="mx-auto w-full max-w-lg space-y-4 px-4 py-8 text-center">
      <h1 className="font-display text-2xl font-bold text-[#06331f]">Complete your membership</h1>
      <p className="text-sm text-slate-600">{[member.name, member.surname].filter(Boolean).join(" ")} · Your Membership ID is yours after the payment is verified.</p>
      <div className={card}>
        <p className="text-sm font-semibold text-slate-500">{id ? "Your chosen Membership ID" : "No ID number chosen"}</p>
        {id && <p className="text-3xl font-extrabold text-[#06331f]">{id}</p>}
        {member.fee_status !== "pending" && (
          <>
            {id && <p className="text-sm text-slate-600">{held ? `Held for you until ${new Date(until).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}.` : "The hold has ended. Someone else can now choose this number."}</p>}
            <p className="mt-1 text-sm">{pickLink}</p>
          </>
        )}
      </div>
      {member.fee_status === "pending" ? (
        <div className={card}>
          <Clock size={60} className="mx-auto text-amber-500" />
          <h2 className="mt-2 text-xl font-extrabold text-[#06331f]">Verification Pending</h2>
          <p className="mb-3 text-sm text-slate-600">Your payment of {feeText(member.fee)} (UTR {member.fee_utr}) is waiting for AVAM Foundation to check it. Your membership card appears after approval.</p>
          <StatusCheck />
        </div>
      ) : !id ? (
        member.fee_status === "rejected" && <p className="rounded-xl bg-rose-100 px-4 py-3 text-sm text-rose-900">Your last payment was not accepted: {member.fee_reason}</p>
      ) : !paymentsReady(settings) ? (
        <p className={card}>Online payments are not open yet. Please try again later.</p>
      ) : (
        <div className={card}>
          {member.fee_status === "rejected" && <p className="mb-3 rounded-xl bg-rose-100 px-4 py-3 text-sm text-rose-900">Your last payment was not accepted: {member.fee_reason}</p>}
          <p className="text-sm font-semibold text-slate-500">Membership fee</p>
          <p className="text-4xl font-extrabold text-brand-green">{feeText(member.fee)}</p>
          <img src={`data:${settings.qr_type};base64,${settings.qr}`} alt="AVAM Foundation official payment QR code" className="mx-auto mt-3 w-64 max-w-full rounded-xl border border-slate-200" />
          <p className="mt-2 font-bold">{settings.account_name}</p>
          <p className="flex items-center justify-center gap-2 text-sm"><span className="break-all font-semibold">{settings.upi_id}</span><CopyButton text={settings.upi_id} /></p>
          <p className="text-xs text-slate-500">Scan with any UPI app, pay exactly this amount, then enter the UTR number.</p>
          <ActionForm action={sendMembershipFee} submit="Submit Payment for Verification" className="mt-4 space-y-3 text-left" buttonClass="w-full rounded-xl bg-[#0a6b3a] px-5 py-3 text-sm font-bold text-white">
            <label className="block text-sm font-bold">UTR / Transaction Reference Number *<input name="utr" required minLength={10} maxLength={30} autoComplete="off" className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal uppercase" /></label>
          </ActionForm>
        </div>
      )}
      {member.fee_status !== "pending" && <ActionForm action={changeOption} submit="Change option (or join free)" buttonClass="text-sm font-bold text-brand-green underline" />}
      <Link href="/profile" className="inline-block text-sm font-semibold text-brand-green underline">Edit my details</Link>
    </section>
  );
}
