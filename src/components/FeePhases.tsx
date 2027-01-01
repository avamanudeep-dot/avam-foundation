import { feeText, FIRST_FREE, LAST_A, LAST_B, makeId, PRICE_A, PRICE_B } from "@/lib/fees";
import { MEMBER_TITLES } from "@/lib/member-options";
import type { Offer } from "@/lib/server/joining";

// All numbers come from the database.
export default function FeePhases({ offer, joined }: { offer: Offer; joined: number }) {
  const cards = [
    { name: MEMBER_TITLES.gold, price: PRICE_A, range: `${makeId(1)} – ${makeId(LAST_A)}`, left: offer.leftA, now: offer.leftA > 0 },
    { name: MEMBER_TITLES.silver, price: PRICE_B, range: `${makeId(LAST_A + 1)} – ${makeId(LAST_B)}`, left: offer.leftB, now: offer.leftB > 0 },
    { name: MEMBER_TITLES.green, price: 0, range: `${makeId(FIRST_FREE)} onwards`, left: null, now: false },
  ];
  return (
    <section aria-label="Membership options" className="mx-auto w-full max-w-5xl px-4 pt-8">
      <div className="rounded-3xl border border-[#e6d9ad] bg-[#fdfbf5] p-5 sm:p-7">
        <h2 className="font-display text-2xl font-bold text-[#06331f]">Membership Options</h2>
        <p className="text-sm text-slate-600"><b className="text-brand-green">{joined.toLocaleString("en-IN")}</b> members have joined. Contribute, or join free: both get the same card and benefits.</p>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {cards.map((c) => (
            <li key={c.name} aria-current={c.now ? "step" : undefined} className={`rounded-2xl border p-4 text-center ${c.now ? "border-brand-green bg-brand-green text-white" : "border-emerald-900/10 bg-white text-slate-700"}`}>
              <p className={`text-xs font-bold uppercase tracking-widest ${c.now ? "text-[#f1dc98]" : "text-[#8a6d1d]"}`}>{c.name}{c.now ? " · Open" : c.left === 0 ? " · Closed" : ""}</p>
              <p className="mt-1 text-3xl font-extrabold">{feeText(c.price)}</p>
              <p className="mt-1 text-sm">{c.range}</p>
              {c.left !== null && <p className="text-xs opacity-80">{c.left.toLocaleString("en-IN")} places left</p>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
