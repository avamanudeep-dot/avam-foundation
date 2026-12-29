import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelPurchase, setStatus } from "@/app/actions";
import MemberEditForm from "@/components/MemberEditForm";
import DeleteMember from "@/components/DeleteMember";
import { MemberSummary, card, formatDate } from "@/components/MemberDetails";
import MembershipCard from "@/components/MembershipCard";
import PurchaseForm from "@/components/PurchaseForm";
import { isActivated } from "@/lib/fees";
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
      {isActivated(member) ? <div className="max-w-3xl"><MembershipCard member={member} /></div>
        : <p className={card}>This person has not finished joining, so there is no card or membership ID yet. <Link href="/admin/memberships" className="font-bold text-brand-green underline">Verify payments</Link></p>}
      <div className={`${card} space-y-5 border-2 border-brand-green`}>
        <h2 className="text-lg font-bold text-[#093c2c]">Admin controls</h2>
        <MemberEditForm key={member.membership_id} member={member} onMemberPage />
        <div className="flex flex-wrap items-center gap-5 border-t border-emerald-100 pt-4">
          <form action={setStatus}>
            <input type="hidden" name="memberId" value={member.id} />
            <input type="hidden" name="status" value={member.status === "Active" ? "Inactive" : "Active"} />
            <button className="rounded-xl border border-brand-green bg-white px-4 py-2 text-sm font-semibold text-brand-green">Mark {member.status === "Active" ? "Inactive" : "Active"}</button>
          </form>
          <DeleteMember id={member.id} name={member.name} />
        </div>
      </div>
      <div className={card}>
        <h2 className="mb-3 font-bold text-[#093c2c]">Record a club purchase for {member.membership_id}</h2>
        <PurchaseForm membershipId={member.membership_id} owned={purchases.filter((p) => !p.cancelled_at).map((p) => p.club_slug)} />
      </div>
      <div className={card}>
        <h2 className="mb-3 font-bold text-[#093c2c]">Purchase history</h2>
        {purchases.length === 0 ? <p className="text-sm text-slate-500">No purchases yet.</p> : (
          <ul className="text-sm">
            {purchases.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-emerald-50 py-3">
                <span className="w-full font-semibold sm:w-auto sm:flex-1">{p.club_name}</span>
                <span>₹{p.amount.toLocaleString("en-IN")}/month</span>
                <span>{formatDate(p.purchased_at)}</span>
                {p.cancelled_at ? <span className="text-slate-400">Cancelled {formatDate(p.cancelled_at)}</span> : (
                  <form action={cancelPurchase}>
                    <input type="hidden" name="purchaseId" value={p.id} />
                    <button className="font-semibold text-rose-600 underline">Cancel</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
