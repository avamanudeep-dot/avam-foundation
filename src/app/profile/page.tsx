import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MemberSummary, card } from "@/components/MemberDetails";
import PhotoForm from "@/components/PhotoForm";
import MembershipCard from "@/components/MembershipCard";
import MissingDetailsForm from "@/components/MissingDetailsForm";
import { getSession } from "@/lib/server/auth";
import { getMember, getPurchases } from "@/lib/server/members";

export const metadata: Metadata = { title: "My Profile — AVAM Foundation" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const session = await getSession();
  if (session?.role === "admin") redirect("/admin");
  const member = session && await getMember(session.userId);
  if (!member) redirect("/login");

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="mb-5 font-display text-3xl font-bold text-[#073c2c]">My Profile</h1>
      {(await searchParams).welcome && <p className="mb-4 rounded-xl bg-emerald-100 px-4 py-3 text-sm font-semibold text-emerald-900">Welcome to AVAM Foundation! Your membership ID is {member.membership_id}.</p>}
      <div className="mx-auto mb-6 max-w-3xl">
        <MembershipCard member={member} />
      </div>
      {(!member.surname || !member.dob) && <div className={`${card} mb-4`}><MissingDetailsForm surname={!member.surname} dob={!member.dob} /></div>}
      <MemberSummary member={member} purchases={await getPurchases(member.id)} />
      <div className={`${card} mt-4`}>
        <PhotoForm />
      </div>
    </section>
  );
}
