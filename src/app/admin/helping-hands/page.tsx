import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { card, formatDate } from "@/components/MemberDetails";
import { APPROVED, STATUSES, rupees } from "@/lib/help";
import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { listRequests } from "@/lib/server/help";

export const metadata: Metadata = { title: "Helping Hands Admin — AVAM Foundation" };

export default async function HelpAdmin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  if ((await getSession())?.role !== "admin") redirect("/login?next=/admin/helping-hands");
  const query = await searchParams;
  const q = String(query.q ?? "").slice(0, 80).toLowerCase();
  const all = await listRequests();
  const sql = await db();
  const pending = await sql<{ case_ref: string; n: number }[]>`SELECT r.ref AS case_ref, count(*)::int AS n FROM help_donations d JOIN help_requests r ON r.id = d.request_id WHERE d.status = 'pending' GROUP BY r.ref`;
  const [{ total }] = await sql`SELECT coalesce(sum(amount), 0)::int AS total FROM help_donations WHERE status = 'approved'`;
  const approved = all.filter((r) => APPROVED.includes(r.status));
  const stats = [
    ["Total applications", all.length], ["Pending applications", all.filter((r) => ["submitted", "review", "more_info"].includes(r.status)).length],
    ["Under verification", all.filter((r) => r.status === "verification").length], ["Approved", approved.length],
    ["Donors required", approved.filter((r) => r.status !== "delivered" && r.raised < r.amount_needed).length],
    ["Partially funded", approved.filter((r) => r.raised > 0 && r.raised < r.amount_needed).length], ["Fully funded", approved.filter((r) => r.raised >= r.amount_needed).length],
    ["Support delivered", all.filter((r) => r.status === "delivered").length], ["Total donations confirmed", rupees(total)],
    ["Total assistance delivered", rupees(all.reduce((n, r) => n + r.delivered_amount, 0))],
  ];
  const rows = all.filter((r) => (!query.status || r.status === query.status) && `${r.ref} ${r.details.firstName} ${r.details.surname} ${r.mobile} ${r.details.district} ${r.category}`.toLowerCase().includes(q));

  return (
    <section className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8">
      <Link href="/admin" className="text-sm font-semibold text-brand-green">← Admin Dashboard</Link>
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">Helping Hands</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{stats.map(([label, value]) => <div key={label} className={card}><p className="text-xs text-slate-500">{label}</p><p className="text-2xl font-extrabold text-green-900">{value}</p></div>)}</div>
      {pending.length > 0 && <p className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">Donations waiting for verification: {pending.map((p) => <Link key={p.case_ref} href={`/admin/helping-hands/${p.case_ref}`} className="mr-3 font-bold underline">{p.case_ref} ({p.n})</Link>)}</p>}
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={query.q} aria-label="Search requests" placeholder="Request ID, name, mobile, district" className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm" />
        <select name="status" aria-label="Status" defaultValue={query.status ?? ""} className="rounded-xl border border-slate-300 bg-white px-3 text-sm"><option value="">All statuses</option>{Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="rounded-xl bg-brand-green px-5 py-2 text-sm font-semibold text-white">Search</button>
      </form>
      <div className={`${card} overflow-x-auto`}>
        {rows.length === 0 ? <p className="text-sm text-slate-500">No requests.</p> : (
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="text-xs text-slate-400"><tr>{["Request ID", "Applicant", "Mobile", "Category", "Needed", "Raised", "Status", "Date"].map((h) => <th key={h} className="pb-2 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className="border-t border-emerald-50">
                <td className="py-2.5 pr-3"><Link href={`/admin/helping-hands/${r.ref}`} className="font-bold text-brand-green underline">{r.ref}</Link></td>
                <td className="pr-3">{r.details.firstName} {r.details.surname}</td><td className="pr-3">{r.mobile}</td><td className="pr-3">{r.category}</td><td className="pr-3">{rupees(r.amount_needed)}</td><td className="pr-3">{rupees(r.raised)}</td>
                <td className="pr-3">{STATUSES[r.status]}{r.published && " · Public"}</td><td>{formatDate(r.created_at)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </section>
  );
}
