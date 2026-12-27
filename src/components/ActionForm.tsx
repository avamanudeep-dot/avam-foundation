"use client";

import type { ReactNode } from "react";
import type { FormState } from "@/app/actions";
import { useServerForm } from "@/components/useServerForm";

type Props = {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  submit: ReactNode; children?: ReactNode; className?: string; buttonClass?: string; disabled?: boolean;
};

export default function ActionForm({ action, submit, children, className = "space-y-3", buttonClass, disabled }: Props) {
  const { state, pending, onSubmit } = useServerForm(action);
  return (
    <form method="post" onSubmit={onSubmit} className={className}>
      {children}
      <button disabled={pending || disabled} className={`${buttonClass ?? "rounded-xl bg-brand-green px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110"} disabled:opacity-50`}>{pending ? "Please wait…" : submit}</button>
      {state.message && <p role="status" className={`mt-2 rounded-xl px-4 py-2 text-sm ${state.ok ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>{state.message}</p>}
    </form>
  );
}
