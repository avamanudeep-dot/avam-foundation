import Link from "next/link";
import { Crown, HeartHandshake, Users, type LucideIcon } from "lucide-react";
import { joinFree } from "@/app/membership-actions";
import ActionForm from "@/components/ActionForm";
import { FIRST_FREE, LAST_A, LAST_B, makeId, PRICE_A, PRICE_B } from "@/lib/fees";
import { MEMBER_TITLES } from "@/lib/member-options";
import type { Member } from "@/lib/server/members";
import { offer } from "@/lib/server/joining";

const n = (value: number) => value.toLocaleString("en-IN");

function Option({ icon: Icon, gold, title, price, lines, status, children }: { icon: LucideIcon; gold?: boolean; title: string; price: string; lines: string[]; status: string; children: React.ReactNode }) {
  return (
    <article className={`flex h-full flex-col items-center rounded-3xl border p-6 text-center shadow-[0_8px_22px_rgba(34,68,47,.08)] ${gold ? "border-[#cbb161] bg-[linear-gradient(180deg,#fdf7e3,#fff_55%)]" : "border-emerald-900/10 bg-white"}`}>
      <span className={`flex h-14 w-14 items-center justify-center rounded-full ${gold ? "bg-[#f6e9bd] text-[#8a6d1d]" : "bg-brand-green-pale text-brand-green"}`}><Icon size={26} /></span>
      <h2 className="mt-3 font-display text-xl font-bold text-[#06331f]">{title}</h2>
      <p className={`mt-2 text-4xl font-extrabold ${gold ? "text-[#8a6d1d]" : "text-brand-green"}`}>{price}</p>
      <ul className="mt-3 space-y-1 text-sm text-slate-600">{lines.map((line) => <li key={line}>{line}</li>)}</ul>
      <p className="mt-3 text-sm font-bold text-[#06331f]">{status}</p>
      <div className="mt-auto w-full pt-5">{children}</div>
    </article>
  );
}

function Contribute({ fee, left }: { fee: number; left: number }) {
  if (!left) return <button type="button" disabled className="w-full cursor-not-allowed rounded-xl bg-slate-200 px-5 py-3 text-sm font-bold text-slate-500">Places filled</button>;
  return <Link href={`/membership?pick=${fee}`} className="block w-full rounded-xl bg-brand-green px-5 py-3 text-sm font-bold text-white">Choose ID &amp; Join</Link>;
}

export default async function ChooseMembership({ member }: { member: Member }) {
  const { leftA, leftB } = await offer();
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-8 text-center">
      <h1 className="font-display text-2xl font-bold text-[#06331f] sm:text-3xl">Choose Your Membership</h1>
      <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">{[member.name, member.surname].filter(Boolean).join(" ")}, your details are saved. Your Membership ID is given when you join.</p>
      <div className="mt-6 grid gap-5 md:grid-cols-3">
        <Option icon={Crown} gold title={`${MEMBER_TITLES.gold}s`} price={`₹${n(PRICE_A)}`} lines={[`Choose your ID: 1–${LAST_A}`, `Limited to ${LAST_A} members`]} status={leftA ? `${n(leftA)} places left` : "All places are taken"}>
          <Contribute fee={PRICE_A} left={leftA} />
        </Option>
        <Option icon={HeartHandshake} gold title={`${MEMBER_TITLES.silver}s`} price={`₹${n(PRICE_B)}`} lines={[`Choose your ID: ${LAST_A + 1}–${LAST_B}`, "One-time voluntary contribution"]} status={leftB ? `${n(leftB)} places left` : "All places are taken"}>
          <Contribute fee={PRICE_B} left={leftB} />
        </Option>
        <Option icon={Users} title={`${MEMBER_TITLES.green}s`} price="Free" lines={[`Membership IDs from ${makeId(FIRST_FREE)}`, "No payment required"]} status="Always open">
          <ActionForm action={joinFree} submit="Join for Free" buttonClass="w-full rounded-xl border border-brand-green bg-white px-5 py-3 text-sm font-bold text-brand-green" />
        </Option>
      </div>
      <p className="mt-7 font-display text-lg font-bold italic text-[#06331f]">Same membership card. Same benefits. Equal respect.</p>
    </section>
  );
}
