import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { User } from "lucide-react";
import { enroll, saveActivity } from "@/app/donation-actions";
import ActionForm from "@/components/ActionForm";
import { ClubIcon } from "@/components/ClubBits";
import { card, formatDate } from "@/components/MemberDetails";
import { currentMonth, LAST_PAY_DAY, monthName, nextMonth } from "@/lib/month";
import type { ClubSlug } from "@/lib/clubs";
import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { createMonthRecords, listDonations, statusLabel } from "@/lib/server/donations";
import { getMember, getPurchases } from "@/lib/server/members";

export const metadata: Metadata = { title: "My Club — AVAM Foundation" };

type Selection = { id: number; club_name: string; month: string; title: string | null; description: string | null; location: string | null; budget: number | null; activity_date: string | null; expenses: string | null; report: string | null; video_link: string | null; status: string | null; admin_note: string | null; files: number[] };
const input = "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm";

export default async function MyClubPage() {
  const session = await getSession();
  if (session?.role !== "member") redirect("/login");
  const member = await getMember(session.userId);
  if (!member) redirect("/login");
  await createMonthRecords();
  const [purchases, donations] = await Promise.all([getPurchases(member.id), listDonations({ memberId: member.id })]);
  const clubs = purchases.filter((p) => !p.cancelled_at);
  const sql = await db();
  const selections = await sql<Selection[]>`SELECT d.id, d.club_name, d.month, a.title, a.description, a.location, a.budget, a.activity_date, a.expenses, a.report, a.video_link, a.status, a.admin_note,
    ARRAY(SELECT f.id FROM activity_files f WHERE f.activity_id = a.id ORDER BY f.id) AS files
    FROM lucky_draws d LEFT JOIN activities a ON a.draw_id = d.id WHERE d.member_id = ${member.id} AND d.published ORDER BY d.month DESC`;
  const month = currentMonth();
  const verified = donations.filter((d) => d.status === "approved");
  // clubs being joined: paid or submitted, but not yet a member
  const joining = donations.filter((d) => (d.status === "pending" || d.status === "rejected") && !clubs.some((c) => c.club_slug === d.club_slug));

  return (
    <section className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8">
      <div className={`${card} flex flex-wrap items-center gap-4`}>
        {member.has_photo ? <Image src={`/api/photo/${member.id}`} alt={member.name} width={80} height={80} unoptimized className="h-20 w-20 rounded-2xl object-cover" /> : <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-green-50 text-green-800"><User size={36} /></span>}
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold text-[#06331f]">My Club</h1>
          <p className="font-semibold">{member.name} {member.surname}</p>
          <p className="text-sm text-slate-500">{member.membership_id} · Total verified donations: <b className="text-green-800">₹{verified.reduce((n, d) => n + d.amount, 0).toLocaleString("en-IN")}</b> ({verified.length})</p>
        </div>
        <Link href="/clubs" className="rounded-xl border border-green-800 px-4 py-2 text-sm font-bold text-green-900">Join another club</Link>
      </div>

      {clubs.length === 0 && joining.length === 0 && <p className={card}>You have not joined a club yet. <Link href="/clubs" className="font-bold text-green-800 underline">See the clubs</Link></p>}
      {joining.map((d) => (
        <div key={d.ref} className={`${card} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm"><b>{d.club_name}</b> — first payment: {statusLabel(d)}</p>
          <Link href={`/donate/${d.ref}`} className="text-sm font-bold text-green-800 underline">View</Link>
        </div>
      ))}

      <div className="grid gap-4 md:grid-cols-2">
        {clubs.map((c) => {
          const d = donations.find((x) => x.club_slug === c.club_slug && x.month === month);
          const status = d ? statusLabel(d) : "Due";
          const unpaid = status !== "Paid" && status !== "Pending Verification";
          const overdue = donations.filter((x) => x.club_slug === c.club_slug && x.month < month && (x.status === "due" || x.status === "rejected"));
          return (
            <div key={c.id} className={card}>
              <div className="flex items-center gap-3"><ClubIcon slug={c.club_slug as ClubSlug} /><div><h2 className="font-bold">{c.club_name}</h2><p className="text-xs text-slate-500">Joined {formatDate(c.purchased_at)} · Active</p></div></div>
              <dl className="mt-3 space-y-1 text-sm">
                <div className="flex justify-between"><dt>Monthly donation</dt><dd className="font-bold">₹{c.amount.toLocaleString("en-IN")}</dd></div>
                <div className="flex justify-between"><dt>{monthName(month)}</dt><dd className="font-bold">{status}</dd></div>
                <div className="flex justify-between"><dt>Next due date</dt><dd>{LAST_PAY_DAY} {monthName(unpaid ? month : nextMonth(month))}</dd></div>
                <div className="flex justify-between"><dt>Lucky draw dates</dt><dd>15th – 20th</dd></div>
                <div className="flex justify-between"><dt>Member selection</dt><dd>{selections.some((s) => s.month === month && s.club_name === c.club_name) ? "You are selected" : "Not selected / not announced"}</dd></div>
              </dl>
              {unpaid && (
                <ActionForm action={enroll} submit="Donate Now" className="mt-3">
                  <input type="hidden" name="club" value={c.club_slug} />
                  <input type="hidden" name="agree" value="on" />
                </ActionForm>
              )}
              {overdue.map((o) => <p key={o.ref} className="mt-2 text-sm text-rose-700">{monthName(o.month)} is unpaid. <Link href={`/donate/${o.ref}`} className="font-bold underline">Pay</Link></p>)}
            </div>
          );
        })}
      </div>

      <div className={`${card} overflow-x-auto`}>
        <h2 className="mb-2 font-bold text-[#093c2c]">Donation History</h2>
        {donations.length === 0 ? <p className="text-sm text-slate-500">No donations yet.</p> : (
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="text-xs text-slate-400"><tr>{["Month", "Club", "Amount", "UTR", "Paid on", "Status", ""].map((h) => <th key={h} className="pb-2 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{donations.map((d) => (
              <tr key={d.ref} className="border-t border-emerald-50">
                <td className="py-2 pr-3">{monthName(d.month)}</td><td className="pr-3">{d.club_name}</td><td className="pr-3">₹{d.amount}</td><td className="pr-3">{d.utr ?? "—"}</td>
                <td className="pr-3">{d.submitted_at ? formatDate(d.submitted_at) : "—"}</td><td className="pr-3">{statusLabel(d)}</td>
                <td>{d.status === "approved" && <Link href={`/receipt/${d.ref}`} className="font-bold text-green-800 underline">Receipt</Link>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>

      <div className={card}>
        <h2 className="font-bold text-[#093c2c]">Lucky Draw Updates</h2>
        <p className="mt-1 text-sm text-slate-600">Members are selected from the 15th to the 20th of every month. Results appear here only after the admin publishes them. The allocated funds are for social service activities, not personal cash prizes.</p>
        {selections.length === 0 && <p className="mt-2 text-sm text-slate-500">No result for you yet.</p>}
      </div>

      {selections.map((s) => (
        <div key={s.id} className={card}>
          <h2 className="font-bold text-[#093c2c]">Social Service Activity — {s.club_name}, {monthName(s.month)}</h2>
          {s.status && <p className="mt-1 text-sm">Report status: <b>{s.status}</b>{s.admin_note && ` — ${s.admin_note}`}</p>}
          {s.files.length > 0 && <p className="mt-1 text-sm">Uploaded: {s.files.map((id, i) => <a key={id} href={`/api/activity-file/${id}`} target="_blank" className="mr-2 text-green-800 underline">File {i + 1}</a>)}</p>}
          {s.status !== "Approved" && (
            <ActionForm action={saveActivity} submit="Save report" className="mt-3 grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="drawId" value={s.id} />
              <input name="title" required placeholder="Activity title" defaultValue={s.title ?? ""} className={input} />
              <input name="location" required placeholder="Activity location" defaultValue={s.location ?? ""} className={input} />
              <input name="budget" required type="number" min={0} placeholder="Proposed budget (₹)" defaultValue={s.budget ?? ""} className={input} />
              <input name="activity_date" required type="date" aria-label="Activity date" defaultValue={s.activity_date ?? ""} className={input} />
              <textarea name="description" required placeholder="Activity description" defaultValue={s.description ?? ""} className={`${input} sm:col-span-2`} />
              <textarea name="expenses" required placeholder="Bills and expense details" defaultValue={s.expenses ?? ""} className={`${input} sm:col-span-2`} />
              <textarea name="report" required rows={4} placeholder="Activity report" defaultValue={s.report ?? ""} className={`${input} sm:col-span-2`} />
              <label className="text-sm">Photo or bill (up to 2 MB, one at a time)<input type="file" name="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-xs" /></label>
              <input name="video_link" placeholder="Video: YouTube link (optional)" defaultValue={s.video_link ?? ""} className={input} />
            </ActionForm>
          )}
        </div>
      ))}
    </section>
  );
}
