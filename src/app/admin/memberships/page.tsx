import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyMembershipFee } from "@/app/membership-actions";
import ActionForm from "@/components/ActionForm";
import { card, formatDate } from "@/components/MemberDetails";
import { feeText, idText, makeId } from "@/lib/fees";
import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { offer } from "@/lib/server/joining";

export const metadata: Metadata = { title: "Memberships Admin — AVAM Foundation" };

type Row = { id: number; membership_id: string; name: string; surname: string; mobile: string; fee: number; fee_status: string; fee_utr: string | null; wanted_no: number | null; fee_submitted_at: string | null; joined_at: string };

export default async function MembershipsAdmin() {
  if ((await getSession())?.role !== "admin") redirect("/login");
  const sql = await db();
  const [[stats], rows, next] = await Promise.all([
    sql<{ total: number; contributing: number; free: number; unfinished: number; waiting: number; collected: number }[]>`SELECT
      count(*) FILTER (WHERE fee_status IN ('free','approved'))::int AS total,
      count(*) FILTER (WHERE fee_status = 'approved')::int AS contributing,
      count(*) FILTER (WHERE fee_status = 'free')::int AS free,
      count(*) FILTER (WHERE fee_status IN ('choose','due','rejected'))::int AS unfinished,
      count(*) FILTER (WHERE fee_status = 'pending')::int AS waiting,
      coalesce(sum(fee) FILTER (WHERE fee_status = 'approved'), 0)::int AS collected FROM members`,
    sql<Row[]>`SELECT id, membership_id, name, surname, mobile, fee, fee_status, fee_utr, wanted_no, fee_submitted_at, joined_at FROM members WHERE fee_status <> 'free' ORDER BY fee_status = 'pending' DESC, id DESC`,
    offer(),
  ]);
  const boxes: [string, string][] = [
    ["Total members", String(stats.total)], ["Contributing members", String(stats.contributing)], ["Free members", String(stats.free)],
    ["Payments to verify", String(stats.waiting)], ["Signed up, not finished", String(stats.unfinished)],
    ["Contributing places left", (next.leftA + next.leftB).toLocaleString("en-IN")], ["Places left: ₹1,000 / ₹365", `${next.leftA} / ${next.leftB}`],
    ["Verified contributions", `₹${stats.collected.toLocaleString("en-IN")}`],
  ];
  const waiting = rows.filter((r) => r.fee_status === "pending");

  return (
    <section className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8">
      <Link href="/admin" className="text-sm font-semibold text-brand-green">← Admin Dashboard</Link>
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">Memberships</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{boxes.map(([label, value]) => <div key={label} className={card}><p className="text-xs text-slate-500">{label}</p><p className="text-xl font-extrabold text-green-900">{value}</p></div>)}</div>

      <h2 className="font-bold text-[#093c2c]">Payments to verify</h2>
      {waiting.length === 0 && <p className={`${card} text-sm text-slate-500`}>Nothing is waiting.</p>}
      {waiting.map((r) => (
        <div key={r.id} className={`${card} space-y-3`}>
          <p className="text-sm"><Link href={`/admin/members/${r.membership_id}`} className="font-bold text-brand-green underline">{idText(r.membership_id)}</Link> · {r.name} {r.surname} · {r.mobile}</p>
          <p className="text-sm">{r.wanted_no && <>ID chosen <b>{makeId(r.wanted_no)}</b> · </>}Amount <b>{feeText(r.fee)}</b> · UTR <b className="break-all">{r.fee_utr}</b> · {r.fee_submitted_at && formatDate(r.fee_submitted_at)}</p>
          <div className="grid gap-3 md:grid-cols-2">
            <ActionForm action={verifyMembershipFee} submit="Approve Payment" className="space-y-2">
              <input type="hidden" name="memberId" value={r.id} /><input type="hidden" name="decision" value="approve" />
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="checked" required className="mt-1" /> I checked the bank account and {feeText(r.fee)} with this UTR was received.</label>
            </ActionForm>
            <ActionForm action={verifyMembershipFee} submit="Reject Payment" className="space-y-2" buttonClass="rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white">
              <input type="hidden" name="memberId" value={r.id} /><input type="hidden" name="decision" value="reject" />
              <input name="reason" required aria-label="Reason" placeholder="Reason for rejecting" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </ActionForm>
          </div>
        </div>
      ))}

      <div className={`${card} overflow-x-auto`}>
        <h2 className="mb-2 font-bold text-[#093c2c]">Contributing members and unfinished sign-ups</h2>
        {rows.length === 0 ? <p className="text-sm text-slate-500">No one yet.</p> : (
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs text-slate-400"><tr>{["Membership ID", "Name", "Fee", "Payment", "Joined"].map((h) => <th key={h} className="pb-2 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className="border-t border-emerald-50">
                <td className="py-2 pr-3"><Link href={`/admin/members/${r.membership_id}`} className="font-bold text-brand-green underline">{idText(r.membership_id)}</Link></td>
                <td className="pr-3">{r.name} {r.surname}</td><td className="pr-3">{feeText(r.fee)}</td>
                <td className="pr-3">{{ choose: "Not chosen", due: "Not paid", pending: "Waiting", approved: "Verified", rejected: "Rejected" }[r.fee_status]}</td><td>{formatDate(r.joined_at)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </section>
  );
}
