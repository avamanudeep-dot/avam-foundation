import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyContribution } from "@/app/special-actions";
import ActionForm from "@/components/ActionForm";
import { card, formatDate } from "@/components/MemberDetails";
import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata: Metadata = { title: "Special Day Donations — AVAM Foundation" };

export default async function SpecialDays() {
  if ((await getSession())?.role !== "admin") redirect("/login?next=/admin/special-days");
  const sql = await db();
  const rows = await sql`SELECT ref, name, mobile, occasion, occasion_date, amount, status, utr, reject_reason, submitted_at FROM special_donations
    WHERE status <> 'due' ORDER BY (status = 'pending') DESC, submitted_at DESC LIMIT 200`;
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM special_donations WHERE status = 'approved'`;
  return (
    <section className="mx-auto w-full max-w-4xl space-y-3 px-4 py-8">
      <Link href="/admin" className="text-sm font-semibold text-brand-green">← Admin Dashboard</Link>
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">Special Day Donations</h1>
      <p className="text-sm text-slate-600">Approved donors so far: <b>{n}</b>. A collective activity is held for every 10–15 donors.</p>
      {rows.length === 0 && <p className={card}>No payments yet.</p>}
      {rows.map((d) => (
        <div key={d.ref} className={`${card} text-sm`}>
          <p className="font-bold">{d.name} · {d.occasion} · {formatDate(d.occasion_date)} — ₹{d.amount}</p>
          <p className="text-slate-600">Mobile {d.mobile} · UTR <b>{d.utr}</b> · {d.ref}</p>
          <p>Status: <b>{d.status === "pending" ? "Pending Verification" : d.status === "approved" ? "Approved" : `Rejected — ${d.reject_reason}`}</b></p>
          {d.status === "pending" && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <ActionForm action={verifyContribution} submit="Approve Payment">
                <input type="hidden" name="ref" value={d.ref} /><input type="hidden" name="decision" value="approve" />
                <label className="flex items-start gap-2"><input type="checkbox" name="checked" required className="mt-1" /> I saw ₹{d.amount} with this UTR in the bank account.</label>
              </ActionForm>
              <ActionForm action={verifyContribution} submit="Reject Payment" buttonClass="rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white">
                <input type="hidden" name="ref" value={d.ref} /><input type="hidden" name="decision" value="reject" />
                <input name="reason" required placeholder="Reason for rejecting" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </ActionForm>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
