import ClubProgress from "@/components/ClubProgress";
import Link from "next/link";
import { ArrowRight, CalendarDays, Cloud, Crown, FileText, Gem, Gift, Handshake, Info, Leaf, Sprout, Star, Users } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { CLUBS, type ClubSlug } from "@/lib/clubs";
import { monthName } from "@/lib/month";
import type { Winner } from "@/lib/server/draw";

type Icon = ComponentType<{ size?: number; className?: string }>;

const LOOKS: Record<ClubSlug, { icon: Icon; iconBg: string; wave: string; soft: string }> = {
  star: { icon: Star, iconBg: "from-amber-400 to-amber-600", wave: "#fbbf24", soft: "bg-amber-50" },
  sky: { icon: Cloud, iconBg: "from-sky-400 to-blue-600", wave: "#38bdf8", soft: "bg-sky-50" },
  earth: { icon: Sprout, iconBg: "from-green-400 to-green-600", wave: "#4ade80", soft: "bg-green-50" },
  universe: { icon: PlanetIcon, iconBg: "from-indigo-500 to-blue-700", wave: "#818cf8", soft: "bg-indigo-50" },
  vip: { icon: Crown, iconBg: "from-pink-400 to-pink-600", wave: "#f472b6", soft: "bg-pink-50" },
  vvip: { icon: Gem, iconBg: "from-purple-500 to-violet-700", wave: "#c084fc", soft: "bg-purple-50" },
};

const STEPS: { icon: Icon; title: string; text: ReactNode; highlight?: boolean }[] = [
  { icon: CalendarDays, title: "1st – 12th of Every Month", text: "Club Donation (Regular Process)" },
  { icon: Gift, title: "15th – 20th of Every Month", text: <>Lucky Draw through<br />Member Selection</>, highlight: true },
  { icon: Handshake, title: "Utilization of 75% Club Amount", text: "The selected member will organize any social service activity." },
  { icon: FileText, title: "Proof Required", text: "Submit clear evidence of the activity (e.g., bills, photos, videos and a short report)." },
];

