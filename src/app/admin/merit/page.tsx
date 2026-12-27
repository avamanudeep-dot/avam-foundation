import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { setMarksheetUploads } from "@/app/merit-actions";
import ActionForm from "@/components/ActionForm";
import { card, formatDate } from "@/components/MemberDetails";
import { KINDS, SSC_LIMIT, statusName, type Kind } from "@/lib/merit";
import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import type { Application } from "@/lib/server/merit";
import { getSettings } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Merit & Recognition Admin — AVAM Foundation" };

export default async function MeritAdmin({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  if ((await getSession())?.role !== "admin") redirect("/login?next=/admin/merit");
  const query = await searchParams;
  const tab: Kind = query.tab === "ssc" ? "ssc" : "fresher";
  const q = String(query.q ?? "").slice(0, 80);
  const sql = await db();
  const all = await sql<Application[]>`SELECT * FROM merit_applications WHERE kind = ${tab} ORDER BY id DESC`;
  const open = (await getSettings()).ssc_marksheets === "on";
  const verifiedStage = tab === "ssc" ? 4 : 2;
  const count = (test: (a: Application) => boolean) => all.filter(test).length;
  const stats: [string, number][] = [
    ["Total registrations", all.length], ...(tab === "ssc" ? [["Remaining slots", Math.max(0, SSC_LIMIT - all.length)] as [string, number]] : []),
    ["Pending documents", count((a) => a.status === "awaiting" || a.status === "more_docs")],
    ["Pending verifications", count((a) => a.status === "submitted" || a.status === "verification")],
    ["Verified achievers", count((a) => a.stage >= verifiedStage && a.status !== "not_eligible")],
    ["Appreciation pending", count((a) => a.status === "verified" || a.status === "scheduled")], ["Appreciation completed", count((a) => a.status === "completed")],
  ];
  const rows = all.filter((a) => `${a.ref} ${a.details.name} ${a.mobile} ${a.mobile2}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <section className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8">
      <Link href="/admin" className="text-sm font-semibold text-brand-green">← Admin Dashboard</Link>
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">Merit &amp; Recognition</h1>
      <nav className="flex gap-2">
        {(Object.keys(KINDS) as Kind[]).map((k) => <Link key={k} href={`/admin/merit?tab=${k}`} aria-current={k === tab ? "page" : undefined} className={`border-b-4 px-3 py-2 text-sm font-bold ${k === tab ? "border-brand-green text-brand-green" : "border-transparent text-slate-500"}`}>{k === "fresher" ? "Fresher Achievements" : KINDS[k]}</Link>)}
      </nav>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{stats.map(([label, value]) => <div key={label} className={card}><p className="text-xs text-slate-500">{label}</p><p className="text-2xl font-extrabold text-green-900">{value}</p></div>)}</div>
      {tab === "ssc" && (
        <ActionForm action={setMarksheetUploads} submit="Save" className={`${card} space-y-3`}>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="open" defaultChecked={open} className="mt-1" /> Marksheet upload is open (switch on only after the SSC results are officially released)</label>
        </ActionForm>
      )}
      <form className="flex gap-2">
        <input type="hidden" name="tab" value={tab} />
        <input name="q" defaultValue={q} aria-label="Search" placeholder="ID, name or mobile" className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm" />
        <button className="rounded-xl bg-brand-green px-5 py-2 text-sm font-semibold text-white">Search</button>
      </form>
      <div className={`${card} overflow-x-auto`}>
        {rows.length === 0 ? <p className="text-sm text-slate-500">No applications.</p> : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-slate-400"><tr>{["ID", "Name", "Mobile", tab === "ssc" ? "Marks" : "Salary", "Status", "Date"].map((h) => <th key={h} className="pb-2 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{rows.map((a) => (
              <tr key={a.id} className="border-t border-emerald-50">
                <td className="py-2.5 pr-3"><Link href={`/admin/merit/${a.ref}`} className="font-bold text-brand-green underline">{a.ref}</Link></td>
                <td className="pr-3">{a.details.name}</td><td className="pr-3">{a.mobile}</td><td className="pr-3">{tab === "ssc" ? a.details.marks ?? "—" : `₹${Number(a.details.salary).toLocaleString("en-IN")}`}</td>
                <td className="pr-3">{statusName(a.kind, a.status)}</td><td>{formatDate(a.created_at)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </section>
  );
}
