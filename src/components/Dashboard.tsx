import Link from "next/link";
import { Award, Gift, HandHeart, Users, type LucideIcon } from "lucide-react";
import { enroll } from "@/app/donation-actions";
import ActionForm from "@/components/ActionForm";
import { ClubIcon } from "@/components/ClubBits";
import { formatDate } from "@/components/MemberDetails";
import MembershipCard from "@/components/MembershipCard";
import type { ClubSlug } from "@/lib/clubs";
import { rupees, STATUSES } from "@/lib/help";
import { memberTitle } from "@/lib/member-options";
import { KINDS, statusName, type Kind } from "@/lib/merit";
import { currentMonth, LAST_PAY_DAY, monthName, nextMonth } from "@/lib/month";
import { db } from "@/lib/server/db";
import { createMonthRecords, listDonations, statusLabel } from "@/lib/server/donations";
import { getPurchases, type Member } from "@/lib/server/members";

const panel = "rounded-2xl border border-emerald-900/10 bg-white p-5";
const heading = "font-display text-xl font-bold text-[#073c2c]";
const link = "text-sm font-bold text-brand-green underline";
const VERIFY: Record<string, string> = { approved: "Verified", pending: "Pending verification", rejected: "Rejected" };
const TONE: Record<string, string> = { approved: "bg-emerald-100 text-emerald-800", pending: "bg-amber-100 text-amber-800", rejected: "bg-rose-100 text-rose-700" };
const QUICK: [string, string, string, LucideIcon][] = [
  ["/clubs", "Explore AVAM Clubs", "Join a monthly giving club", Users],
  ["/support/contribute", "Special Day Donations", "Celebrate by giving", Gift],
  ["/helping-hands", "Support a Family", "Help a family in need", HandHeart],
  ["/merit", "Merit & Recognition", "Awards and applications", Award],
];

type Gave = { key: string; at: string; category: string; amount: number; status: string; href: string };
type Application = { ref: string; type: string; status: string; at: string; href: string };

