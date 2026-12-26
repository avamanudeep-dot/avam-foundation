import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelPurchase, setStatus } from "@/app/actions";
import { MemberSummary, card, formatDate } from "@/components/MemberDetails";
import PurchaseForm from "@/components/PurchaseForm";
import { requireAdmin } from "@/lib/server/auth";
import { getMemberByMembershipId, getPurchases } from "@/lib/server/members";

export const metadata: Metadata = { title: "Member — AVAM Foundation" };

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const member = await getMemberByMembershipId((await params).id);
  if (!member) notFound();
  const purchases = await getPurchases(member.id);

  return (
    <section className="mx-auto w-full max-w-5xl space-y-4 px-4 py-10">
      <Link href="/admin" className="text-sm font-semibold text-brand-green underline">← Back to search</Link>
      <MemberSummary member={member} purchases={purchases} />
      <form action={setStatus}>
        <input type="hidden" name="memberId" value={member.id} />
        <input type="hidden" name="status" value={member.status === "Active" ? "Inactive" : "Active"} />
        <button className="rounded-xl border border-brand-green bg-white px-4 py-2 text-sm font-semibold text-brand-green">Mark {member.status === "Active" ? "Inactive" : "Active"}</button>
      </form>
      <div className={card}>
        <h2 className="mb-3 font-bold text-[#093c2c]">Record a club purchase for {member.membership_id}</h2>
        <PurchaseForm membershipId={member.membership_id} owned={purchases.filter((p) => !p.cancelled_at).map((p) => p.club_slug)} />
      </div>
      <div className={`${card} overflow-x-auto`}>
        <h2 className="mb-3 font-bold text-[#093c2c]">Purchase history</h2>
        {purchases.length === 0 ? <p className="text-sm text-slate-500">No purchases yet.</p> : (
          <table className="w-full min-w-[520px] text-left text-sm">
            <tbody>
              {purchases.map((p) => (
                <tr key={p.id} className="border-t border-emerald-50">
                  <td className="py-3 pr-3 font-semibold">{p.club_name}</td>
                  <td className="pr-3">₹{p.amount.toLocaleString("en-IN")}/month</td>
                  <td className="pr-3">{formatDate(p.purchased_at)}</td>
                  <td>
                    {p.cancelled_at ? <span className="text-slate-400">Cancelled {formatDate(p.cancelled_at)}</span> : (
                      <form action={cancelPurchase}>
                        <input type="hidden" name="purchaseId" value={p.id} />
                        <button className="font-semibold text-rose-600 underline">Cancel</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
