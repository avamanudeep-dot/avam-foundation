import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { volunteerNote } from "@/app/help-actions";
import ActionForm from "@/components/ActionForm";
import CaseDetails from "@/components/CaseDetails";
import { card, formatDate } from "@/components/MemberDetails";
import { STATUSES } from "@/lib/help";
import { getSession } from "@/lib/server/auth";
import { listRequests } from "@/lib/server/help";
import MeritDetails from "@/components/MeritDetails";
import { statusName } from "@/lib/merit";
import { db } from "@/lib/server/db";
import type { Application } from "@/lib/server/merit";

export const metadata: Metadata = { title: "Volunteer — AVAM Foundation" };

export default async function VolunteerPage() {
  const session = await getSession();
  if (session?.role !== "member") redirect("/login?next=/volunteer");
  const cases = await listRequests({ volunteerId: session.userId });
  const sql = await db();
  const awards = await sql<Application[]>`SELECT * FROM merit_applications WHERE volunteer_id = ${session.userId} ORDER BY id DESC`;
  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8">
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">My Verification Cases</h1>
      {cases.length === 0 && awards.length === 0 && <p className={card}>No cases are assigned to you.</p>}
      {cases.map((r) => (
        <div key={r.id} className="space-y-3">
          <h2 className="font-bold">{r.ref} · {STATUSES[r.status]}{r.enquiry_date && ` · Home visit ${formatDate(r.enquiry_date)}`}</h2>
          <CaseDetails r={r} />
          <ActionForm action={volunteerNote} submit="Save visit report" className={`${card} space-y-3`}>
            <input type="hidden" name="ref" value={r.ref} />
            <textarea name="note" required rows={3} placeholder="What you found during verification" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </ActionForm>
        </div>
      ))}
      {awards.map((a) => (
        <div key={a.id} className="space-y-3">
          <h2 className="font-bold">{a.ref} · {statusName(a.kind, a.status)}{a.delivery.date && ` · ${formatDate(a.delivery.date)}`}</h2>
          <MeritDetails a={a} files={false} />
        </div>
      ))}
    </section>
  );
}
