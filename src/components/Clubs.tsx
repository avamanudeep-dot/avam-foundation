import Link from "next/link";
import { ArrowRight, Cloud, Crown, Gem, Globe2, Star, Users } from "lucide-react";
import type { ComponentType } from "react";
import ClubProgress from "@/components/ClubProgress";
import { CLUBS, type ClubSlug } from "@/lib/clubs";

const LOOKS: Record<ClubSlug, { icon: ComponentType<{ size?: number; className?: string }>; iconBg: string; accent: string; top: string }> = {
  star: { icon: Star, iconBg: "bg-amber-50", accent: "text-amber-500", top: "bg-amber-500" },
  sky: { icon: Cloud, iconBg: "bg-sky-50", accent: "text-sky-500", top: "bg-sky-500" },
  earth: { icon: Globe2, iconBg: "bg-emerald-50", accent: "text-emerald-500", top: "bg-emerald-500" },
  universe: { icon: PlanetIcon, iconBg: "bg-blue-50", accent: "text-blue-500", top: "bg-blue-500" },
  vip: { icon: Crown, iconBg: "bg-rose-50", accent: "text-rose-500", top: "bg-rose-500" },
  vvip: { icon: Gem, iconBg: "bg-violet-50", accent: "text-violet-500", top: "bg-violet-500" },
};

export default function Clubs({ slots }: { slots: Record<string, number> | null }) {
  return (
    <section id="clubs" className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-green-pale text-brand-green"><Users size={20} /></span><div><h2 className="font-display text-2xl font-bold text-[#093c2c]">Our Clubs</h2><p className="text-xs text-slate-500">Choose a club and be part of a bigger impact.</p></div></div>
        <Link href="/clubs" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-5 py-2 text-sm font-semibold text-brand-green hover:border-brand-green">Join a Club</Link>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CLUBS.map(({ slug, name, amount, limit }) => {
          const { icon: Icon, iconBg, accent, top } = LOOKS[slug];
          return (
          <div key={name} className="group relative flex min-h-[200px] flex-col items-center overflow-hidden rounded-2xl border border-slate-100 bg-white px-4 pb-4 pt-5 text-center shadow-[0_5px_14px_rgba(34,68,47,.08)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_22px_rgba(34,68,47,.13)]">
            <span className={`absolute inset-x-0 top-0 h-1 ${top}`} />
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${iconBg} ${accent}`}><Icon size={25} /></span>
            <h3 className="mt-3 text-sm font-bold text-[#18382b]">{name}</h3>
            <p className="mt-1 text-[23px] font-bold tracking-tight text-[#093c2c]">₹{amount.toLocaleString("en-IN")}<span className="ml-0.5 text-[11px] font-medium tracking-normal text-slate-500">/month donation</span></p>
            <p className="mt-1 text-xs font-semibold text-slate-600">Registration Limit: {limit}{slots && ` · Available: ${slots[slug]}`}</p>
            {slots && <ClubProgress taken={limit - slots[slug]} limit={limit} name={name} />}
            {slots?.[slug] === 0
              ? <span className="mt-3 flex w-full items-center justify-center rounded-lg bg-slate-200 min-h-10 px-4 py-2 text-xs font-bold text-slate-500">Club Full</span>
              : <Link href={`/clubs/${slug}`} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-brand-green min-h-10 px-4 py-2 text-xs font-bold text-brand-green transition-colors hover:bg-brand-green hover:text-white">Join Now <ArrowRight size={14} /></Link>}
          </div>
          );
        })}
      </div>
    </section>
  );
}

function PlanetIcon({ size = 24, className = "" }: { size?: number; className?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}><circle cx="12" cy="12" r="6" fill="currentColor" opacity="0.85" /><ellipse cx="12" cy="12" rx="10" ry="3.2" stroke="currentColor" strokeWidth="1.6" transform="rotate(-18 12 12)" /></svg>;
}
