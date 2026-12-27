"use client";

import { useState } from "react";
import type { Details } from "@/lib/help";

type Props = { requestId: string; date: string; mobile: string; category: string; amount: number; details: Details; signature: string };
const W = 1240, H = 1754, M = 100; // A4 at 150 dots per inch

// The letter is drawn in the browser, so names written in Telugu print correctly, then wrapped into a PDF file.
async function makePdf(p: Props) {
  const d = p.details;
  const signature = new Image();
  signature.src = p.signature;
  await signature.decode();
  const pages: HTMLCanvasElement[] = [];
  let ctx!: CanvasRenderingContext2D;
  let y = 0;
  const newPage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14572c"; ctx.lineWidth = 4; ctx.strokeRect(40, 40, W - 80, H - 80);
    pages.push(canvas);
    y = 120;
  };
  const room = (height: number) => { if (y + height > H - M) newPage(); };
  const centre = (value: string, size: number, colour = "#0b4a24") => {
    ctx.font = `bold ${size}px serif`; ctx.fillStyle = colour; ctx.textAlign = "center";
    ctx.fillText(value, W / 2, y); ctx.textAlign = "left"; y += size * 1.5;
  };
  const write = (value: string, bold = false, size = 25) => {
    ctx.font = `${bold ? "bold " : ""}${size}px sans-serif`;
    for (const paragraph of value.split("\n")) {
      let line = "";
      const flush = () => { room(size * 1.6); ctx.font = `${bold ? "bold " : ""}${size}px sans-serif`; ctx.fillStyle = "#10251a"; ctx.fillText(line, M, y); y += size * 1.6; };
      for (let word of paragraph.split(" ")) {
        while (ctx.measureText(word).width > W - 2 * M) { let n = word.length; while (ctx.measureText(word.slice(0, n)).width > W - 2 * M) n--; if (line) flush(); line = word.slice(0, n); flush(); line = ""; word = word.slice(n); }
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width > W - 2 * M) { flush(); line = word; } else line = next;
      }
      flush();
    }
  };
  const heading = (value: string) => { y += 14; room(60); write(value, true, 28); };

  newPage();
  centre("JAI VASAVI – JAI JAI VASAVI", 28, "#9a6b00");
  centre("AVAM HELPING HANDS", 46);
  centre("Registration No. 343/2019", 24, "#444");
  write(`Request ID: ${p.requestId}`, true);
  write(`Application date: ${p.date}`);
  heading("Request for Help");
  write("To\nAVAM Foundation,\nI request the support of AVAM Helping Hands for my family. My details are given below.");
  heading("Applicant details");
  write(`Name: ${d.firstName} ${d.surname}    Age: ${d.age}${d.gothram ? `    Gothram: ${d.gothram}` : ""}`);
  write(`Mobile number: ${p.mobile}${d.membershipId ? `    Membership ID: ${d.membershipId}` : ""}`);
  write(`Address: ${d.address}\nMandal: ${d.mandal}, District: ${d.district}, ${d.state} - ${d.pin}`);
  heading("Family details");
  write(`Situation: ${d.situation}    Members: ${d.familyCount}    Monthly income: ₹${Number(d.income).toLocaleString("en-IN")}\nHouse: ${d.ownership}, ${d.houseType}`);
  d.family.forEach((m, i) => write(`${i + 1}. ${m.name}${m.age ? `, ${m.age} years` : ""}${m.relation ? `, ${m.relation}` : ""}`));
  heading("Support required");
  write(`${p.category} — ₹${p.amount.toLocaleString("en-IN")}`);
  heading("Problem description");
  write(d.problem);
  y += 20;
  write("I declare that the information given above is genuine, and I agree to verification and a home enquiry if required.");
  room(300);
  y += 20;
  ctx.drawImage(signature, W - M - 450, y, 450, 120);
  y += 160;
  ctx.textAlign = "right"; ctx.font = "24px sans-serif"; ctx.fillStyle = "#10251a";
  ctx.fillText(`Applicant signature — ${d.firstName} ${d.surname}`, W - M, y); y += 40;
  ctx.fillText(`Mobile: ${p.mobile}`, W - M, y); y += 60;
  ctx.textAlign = "left";
  centre("@Aryavysyamuddhubidda", 24, "#9a6b00");

  // a minimal PDF: one JPEG picture on each A4 page
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: string | Uint8Array) => { const bytes = typeof chunk === "string" ? encoder.encode(chunk) : chunk; parts.push(bytes); length += bytes.length; };
  const object = (id: number, body: string, stream?: Uint8Array) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${body}\n`);
    if (stream) { push("stream\n"); push(stream); push("\nendstream\n"); }
    push("endobj\n");
  };
  push("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  pages.forEach((page, i) => {
    const id = 3 + i * 3;
    const jpeg = Uint8Array.from(atob(page.toDataURL("image/jpeg", 0.9).split(",")[1]), (c) => c.charCodeAt(0));
    const content = encoder.encode("q 595 0 0 842 0 0 cm /Im Do Q");
    object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
    object(id + 1, `<< /Length ${content.length} >>`, content);
    object(id + 2, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  });
  const start = length;
  const count = 3 + pages.length * 3;
  push(`xref\n0 ${count}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

export default function LetterDownload(props: Props) {
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    const url = URL.createObjectURL(await makePdf(props));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${props.requestId}-request-letter.pdf`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setBusy(false);
  }
  return <button type="button" onClick={download} disabled={busy} className="rounded-xl border border-brand-green bg-white px-5 py-2.5 text-sm font-bold text-brand-green disabled:opacity-60">{busy ? "Preparing…" : "Download Request Letter (PDF)"}</button>;
}
