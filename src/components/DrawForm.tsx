"use client";

import { runDraw } from "@/app/draw-actions";
import { useServerForm } from "@/components/useServerForm";

export default function DrawForm({ club, clubName, entries }: { club: string; clubName: string; entries: number }) {
  const { state, pending, onSubmit } = useServerForm(runDraw);
  return (
    <form method="post" onSubmit={(event) => { if (window.confirm(`Draw the winner for ${clubName}? This cannot be changed.`)) onSubmit(event); else event.preventDefault(); }} className="mt-3">
      <input type="hidden" name="club" value={club} />
      <button disabled={pending || entries === 0} className="rounded-xl bg-brand-green px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Drawing..." : "Draw winner"}</button>
      {state.message && !state.ok && <p role="status" className="mt-2 rounded-xl bg-amber-100 px-4 py-2 text-sm text-amber-900">{state.message}</p>}
    </form>
  );
}
