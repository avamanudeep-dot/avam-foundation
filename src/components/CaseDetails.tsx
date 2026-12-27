import { card } from "@/components/MemberDetails";
import { rupees } from "@/lib/help";
import { db } from "@/lib/server/db";
import type { HelpRequest } from "@/lib/server/help";

// The private details of a case, for the admin and the assigned volunteer.
export default async function CaseDetails({ r }: { r: HelpRequest }) {
  const d = r.details;
  const sql = await db();
  const files = await sql<{ id: number; name: string }[]>`SELECT id, name FROM help_files WHERE request_id = ${r.id} ORDER BY id`;
  const rows = [["Applicant", `${d.firstName} ${d.surname}`], ["Age", d.age], ["Gothram", d.gothram || "—"], ["Mobile", r.mobile], ["Email", r.email || "—"], ["Membership ID", d.membershipId || "Not a member"],
    ["Address", d.address], ["Mandal", d.mandal], ["District", d.district], ["State / PIN", `${d.state} - ${d.pin}`], ["Situation", d.situation], ["Family members", d.familyCount],
    ["Monthly income", rupees(Number(d.income))], ["House", `${d.ownership}, ${d.houseType}`], ["Support", r.category], ["Amount needed", rupees(r.amount_needed)], ["Public listing consent", d.publicConsent ? "Yes" : "No"]];
  return (
    <div className={card}>
      <dl className="grid gap-x-8 sm:grid-cols-2">{rows.map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-b border-slate-100 py-2 text-sm"><dt className="text-slate-500">{label}</dt><dd className="break-words text-right font-semibold">{value}</dd></div>)}</dl>
      {d.family.length > 0 && <p className="mt-3 text-sm"><b>Family:</b> {d.family.map((m) => `${m.name} (${m.relation || "—"}, ${m.age || "—"})`).join("; ")}</p>}
      <p className="mt-3 whitespace-pre-line text-sm"><b>Problem:</b> {d.problem}</p>
      <p className="mt-3 text-sm"><b>Documents:</b> {files.length === 0 ? "None" : files.map((f) => <a key={f.id} href={`/api/help-file/${f.id}`} target="_blank" className="mr-3 text-brand-green underline">{f.name}</a>)}</p>
    </div>
  );
}
