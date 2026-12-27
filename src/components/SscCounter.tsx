import { SSC_LIMIT } from "@/lib/merit";

export default function SscCounter({ count }: { count: number }) {
  const left = Math.max(0, SSC_LIMIT - count);
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
      <p className="text-sm font-bold text-[#093c2c]">Only {SSC_LIMIT} student applications will be accepted</p>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white" role="progressbar" aria-label="Registrations" aria-valuemin={0} aria-valuemax={SSC_LIMIT} aria-valuenow={count}><div className="h-full rounded-full bg-[#b8901f]" style={{ width: `${(count / SSC_LIMIT) * 100}%` }} /></div>
      <p className="mt-1.5 flex justify-between text-sm"><span><b>{count}</b> registered</span><span className={left ? "text-emerald-800" : "text-rose-700"}>{left ? <><b>{left}</b> places left</> : <b>Registrations closed</b>}</span></p>
    </div>
  );
}
