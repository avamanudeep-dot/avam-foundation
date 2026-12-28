import { Crown, HeartHandshake, Lock, Users, type LucideIcon } from "lucide-react";
import { chooseContribute, joinFree } from "@/app/membership-actions";
import ActionForm from "@/components/ActionForm";
import { FIRST_FREE, LAST_A, LAST_B, makeId, PRICE_A, PRICE_B } from "@/lib/fees";
import type { Member } from "@/lib/server/members";
import { offer } from "@/lib/server/joining";

// the ₹365 places are shown as 101–999 first; the same price continues to 9,999 after them
const FIRST_365 = 999 - LAST_A;
const n = (value: number) => value.toLocaleString("en-IN");
const solid = "w-full rounded-xl bg-brand-green px-5 py-3 text-sm font-bold text-white disabled:opacity-60";

function Option({ icon: Icon, gold, locked, title, price, lines, status, children }: { icon: LucideIcon; gold?: boolean; locked?: boolean; title: string; price: string; lines: string[]; status: string; children: React.ReactNode }) {
  return (
    <article className={`flex h-full flex-col items-center rounded-3xl border p-6 text-center shadow-[0_8px_22px_rgba(34,68,47,.08)] ${gold ? "border-[#cbb161] bg-[linear-gradient(180deg,#fdf7e3,#fff_55%)]" : locked ? "border-slate-200 bg-[#f7f6f1]" : "border-emerald-900/10 bg-white"}`}>
      <span className={`flex h-14 w-14 items-center justify-center rounded-full ${gold ? "bg-[#f6e9bd] text-[#8a6d1d]" : locked ? "bg-slate-200 text-slate-500" : "bg-brand-green-pale text-brand-green"}`}><Icon size={26} /></span>
      <h2 className="mt-3 font-display text-xl font-bold text-[#06331f]">{title}</h2>
      <p className={`mt-2 text-4xl font-extrabold ${gold ? "text-[#8a6d1d]" : locked ? "text-slate-500" : "text-brand-green"}`}>{price}</p>
      <ul className="mt-3 space-y-1 text-sm text-slate-600">{lines.map((line) => <li key={line}>{line}</li>)}</ul>
      <p className="mt-3 text-sm font-bold text-[#06331f]">{status}</p>
      <div className="mt-auto w-full pt-5">{children}</div>
    </article>
  );
}

const Closed = ({ label }: { label: string }) => <button type="button" disabled className="w-full cursor-not-allowed rounded-xl bg-slate-200 px-5 py-3 text-sm font-bold text-slate-500">{label}</button>;
const Contribute = () => <ActionForm action={chooseContribute} submit="Contribute & Join" buttonClass={solid} />;

export default async function ChooseMembership({ member }: { member: Member }) {
  const { fee, leftA, leftB, checking } = await offer();
  const used365 = LAST_B - LAST_A - leftB;
  const extended = used365 >= FIRST_365;
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-8 text-center">
      <h1 className="font-display text-2xl font-bold text-[#06331f] sm:text-3xl">Choose Your Membership</h1>
      <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">{[member.name, member.surname].filter(Boolean).join(" ")}, your details are saved. Your Membership ID is given when you join.</p>
      <div className="mt-6 grid gap-5 md:grid-cols-3">
        <Option icon={Crown} gold title="Founding Members" price={`₹${n(PRICE_A)}`} lines={[`Members 1–${LAST_A}`, `Limited to ${LAST_A} members`]} status={leftA ? `${n(leftA)} of ${LAST_A} places left` : "All founding places are taken"}>
          {fee === PRICE_A ? <Contribute /> : <Closed label="Places filled" />}
        </Option>
        <Option icon={fee === PRICE_B ? HeartHandshake : Lock} locked={fee !== PRICE_B} title="Supporting Members" price={`₹${n(PRICE_B)}`} lines={[extended ? `Members 1,000–${n(LAST_B)}` : "Members 101–999", "One-time voluntary contribution"]}
          status={fee === PRICE_B ? `${n(extended ? leftB : FIRST_365 - used365)} places left` : leftB === 0 ? "All contributing places are filled" : `Opens after the first ${LAST_A} contributing members`}>
          {fee === PRICE_B ? <Contribute /> : <Closed label={leftB === 0 ? "Places filled" : "Locked"} />}
        </Option>
        <Option icon={Users} title="Free Members" price="Free" lines={[`Membership IDs from ${makeId(FIRST_FREE)}`, "No payment required"]} status="Always open">
          <ActionForm action={joinFree} submit="Join for Free" buttonClass="w-full rounded-xl border border-brand-green bg-white px-5 py-3 text-sm font-bold text-brand-green" />
        </Option>
      </div>
      {checking && <p className="mt-4 text-sm text-amber-700">The last founding payments are being verified. Please check again soon, or join free.</p>}
      <p className="mt-7 font-display text-lg font-bold italic text-[#06331f]">Same membership card. Same benefits. Equal respect.</p>
    </section>
  );
}
