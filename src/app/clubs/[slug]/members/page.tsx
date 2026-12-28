/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { card, formatDate } from "@/components/MemberDetails";
import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { findClub } from "@/lib/server/donations";

export const metadata: Metadata = { title: "Club Members — AVAM Foundation" };

// Only logged in people see this: photo, name and membership ID. Never phone numbers or addresses.
export default async function ClubMembers({ params }: { params: Promise<{ slug: string }> }) {
  const club = findClub((await params).slug);
  if (!club) notFound();
  if (!(await getSession())) redirect(`/login?next=/clubs/${club.slug}/members`);
  const sql = await db();
  const members = await sql<{ id: number; has_photo: boolean; membership_id: string; name: string; surname: string; purchased_at: string }[]>`SELECT m.id, m.photo IS NOT NULL AS has_photo, m.membership_id, m.name, m.surname, p.purchased_at
    FROM club_purchases p JOIN members m ON m.id = p.member_id WHERE p.club_slug = ${club.slug} AND p.cancelled_at IS NULL AND m.status = 'Active' ORDER BY p.purchased_at, p.id`;

  return (
    <section className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8">
      <Link href="/clubs" className="text-sm font-semibold text-brand-green">← All clubs</Link>
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">{club.name} Members</h1>
      <p className="text-sm text-slate-600">{members.length} of {club.limit} places filled</p>
      <div className={card}>
        {members.length === 0 ? <p className="text-sm text-slate-500">No members yet.</p> : (
          <ol className="divide-y divide-emerald-900/5">
            {members.map((m, i) => (
              <li key={m.membership_id} className="flex items-center gap-3 py-3 text-sm">
                <span className="w-6 shrink-0 text-slate-400">{i + 1}</span>
                {m.has_photo
                  ? <img src={`/api/photo/${m.id}`} alt={`Photo of ${m.name}`} loading="lazy" className="h-12 w-12 shrink-0 rounded-full border border-emerald-900/10 object-cover" />
                  : <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-green-pale text-lg font-bold uppercase text-brand-green">{m.name.slice(0, 1)}</span>}
                <span className="min-w-0 flex-1"><b className="block break-words">{m.name} {m.surname}</b><span className="text-xs text-slate-500">{m.membership_id}</span></span>
                <span className="shrink-0 text-xs text-slate-500">Joined {formatDate(m.purchased_at)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