export default function ClubsBoard({ winners, slots }: { winners: Winner[]; slots: Record<string, number> | null }) {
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

      <section className="relative mx-auto w-full max-w-7xl overflow-hidden p-4">
        <svg aria-hidden viewBox="0 0 600 140" preserveAspectRatio="none" className="pointer-events-none absolute right-0 top-0 h-28 w-1/2">
          <path d="M120 0 C260 20 330 90 600 70 L600 0 Z" fill="#e4efd9" opacity="0.6" />
          <path d="M300 0 C380 10 450 60 600 36 L600 0 Z" fill="#f3ead0" opacity="0.7" />
        </svg>
        <div className="relative grid items-start gap-4 lg:grid-cols-[minmax(0,874fr)_minmax(0,358fr)]">
          <div className="contents lg:block">
            <div className="order-1 flex items-start gap-3">
              <span className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-[#e3efe2] text-[#0b3b20]"><Users size={32} /></span>
              <span aria-hidden className="h-[4.5rem] w-px shrink-0 bg-green-900/40" />
              <div>
                <h2 className="text-3xl font-extrabold leading-9 tracking-tight text-[#062a18] sm:text-4xl sm:leading-10">Choose Your Club</h2>
                <p className="mt-0.5 text-base leading-5 text-slate-600">Select a club and be part of AVAM Foundation’s monthly social impact initiative.</p>
                <span aria-hidden className="mt-2 block h-1 w-14 rounded-full bg-[#14572c]" />
              </div>
            </div>

            <div className="order-2 flex flex-col gap-3 rounded-2xl border border-green-100 bg-[#e8f3e4] px-5 py-2.5 shadow-sm md:flex-row md:items-center lg:mt-4">
              <div className="flex flex-1 items-center gap-4">
                <CalendarDays size={32} className="shrink-0 text-[#0b4a24]" />
                <p className="text-base leading-5 text-[#122b1d]">If you join as any Club donor, a <strong className="text-[#0b3b20]">monthly club donation must</strong> be made. It is a <strong className="text-[#0b3b20]">regular process</strong>.</p>
              </div>
              <span aria-hidden className="hidden h-10 w-px bg-green-900/25 md:block" />
              <div className="flex items-center justify-center gap-3 text-[#8a5a0b]">
                <Wreath />
                <Gift size={36} strokeWidth={1.8} className="shrink-0" />
                <p className="text-lg font-extrabold leading-5">Lucky Draw through<br />Member Selection</p>
                <Wreath flip />
              </div>
            </div>

            <div className="order-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:mt-5">
              {CLUBS.map(({ slug, name, amount, limit }) => {
                const { icon: ClubIcon, iconBg, wave, soft } = LOOKS[slug];
                return (
                  <div key={slug} className="relative flex flex-col items-center overflow-hidden rounded-2xl border border-slate-100 bg-white px-4 pb-4 pt-2.5 text-center shadow-[0_6px_16px_rgba(34,68,47,.14)]">
                    <svg aria-hidden viewBox="0 0 300 120" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-24 w-full">
                      <path d="M0 0 H300 V30 C220 10 160 70 0 90 Z" fill={wave} opacity="0.14" />
                      <path d="M0 0 H180 C130 30 70 50 0 56 Z" fill={wave} opacity="0.22" />
                      <path d="M300 0 V70 C250 40 200 60 150 90 C200 40 230 10 300 0 Z" fill={wave} opacity="0.16" />
                    </svg>
                    {slug === "star" && <Leaf aria-hidden size={15} className="absolute left-2.5 top-2.5 text-amber-600" />}
                    <span className={`relative flex h-12 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${iconBg} text-white shadow-md`}><ClubIcon size={32} /></span>
                    <h3 className="relative mt-2 text-[22px] font-extrabold leading-7 text-[#062016]">{name}</h3>
                    <p className={`relative mt-1.5 flex items-baseline gap-1.5 whitespace-nowrap rounded-xl ${soft} px-4 py-1`}>
                      <span className="text-2xl font-extrabold text-[#062a18]">₹{amount.toLocaleString("en-IN")}</span>
                      <span className="text-[15px] text-slate-700">/ month donation</span>
                    </p>
                    <p className={`relative mt-1.5 flex items-center gap-2 rounded-full ${soft} px-4 py-1 text-[13px] font-bold text-slate-900`}><Users size={16} /> Registration Limit: {limit}</p>
                    {slots && <p className="relative mt-1 text-[13px] font-semibold text-slate-700">Available Slots: <span className="text-green-800">{slots[slug]}</span></p>}
                    {slots && <ClubProgress taken={limit - slots[slug]} limit={limit} name={name} />}
                    <div className="relative mt-3 flex w-full flex-wrap gap-2">
                      {slots?.[slug] === 0
                        ? <span className="flex flex-1 items-center justify-center whitespace-nowrap rounded-lg bg-slate-300 px-2 py-1.5 text-sm font-bold text-slate-600">Club Full</span>
                        : <Link href={`/clubs/${slug}`} className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-b from-[#12592c] to-[#083c1d] px-2 py-1.5 text-sm font-bold text-white shadow transition hover:brightness-125">Join Now <ArrowRight size={16} /></Link>}
                      <Link href={`/clubs/${slug}/members`} className="flex flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-[#14572c] bg-white px-2 py-1.5 text-sm font-bold text-[#0b3b20] hover:bg-green-50">View Members</Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="contents lg:block">
            <div className="order-3 flex justify-end">
              <a href="#process" className="flex items-center gap-2 rounded-xl border border-[#14572c] bg-white px-5 py-2 text-base font-bold text-[#0b3b20] hover:bg-green-50"><Info size={22} /> How It Works?</a>
            </div>

            <aside id="process" className="order-5 scroll-mt-28 overflow-hidden rounded-3xl bg-gradient-to-b from-[#0b4a24] to-[#083c1d] shadow-[0_6px_18px_rgba(8,60,29,.25)] lg:mt-[4.25rem]">
              <div className="flex items-center gap-4 px-6 py-3.5 text-white">
                <CalendarDays size={32} className="shrink-0" />
                <h2 className="text-2xl font-extrabold">Monthly Club Process</h2>
              </div>
              <div className="relative mx-1.5 mb-1.5 overflow-hidden rounded-[1.25rem] bg-white pb-12 pt-3">
                <ol className="relative z-10">
                  {STEPS.map(({ icon: StepIcon, title, text, highlight }, i) => (
                    <li key={title} className="relative flex gap-3 px-3">
                      {i < STEPS.length - 1 && <span aria-hidden className="absolute -bottom-2 left-9 top-14 border-l-2 border-dashed border-green-800/60" />}
                      <span className={`mt-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br text-white shadow-md ${highlight ? "from-[#c99413] to-[#8a5a0b]" : "from-[#1c7a3a] to-[#0b4a24]"}`}><StepIcon size={24} /></span>
                      <div className={`relative min-w-0 flex-1 py-2.5 ${highlight ? "rounded-xl bg-[#fdf1d8] px-3" : "px-1"} ${i > 1 ? "border-t border-slate-200" : ""}`}>
                        {highlight && <span aria-hidden className="absolute -left-2 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-[#a87a10]" />}
                        <h3 className="text-base font-extrabold leading-6 tracking-tight text-[#0a2417] xl:whitespace-nowrap">{title}</h3>
                        <p className="text-sm leading-[18px] text-slate-600">{text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <svg aria-hidden viewBox="0 0 360 70" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-16 w-full">
                  <path d="M360 0 C300 40 250 40 200 56 L360 56 Z" fill="#e9b949" />
                  <path d="M0 70 C90 30 170 62 250 40 C300 28 330 20 360 8 L360 70 Z" fill="#7cb342" opacity="0.8" />
                  <path d="M60 70 C150 45 250 64 360 24 L360 70 Z" fill="#0b4a24" />
                </svg>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {winners.length > 0 && (
      <section className="mx-4 mt-2 rounded-3xl bg-white p-4 shadow-[0_2px_18px_rgba(34,68,47,.07)] xl:mx-auto xl:w-full xl:max-w-[1248px]">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[#06331f]">
          <Gift size={22} className="text-rose-500" /> Lucky Draw Winners — {monthName(winners[0].month)}
        </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {winners.map((w) => (
              <li key={w.club_slug} className={`rounded-2xl ${LOOKS[w.club_slug as ClubSlug]?.soft ?? "bg-green-100"} px-4 py-3`}>
                <p className="text-xs font-semibold text-slate-600">{w.club_name}</p>
                <p className="text-lg font-bold text-[#06261a]">🎉 {w.name} {w.surname}</p>
                <p className="text-sm text-slate-700">{w.membership_id}</p>
              </li>
            ))}
          </ul>
      </section>
      )}
    </div>
  );
}

function PlanetIcon({ size = 24, className = "" }: { size?: number; className?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><circle cx="12" cy="12" r="6" /><ellipse cx="12" cy="12" rx="11" ry="3.6" transform="rotate(-20 12 12)" /></svg>;
}

// Half of the golden wreath around "Lucky Draw through Member Selection".
function Wreath({ flip = false }: { flip?: boolean }) {
  return (
    <svg aria-hidden width="17" height="40" viewBox="0 0 17 34" className={`shrink-0 text-[#a87a10] ${flip ? "-scale-x-100" : ""}`}>
      <path d="M15 32C6 28 2 18 8 5" fill="none" stroke="currentColor" strokeWidth="0.8" />
      {[[9, 3, 40], [4, 7, -30], [9, 11, 50], [2, 14, -12], [8, 18, 40], [2, 22, -35], [9, 24, 20], [5, 29, -60], [12, 28, -5], [10, 33, -80]].map(([x, y, turn]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.2" ry="3" fill="currentColor" transform={`rotate(${turn} ${x} ${y})`} />
      ))}
    </svg>
  );
}
