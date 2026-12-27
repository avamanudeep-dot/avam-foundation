import type { Metadata } from "next";
import Link from "next/link";
import { card, formatDate } from "@/components/MemberDetails";
import { CLUBS } from "@/lib/clubs";
import { monthName } from "@/lib/month";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { createMonthRecords, listDonations, statusLabel } from "@/lib/server/donations";

export const metadata: Metadata = { title: "Club Donations — AVAM Foundation" };
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default async function DonationsAdmin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireAdmin();
  const query = await searchParams;
  const q = String(query.q ?? "").slice(0, 100);
  const status = ["due", "pending", "approved", "rejected"].includes(String(query.status)) ? String(query.status) : "";
  await createMonthRecords();
  const sql = await db();
  const [rows, all, [{ active }], audit, mail] = await Promise.all([
    listDonations({ search: q, status }), listDonations(),
    sql`SELECT count(DISTINCT member_id)::int AS active FROM club_purchases WHERE cancelled_at IS NULL`,
    sql<{ id: number; action: string; detail: string; at: string }[]>`SELECT id, action, detail, at FROM audit_log ORDER BY id DESC LIMIT 30`,
    sql<{ error: string }[]>`SELECT error FROM notifications ORDER BY id DESC LIMIT 1`,
  ]);
  const approved = all.filter((d) => d.status === "approved");
  const total = (list: typeof all) => list.reduce((n, d) => n + d.amount, 0);
  const months = [...new Set(approved.map((d) => d.month))].slice(0, 12);
  const stats = [
    ["Total donations received", rupees(total(approved))], ["Pending verification", all.filter((d) => d.status === "pending").length],
    ["Approved payments", approved.length], ["Rejected payments", all.filter((d) => d.status === "rejected").length], ["Active club members", active],
  ];

  return (
    <section className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8">
      <Link href="/admin" className="text-sm font-semibold text-brand-green">← Admin Dashboard</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-[#073c2c]">Club Donations</h1>
        <a href="/admin/donations/export" download className="rounded-xl border border-brand-green bg-white px-4 py-2 text-sm font-semibold text-brand-green">Export records (CSV)</a>
      </div>
      {mail[0]?.error && <p className="rounded-xl bg-amber-100 px-4 py-2 text-sm text-amber-900">The last email was not sent: {mail[0].error}</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map(([label, value]) => <div key={label} className={card}><p className="text-xs text-slate-500">{label}</p><p className="text-2xl font-extrabold text-green-900">{value}</p></div>)}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className={card}><h2 className="mb-2 font-bold">Club-wise collections</h2>{CLUBS.map((c) => <p key={c.slug} className="flex justify-between text-sm"><span>{c.name}</span><b>{rupees(total(approved.filter((d) => d.club_slug === c.slug)))}</b></p>)}</div>
        <div className={card}><h2 className="mb-2 font-bold">Monthly collections</h2>{months.length === 0 && <p className="text-sm text-slate-500">Nothing yet.</p>}{months.map((m) => <p key={m} className="flex justify-between text-sm"><span>{monthName(m)}</span><b>{rupees(total(approved.filter((d) => d.month === m)))}</b></p>)}</div>
      </div>
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} aria-label="Search payments" placeholder="Membership ID, name, club, UTR" className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm" />
        <select name="status" aria-label="Status" defaultValue={status} className="rounded-xl border border-slate-300 bg-white px-3 text-sm">
          <option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="due">Due</option>
        </select>
        <button className="rounded-xl bg-brand-green px-5 py-2 text-sm font-semibold text-white">Search</button>
      </form>
      <div className={`${card} overflow-x-auto`}>
        {rows.length === 0 ? <p className="text-sm text-slate-500">No payments.</p> : (
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="text-xs text-slate-400"><tr>{["Membership ID", "Member Name", "Club", "Amount", "Donation Month", "UTR Number", "Payment Date", "Status", "Actions"].map((h) => <th key={h} className="pb-2 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{rows.map((d) => (
              <tr key={d.ref} className="border-t border-emerald-50">
                <td className="py-2.5 pr-3 font-bold">{d.membership_id}</td><td className="pr-3">{d.name} {d.surname}</td><td className="pr-3">{d.club_name}</td><td className="pr-3">₹{d.amount}</td>
                <td className="pr-3">{monthName(d.month)}</td><td className="pr-3">{d.utr ?? "—"}</td><td className="pr-3">{d.submitted_at ? formatDate(d.submitted_at) : "—"}</td><td className="pr-3">{statusLabel(d)}</td>
                <td className="whitespace-nowrap"><Link href={`/admin/donations/${d.ref}`} className="font-bold text-brand-green underline">{d.status === "pending" ? "Verify" : "View"}</Link>{d.status === "approved" && <Link href={`/receipt/${d.ref}`} className="ml-3 text-brand-green underline">Receipt</Link>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      <div className={card}>
        <h2 className="mb-2 font-bold">Audit log</h2>
        {audit.length === 0 ? <p className="text-sm text-slate-500">No actions yet.</p> : audit.map((a) => <p key={a.id} className="border-t border-emerald-50 py-1.5 text-xs"><span className="text-slate-400">{new Date(a.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</span> · <b>{a.action}</b> · {a.detail}</p>)}
      </div>
    </section>
  );
}
