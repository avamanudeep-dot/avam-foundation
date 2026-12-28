import { feeText, phaseFor, PHASES, rangeText } from "@/lib/fees";

// `joined` is the last membership number handed out, read from the database.
export default function FeePhases({ joined }: { joined: number }) {
  const current = phaseFor(joined + 1);
  const left = current.to === Infinity ? null : current.to - joined;
  return (
    <section aria-label="Membership fee" className="mx-auto w-full max-w-5xl px-4 pt-8">
      <div className="rounded-3xl border border-[#e6d9ad] bg-[#fdfbf5] p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#06331f]">Membership Fee</h2>
            <p className="text-sm text-slate-600"><b className="text-brand-green">{joined.toLocaleString("en-IN")}</b> members registered{left !== null && <> · <b className="text-brand-green">{left.toLocaleString("en-IN")}</b> places left in {current.name}</>}</p>
          </div>
          <p className="text-right"><span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Fee today</span><span className="font-display text-4xl font-bold lining-nums text-brand-green">{feeText(current.fee)}</span></p>
        </div>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {PHASES.map((p) => {
            const now = p === current;
            return (
              <li key={p.name} aria-current={now ? "step" : undefined} className={`rounded-2xl border p-4 text-center ${now ? "border-brand-green bg-brand-green text-white" : "border-emerald-900/10 bg-white text-slate-700"}`}>
                <p className={`text-xs font-bold uppercase tracking-widest ${now ? "text-[#f1dc98]" : "text-[#8a6d1d]"}`}>{p.name}{now ? " · Now" : joined >= p.to ? " · Closed" : ""}</p>
                <p className="mt-1 font-display text-3xl font-bold lining-nums">{feeText(p.fee)}</p>
                <p className="mt-1 text-sm">{rangeText(p)}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
