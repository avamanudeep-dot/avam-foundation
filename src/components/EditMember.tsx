"use client";

import { useRef, useState } from "react";
import MemberEditForm from "@/components/MemberEditForm";
import type { Member } from "@/lib/server/members";

export default function EditMember({ member }: { member: Member }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); dialog.current?.showModal(); }} className="text-sm font-semibold text-brand-green underline">Edit</button>
      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label={`Edit ${member.name}`} className="m-auto max-h-[90vh] w-[min(46rem,calc(100vw-1.5rem))] rounded-3xl bg-white p-0 shadow-2xl backdrop:bg-black/50">
        {open && (
          <div className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#093c2c]">Edit member</h2>
              <button type="button" onClick={() => dialog.current?.close()} className="rounded-full border border-slate-300 px-4 py-1.5 text-sm font-semibold text-slate-600">Close</button>
            </div>
            <MemberEditForm member={member} />
          </div>
        )}
      </dialog>
    </>
  );
}
