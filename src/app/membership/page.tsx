import type { Metadata } from "next";
import Dashboard from "@/components/Dashboard";
import PageBanner from "@/components/PageBanner";
import Membership from "@/components/Membership";
import { getSession } from "@/lib/server/auth";
import { getMember } from "@/lib/server/members";

export const metadata: Metadata = { title: "Membership — AVAM Foundation" };

export default async function MembershipPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const session = await getSession();
  const member = session?.role === "member" ? await getMember(session.userId) : undefined;
  if (member) return <Dashboard member={member} welcome={!!(await searchParams).welcome} />;
  return (
    <>
      <PageBanner title="Membership" subtitle="Become a member and get your AVAM Foundation Card." />
      <Membership />
    </>
  );
}
