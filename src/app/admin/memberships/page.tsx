import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyMembershipFee } from "@/app/membership-actions";
import ActionForm from "@/components/ActionForm";
import { CopyButton } from "@/components/DonateBits";
import ProofImage from "@/components/ProofImage";
import { card } from "@/components/MemberDetails";
import { feeText, makeId } from "@/lib/fees";
import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { offer } from "@/lib/server/joining";

export const metadata: Metadata = { title: "Membership Payments — AVAM Foundation" };

type Row = {
  id: number; membership_id: string; name: string; surname: string; mobile: string; fee: number; fee_status: string; fee_utr: string | null;
  fee_reason: string | null; number: number | null; wanted_until: string | null; fee_submitted_at: string | null; has_proof: boolean;
};

const STATUS: Record<string, [string, string]> = {
  pending: ["Pending", "bg-amber-100 text-amber-900"], correction: ["Correction requested", "bg-sky-100 text-sky-900"],
  approved: ["Confirmed", "bg-emerald-100 text-emerald-900"], rejected: ["Rejected", "bg-rose-100 text-rose-900"],
};
const when = (at: string) => new Date(at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const input = "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm";

export default async function MembershipPayments() {
  if ((await getSession())?.role !== "admin") redirect("/login");
  const sql = await db();
  const [rows, next] = await Promise.all([
    sql<Row[]>`SELECT id, membership_id, name, surname, mobile, fee, fee_status, fee_utr, fee_reason, coalesce(wanted_no, fee_number) AS number,
      wanted_until, fee_submitted_at, fee_proof IS NOT NULL AS has_proof FROM members WHERE fee_status <> 'free'
      ORDER BY fee_status = 'pending' DESC, fee_submitted_at DESC NULLS LAST, id DESC`,
    offer(),
  ]);
  const of = (status: string) => rows.filter((r) => r.fee_status === status);
  const now = new Date().toISOString();
  // numbers somebody is holding: while paying, or while the payment is being checked
  const reserved = rows.filter((r) => r.number && (r.fee_status === "pending" || r.fee_status === "correction" || (r.wanted_until ?? "") > now));
  const unfinished = rows.filter((r) => r.fee_status === "choose" || r.fee_status === "due");
  const boxes: [string, string][] = [
    ["Pending payments", String(of("pending").length)], ["Confirmed payments", String(of("approved").length)],
    ["Rejected payments", String(of("rejected").length)], ["Verified contributions", `₹${of("approved").reduce((sum, r) => sum + r.fee, 0).toLocaleString("en-IN")}`],
    ["Reserved membership IDs", String(reserved.length)], ["Correction requested", String(of("correction").length)],
    ["Places left: ₹1,000 / ₹365", `${next.leftA} / ${next.leftB.toLocaleString("en-IN")}`], ["Signed up, not paid", String(unfinished.length)],
  ];

  const payment = (r: Row) => (
    <div key={r.id} className={`${card} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold text-[#093c2c]">{r.name} {r.surname}</p>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS[r.fee_status][1]}`}>{STATUS[r.fee_status][0]}</span>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <dl className="grid min-w-0 flex-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          <div><dt className="inline text-slate-500">Mobile: </dt><dd className="inline font-semibold">{r.mobile}</dd></div>
          <div><dt className="inline text-slate-500">Membership ID: </dt><dd className="inline font-semibold">{r.fee_status === "approved" ? <Link href={`/admin/members/${r.membership_id}`} className="text-brand-green underline">{r.membership_id}</Link> : r.number ? makeId(r.number) : "Not chosen"}</dd></div>
          <div><dt className="inline text-slate-500">Amount: </dt><dd className="inline font-semibold">{feeText(r.fee)}</dd></div>
          <div><dt className="inline text-slate-500">Submitted: </dt><dd className="inline font-semibold">{r.fee_submitted_at ? when(r.fee_submitted_at) : "-"}</dd></div>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2"><dt className="text-slate-500">UTR:</dt><dd className="break-all font-semibold">{r.fee_utr ?? "-"}</dd>{r.fee_utr && <CopyButton text={r.fee_utr} />}</div>
          {r.fee_reason && <div className="sm:col-span-2"><dt className="inline text-slate-500">Your note: </dt><dd className="inline">{r.fee_reason}</dd></div>}
        </dl>
        {r.has_proof ? <ProofImage src={`/api/fee-proof/${r.id}`} alt={`Payment screenshot of ${r.name}`} /> : <p className="text-xs text-slate-500">No screenshot</p>}
      </div>
      {(r.fee_status === "pending" || r.fee_status === "correction") && (
        <div className="grid gap-3 border-t border-emerald-50 pt-3 md:grid-cols-3">
          {r.fee_status === "pending" && (
            <ActionForm action={verifyMembershipFee} submit="Confirm Payment" className="space-y-2">
              <input type="hidden" name="memberId" value={r.id} /><input type="hidden" name="decision" value="approve" />
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="checked" required className="mt-1" /> {feeText(r.fee)} with this UTR is credited in the bank account.</label>
            </ActionForm>
          )}
          {r.fee_status === "pending" && (
            <ActionForm action={verifyMembershipFee} submit="Request Correction" className="space-y-2" buttonClass="rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white">
              <input type="hidden" name="memberId" value={r.id} /><input type="hidden" name="decision" value="correction" />
              <input name="reason" required aria-label="What to correct" placeholder="What should they correct?" className={input} />
            </ActionForm>
          )}
          <ActionForm action={verifyMembershipFee} submit="Reject Payment" className="space-y-2" buttonClass="rounded-xl bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white">
            <input type="hidden" name="memberId" value={r.id} /><input type="hidden" name="decision" value="reject" />
            <input name="reason" required aria-label="Reason for rejecting" placeholder="Reason for rejecting" className={input} />
          </ActionForm>
        </div>
      )}
    </div>
  );

  const sections: [string, Row[]][] = [["Payments to verify", of("pending")], ["Correction requested", of("correction")], ["Confirmed payments", of("approved")], ["Rejected payments", of("rejected")]];

  return (
    <section className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8">
      <Link href="/admin" className="text-sm font-semibold text-brand-green">← Admin Dashboard</Link>
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">Membership Payments</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{boxes.map(([label, value]) => <div key={label} className={card}><p className="text-xs text-slate-500">{label}</p><p className="text-xl font-extrabold text-green-900">{value}</p></div>)}</div>

      {sections.map(([title, list], i) => (i === 0 || list.length > 0) && (
        <div key={title} className="space-y-3">
          <h2 className="font-bold text-[#093c2c]">{title}</h2>
          {list.length === 0 && <p className={`${card} text-sm text-slate-500`}>Nothing is waiting.</p>}
          {list.map(payment)}
        </div>
      ))}

      {unfinished.length > 0 && (
        <div className={`${card} overflow-x-auto`}>
          <h2 className="mb-2 font-bold text-[#093c2c]">Signed up, not paid yet</h2>
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="text-xs text-slate-400"><tr>{["Name", "Mobile", "Fee", "ID chosen"].map((h) => <th key={h} className="pb-2 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{unfinished.map((r) => (
              <tr key={r.id} className="border-t border-emerald-50">
                <td className="py-2 pr-3">{r.name} {r.surname}</td><td className="pr-3">{r.mobile}</td>
                <td className="pr-3">{r.fee ? feeText(r.fee) : "-"}</td><td>{r.number ? makeId(r.number) : "-"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
