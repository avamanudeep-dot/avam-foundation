"use client";

import { useActionState, useEffect, useRef, startTransition, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/app/actions";
import { changeBlocks, giveId, swapIds } from "@/app/id-actions";
import ActionForm from "@/components/ActionForm";

const input = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal";
const label = "block text-sm font-semibold text-slate-700";
const box = "rounded-2xl border border-emerald-100 bg-white p-4";
const solid = "rounded-xl bg-brand-green px-4 py-2 text-sm font-semibold text-white disabled:opacity-60";
const outline = "rounded-xl border border-brand-green bg-white px-4 py-2 text-sm font-semibold text-brand-green disabled:opacity-60";

// Sends the form together with the button that was pressed.
function useButtonForm() {
  const [state, run, pending] = useActionState(changeBlocks, { message: "" } as FormState);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) form.current?.reset(); }, [state]);
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(() => run(data));
  }
  return { state, pending, onSubmit, form };
}

const Message = ({ state }: { state: FormState }) =>
  state.message ? <p role="status" className={`rounded-xl px-4 py-2 text-sm ${state.ok ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>{state.message}</p> : null;

const Actions = ({ pending }: { pending: boolean }) => (
  <div className="flex flex-wrap gap-2">
    <button name="action" value="block" disabled={pending} className={solid}>Block</button>
    <button name="action" value="reserve" disabled={pending} className={outline}>Reserve</button>
    <button name="action" value="unblock" disabled={pending} className={outline}>Unblock</button>
  </div>
);

export function IdTools({ assign }: { assign: string }) {
  const { state, pending, onSubmit, form } = useButtonForm();
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <form ref={form} method="post" onSubmit={onSubmit} className={`${box} space-y-3`}>
        <h2 className="font-bold text-[#093c2c]">Block or reserve many</h2>
        <label className={label}>IDs or ranges<input name="list" required placeholder="7, 11, 20-30" className={input} /></label>
        <label className={label}>Reason or person (optional)<input name="reason" maxLength={120} className={input} /></label>
        <Actions pending={pending} />
        <Message state={state} />
      </form>
      <div id="assign" className={box}>
        <h2 className="mb-3 font-bold text-[#093c2c]">Give or change an ID</h2>
        <ActionForm action={giveId} submit="Give this ID">
          <label className={label}>Member (current ID or mobile)<input name="member" required maxLength={20} className={input} /></label>
          <label className={label}>New ID<input name="number" key={assign} defaultValue={assign} required maxLength={12} placeholder="AVAM1" className={input} /></label>
        </ActionForm>
      </div>
      <div className={box}>
        <h2 className="mb-3 font-bold text-[#093c2c]">Swap two IDs</h2>
        <ActionForm action={swapIds} submit="Swap the IDs">
          <label className={label}>First member (ID or mobile)<input name="first" required maxLength={20} className={input} /></label>
          <label className={label}>Second member (ID or mobile)<input name="second" required maxLength={20} className={input} /></label>
        </ActionForm>
      </div>
    </div>
  );
}

// the list of IDs; children are its rows, each with a tick box named "n"
export function IdList({ children }: { children: ReactNode }) {
  const { state, pending, onSubmit, form } = useButtonForm();
  return (
    <form ref={form} method="post" onSubmit={onSubmit} className="space-y-3">
      <div className={`${box} flex flex-wrap items-end gap-3`}>
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <input type="checkbox" className="h-4 w-4" onChange={(e) => form.current?.querySelectorAll<HTMLInputElement>('input[name="n"]').forEach((c) => { c.checked = e.target.checked; })} />
          Tick all shown
        </label>
        <input name="reason" maxLength={120} placeholder="Reason (optional)" aria-label="Reason for the ticked IDs" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <Actions pending={pending} />
      </div>
      <Message state={state} />
      <fieldset disabled={pending} className={`${box} min-w-0 overflow-x-auto`}>{children}</fieldset>
    </form>
  );
}
