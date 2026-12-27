import Link from "next/link";
import { ArrowRight, Gift, Phone, Users } from "lucide-react";
import { InstagramIcon } from "@/components/icons/SocialIcons";
import { INSTAGRAM_URL } from "@/lib/navigation";
import { CONTACT_PHONE, SPECIAL_AMOUNT, WHATSAPP_URL } from "@/lib/special";

export default function SpecialDayCard() {
  return (
    <article className="relative flex flex-col overflow-hidden rounded-[26px] border border-emerald-100 bg-[linear-gradient(135deg,#f3faf5_0%,#fff_55%,#fbf8ee_100%)] p-6 shadow-[0_10px_25px_rgba(56,83,68,.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_35px_rgba(10,107,58,.14)]">
      <div className="absolute -right-9 -top-9 h-32 w-32 rounded-full bg-emerald-100/60" />
      <div className="relative flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-[#0a6b3a] shadow-sm"><Gift size={22} /></span>
        <div>
          <h3 className="font-display text-[21px] font-bold leading-tight text-[#093c2c]">Special Days &amp; Donations</h3>
          <p className="mt-1 font-display text-sm italic text-[#0a6b3a]">Your celebration. Someone else&apos;s smile.</p>
        </div>
      </div>
      <p className="relative mt-4 text-sm leading-relaxed text-slate-600">Birthdays, wedding anniversaries and other special occasions — contribute a fixed <b className="text-[#093c2c]">₹{SPECIAL_AMOUNT} per donor</b>.</p>
      <p className="relative mt-3 flex gap-2.5 rounded-2xl border border-emerald-100 bg-white/80 p-3 text-xs leading-relaxed text-slate-600"><Users size={18} className="shrink-0 text-[#0a6b3a]" /> Once 10–15 donors contribute, AVAM Foundation will conduct a collective charitable activity in honour of all participating donors.</p>
      <Link href="/support/contribute" className="relative mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#0a6b3a] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#07572f]">Contribute ₹{SPECIAL_AMOUNT} <ArrowRight size={16} /></Link>
      <div className="relative mt-4 border-t border-emerald-100 pt-3">
        <p className="text-xs text-slate-600">For an individual charitable activity on your special day, contact us:</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <a href={`tel:${CONTACT_PHONE.replace(/\s/g, "")}`} className="flex items-center gap-1.5 text-sm font-bold text-[#093c2c]"><Phone size={15} /> {CONTACT_PHONE}</a>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-[#0a6b3a] px-3 py-1.5 text-xs font-bold text-[#0a6b3a] hover:bg-[#0a6b3a] hover:text-white">WhatsApp</a>
        </div>
      </div>
      <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="relative mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0a6b3a]"><InstagramIcon size={14} /> We share every act of kindness on Instagram</a>
    </article>
  );
}
