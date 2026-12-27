import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MemberSummary, card } from "@/components/MemberDetails";
import PhotoForm from "@/components/PhotoForm";
import MembershipCard from "@/components/MembershipCard";
import MissingDetailsForm from "@/components/MissingDetailsForm";
import { getSession } from "@/lib/server/auth";
import { listRequests } from "@/lib/server/help";
import { db } from "@/lib/server/db";
import { getMember, getPurchases } from "@/lib/server/members";

export const metadata: Metadata = { title: "My Profile — AVAM Foundation" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const session = await getSession();
  if (session?.role === "admin") redirect("/admin");
  const member = session && await getMember(session.userId);
  if (!member) redirect("/login");

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-[#073c2c]">My Profile</h1>
        {((await listRequests({ volunteerId: member.id })).length > 0 || (await (await db())`SELECT 1 FROM merit_applications WHERE volunteer_id = ${member.id} LIMIT 1`).length > 0) && <Link href="/volunteer" className="ml-auto text-sm font-semibold text-brand-green underline">Volunteer cases</Link>}
        <Link href="/my-club" className="rounded-xl bg-brand-green px-5 py-2.5 text-sm font-semibold text-white">My Club &amp; Donations</Link>
      </div>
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
