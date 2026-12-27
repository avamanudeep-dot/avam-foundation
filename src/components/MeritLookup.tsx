import { trackMerit } from "@/app/merit-actions";
import ActionForm from "@/components/ActionForm";
import { card } from "@/components/MemberDetails";

const input = "mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal";

export default function MeritLookup({ title, intro }: { title: string; intro: string }) {
  return (
    <section className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="font-display text-3xl font-bold text-[#093c2c]">{title}</h1>
      <p className="mb-4 mt-1 text-sm text-slate-600">{intro}</p>
      <ActionForm action={trackMerit} submit="Continue" className={`${card} space-y-3`} buttonClass="w-full rounded-xl bg-brand-green px-5 py-3 text-sm font-bold text-white">
        <label className="block text-sm font-semibold">Registration / Application ID<input name="ref" required placeholder="AVAM-SSC-2027-001" className={`${input} uppercase`} /></label>
        <label className="block text-sm font-semibold">Registered mobile number<input name="mobile" type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" required className={input} /></label>
      </ActionForm>
    </section>
  );
}
