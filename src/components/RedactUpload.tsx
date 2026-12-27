"use client";

import { useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import { shrink } from "@/lib/shrink";

// A document picker. For a photo, the person can drag black boxes over private details before it is sent.
export default function RedactUpload({ name, label }: { name: string; label: string }) {
  const [hasImage, setHasImage] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const original = useRef<ImageBitmap | null>(null);
  const start = useRef<{ x: number; y: number; before: ImageData } | null>(null);

  const put = (file: File) => { const list = new DataTransfer(); list.items.add(file); input.current!.files = list.files; };
  const save = () => canvas.current!.toBlob((blob) => put(new File([blob!], "document.jpg", { type: "image/jpeg" })), "image/jpeg", 0.82);

  function paint() {
    const bitmap = original.current!;
    const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    const c = canvas.current!;
    c.width = bitmap.width * scale; c.height = bitmap.height * scale;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bitmap, 0, 0, c.width, c.height);
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file?.type.startsWith("image/")) return setHasImage(false);
    original.current = await createImageBitmap(file);
    setHasImage(true);
    paint();
    put(await shrink(file));
  }

  function drag(event: PointerEvent<HTMLCanvasElement>) {
    const c = canvas.current!;
    const box = c.getBoundingClientRect();
    const x = ((event.clientX - box.left) * c.width) / box.width;
    const y = ((event.clientY - box.top) * c.height) / box.height;
    const ctx = c.getContext("2d")!;
    if (event.type === "pointerdown") {
      c.setPointerCapture(event.pointerId);
      start.current = { x, y, before: ctx.getImageData(0, 0, c.width, c.height) };
    } else if (start.current) {
      ctx.putImageData(start.current.before, 0, 0);
      ctx.fillStyle = "#000";
      ctx.fillRect(start.current.x, start.current.y, x - start.current.x, y - start.current.y);
      if (event.type === "pointerup") { start.current = null; save(); }
    }
  }

  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700">{label}
        <input ref={input} type="file" name={name} required accept="image/jpeg,image/png,image/webp,application/pdf" onChange={choose} className="mt-1 block w-full text-xs font-normal" />
      </label>
      <p className="mt-1 text-xs text-slate-500">Photo or PDF, up to 2 MB. To hide private details, choose a photo and drag over them.</p>
      <div hidden={!hasImage} className="mt-2">
        <canvas ref={canvas} onPointerDown={drag} onPointerMove={drag} onPointerUp={drag} aria-label="Hide private details" className="w-full touch-none rounded-xl border border-slate-300" />
        <button type="button" onClick={() => { paint(); save(); }} className="text-xs font-bold text-brand-green">Remove black boxes</button>
      </div>
    </div>
  );
}
