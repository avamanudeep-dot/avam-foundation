import { card } from "@/components/MemberDetails";
import { LABELS } from "@/lib/merit";
import { db } from "@/lib/server/db";
import type { Application } from "@/lib/server/merit";

// private details and documents, shown to the family, the admin and the assigned volunteer
export default async function MeritDetails({ a, files = true }: { a: Application; files?: boolean }) {
  const sql = await db();
  const rows = await sql<{ id: number; purpose: string; name: string }[]>`SELECT id, purpose, name FROM merit_files WHERE application_id = ${a.id} ORDER BY id`;
  const list = [["Mobile 1", a.mobile], ...(a.mobile2 ? [["Mobile 2", a.mobile2]] : []), ...Object.keys(LABELS).filter((k) => a.details[k]).map((k) => [LABELS[k], a.details[k]])];
  return (
    <div className={card}>
      <dl className="grid gap-x-8 sm:grid-cols-2">{list.map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-b border-slate-100 py-2 text-sm"><dt className="text-slate-500">{label}</dt><dd className="break-words text-right font-semibold">{value}</dd></div>)}</dl>
      {files && <p className="mt-3 text-sm"><b>Documents:</b> {rows.length === 0 ? "None yet" : rows.map((f) => <a key={f.id} href={`/api/merit-file/${f.id}`} target="_blank" className="mr-3 capitalize text-brand-green underline">{f.purpose}</a>)}</p>}
    </div>
  );
}
