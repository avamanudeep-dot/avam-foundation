import { CalendarDays, Cloud, Crown, Earth, FileText, Gem, Gift, HandHeart, Orbit, Star } from "lucide-react";
import type { ClubSlug } from "@/lib/clubs";

export const CLUB_ICONS = { star: Star, sky: Cloud, earth: Earth, universe: Orbit, vip: Crown, vvip: Gem };
export const CLUB_TINTS: Record<ClubSlug, string> = {
  star: "bg-amber-50 text-amber-500", sky: "bg-sky-50 text-sky-600", earth: "bg-green-50 text-green-600",
  universe: "bg-blue-50 text-blue-600", vip: "bg-pink-50 text-pink-600", vvip: "bg-purple-50 text-purple-600",
};

export function ClubIcon({ slug, size = 28 }: { slug: ClubSlug; size?: number }) {
  const Icon = CLUB_ICONS[slug];
  return <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${CLUB_TINTS[slug]}`}><Icon size={size} /></span>;
}

export function ProgressSteps({ current }: { current: number }) {
  return (
    <ol className="flex gap-2 overflow-x-auto pb-1">
      {["Enrollment", "Donate", "Submit UTR", "Verification", "Confirmation"].map((label, i) => (
        <li key={label} aria-current={i + 1 === current ? "step" : undefined} className={`flex flex-1 shrink-0 items-center gap-2 border-b-4 px-2 pb-2 ${i + 1 === current ? "border-green-800" : "border-transparent"}`}>
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${i + 1 <= current ? "bg-green-800" : "bg-slate-300"}`}>{i + 1}</span>
          <span className={`whitespace-nowrap text-sm ${i + 1 === current ? "font-bold text-green-900" : "text-slate-600"}`}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

export function ProcessPanel() {
  const steps = [
    [CalendarDays, "bg-green-600", "1st – 12th of Every Month", "Monthly Club Donation (Mandatory)"],
    [Gift, "bg-rose-500", "15th – 20th of Every Month", "Lucky Draw through Member Selection"],
    [HandHeart, "bg-green-600", "Utilization of 75% Club Amount", "The selected member organizes a social service activity"],
    [FileText, "bg-green-600", "Proof Required", "Bills, photos, videos and an activity report."],
  ] as const;
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <h2 className="flex items-center gap-3 border-b border-slate-100 pb-3 text-lg font-bold text-[#06331f]"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-green-900 text-white"><CalendarDays size={22} /></span>Monthly Club Process</h2>
      <ul>
        {steps.map(([Icon, colour, title, detail]) => (
          <li key={title} className="flex gap-3 border-b border-slate-100 py-3 last:border-0">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ${colour}`}><Icon size={22} /></span>
            <div><p className="text-sm font-bold text-[#06261a]">{title}</p><p className="text-sm text-slate-600">{detail}</p></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
