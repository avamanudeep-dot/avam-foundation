import type { Metadata } from "next";
import Link from "next/link";
import BirthdayPanel, { BirthdayBell } from "@/components/Birthdays";
import DeleteMember from "@/components/DeleteMember";
import EditMember from "@/components/EditMember";
import { card, formatDate } from "@/components/MemberDetails";
import { idText } from "@/lib/fees";
import { memberTitle } from "@/lib/member-options";
import { requireAdmin } from "@/lib/server/auth";
import { getBirthdays } from "@/lib/server/birthdays";
import { memberTotals, searchMembers } from "@/lib/server/members";

export const metadata: Metadata = { title: "Admin — AVAM Foundation" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const q = String((await searchParams).q ?? "").slice(0, 100);
  const members = await searchMembers(q);
  const totals = await memberTotals();
  const birthdays = await getBirthdays();
  const stats = [["Total registered", totals.registered], ["Members with an ID", totals.joined], ["Not finished joining", totals.registered - totals.joined]] as const;

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-[#073c2c]">Admin Dashboard</h1>
        <BirthdayBell data={birthdays} />
      </div>
      <p className="mt-1 text-sm text-slate-500">Search a member, then open them to check details and record a club purchase.</p>
      <ul className="mt-4 grid grid-cols-3 gap-3">
        {stats.map(([label, value]) => (
          <li key={label} className={card}>
            <span className="block text-3xl font-extrabold text-[#06331f]">{value.toLocaleString("en-IN")}</span>
            <span className="text-xs font-semibold text-slate-500">{label}</span>
          </li>
        ))}
      </ul>
      <Link href="/admin/media" className="mt-3 inline-block rounded-xl border border-brand-green bg-white px-4 py-2 text-sm font-semibold text-brand-green">Manage photos &amp; videos</Link>
      <Link href="/admin/draw" className="ml-2 mt-3 inline-block rounded-xl border border-brand-green bg-white px-4 py-2 text-sm font-semibold text-brand-green">Monthly Lucky Draw</Link>
      {[["/admin/ids", "Membership ID Management"], ["/admin/memberships", "Membership Payments"], ["/admin/donations", "Club Donations"], ["/admin/special-days", "Special Day Donations"], ["/admin/helping-hands", "Helping Hands"], ["/admin/merit", "Merit & Recognition"], ["/admin/activities", "Activity Reports"], ["/admin/payment-settings", "Payment Settings"]].map(([href, label]) => (
        <Link key={href} href={href} className="ml-2 mt-3 inline-block rounded-xl border border-brand-green bg-white px-4 py-2 text-sm font-semibold text-brand-green">{label}</Link>
      ))}
      <Link href="/admin/birthdays" className="relative ml-2 mt-3 inline-block rounded-xl border border-brand-green bg-white px-4 py-2 text-sm font-semibold text-brand-green">
        🎂 Birthday Notifications
        {birthdays.today.length > 0 && <span aria-label={`${birthdays.today.length} today`} className="absolute -right-2 -top-2 min-w-5 rounded-full bg-rose-600 px-1 text-center text-xs font-bold leading-5 text-white">{birthdays.today.length}</span>}
      </Link>
      <BirthdayPanel data={birthdays} />
      <form className="mt-5 flex gap-2">
        <input name="q" defaultValue={q} aria-label="Search members" placeholder="Membership ID, name, mobile or email" className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm" />
        <button className="rounded-xl bg-brand-green px-6 text-sm font-semibold text-white">Search</button>
      </form>
      <div className={`${card} mt-4 overflow-x-auto`}>
        {members.length === 0 ? <p className="text-sm text-slate-500">{q ? "No member matches that search." : "No members have registered yet."}</p> : (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs text-slate-400">
              <tr>{["Membership ID", "Name", "Title", "Mobile", "Email", "Status", "Joined", ""].map((h) => <th key={h} className="pb-2 pr-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-t border-emerald-50">
                  <td className="py-3 pr-3"><Link href={`/admin/members/${m.membership_id}`} className="font-bold text-brand-green underline">{idText(m.membership_id)}</Link></td>
                  <td className="pr-3">{m.name}</td><td className="pr-3">{memberTitle(m) || "—"}</td><td className="pr-3">{m.mobile}</td><td className="pr-3">{m.email}</td><td className="pr-3">{m.status}</td><td className="pr-3">{formatDate(m.joined_at)}</td>
                  <td><div className="flex items-center gap-3"><EditMember member={m} /><DeleteMember id={m.id} name={m.name} /></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
