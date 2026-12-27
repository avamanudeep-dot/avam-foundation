/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { donateToCase } from "@/app/help-actions";
import ActionForm from "@/components/ActionForm";
import CaseCard from "@/components/CaseCard";
import { CopyButton } from "@/components/DonateBits";
import { card } from "@/components/MemberDetails";
import { getSession } from "@/lib/server/auth";
import { publicCases } from "@/lib/server/help";
import { getMember } from "@/lib/server/members";
import { getSettings, paymentsReady } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Support a Family — AVAM Foundation" };
const input = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-normal";

export default async function SupportCase({ params }: { params: Promise<{ ref: string }> }) {
  const [item] = await publicCases((await params).ref);
  if (!item) notFound();
  const session = await getSession();
  const m = session?.role === "member" ? await getMember(session.userId) : undefined;
  const settings = await getSettings();
  const left = item.amount_needed - item.raised;

  return (
    <section className="mx-auto grid w-full max-w-4xl items-start gap-5 px-4 py-8 md:grid-cols-2">
      <div className="space-y-3">
        <Link href="/helping-hands" className="text-sm font-semibold text-brand-green">← All families</Link>
        <CaseCard item={item} button={false} />
      </div>
      {left <= 0 ? <p className={card}>This case is fully funded. Thank you!</p> : !paymentsReady(settings) ? <p className={card}>Online donations are not open yet.</p> : (
        <div className={card}>
          <div className="text-center">
            <img src={`data:${settings.qr_type};base64,${settings.qr}`} alt="AVAM Foundation official payment QR code" className="mx-auto w-52 max-w-full rounded-xl border border-slate-200" />
            <p className="mt-2 font-bold">{settings.account_name}</p>
            <p className="flex items-center justify-center gap-2 text-sm"><span className="break-all font-semibold">{settings.upi_id}</span><CopyButton text={settings.upi_id} /></p>
            <p className="mt-1 text-xs text-slate-500">Pay with any UPI app, then fill this form.</p>
          </div>
          <ActionForm action={donateToCase} submit="Submit for Verification" className="mt-4 space-y-3" buttonClass="w-full rounded-xl bg-brand-green px-5 py-3 text-sm font-bold text-white">
            <input type="hidden" name="case" value={item.ref} />
            {m ? <p className="rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-900">Membership ID {m.membership_id}</p>
              : <p className="text-xs text-slate-600">AVAM member? <Link href="/login" className="font-bold text-brand-green underline">Log in</Link> to fill your details, then open this page again.</p>}
            <label className="block text-sm font-semibold">Your name<input name="name" required defaultValue={m ? `${m.name} ${m.surname}` : ""} className={input} /></label>
            <label className="block text-sm font-semibold">Mobile number<input name="mobile" type="tel" pattern="[6-9][0-9]{9}" required defaultValue={m?.mobile} className={input} /></label>
            <label className="block text-sm font-semibold">Email (optional)<input name="email" type="email" defaultValue={m?.email} className={input} /></label>
            <label className="block text-sm font-semibold">Amount you paid (₹)<input name="amount" type="number" min={10} max={left} required className={input} /></label>
            <label className="block text-sm font-semibold">UTR / Transaction number<input name="utr" required minLength={10} maxLength={30} autoComplete="off" className={`${input} uppercase`} /></label>
          </ActionForm>
        </div>
      )}
    </section>
  );
}
