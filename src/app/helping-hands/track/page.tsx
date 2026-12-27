import type { Metadata } from "next";
import { trackRequest } from "@/app/help-actions";
import ActionForm from "@/components/ActionForm";
import { card } from "@/components/MemberDetails";

export const metadata: Metadata = { title: "Track Your Request — AVAM Foundation" };
const input = "mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal";

export default function TrackPage() {
  return (
    <section className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="mb-4 font-display text-3xl font-bold text-[#093c2c]">Track Your Request</h1>
      <ActionForm action={trackRequest} submit="Track" className={`${card} space-y-3`} buttonClass="w-full rounded-xl bg-brand-green px-5 py-3 text-sm font-bold text-white">
        <label className="block text-sm font-semibold">Request ID<input name="ref" required placeholder="AVAM-HH-0001" className={`${input} uppercase`} /></label>
        <label className="block text-sm font-semibold">Mobile number used in the request<input name="mobile" type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" required className={input} /></label>
      </ActionForm>
    </section>
  );
}
