"use client";

import { useState } from "react";
import { chooseNumber } from "@/app/membership-actions";
import ActionForm from "@/components/ActionForm";
import { makeId } from "@/lib/fees";

type Props = { fee: number; from: number; to: number; taken: number[]; birthday: number[] };

const LUCKY = [7, 9, 11, 21, 27, 51, 77, 99, 100, 108, 111, 143, 222, 333, 555, 777, 786, 999];
const BLOCK = 100;
const panel = "rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-sm";

export default function NumberPicker({ fee, from, to, taken, birthday }: Props) {
  const [selected, setSelected] = useState(0);
  const [search, setSearch] = useState("");
  const [start, setStart] = useState(from);
  const used = new Set(taken);
  const free = (n: number) => n >= from && n <= to && !used.has(n);
  const all = Array.from({ length: to - from + 1 }, (_, i) => from + i);

  const mine = [...new Set(birthday)].filter(free);
  const suggested = [...new Set([...LUCKY.filter(free), ...all.filter(free)])].filter((n) => !mine.includes(n)).slice(0, 8);
  const typed = Number(search);
  const blocks = Array.from({ length: Math.ceil(all.length / BLOCK) }, (_, i) => from + i * BLOCK);

  function choose(n: number) {
    setSelected(n);
    setStart(from + Math.floor((n - from) / BLOCK) * BLOCK);
  }
  const chip = (n: number) => (
    <button key={n} type="button" onClick={() => choose(n)} aria-pressed={selected === n}
      className={`rounded-full border px-4 py-1.5 text-sm font-bold ${selected === n ? "border-brand-green bg-brand-green text-white" : "border-[#cbb161] bg-[#fdf7e3] text-[#06331f]"}`}>{n}</button>
  );

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-[#cbb161] bg-[linear-gradient(180deg,#fdf7e3,#fff_70%)] p-5">
        <p className="text-sm font-semibold text-slate-500">Your Membership ID</p>
        <p aria-live="polite" className="mt-1 text-4xl font-extrabold tracking-wide text-[#06331f]">{selected ? makeId(selected) : "AVAM-?????"}</p>
        <ActionForm action={chooseNumber} submit="Hold this number & pay" disabled={!selected} className="mt-4"
          buttonClass="w-full rounded-xl bg-brand-green px-5 py-3 text-sm font-bold text-white">
          <input type="hidden" name="fee" value={fee} />
          <input type="hidden" name="number" value={selected || ""} />
        </ActionForm>
      </div>

      <div className={panel}>
        <label className="block text-sm font-bold text-[#06331f]">Search your favourite number
          <input value={search} inputMode="numeric" placeholder={`${from} to ${to}`}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, "").slice(0, 5);
              setSearch(value);
              if (free(Number(value))) choose(Number(value));
              else setSelected(0);
            }}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-lg font-normal" />
        </label>
        {search && (
          <p role="status" className={`mt-2 text-sm font-semibold ${free(typed) ? "text-brand-green" : "text-rose-700"}`}>
            {typed < from || typed > to ? `Choose a number from ${from} to ${to}.` : used.has(typed) ? `${makeId(typed)} is already taken.` : `${makeId(typed)} is available.`}
          </p>
        )}
      </div>

      <div className={panel}>
        {mine.length > 0 && <><p className="mb-2 text-sm font-bold text-[#06331f]">From your date of birth</p><div className="mb-4 flex flex-wrap justify-center gap-2">{mine.map(chip)}</div></>}
        <p className="mb-2 text-sm font-bold text-[#06331f]">Suggested numbers</p>
        <div className="flex flex-wrap justify-center gap-2">{suggested.map(chip)}</div>
        {suggested.length === 0 && mine.length === 0 && <p className="text-sm text-slate-500">All numbers here are taken.</p>}
      </div>

      <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-[#06331f]">All numbers</p>
          {blocks.length > 1 && (
            <select aria-label="Number range" value={start} onChange={(e) => setStart(Number(e.target.value))} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
              {blocks.map((b) => <option key={b} value={b}>{b} – {Math.min(to, b + BLOCK - 1)}</option>)}
            </select>
          )}
        </div>
        <div className="mt-3 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
          {all.slice(start - from, start - from + BLOCK).map((n) => (
            <button key={n} type="button" disabled={used.has(n)} onClick={() => choose(n)} aria-pressed={selected === n} aria-label={used.has(n) ? `${n}, already taken` : String(n)}
              className={`rounded-lg border py-2 text-sm font-semibold ${used.has(n) ? "cursor-not-allowed border-slate-200 bg-slate-200 text-slate-400 line-through" : selected === n ? "border-brand-green bg-brand-green text-white" : "border-emerald-900/15 bg-white text-[#06331f]"}`}>{n}</button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Grey numbers are already taken.</p>
      </div>
    </div>
  );
}
