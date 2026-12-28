import type { Metadata } from "next";
import Dashboard from "@/components/Dashboard";
import PageBanner from "@/components/PageBanner";
import Membership from "@/components/Membership";
import FeePayment from "@/components/FeePayment";
import FeePhases from "@/components/FeePhases";
import ChooseMembership from "@/components/ChooseMembership";
import { joinedCount, offer } from "@/lib/server/joining";
import { isActivated } from "@/lib/fees";
import { getSession } from "@/lib/server/auth";
import { getMember } from "@/lib/server/members";

export const metadata: Metadata = { title: "Membership — AVAM Foundation" };

export default async function MembershipPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const session = await getSession();
  const member = session?.role === "member" ? await getMember(session.userId) : undefined;
  if (member?.fee_status === "choose") return <ChooseMembership member={member} />;
  if (member && !isActivated(member)) return <FeePayment member={member} />;
  if (member) return <Dashboard member={member} welcome={!!(await searchParams).welcome} />;
  return (
    <>
      <PageBanner title="Membership" subtitle="Become a member and get your AVAM Foundation Card." />
      {process.env.DATABASE_URL && <FeePhases offer={await offer()} joined={await joinedCount()} />}
      <Membership />
    </>
  );
}
