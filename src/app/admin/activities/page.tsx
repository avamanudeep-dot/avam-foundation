import type { Metadata } from "next";
import Link from "next/link";
import { reviewActivity } from "@/app/donation-actions";
import ActionForm from "@/components/ActionForm";
import { card } from "@/components/MemberDetails";
import { monthName } from "@/lib/month";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata: Metadata = { title: "Activity Reports — AVAM Foundation" };

export default async function Activities() {
  await requireAdmin();
  const sql = await db();
  const rows = await sql`SELECT a.*, d.month, d.club_name, m.membership_id, m.name, m.surname,
    ARRAY(SELECT f.id FROM activity_files f WHERE f.activity_id = a.id ORDER BY f.id) AS files
    FROM activities a JOIN lucky_draws d ON d.id = a.draw_id JOIN members m ON m.id = d.member_id ORDER BY a.updated_at DESC`;
  return (
    <section className="mx-auto w-full max-w-4xl space-y-4 px-4 py-8">
      <Link href="/admin" className="text-sm font-semibold text-brand-green">← Admin Dashboard</Link>
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">Activity Reports</h1>
      {rows.length === 0 && <p className={card}>No reports yet.</p>}
      {rows.map((a) => (
        <div key={a.id} className={`${card} space-y-1 text-sm`}>
          <h2 className="font-bold">{a.title} — {a.status}</h2>
          <p className="text-slate-500">{a.membership_id} {a.name} {a.surname} · {a.club_name} · {monthName(a.month)} · {a.activity_date} · {a.location} · ₹{a.budget}</p>
          <p className="whitespace-pre-line">{a.description}</p>
          <p className="whitespace-pre-line"><b>Expenses:</b> {a.expenses}</p>
          <p className="whitespace-pre-line"><b>Report:</b> {a.report}</p>
          {a.video_link && <a href={a.video_link} target="_blank" rel="noreferrer" className="block text-brand-green underline">Watch video</a>}
          <p>{a.files.map((id: number, i: number) => <a key={id} href={`/api/activity-file/${id}`} target="_blank" className="mr-2 text-brand-green underline">File {i + 1}</a>)}</p>
          <ActionForm action={reviewActivity} submit="Save decision" className="flex flex-wrap gap-2 pt-2">
            <input type="hidden" name="activityId" value={a.id} />
            <select name="status" aria-label="Decision" className="rounded-xl border border-slate-300 px-3 py-2"><option>Approved</option><option>Sent back</option></select>
            <input name="note" placeholder="Note to member" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2" />
          </ActionForm>
        </div>
      ))}
    </section>
  );
}
