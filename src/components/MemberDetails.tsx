import Image from "next/image";
import { User } from "lucide-react";
import { idText } from "@/lib/fees";
import { memberTitle } from "@/lib/member-options";
import type { Member, Purchase } from "@/lib/server/members";

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
export const card = "rounded-2xl border border-emerald-100 bg-white p-6 shadow-[0_5px_14px_rgba(34,68,47,.08)]";

export function MemberSummary({ member, purchases }: { member: Member; purchases: Purchase[] }) {
  const active = purchases.filter((p) => !p.cancelled_at);
  const details = [
    ["Full Name", [member.name, member.surname].filter(Boolean).join(" ")], ["Membership Title", memberTitle(member) || "—"], ["Date of Birth", member.dob ? formatDate(member.dob) : "—"], ["Mobile Number", member.mobile], ["Email ID", member.email],
    ["Blood Group", member.blood_group], ["Marital Status", member.marital_status], ["Membership Joining Date", formatDate(member.joined_at)],
    ["Gothram", member.gothram], ["Village", member.village], ["Mandal", member.mandal], ["District", member.district], ["Pincode", member.pincode || "—"],
    ["House No.", member.house_no], ["Nearby Landmark", member.landmark || "—"], ["Referral ID", member.referred_by || "—"],
  ];
  return (
    <div className={card}>
      <div className="flex flex-wrap items-center gap-5 border-b border-emerald-50 pb-5">
        {member.has_photo ? (
          // unoptimized: the photo is private and must be fetched with the user's own login
          <Image src={`/api/photo/${member.id}`} alt={member.name} width={96} height={96} unoptimized className="h-24 w-24 rounded-2xl object-cover" />
        ) : (
          <span className="flex h-24 w-24 items-center justify-center rounded-2xl bg-brand-green-pale text-brand-green"><User size={40} /></span>
        )}
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Membership ID</p>
          <p className="font-display text-4xl font-bold lining-nums text-brand-green">{idText(member.membership_id)}</p>
          <p className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-bold ${member.status === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"}`}>{member.status}</p>
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-slate-400">{label}</dt>
            <dd className="break-words text-sm font-semibold text-slate-800">{value}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-6 font-bold text-[#093c2c]">Purchased Clubs</h2>
      {active.length === 0 ? <p className="mt-1 text-sm text-slate-500">No clubs yet.</p> : (
        <ul className="mt-2 flex flex-wrap gap-2">
          {active.map((p) => <li key={p.id} className="rounded-full bg-brand-green-pale px-4 py-1.5 text-sm font-semibold text-brand-green">{p.club_name}</li>)}
        </ul>
      )}
    </div>
  );
}
