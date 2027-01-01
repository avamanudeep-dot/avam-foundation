/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Bell, Cake, User } from "lucide-react";
import { markBirthdaysRead } from "@/app/birthday-actions";
import DayWatcher from "@/components/DayWatcher";
import { card, formatDate } from "@/components/MemberDetails";
import { wishLink } from "@/lib/birthdays";
import type { CardType } from "@/lib/member-options";
import type { Birthday, getBirthdays } from "@/lib/server/birthdays";

type Data = Awaited<ReturnType<typeof getBirthdays>>;

const BADGE: Record<CardType, string> = { gold: "bg-[#f6e9bd] text-[#76570a]", silver: "bg-slate-200 text-slate-700", green: "bg-emerald-100 text-emerald-800" };
const when = (days: number) => (days === 0 ? "Birthday today 🎂" : days === 1 ? "Tomorrow" : days > 1 ? `In ${days} days` : "Earlier this month");

export function BirthdayBell({ data }: { data: Data }) {
  const unread = data.today.filter((p) => !p.read);
  return (
    <details className="relative">
      <summary aria-label={`Birthday notifications, ${unread.length} unread`} className="relative flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border border-brand-green bg-white text-brand-green [&::-webkit-details-marker]:hidden">
        <Bell size={20} />
        {unread.length > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-rose-600 px-1 text-center text-xs font-bold leading-5 text-white">{unread.length}</span>}
      </summary>
      <div className="absolute right-0 z-20 mt-2 max-h-96 w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-emerald-100 bg-white p-4 text-sm shadow-xl">
        <p className="font-bold text-[#093c2c]">{data.today.length} {data.today.length === 1 ? "birthday" : "birthdays"} today</p>
        <ul className="mt-1 divide-y divide-emerald-50">
          {data.today.map((p) => (
            <li key={p.id} className={`flex items-center justify-between gap-3 py-2 ${p.read ? "text-slate-400" : "font-semibold"}`}>
              <Link href={`/admin/members/${p.membershipId}`} className="min-w-0 break-words">🎂 {p.name}</Link>
              {p.read ? <span className="shrink-0 text-xs">Read</span> : (
                <form action={markBirthdaysRead} className="shrink-0">
                  <input type="hidden" name="memberId" value={p.id} />
                  <button className="text-xs font-bold text-brand-green underline">Mark read</button>
                </form>
              )}
            </li>
          ))}
        </ul>
        {unread.length > 1 && (
          <form action={markBirthdaysRead} className="mt-1">
            {unread.map((p) => <input key={p.id} type="hidden" name="memberId" value={p.id} />)}
            <button className="text-xs font-bold text-brand-green underline">Mark all as read</button>
          </form>
        )}
        <p className="mt-3 border-t border-emerald-100 pt-3 font-bold text-[#093c2c]">Upcoming, next 7 days</p>
        {data.upcoming.length === 0 ? <p className="mt-1 text-slate-500">None.</p> : (
          <ul className="mt-1 space-y-1">
            {data.upcoming.map((p) => <li key={p.id} className="flex justify-between gap-3"><span className="min-w-0 break-words">{p.name}</span><span className="shrink-0 text-slate-500">{when(p.days)}</span></li>)}
          </ul>
        )}
      </div>
    </details>
  );
}

function Person({ p }: { p: Birthday }) {
  const wish = wishLink(p.mobile, p.name, p.membershipId);
  const details = [["Date of birth", formatDate(p.dob)], [p.days > 0 ? "Turns" : "Age", String(p.age)], ["Mobile", p.mobile], ["Mandal", p.mandal], ["District", p.district]];
  return (
    <li className="rounded-2xl border border-emerald-100 p-4">
      <div className="flex items-center gap-3">
        {p.hasPhoto
          ? <img src={`/api/photo/${p.id}`} alt={p.name} loading="lazy" className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
          : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-green-pale text-brand-green"><User size={28} /></span>}
        <div className="min-w-0">
          <p className="break-words font-bold text-[#093c2c]">{p.name}</p>
          <p className="text-sm font-semibold text-brand-green">{p.membershipId}</p>
          <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${BADGE[p.card]}`}>{p.title}</span>
        </div>
      </div>
      <p className={`mt-3 text-sm font-bold ${p.days === 0 ? "text-rose-600" : "text-amber-700"}`}>{when(p.days)}</p>
      <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-2">
        {details.map(([label, value]) => <div key={label}><dt className="text-xs text-slate-400">{label}</dt><dd className="break-words text-sm font-semibold text-slate-800">{value}</dd></div>)}
      </dl>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={`/admin/members/${p.membershipId}`} className="rounded-xl border border-brand-green px-3 py-2 text-xs font-bold text-brand-green">View Profile</Link>
        {wish && <a href={wish} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-brand-green px-3 py-2 text-xs font-bold text-white">Send WhatsApp Wishes</a>}
      </div>
    </li>
  );
}

const People = ({ list, empty }: { list: Birthday[]; empty: string }) => (list.length === 0
  ? <p className="mt-2 text-sm text-slate-500">{empty}</p>
  : <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => <Person key={p.id} p={p} />)}</ul>);

export default function BirthdayPanel({ data, showMonth = false }: { data: Data; showMonth?: boolean }) {
  const counters = [["Today's Birthdays", data.today.length], ["Upcoming: Next 7 Days", data.upcoming.length], ["This Month's Birthdays", data.month.length]] as const;
  return (
    <div className={`${card} mt-4`}>
      <DayWatcher day={data.day} />
      <h2 className="flex items-center gap-2 text-lg font-bold text-[#093c2c]"><Cake size={22} className="text-[#b8901f]" /> Birthday Notifications</h2>
      <ul className="mt-3 grid grid-cols-3 gap-3">
        {counters.map(([label, value]) => (
          <li key={label} className="rounded-2xl bg-brand-green-pale p-3 text-center">
            <span className="block text-3xl font-extrabold text-[#06331f]">{value}</span>
            <span className="text-xs font-semibold text-slate-600">{label}</span>
          </li>
        ))}
      </ul>
      <h3 className="mt-5 font-bold text-[#093c2c]">Today</h3>
      <People list={data.today} empty="No birthdays today." />
      <h3 className="mt-5 font-bold text-[#093c2c]">Upcoming: next 7 days</h3>
      <People list={data.upcoming} empty="No birthdays in the next 7 days." />
      <details className="mt-5" open={showMonth}>
        <summary className="cursor-pointer font-bold text-brand-green">This month&apos;s birthdays ({data.month.length})</summary>
        <People list={data.month} empty="No birthdays this month." />
      </details>
    </div>
  );
}
