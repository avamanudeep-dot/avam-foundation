import Link from "next/link";
import { ArrowRight, Award, CheckCircle2, Heart } from "lucide-react";
import SpecialDayCard from "@/components/SpecialDayCard";

const SUPPORT_POINTS = ["Assistance for genuine cases", "Verified by our foundation team", "Home verification, if required"];
const MERIT_ITEMS = [
  { title: "₹1 Lakh+ Fresher Achievement", desc: "First professional job with a monthly salary of ₹1,00,000 or above.", links: [["/merit/fresher", "Apply for Recognition"]] },
  { title: "SSC Excellence Awards 2027", desc: "Score 590 / 600 or above. Applying is mandatory. Only 500 student applications.", links: [["/merit/ssc", "Register Student"], ["/merit/marksheet", "Upload Marksheet"]] },
  { title: "Other Achievements", desc: "Outstanding service and public achievements are honoured with gifts.", links: [] },
];

function SectionTitle({ icon: Icon, title, subtitle, tone }: { icon: typeof Heart; title: string; subtitle: string; tone: string }) {
  return <div className="flex items-center gap-3"><span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm ${tone}`}><Icon size={22} /></span><div><p className="text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">AVAM cares</p><h3 className="font-display text-[21px] font-bold leading-tight text-[#093c2c]">{title}</h3><p className="mt-1 text-xs text-slate-500">{subtitle}</p></div></div>;
}

export default function SupportRow() {
  return (
    <section id="support" className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <article className="group relative overflow-hidden rounded-2xl border border-rose-100 bg-[linear-gradient(135deg,#fff_0%,#fff7f8_100%)] p-6 shadow-[0_10px_25px_rgba(56,83,68,.08)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_35px_rgba(229,86,117,.16)]">
          <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-rose-100/50" />
          <SectionTitle icon={Heart} title="Support for Families & Children" subtitle="A helping hand, when it matters most." tone="bg-rose-100 text-rose-500" />
          <p className="relative mt-5 text-sm leading-relaxed text-slate-600">Supporting single-parent families, children&apos;s education and individuals facing genuine financial difficulties by connecting verified cases with compassionate donors.</p>
          <ul className="relative mt-5 grid gap-2.5">{SUPPORT_POINTS.map((point) => <li key={point} className="flex items-center gap-2.5 text-sm font-medium text-slate-700"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 size={13} /></span>{point}</li>)}</ul>
          <Link href="/helping-hands/apply" className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0a6b3a] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#07572f]">Request Support <ArrowRight size={16} /></Link>
          <div className="relative mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[#0a6b3a]">
            <Link href="/helping-hands/track" className="underline">Track Your Request</Link>
            <Link href="/helping-hands" className="underline">Families who need help</Link>
          </div>
        </article>

        <SpecialDayCard />

        <article className="group relative overflow-hidden rounded-2xl border border-amber-100 bg-[linear-gradient(135deg,#fffdf4_0%,#fff_60%,#f5fff5_100%)] p-6 shadow-[0_10px_25px_rgba(56,83,68,.08)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_35px_rgba(245,158,11,.16)]">
          <div className="absolute -right-9 -top-9 h-32 w-32 rounded-full bg-amber-100/50" />
          <SectionTitle icon={Award} title="Merit & Recognition" subtitle="Celebrating people who inspire us." tone="bg-amber-100 text-amber-500" />
          <ul className="relative mt-5 space-y-3">{MERIT_ITEMS.map((item, index) => <li key={item.title} className="flex gap-3 rounded-xl bg-white/70 p-2.5 transition group-hover:bg-white"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-50 text-[11px] font-bold text-amber-600">0{index + 1}</span><div><p className="text-sm font-bold text-[#173c2d]">{item.title}</p><p className="mt-0.5 text-xs leading-relaxed text-slate-500">{item.desc}</p>{item.links.length > 0 && <p className="mt-1.5 flex flex-wrap gap-2">{item.links.map(([href, label], i) => <Link key={href} href={href} className={`rounded-lg border border-[#0a6b3a] px-2.5 py-1 text-xs font-bold ${i === 0 ? "bg-[#0a6b3a] text-white" : "text-[#0a6b3a]"}`}>{label}</Link>)}</p>}</div></li>)}</ul>
          <Link href="/merit/track" className="relative mt-3 inline-block text-xs font-semibold text-[#0a6b3a] underline">Track an application</Link>
        </article>
      </div>
    </section>
  );
}
