import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { User } from "lucide-react";
import { card } from "@/components/MemberDetails";
import PhotoForm from "@/components/PhotoForm";
import ProfileForm from "@/components/ProfileForm";
import { memberTitle } from "@/lib/member-options";
import { getSession } from "@/lib/server/auth";
import { getMember } from "@/lib/server/members";

export const metadata: Metadata = { title: "Edit Profile — AVAM Foundation" };

export default async function ProfilePage() {
  const session = await getSession();
  if (session?.role === "admin") redirect("/admin");
  const member = session && await getMember(session.userId);
  if (!member) redirect("/login");

  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8">
      <Link href="/membership" className="text-sm font-semibold text-brand-green">← My Membership</Link>
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">Edit Profile</h1>
      <div className={`${card} flex flex-wrap items-center gap-4`}>
        {member.has_photo ? <Image src={`/api/photo/${member.id}`} alt={member.name} width={88} height={88} unoptimized className="h-22 w-22 rounded-2xl object-cover" /> : <span className="flex h-22 w-22 items-center justify-center rounded-2xl bg-brand-green-pale text-brand-green"><User size={36} /></span>}
        <PhotoForm />
        {memberTitle(member) && <p className="w-full text-sm font-semibold text-brand-green">{memberTitle(member)}</p>}
      </div>
      <div className={card}><ProfileForm member={member} /></div>
    </section>
  );
}
