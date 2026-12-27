"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return <button type="button" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))} className="rounded-lg border border-green-800 px-3 py-1 text-xs font-bold text-green-900">{copied ? "Copied" : "Copy"}</button>;
}

// Asks the server for the latest status every 20 seconds.
export function StatusCheck() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 20_000);
    return () => clearInterval(timer);
  }, [router]);
  return <button type="button" onClick={() => router.refresh()} className="rounded-xl bg-green-900 px-5 py-2.5 text-sm font-bold text-white">Check Payment Status</button>;
}

export function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="rounded-xl bg-green-900 px-5 py-2.5 text-sm font-bold text-white print:hidden">Download / Print Receipt</button>;
}
