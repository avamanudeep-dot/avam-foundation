"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef } from "react";

// A small picture that opens to the full screen.
export default function ProofImage({ src, alt }: { src: string; alt: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="block text-left">
        <img src={src} alt={alt} loading="lazy" className="h-28 w-20 rounded-lg border border-slate-200 object-cover" />
        <span className="text-xs font-bold text-brand-green underline">View full screen</span>
      </button>
      <dialog ref={dialog} onClick={() => dialog.current?.close()} className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/90 p-3 backdrop:bg-black/90">
        <button type="button" className="fixed right-3 top-3 rounded-full bg-white px-4 py-2 text-sm font-bold">Close</button>
        <img src={src} alt={alt} loading="lazy" className="mx-auto h-full w-full object-contain" />
      </dialog>
    </>
  );
}
