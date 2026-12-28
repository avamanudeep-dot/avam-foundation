import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, User } from "lucide-react";
import { ClubIcon, ProcessPanel, ProgressSteps } from "@/components/ClubBits";
import EnrollForm from "@/components/EnrollForm";
import PhotoForm from "@/components/PhotoForm";
import { getSession } from "@/lib/server/auth";
import { availableSlots, findClub } from "@/lib/server/donations";
import { getMember, getPurchases } from "@/lib/server/members";
import { getSettings, paymentsReady } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Club Enrollment — AVAM Foundation" };

export default async function EnrollPage({ params }: { params: Promise<{ slug: string }> }) {
  const club = findClub((await params).slug);
  if (!club) notFound();
  const session = await getSession();
  if (!session) redirect(`/login?next=/clubs/${club.slug}`);
  const member = session.role === "member" ? await getMember(session.userId) : undefined;
  const owned = member ? (await getPurchases(member.id)).some((p) => !p.cancelled_at && p.club_slug === club.slug) : false;
  const slots = (await availableSlots())?.[club.slug] ?? 0;
  const ready = paymentsReady(await getSettings());

  const rows = member && [
    ["Membership ID", member.membership_id], ["District", member.district],
    ["Full Name", `${member.name} ${member.surname}`], ["Mandal", member.mandal],
    ["Mobile Number", `+91 ${member.mobile}`], ["Blood Group", member.blood_group],
    ["Email ID", member.email], ["Marital Status", member.marital_status],
  ];

  return (
    <section className="mx-auto w-full max-w-6xl space-y-5 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-[#06331f]">Club Enrollment</h1>
          <p className="text-sm text-slate-600">Complete your details, review the auto-fetched information and proceed to donate.</p>
        </div>
        <Link href="/clubs" className="flex items-center gap-2 rounded-xl border border-green-800 px-4 py-2 text-sm font-bold text-green-900"><ArrowLeft size={16} /> Back to Clubs</Link>
      </div>
      <ProgressSteps current={1} />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="order-2 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm lg:order-1">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-800"><User size={28} /></span>
            <div><h2 className="text-2xl font-bold text-[#06331f]">Member Verification</h2><p className="text-sm text-slate-600">Enter your Membership ID to fetch your registered details automatically.</p></div>
          </div>
          {!member ? <p className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">You are logged in as admin. Log in with a member account to join a club.</p>
            : owned ? <p className="rounded-xl bg-green-100 px-4 py-3 text-sm text-green-900">You are already a member of {club.name}. <Link href="/my-club" className="font-bold underline">Open My Club</Link> to pay this month&apos;s donation.</p>
            : (
              <>
                {!ready && <p className="mb-4 rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">Online donations are not open yet. Please try again later.</p>}
                {slots === 0 && <p className="mb-4 rounded-xl bg-rose-100 px-4 py-3 text-sm font-semibold text-rose-800">Club Full</p>}
                {!member.has_photo && (
                  <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                    <p className="font-bold">Add your photo to join this club.</p>
                    <p>Logged in members see it in the club members list.</p>
                    <PhotoForm label="Your photo" />
                  </div>
                )}
                <EnrollForm club={club.slug} amount={club.amount} membershipId={member.membership_id} full={slots === 0 || !ready || !member.has_photo} details={
                  <div className="overflow-hidden rounded-xl border border-green-100">
                    <h3 className="bg-green-50 px-4 py-2 font-bold text-green-900">Member Details <span className="text-sm font-semibold text-slate-700">(Auto-Fetched)</span></h3>
                    <div className="flex flex-col gap-4 p-4 sm:flex-row">
                      {member.has_photo
                        ? <Image src={`/api/photo/${member.id}`} alt={member.name} width={120} height={140} unoptimized className="h-36 w-28 shrink-0 rounded-xl object-cover" />
                        : <span className="flex h-36 w-28 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-800"><User size={44} /></span>}
                      <dl className="grid min-w-0 flex-1 content-start gap-x-6 md:grid-cols-2">
                        {rows && rows.map(([label, value]) => (
                          <div key={label} className="flex gap-3 border-b border-slate-100 py-2 text-sm">
                            <dt className="w-28 shrink-0 text-slate-600">{label}</dt>
                            <dd className="min-w-0 break-words font-semibold text-slate-900">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                } />
              </>
            )}
        </div>
        <div className="order-1 space-y-4 lg:order-2">
          <div className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-3">
              <ClubIcon slug={club.slug} />
              <div><p className="text-xl font-extrabold text-[#062016]">{club.name}</p><p className="text-sm text-slate-600">Monthly Social Impact Initiative</p></div>
            </div>
            <p className="rounded-xl bg-green-50 py-3 text-center text-4xl font-extrabold text-green-900">₹{club.amount.toLocaleString("en-IN")} <span className="text-lg font-medium text-slate-700">/ month</span></p>
            <div className="flex flex-wrap justify-between gap-2 text-sm font-semibold">
              <span className="rounded-lg bg-amber-50 px-3 py-1.5">Registration Limit: {club.limit}</span>
              <span className="rounded-lg bg-green-100 px-3 py-1.5">Available Slots: {slots}</span>
            </div>
          </div>
          <ProcessPanel />
        </div>
      </div>
    </section>
  );
}