export default async function Dashboard({ member, welcome }: { member: Member; welcome: boolean }) {
  await createMonthRecords();
  const sql = await db();
  const month = currentMonth();
  const [purchases, donations, special, help, requests, merit, selected, [{ activities }], [{ volunteering }]] = await Promise.all([
    getPurchases(member.id),
    listDonations({ memberId: member.id }),
    sql<{ ref: string; occasion: string; amount: number; status: string; at: string }[]>`SELECT ref, occasion, amount, status, coalesce(submitted_at, created_at) AS at FROM special_donations WHERE member_id = ${member.id} AND status <> 'due'`,
    sql<{ ref: string; case_ref: string; amount: number; status: string; at: string }[]>`SELECT d.ref, r.ref AS case_ref, d.amount, d.status, d.created_at AS at FROM help_donations d JOIN help_requests r ON r.id = d.request_id WHERE d.member_id = ${member.id}`,
    sql<{ ref: string; status: string; at: string }[]>`SELECT ref, status, created_at AS at FROM help_requests WHERE member_id = ${member.id}`,
    sql<{ ref: string; kind: Kind; status: string; at: string; student: string }[]>`SELECT ref, kind, status, created_at AS at, details->>'name' AS student FROM merit_applications WHERE member_id = ${member.id}`,
    sql<{ club_slug: string }[]>`SELECT club_slug FROM lucky_draws WHERE member_id = ${member.id} AND month = ${month} AND published`,
    sql<{ activities: number }[]>`SELECT count(*)::int AS activities FROM activities a JOIN lucky_draws d ON d.id = a.draw_id WHERE d.member_id = ${member.id} AND a.status = 'Approved'`,
    sql<{ volunteering: boolean }[]>`SELECT EXISTS (SELECT 1 FROM help_requests WHERE volunteer_id = ${member.id}) OR EXISTS (SELECT 1 FROM merit_applications WHERE volunteer_id = ${member.id}) AS volunteering`,
  ]);

  const clubs = purchases.filter((p) => !p.cancelled_at);
  const joining = donations.filter((d) => (d.status === "pending" || d.status === "rejected") && !clubs.some((c) => c.club_slug === d.club_slug));
  const history: Gave[] = [
    ...donations.filter((d) => d.status !== "due").map((d) => ({ key: d.ref, at: d.submitted_at ?? d.decided_at ?? `${d.month}-01`, category: `${d.club_name} · ${monthName(d.month)}`, amount: d.amount, status: d.status, href: `/receipt/${d.ref}` })),
    ...special.map((d) => ({ key: d.ref, at: d.at, category: `Special Day · ${d.occasion}`, amount: d.amount, status: d.status, href: `/support/contribute/${d.ref}` })),
    ...help.map((d) => ({ key: d.ref, at: d.at, category: `Helping Hands · ${d.case_ref}`, amount: d.amount, status: d.status, href: `/helping-hands/donation/${d.ref}` })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const applications: Application[] = [
    ...requests.map((r) => ({ ref: r.ref, type: "Helping Hands", status: STATUSES[r.status as keyof typeof STATUSES] ?? r.status, at: r.at, href: `/helping-hands/request/${r.ref}` })),
    ...merit.map((m) => ({ ref: m.ref, type: `${KINDS[m.kind]} · ${m.student}`, status: statusName(m.kind, m.status), at: m.at, href: `/merit/application/${m.ref}` })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const total = history.filter((d) => d.status === "approved").reduce((n, d) => n + d.amount, 0);
  const info = [
    ["Membership ID", member.membership_id], ["Membership title", memberTitle(member)], ["Member since", formatDate(member.joined_at)], ["Mobile", member.mobile], ["Email", member.email],
    ["Blood group", member.blood_group], ["Address", [member.house_no, member.village, member.mandal, member.district, member.pincode].filter(Boolean).join(", ")],
  ];

  return (
    <section className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#073c2c] sm:text-3xl">Welcome, {[member.name, member.surname].filter(Boolean).join(" ")}</h1>
          <p className="text-sm text-slate-500">My Membership Dashboard</p>
        </div>
        {volunteering && <Link href="/volunteer" className={link}>Volunteer cases</Link>}
      </div>
      {welcome && <p className="rounded-xl bg-emerald-100 px-4 py-3 text-sm font-semibold text-emerald-900">Welcome to AVAM Foundation! Your membership ID is {member.membership_id}.</p>}

      <div className="grid items-start gap-5 lg:grid-cols-[1.15fr_1fr]">
        <MembershipCard member={member} />
        <div className={panel}>
          <div className="flex items-center justify-between gap-3">
            <h2 className={heading}>Membership details</h2>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${member.status === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"}`}>{member.status}</span>
          </div>
          <dl className="mt-2 divide-y divide-emerald-900/5">
            {info.map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-2 text-sm"><dt className="shrink-0 text-slate-500">{label}</dt><dd className="min-w-0 break-words text-right font-semibold text-slate-800">{value}</dd></div>)}
          </dl>
          <Link href="/profile" className="mt-3 inline-block rounded-xl border border-brand-green px-5 py-2.5 text-sm font-bold text-brand-green">Edit Profile</Link>
          {!member.dob && <p className="mt-2 text-sm text-amber-700">Please add your date of birth in Edit Profile.</p>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[["Verified donations", rupees(total)], ["Clubs joined", String(clubs.length)], ["Social service activities", String(activities)]].map(([label, value]) => (
          <div key={label} className={`${panel} px-3 text-center sm:px-5`}><p className="text-lg font-extrabold text-brand-green sm:text-2xl">{value}</p><p className="text-xs text-slate-500">{label}</p></div>
        ))}
      </div>

      <nav aria-label="Quick access" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {QUICK.map(([href, title, text, Icon]) => (
          <Link key={href} href={href} className={`${panel} hover:border-brand-green`}>
            <Icon size={22} className="text-[#b8901f]" /><p className="mt-2 text-sm font-bold text-[#073c2c]">{title}</p><p className="text-xs text-slate-500">{text}</p>
          </Link>
        ))}
      </nav>

      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className={heading}>My Clubs</h2><p className="text-xs text-slate-500">Monthly donations must be paid by the {LAST_PAY_DAY}th of every month.</p></div>
        {clubs.length === 0 && joining.length === 0 && <p className={`${panel} text-sm text-slate-600`}>You have not joined a club yet. <Link href="/clubs" className={link}>See the clubs</Link></p>}
        {joining.map((d) => <p key={d.ref} className={`${panel} flex flex-wrap justify-between gap-3 text-sm`}><span><b>{d.club_name}</b> — first payment: {statusLabel(d)}</span><Link href={`/donate/${d.ref}`} className={link}>View</Link></p>)}
        {clubs.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {clubs.map((c) => {
              const now = donations.find((d) => d.club_slug === c.club_slug && d.month === month);
              const status = now ? statusLabel(now) : "Due";
              const unpaid = status !== "Paid" && status !== "Pending Verification";
              const overdue = donations.filter((d) => d.club_slug === c.club_slug && d.month < month && (d.status === "due" || d.status === "rejected"));
              return (
                <div key={c.id} className={panel}>
                  <div className="flex items-center gap-3"><ClubIcon slug={c.club_slug as ClubSlug} /><div><h3 className="font-bold">{c.club_name}</h3><p className="text-xs text-slate-500">Active since {formatDate(c.purchased_at)}</p></div></div>
                  <dl className="mt-3 space-y-1.5 text-sm">
                    {[["Monthly donation", rupees(c.amount)], [`Payment (${monthName(month)})`, status], ["Next payment due", `${LAST_PAY_DAY} ${monthName(unpaid ? month : nextMonth(month))}`], ["Lucky draw", selected.some((s) => s.club_slug === c.club_slug) ? "You are selected" : "Not selected / not announced"]].map(([label, value]) => <div key={label} className="flex justify-between gap-3"><dt className="text-slate-500">{label}</dt><dd className="text-right font-semibold">{value}</dd></div>)}
                  </dl>
                  {unpaid && <ActionForm action={enroll} submit="Donate Now" className="mt-3"><input type="hidden" name="club" value={c.club_slug} /><input type="hidden" name="agree" value="on" /></ActionForm>}
                  {overdue.map((o) => <p key={o.ref} className="mt-2 text-sm text-rose-700">{monthName(o.month)} is unpaid. <Link href={`/donate/${o.ref}`} className="font-bold underline">Pay</Link></p>)}
                </div>
              );
            })}
          </div>
        )}
        {clubs.length > 0 && <Link href="/my-club" className={link}>Lucky draw updates and activity reports</Link>}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className={panel}>
          <h2 className={heading}>Donation History</h2>
          {history.length === 0 ? <p className="mt-2 text-sm text-slate-500">No donations yet.</p> : (
            <ul className="mt-2 max-h-96 divide-y divide-emerald-900/5 overflow-y-auto">
              {history.map((d) => (
                <li key={d.key} className="flex justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0"><p className="break-words font-semibold">{d.category}</p><p className="text-xs text-slate-500">{formatDate(d.at)}</p></div>
                  <div className="shrink-0 text-right"><p className="font-bold">{rupees(d.amount)}</p><p className={`ml-auto w-fit rounded-full px-2 py-0.5 text-[11px] font-bold ${TONE[d.status] ?? ""}`}>{VERIFY[d.status] ?? d.status}</p>{d.status === "approved" && <Link href={d.href} className="text-xs font-bold text-brand-green underline">Acknowledgement</Link>}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={panel}>
          <h2 className={heading}>My Applications</h2>
          {applications.length === 0 ? <p className="mt-2 text-sm text-slate-500">No applications yet.</p> : (
            <ul className="mt-2 divide-y divide-emerald-900/5">
              {applications.map((a) => (
                <li key={a.ref} className="flex justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0"><p className="break-words font-semibold">{a.type}</p><p className="text-xs text-slate-500">{a.ref} · {formatDate(a.at)}</p><p className="text-xs font-bold text-amber-700">{a.status}</p></div>
                  <Link href={a.href} className={`shrink-0 ${link}`}>Track</Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-slate-500">Applied without logging in? Track it once while logged in to add it here: <Link href="/helping-hands/track" className="font-bold underline">Helping Hands</Link> or <Link href="/merit/track" className="font-bold underline">Merit</Link>.</p>
        </div>
      </div>
    </section>
  );
}
