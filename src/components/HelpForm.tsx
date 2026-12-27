"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { applyForHelp } from "@/app/help-actions";
import { useServerForm } from "@/components/useServerForm";
import { CATEGORIES, OWNERSHIP, SITUATIONS } from "@/lib/help";
import { shrink } from "@/lib/shrink";

export type Prefill = Partial<Record<"firstName" | "surname" | "gothram" | "age" | "mobile" | "email" | "mandal" | "district" | "address" | "membershipId", string>>;
const STEP_NAMES = ["Personal", "Family", "Support"];
const input = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-normal outline-none focus:border-brand-green";

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={`block text-sm font-semibold text-slate-700 ${wide ? "sm:col-span-2" : ""}`}>{label}{children}</label>;
}

export default function HelpForm({ prefill }: { prefill: Prefill | null }) {
  const { state, pending, onSubmit } = useServerForm(applyForHelp);
  const [step, setStep] = useState(0);
  const [rows, setRows] = useState<number[]>([0]);
  const [fill, setFill] = useState<Prefill>({});
  const [signature, setSignature] = useState("");
  const [warning, setWarning] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const drawing = useRef(false);

  const valid = () => {
    const fields = form.current!.querySelectorAll<HTMLInputElement>(`[data-step="${step}"] :is(input, select, textarea)`);
    return [...fields].every((field) => field.reportValidity());
  };
  const go = (to: number) => { setStep(to); window.scrollTo({ top: 0 }); };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid()) return;
    if (step < 2) return go(step + 1);
    if (!signature) return setWarning("Please sign in the signature box.");
    setWarning("");
    onSubmit(event);
  }

  function draw(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget;
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) * canvas.width) / box.width;
    const y = ((event.clientY - box.top) * canvas.height) / box.height;
    const ctx = canvas.getContext("2d")!;
    if (event.type === "pointerdown") {
      canvas.setPointerCapture(event.pointerId);
      drawing.current = true;
      ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.strokeStyle = "#0b1f14";
      ctx.beginPath(); ctx.moveTo(x, y);
    } else if (drawing.current) {
      ctx.lineTo(x, y); ctx.stroke();
      if (event.type === "pointerup") { drawing.current = false; setSignature(canvas.toDataURL("image/png")); }
    }
  }

  async function shrinkFiles(picker: HTMLInputElement) {
    const smaller = new DataTransfer();
    for (const file of picker.files ?? []) smaller.items.add(await shrink(file));
    picker.files = smaller.files;
  }

  return (
    <form ref={form} method="post" noValidate onSubmit={submit} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-[0_5px_14px_rgba(34,68,47,.08)] sm:p-7">
      <ol className="mb-6 flex gap-2">
        {STEP_NAMES.map((name, i) => (
          <li key={name} aria-current={i === step ? "step" : undefined} className={`flex-1 border-b-4 pb-2 text-center text-xs font-bold sm:text-sm ${i <= step ? "border-brand-green text-brand-green" : "border-slate-200 text-slate-400"}`}>{i + 1}. {name}</li>
        ))}
      </ol>

      <div data-step="0" hidden={step !== 0} className="grid gap-3 sm:grid-cols-2" key={fill.membershipId ?? "blank"}>
        {prefill && !fill.membershipId && <button type="button" onClick={() => setFill(prefill)} className="rounded-xl border border-brand-green px-4 py-2 text-sm font-bold text-brand-green sm:col-span-2">Fill with my membership details ({prefill.membershipId})</button>}
        {fill.membershipId && <p className="rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-900 sm:col-span-2">Filled from membership {fill.membershipId}. Please check and complete.</p>}
        <Field label="First name *"><input name="firstName" required defaultValue={fill.firstName} className={input} /></Field>
        <Field label="Surname *"><input name="surname" required defaultValue={fill.surname} className={input} /></Field>
        <Field label="Gothram (optional)"><input name="gothram" defaultValue={fill.gothram} className={input} /></Field>
        <Field label="Age *"><input name="age" type="number" min={18} max={110} required defaultValue={fill.age} className={input} /></Field>
        <Field label="Mobile number *"><input name="mobile" type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" required defaultValue={fill.mobile} className={input} /></Field>
        <Field label="Email (optional)"><input name="email" type="email" defaultValue={fill.email} className={input} /></Field>
        <Field label="Mandal *"><input name="mandal" required defaultValue={fill.mandal} className={input} /></Field>
        <Field label="District *"><input name="district" required defaultValue={fill.district} className={input} /></Field>
        <Field label="State *"><input name="state" required defaultValue="Andhra Pradesh" className={input} /></Field>
        <Field label="PIN code *"><input name="pin" inputMode="numeric" pattern="[1-9][0-9]{5}" required className={input} /></Field>
        <Field label="Residential address *" wide><textarea name="address" required rows={2} maxLength={400} defaultValue={fill.address} className={input} /></Field>
      </div>

      <div data-step="1" hidden={step !== 1} className="grid gap-3 sm:grid-cols-2">
        <Field label="Family situation *"><select name="situation" required defaultValue="" className={input}><option value="" disabled>Choose</option>{SITUATIONS.map((v) => <option key={v}>{v}</option>)}</select></Field>
        <Field label="Total family members *"><input name="familyCount" type="number" min={1} max={30} required className={input} /></Field>
        <Field label="Monthly family income (₹) *"><input name="income" type="number" min={0} required className={input} /></Field>
        <Field label="House *"><select name="ownership" required defaultValue="" className={input}><option value="" disabled>Own or rented</option>{OWNERSHIP.map((v) => <option key={v}>{v}</option>)}</select></Field>
        <Field label="House type *" wide><input name="houseType" required placeholder="For example: tiled, sheet, RCC" className={input} /></Field>
        <div className="space-y-2 sm:col-span-2">
          <p className="text-sm font-semibold text-slate-700">Family members</p>
          {rows.map((row) => (
            <div key={row} className="grid grid-cols-[1fr_4.5rem_1fr_auto] gap-2">
              <input name="memberName" aria-label="Family member name" placeholder="Name" className={input} />
              <input name="memberAge" aria-label="Age" placeholder="Age" type="number" min={0} max={120} className={input} />
              <input name="memberRelation" aria-label="Relationship" placeholder="Relation" className={input} />
              <button type="button" aria-label="Remove family member" onClick={() => setRows(rows.filter((r) => r !== row))} className="mt-1 text-rose-600"><Trash2 size={18} /></button>
            </div>
          ))}
          {rows.length < 20 && <button type="button" onClick={() => setRows([...rows, Math.max(-1, ...rows) + 1])} className="flex items-center gap-1 text-sm font-bold text-brand-green"><Plus size={16} /> Add family member</button>}
        </div>
      </div>

      <div data-step="2" hidden={step !== 2} className="grid gap-3 sm:grid-cols-2">
        <Field label="Kind of support *"><select name="category" required={step === 2} defaultValue="" className={input}><option value="" disabled>Choose</option>{CATEGORIES.map((v) => <option key={v}>{v}</option>)}</select></Field>
        <Field label="Amount needed (₹) *"><input name="amount" type="number" min={1} required={step === 2} className={input} /></Field>
        <Field label="Explain the problem *" wide><textarea name="problem" required={step === 2} rows={5} maxLength={4000} className={input} /></Field>
        <Field label="Supporting documents (photos or PDF, up to 5)" wide><input type="file" name="documents" multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => shrinkFiles(e.currentTarget)} className="mt-1 block w-full text-xs font-normal" /></Field>
        <div className="sm:col-span-2">
          <p className="text-sm font-semibold text-slate-700">Applicant&apos;s signature * <span className="font-normal text-slate-500">(sign with your finger or mouse)</span></p>
          <canvas width={600} height={160} onPointerDown={draw} onPointerMove={draw} onPointerUp={draw} aria-label="Signature box" className="mt-1 w-full touch-none rounded-xl border-2 border-dashed border-slate-300 bg-white" />
          <button type="button" onClick={(e) => { const c = e.currentTarget.previousElementSibling as HTMLCanvasElement; c.getContext("2d")!.clearRect(0, 0, c.width, c.height); setSignature(""); }} className="text-xs font-bold text-brand-green">Clear signature</button>
          <input type="hidden" name="signature" value={signature} />
        </div>
        {[["genuine", "I declare that the information given is genuine.", true], ["enquiry", "I agree to verification and a home enquiry by AVAM Foundation, if required.", true],
          ["publicConsent", "Optional: AVAM Foundation may show my need to donors WITHOUT my name, phone or address.", false]].map(([name, label, needed]) => (
          <label key={String(name)} className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-2"><input type="checkbox" name={String(name)} required={Boolean(needed) && step === 2} className="mt-1 h-4 w-4 shrink-0 accent-[#14572c]" />{label}</label>
        ))}
        <p className="rounded-xl bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:col-span-2">Submitting a request does not guarantee financial assistance. Help depends on verification, approval and available funds.</p>
      </div>

      {(warning || state.message) && <p role="alert" className="mt-4 rounded-xl bg-amber-100 px-4 py-2 text-sm text-amber-900">{warning || state.message}</p>}
      <div className="mt-5 flex justify-between gap-3">
        {step > 0 ? <button type="button" onClick={() => go(step - 1)} className="rounded-xl border border-brand-green px-5 py-2.5 text-sm font-bold text-brand-green">Back</button> : <span />}
        <button disabled={pending} className="rounded-xl bg-brand-green px-7 py-2.5 text-sm font-bold text-white disabled:opacity-60">{step < 2 ? "Continue" : pending ? "Please wait…" : "Submit Request"}</button>
      </div>
    </form>
  );
}
