import type { Metadata } from "next";
import Link from "next/link";
import DrawForm from "@/components/DrawForm";
import { card } from "@/components/MemberDetails";
import { CLUBS } from "@/lib/clubs";
import { currentMonth, monthName } from "@/lib/month";
import { requireAdmin } from "@/lib/server/auth";
import { eligibleCounts, winnersOf } from "@/lib/server/draw";

export const metadata: Metadata = { title: "Lucky Draw — AVAM Foundation" };

export default async function DrawPage() {
  await requireAdmin();
  const month = currentMonth();
  const [winners, counts] = await Promise.all([winnersOf(month), eligibleCounts()]);

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10">
      <Link href="/admin" className="text-sm font-semibold text-brand-green">← Admin Dashboard</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-[#073c2c]">Lucky Draw — {monthName(month)}</h1>
      <p className="mt-1 text-sm text-slate-500">One winner for each club every month (15th – 20th). The website picks by luck from the active members of that club. The winner is shown to everyone on the Clubs page.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CLUBS.map(({ slug, name }) => {
          const winner = winners.find((w) => w.club_slug === slug);
          const entries = counts[slug] ?? 0;
          return (
            <div key={slug} className={card}>
              <h2 className="font-bold text-[#06261a]">{name}</h2>
              <p className="text-sm text-slate-500">{entries} {entries === 1 ? "member" : "members"} in this club</p>
              {winner ? (
                <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  🎉 <Link href={`/admin/members/${winner.membership_id}`} className="font-bold underline">{winner.membership_id}</Link> — {winner.name} {winner.surname}
                </p>
              ) : <DrawForm club={slug} clubName={name} entries={entries} />}
            </div>
          );
        })}
      </div>
    </section>
  );
}
