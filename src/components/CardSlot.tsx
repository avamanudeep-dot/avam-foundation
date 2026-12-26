"use client";

import { useEffect, useState, type ReactNode } from "react";
import MembershipCard from "@/components/MembershipCard";
import type { Member } from "@/lib/server/members";

// Shows the sample card to visitors and their own card to a logged in member.
export default function CardSlot({ children }: { children: ReactNode }) {
  const [member, setMember] = useState<Member | null>(null);

  useEffect(() => {
    fetch("/api/my-card", { cache: "no-store" }).then((r) => r.json()).then((d) => setMember(d.member)).catch(() => {});
    // logging out from this same page must take the card away at once
    const clear = () => setMember(null);
    window.addEventListener("avam:logout", clear);
    return () => window.removeEventListener("avam:logout", clear);
  }, []);

  return member ? <div className="relative w-full"><MembershipCard member={member} /></div> : children;
}
