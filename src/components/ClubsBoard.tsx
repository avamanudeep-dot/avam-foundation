import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, Cloud, Crown, FileText, Gem, Gift, HandHeart, Info, Earth, Star, Users } from "lucide-react";
import type { ComponentType } from "react";
import { CLUBS, type ClubSlug } from "@/lib/clubs";
import { monthName } from "@/lib/month";
import type { Winner } from "@/lib/server/draw";

type Icon = ComponentType<{ size?: number; className?: string }>;

const LOOKS: Record<ClubSlug, { icon: Icon; top: string; soft: string; accent: string }> = {
  star: { icon: Star, top: "border-t-amber-500", soft: "bg-amber-100", accent: "text-amber-500" },
  sky: { icon: Cloud, top: "border-t-sky-500", soft: "bg-sky-100", accent: "text-sky-600" },
  earth: { icon: Earth, top: "border-t-green-600", soft: "bg-green-100", accent: "text-green-600" },
  universe: { icon: PlanetIcon, top: "border-t-blue-600", soft: "bg-blue-100", accent: "text-blue-600" },
  vip: { icon: Crown, top: "border-t-pink-600", soft: "bg-pink-100", accent: "text-pink-600" },
  vvip: { icon: Gem, top: "border-t-purple-600", soft: "bg-purple-100", accent: "text-purple-600" },
};

const STEPS: { icon: Icon; bg: string; title: string; text: string }[] = [
  { icon: CalendarDays, bg: "bg-green-600", title: "1st – 12th of Every Month", text: "Club Registration & Donation (Mandatory)" },
  { icon: Gift, bg: "bg-rose-500", title: "15th – 20th of Every Month", text: "Lucky Draw & Member Selection" },
  { icon: HandHeart, bg: "bg-green-700", title: "Utilization of 75% Club Amount", text: "The selected member will organize any social service activity." },
  { icon: FileText, bg: "bg-green-700", title: "Proof Required", text: "Submit clear evidence of the activity (e.g., bills, photos, videos and a short report)." },
];

export default function ClubsBoard({ winners }: { winners: Winner[] }) {
  return (
    <div className="w-full bg-[#fbfdfb] pb-6">
      <div className="relative overflow-hidden">
        <svg aria-hidden viewBox="0 0 1280 120" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <path d="M430 120 C650 110 720 60 900 52 C1060 44 1130 6 1280 0 L1280 120 Z" fill="#e6f3e3" />
          <path d="M620 120 C800 115 900 80 1040 80 C1140 80 1200 40 1280 46 L1280 120 Z" fill="#d3ebce" opacity="0.7" />
        </svg>
        <div className="relative px-6 pb-4 pt-5 sm:px-10">
          <h1 className="font-display text-4xl font-bold text-[#06331f]">Our Clubs</h1>
          <p className="mt-1 max-w-sm text-[15px] leading-5 text-slate-700">Join a club, contribute monthly, and take part in meaningful social service activities.</p>
        </div>
      </div>

      <section className="mx-3 rounded-3xl bg-white p-3 shadow-[0_2px_18px_rgba(34,68,47,.07)] sm:mx-8 sm:p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-800"><Users size={30} /></span>
            <div>
              <h2 className="text-2xl font-bold text-[#06331f]">Choose Your Club</h2>
              <p className="text-[13px] text-slate-600">Select a club and be part of AVAM Foundation’s monthly social impact initiative.</p>
            </div>
          </div>
          <a href="#process" className="flex items-center gap-2 rounded-xl border border-green-800 px-5 py-2 text-[15px] font-bold text-green-900 hover:bg-green-50"><Info size={18} /> How It Works?</a>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CLUBS.map(({ slug, name, amount, limit }) => {
              const { icon: ClubIcon, top, soft, accent } = LOOKS[slug];
              return (
                <div key={slug} className={`flex h-full flex-col items-center rounded-2xl border border-t-[6px] border-slate-100 ${top} bg-white px-4 pb-3 pt-1 text-center shadow-[0_5px_14px_rgba(34,68,47,.12)]`}>
                  <span className={`flex h-10 w-14 items-center justify-center rounded-[50%] ${soft} ${accent}`}><ClubIcon size={30} /></span>
                  <h3 className="mt-1 text-lg font-bold leading-6 text-[#06261a]">{name}</h3>
                  <p className="text-2xl font-bold leading-7 text-[#06331f]">₹{amount.toLocaleString("en-IN")} <span className="text-sm font-normal text-slate-500">/month donation</span></p>
                  <p className={`mt-1.5 flex w-full max-w-[216px] items-center justify-center gap-2 rounded-full ${soft} py-1 text-[13px] font-bold text-slate-900`}><Users size={17} /> Registration Limit: {limit}</p>
                  <Link href="/register" className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-green-800 py-1 text-[15px] font-bold text-green-900 transition-colors hover:bg-green-800 hover:text-white">Join Now <ArrowRight size={16} /></Link>
                </div>
              );
            })}
          </div>

          <aside id="process" className="scroll-mt-24 rounded-2xl bg-[#e6f5e4] p-1.5">
            <div className="flex items-center gap-3 px-2.5 py-1.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-900 text-white"><CalendarDays size={22} /></span>
              <h2 className="text-lg font-bold text-[#06331f]">Monthly Club Process</h2>
            </div>
            <ol className="rounded-xl bg-white/80 px-2.5 py-2">
              {STEPS.map(({ icon: StepIcon, bg, title, text }, i) => (
                <li key={title}>
                  <div className="flex items-start gap-3">
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${bg} text-white`}><StepIcon size={22} /></span>
                    <div>
                      <h3 className="text-sm font-bold text-[#06261a]">{title}</h3>
                      <p className="text-xs leading-4 text-slate-700">{text}</p>
                    </div>
                  </div>
                  {i < STEPS.length - 1 && <ChevronDown aria-hidden size={22} strokeWidth={3} className="mx-auto text-green-800" />}
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>

      <section className="mx-3 mt-4 rounded-3xl bg-white p-4 shadow-[0_2px_18px_rgba(34,68,47,.07)] sm:mx-8">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[#06331f]">
          <Gift size={22} className="text-rose-500" /> Lucky Draw Winners{winners.length > 0 && ` — ${monthName(winners[0].month)}`}
        </h2>
        {winners.length === 0 ? (
          <p className="mt-1 text-sm text-slate-600">Winners are selected from the 15th to the 20th of every month and will be shown here.</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {winners.map((w) => (
              <li key={w.club_slug} className={`rounded-2xl ${LOOKS[w.club_slug as ClubSlug]?.soft ?? "bg-green-100"} px-4 py-3`}>
                <p className="text-xs font-semibold text-slate-600">{w.club_name}</p>
                <p className="text-lg font-bold text-[#06261a]">🎉 {w.name} {w.surname}</p>
                <p className="text-sm text-slate-700">{w.membership_id}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function PlanetIcon({ size = 24, className = "" }: { size?: number; className?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><circle cx="12" cy="12" r="6" /><ellipse cx="12" cy="12" rx="11" ry="3.6" transform="rotate(-20 12 12)" /></svg>;
}
