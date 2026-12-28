// A thin bar showing how many places of a club are taken.
export default function ClubProgress({ taken, limit, name }: { taken: number; limit: number; name: string }) {
  return (
    <div role="progressbar" aria-label={`${name}: ${taken} of ${limit} places taken`} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={taken}
      className="relative mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
      {/* one member still shows as a visible sliver */}
      <div className="h-full rounded-full bg-brand-green" style={{ width: taken ? `${Math.max(3, (taken / limit) * 100)}%` : 0 }} />
    </div>
  );
}
