"use client";

import { deleteMember } from "@/app/actions";

export default function DeleteMember({ id, name }: { id: number; name: string }) {
  return (
    <form action={deleteMember} onSubmit={(event) => { if (!window.confirm(`Delete ${name} for ever? This cannot be undone.`)) event.preventDefault(); }}>
      <input type="hidden" name="memberId" value={id} />
      <button className="text-sm font-semibold text-rose-600 underline">Delete</button>
    </form>
  );
}
