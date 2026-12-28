import { chooseContribute, joinFree } from "@/app/membership-actions";
import ActionForm from "@/components/ActionForm";
import { card } from "@/components/MemberDetails";
import { feeText } from "@/lib/fees";
import type { Member } from "@/lib/server/members";
import { offer } from "@/lib/server/joining";

export default async function ChooseMembership({ member }: { member: Member }) {
  const { fee } = await offer();
  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8 text-center">
      <h1 className="font-display text-2xl font-bold text-[#06331f] sm:text-3xl">Choose your membership</h1>
      <p className="text-sm text-slate-600">{member.name} {member.surname}, your details are saved. Both options give the same membership card and benefits. Your Membership ID is given when you join.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={card}>
          <h2 className="font-display text-xl font-bold text-[#06331f]">Contribute &amp; Join</h2>
          {fee === null ? <p className="mt-3 text-sm text-slate-600">All contributing places are filled. Please join free.</p> : (
            <>
              <p className="mt-2 text-4xl font-extrabold text-brand-green">{feeText(fee)}</p>
              <p className="text-xs text-slate-500">Pay by UPI. Active after we verify your payment.</p>
              <ActionForm action={chooseContribute} submit="Contribute & Join" className="mt-4" buttonClass="w-full rounded-xl bg-brand-green px-5 py-3 text-sm font-bold text-white" />
            </>
          )}
        </div>
        <div className={card}>
          <h2 className="font-display text-xl font-bold text-[#06331f]">Join for Free</h2>
          <p className="mt-2 font-display text-4xl font-bold text-brand-green">Free</p>
          <p className="text-xs text-slate-500">No payment. Your card is ready at once.</p>
          <ActionForm action={joinFree} submit="Join for Free" className="mt-4" buttonClass="w-full rounded-xl border border-brand-green bg-white px-5 py-3 text-sm font-bold text-brand-green" />
        </div>
      </div>
    </section>
  );
}
