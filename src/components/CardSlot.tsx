"use client";

import { useEffect, useState, type ReactNode } from "react";
import MembershipCard from "@/components/MembershipCard";
import type { Member } from "@/lib/server/members";

// Visitors see the membership details and sample card; a logged in member sees only their own card.
export default function CardSlot({ children }: { children: ReactNode }) {
  const [member, setMember] = useState<Member | null>(null);

  useEffect(() => {
    fetch("/api/my-card", { cache: "no-store" }).then((r) => r.json()).then((d) => setMember(d.member)).catch(() => {});
    // logging out from this same page must take the card away at once
    const clear = () => setMember(null);
    window.addEventListener("avam:logout", clear);
    return () => window.removeEventListener("avam:logout", clear);
  }, []);

  return member ? <div className="mx-auto w-full max-w-[520px] [&>div>div:last-child]:justify-center"><MembershipCard member={member} /></div> : children;
}
