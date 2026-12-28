"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import type { FormState } from "@/app/actions";
import { addMedia, deleteMedia, updateMedia } from "@/app/media-actions";
import { FAMILY } from "@/lib/folders";

const input = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm";
const button = "rounded-xl bg-brand-green px-4 py-2 text-sm font-semibold text-white disabled:opacity-60";

// Phone photos are often 3-8 MB, so they are made smaller in the browser before upload.
async function shrink(file: File) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  return new File([blob!], "photo.jpg", { type: "image/jpeg" });
}

function useMediaForm(action: (state: FormState, data: FormData) => Promise<FormState>) {
  const [state, run, pending] = useActionState(action, { message: "" });
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const file = data.get("photo");
    if (file instanceof File && file.size > 0) {
      // if the browser cannot read the file, send it as it is and let the server explain
      try { data.set("photo", await shrink(file)); } catch {}
    }
    startTransition(() => run(data));
  }
  return { state, pending, onSubmit, form };
}

function Message({ state }: { state: FormState }) {
  return state.message ? <p role="status" className={`text-sm ${state.ok ? "text-emerald-700" : "text-rose-600"}`}>{state.message}</p> : null;
}

function FolderSelect({ value = "" }: { value?: string }) {
  return (
    <label className="block text-xs text-slate-500">Folder
      <select key={value} name="folder" defaultValue={value} className={`mt-1 ${input}`}>
        <option value="">Main gallery</option>
        <option value={FAMILY}>{FAMILY}</option>
      </select>
    </label>
  );
}

export function AddMediaForm({ kind }: { kind: "photo" | "video" }) {
  const { state, pending, onSubmit, form } = useMediaForm(addMedia);
  return (
    <form ref={form} method="post" onSubmit={onSubmit} className="space-y-3">
      <input type="hidden" name="kind" value={kind} />
      <h2 className="font-bold text-[#093c2c]">Add a {kind}</h2>
      {kind === "photo"
        ? <input type="file" name="photo" accept="image/*" required aria-label="Photo file" className="w-full text-xs" />
        : <input type="url" name="link" required placeholder="YouTube link" aria-label="YouTube link" className={input} />}
      <input name="caption" maxLength={80} placeholder="Caption (optional)" aria-label="Caption" className={input} />
      <FolderSelect />
      <button disabled={pending} className={button}>{pending ? "Please wait…" : `Add ${kind}`}</button>
      <Message state={state} />
    </form>
  );
}

export function EditMediaForm({ id, kind, caption, folder }: { id: number; kind: "photo" | "video"; caption: string; folder: string }) {
  const { state, pending, onSubmit, form } = useMediaForm(updateMedia);
  return (
    <div className="space-y-2">
      <form ref={form} method="post" onSubmit={onSubmit} className="space-y-2">
        <input type="hidden" name="id" value={id} />
        <input key={caption} name="caption" defaultValue={caption} maxLength={80} placeholder="Caption" aria-label="Caption" className={input} />
        {kind === "photo"
          ? <label className="block text-xs text-slate-500">Replace photo<input type="file" name="photo" accept="image/*" className="mt-1 w-full" /></label>
          : <input type="url" name="link" placeholder="New YouTube link (optional)" aria-label="New YouTube link" className={input} />}
        <FolderSelect value={folder} />
        <button disabled={pending} className={button}>{pending ? "Please wait…" : "Save"}</button>
        <Message state={state} />
      </form>
      <form action={deleteMedia} onSubmit={(event) => { if (!window.confirm("Delete this from the website?")) event.preventDefault(); }}>
        <input type="hidden" name="id" value={id} />
        <button className="text-sm font-semibold text-rose-600 underline">Delete</button>
      </form>
    </div>
  );
}
