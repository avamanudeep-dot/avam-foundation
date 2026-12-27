import type { Metadata } from "next";
import Link from "next/link";
import DrawForm from "@/components/DrawForm";
import { card } from "@/components/MemberDetails";
import { CLUBS } from "@/lib/clubs";
import { currentMonth, monthName } from "@/lib/month";
import { requireAdmin } from "@/lib/server/auth";
import { eligibleMembers, winnersOf } from "@/lib/server/draw";
import { getSettings } from "@/lib/server/settings";
import ActionForm from "@/components/ActionForm";
import { publishWinner } from "@/app/donation-actions";

export const metadata: Metadata = { title: "Lucky Draw — AVAM Foundation" };

export default async function DrawPage() {
  await requireAdmin();
  const month = currentMonth();
  const settings = await getSettings();
  const [winners, eligible] = await Promise.all([winnersOf(month), Promise.all(CLUBS.map((c) => eligibleMembers(c.slug, settings.late_eligible === "on")))]);

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10">
      <Link href="/admin" className="text-sm font-semibold text-brand-green">← Admin Dashboard</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-[#073c2c]">Lucky Draw — {monthName(month)}</h1>
      <p className="mt-1 text-sm text-slate-500">One winner for each club every month (15th – 20th). The website picks by luck from members whose payment for this month is approved. A winner is shown on the Clubs page only after you press Publish. The money is for a social service activity, not a cash prize.</p>
      {settings.lucky_draw !== "on" && <p className="mt-3 rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">The lucky draw is switched off. Turn it on in <Link href="/admin/payment-settings" className="font-bold underline">Payment Settings</Link> only after the foundation has confirmed it is legally allowed.</p>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CLUBS.map(({ slug, name }, i) => {
          const winner = winners.find((w) => w.club_slug === slug);
          const entries = settings.lucky_draw === "on" ? eligible[i].length : 0;
          return (
            <div key={slug} className={card}>
              <h2 className="font-bold text-[#06261a]">{name}</h2>
              <p className="text-sm text-slate-500">{eligible[i].length} paid {eligible[i].length === 1 ? "member" : "members"} this month</p>
              {winner ? (
                <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  🎉 <Link href={`/admin/members/${winner.membership_id}`} className="font-bold underline">{winner.membership_id}</Link> — {winner.name} {winner.surname}
                </p>
              ) : <DrawForm club={slug} clubName={name} entries={entries} />}
              {winner && (winner.published
                ? <p className="mt-2 text-xs font-semibold text-emerald-700">Published</p>
                : <ActionForm action={publishWinner} submit="Publish winner" className="mt-2"><input type="hidden" name="drawId" value={winner.id} /></ActionForm>)}
            </div>
          );
        })}
      </div>
    </section>
  );
}
