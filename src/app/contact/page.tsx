import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import PageBanner from "@/components/PageBanner";
import { InstagramIcon } from "@/components/icons/SocialIcons";
import { INSTAGRAM_URL } from "@/lib/navigation";

export const metadata: Metadata = { title: "Contact — AVAM Foundation", description: "Contact AVAM Foundation." };

// Replace these with the foundation's real details.
const DETAILS = [
  { icon: Phone, label: "Phone", value: "To be added" },
  { icon: Mail, label: "Email", value: "To be added" },
  { icon: MapPin, label: "Address", value: "To be added" },
];

export default function ContactPage() {
  return (
    <>
      <PageBanner title="Contact" subtitle="Get in touch with AVAM Foundation." />
      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:px-8">
        {DETAILS.map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-2xl border border-emerald-100 bg-white p-6">
            <Icon size={22} className="text-brand-green" />
            <h2 className="mt-3 font-bold text-[#093c2c]">{label}</h2>
            <p className="mt-1 text-sm text-slate-500">{value}</p>
          </div>
        ))}
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-6 text-sm font-semibold text-brand-green hover:border-brand-green sm:col-span-3">
          <InstagramIcon size={22} /> Follow us on Instagram: @aryavysyamuddhubidda
        </a>
      </section>
    </>
  );
}
