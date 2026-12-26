import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import Membership from "@/components/Membership";

export const metadata: Metadata = { title: "Membership — AVAM Foundation" };

export default function MembershipPage() {
  return (
    <>
      <PageBanner title="Membership" subtitle="Become a member and get your AVAM Foundation Card." />
      <Membership />
    </>
  );
}
