/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Noto_Sans_Telugu, Noto_Serif_Telugu } from "next/font/google";
import { Award, Cake, Flame, GraduationCap, HeartHandshake, Leaf, Store, Utensils } from "lucide-react";
import AboutMotion from "@/components/AboutMotion";
import { InstagramIcon } from "@/components/icons/SocialIcons";
import { ABOUT } from "@/lib/about";
import { INSTAGRAM_URL } from "@/lib/navigation";
import { publicMedia } from "@/lib/server/media";

export const metadata: Metadata = { title: "About Us — AVAM Foundation", description: "Who we are: AVAM Foundation, a community-driven initiative supporting education, families and people in need." };
export const dynamic = "force-dynamic";

const teluguSans = Noto_Sans_Telugu({ subsets: ["telugu"], variable: "--font-te-sans" });
const teluguSerif = Noto_Serif_Telugu({ subsets: ["telugu"], variable: "--font-te-serif" });

// Each area shows a photo only if the admin has uploaded one whose caption has one of these words.
const AREAS: [typeof Award, RegExp][] = [
  [GraduationCap, /educat|fee|school|విద్య/i], [Utensils, /food|meal|annadan|అన్న/i], [Leaf, /ganesh|environment|clay|వినాయక/i], [Store, /business|vendor|umbrella|గొడుగు/i],
  [HeartHandshake, /elder|grocer|hearing|spectacle|వృద్ధ/i], [Cake, /birthday|anniversary|occasion|పుట్టిన/i], [Flame, /festival|prasad|buttermilk|పండుగ/i], [Award, /merit|award|felicitat|సత్కార/i],
];

const eyebrow = "text-xs font-bold uppercase tracking-[.2em] text-[#8a6d1d]";
const heading = "font-display text-3xl font-bold leading-tight text-[#073c2c] sm:text-4xl";
const solid = "inline-flex items-center justify-center gap-2 rounded-full bg-brand-green px-6 py-3 text-sm font-bold text-white";
const outline = "inline-flex items-center justify-center gap-2 rounded-full border border-brand-green bg-white px-6 py-3 text-sm font-bold text-brand-green";

export default async function AboutPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = (await searchParams).lang === "te" ? "te" : "en";
  const t = ABOUT[lang];
  // only real uploads; the pictures that came with the website are not photos of AVAM's work
  const photos = (await publicMedia()).filter((m) => m.kind === "photo" && m.src.startsWith("/api/media/"));
  const [first, ...rest] = t.journey;
  const last = rest.pop();
  // Telugu uses its own fonts in place of the English ones
  const fonts = lang === "te" ? "[--font-inter:var(--font-te-sans)] [--font-display:var(--font-te-serif)]" : "";

  return (
    <AboutMotion key={lang}>
      <div lang={lang} className={`${teluguSans.variable} ${teluguSerif.variable} ${fonts} bg-[#fdfbf5] font-sans text-slate-700`}>
        {/* our journey */}
        <section className="mx-auto max-w-5xl px-4 pb-14 pt-6 text-center">
          <nav aria-label="Language" className="flex justify-end">
            <div className="inline-flex rounded-full border border-[#d9b95b] bg-white p-1 text-sm font-bold">
              {[["en", "English"], ["te", "తెలుగు"]].map(([code, label]) => <Link key={code} href={code === "en" ? "/about" : "/about?lang=te"} scroll={false} lang={code} aria-current={lang === code ? "true" : undefined} className={`rounded-full px-4 py-1.5 ${lang === code ? "bg-brand-green text-white" : "text-brand-green"}`}>{label}</Link>)}
            </div>
          </nav>
          <p className={`${eyebrow} mt-8`}>{t.eyebrow}</p>
          <h1 className="mx-auto mt-3 max-w-3xl font-display text-4xl font-bold leading-tight text-[#06331f] sm:text-6xl sm:leading-[1.15]">{t.title}</h1>
          <p className="mt-4 font-display text-lg italic text-brand-green">{t.subtitle}</p>
          <span aria-hidden className="mx-auto mt-6 block h-px w-24 bg-[#cbb161]" />
          <dl className="mx-auto mt-8 grid max-w-3xl divide-y divide-[#e6d9ad] rounded-3xl border border-[#e6d9ad] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[t.established, t.registration].map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse justify-center px-4 py-5"><dt className="text-sm text-slate-500">{label}</dt><dd className="font-display text-3xl font-bold lining-nums text-[#06331f]">{value}</dd></div>
            ))}
            <div className="flex flex-col-reverse justify-center px-4 py-5"><dt className="text-sm text-slate-500">{t.activities}</dt><dd data-count="600" className="font-display text-4xl font-bold lining-nums tabular-nums text-[#b8901f]">600+</dd></div>
          </dl>
        </section>

        {/* the story */}
        <section className="border-y border-[#eee6cf] bg-white">
          <div className="mx-auto max-w-3xl px-4 py-16">
            <h2 data-reveal className={`${heading} text-center`}>{t.journeyTitle}</h2>
            <p data-reveal className="mt-8 font-display text-xl leading-relaxed text-[#06331f] sm:text-2xl sm:leading-relaxed">{first}</p>
            <div className="mt-8 space-y-6 border-l-2 border-[#e6d9ad] pl-6 text-base leading-8 sm:text-lg sm:leading-9">{rest.map((p) => <p data-reveal key={p}>{p}</p>)}</div>
            <p data-reveal className="mt-8 rounded-2xl bg-[#f3f7ee] p-5 text-base leading-8 text-[#06331f]">{last} <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-brand-green underline">Instagram →</a></p>
          </div>
        </section>

        {/* founder */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-[5fr_7fr]">
          <div data-reveal className="relative mx-auto w-full max-w-sm">
            <span aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 rounded-[2rem] border border-[#cbb161]" />
            <Image src="/images/founder.webp" alt="Sae Sathwikzz" width={720} height={900} unoptimized className="relative h-auto w-full rounded-[2rem]" />
          </div>
          <div data-reveal>
            <p className={eyebrow}>{t.founderEyebrow}</p>
            <h2 className={`${heading} mt-2`}>{t.founderTitle}</h2>
            <p className="mt-5 font-display text-2xl font-bold text-[#06331f]">Sae Sathwikzz</p>
            <p className="text-sm font-semibold text-brand-green">{t.role}</p>
            {t.founder.map((p) => <p key={p} className="mt-4 leading-8">{p}</p>)}
          </div>
        </section>

        {/* areas of impact */}
        <section className="bg-[#f3f7ee]">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 data-reveal className={`${heading} text-center`}>{t.areasTitle}</h2>
            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {t.areas.map(([title, text], i) => {
                const [Icon, words] = AREAS[i];
                const photo = photos.find((p) => words.test(p.caption));
                return (
                  <li data-reveal key={title} className="overflow-hidden rounded-2xl border border-[#e3e8d8] bg-white">
                    {photo && <img src={photo.src} alt={photo.caption} loading="lazy" className="aspect-[4/3] w-full object-cover" />}
                    <div className="p-5">
                      <div className="flex items-center justify-between"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fbf5e1] text-[#8a6d1d]"><Icon size={22} /></span><span aria-hidden className="font-display text-2xl font-bold lining-nums text-[#cbb161]">{String(i + 1).padStart(2, "0")}</span></div>
                      <h3 className="mt-4 text-base font-bold text-[#06331f]">{title}</h3>
                      <p className="mt-1.5 text-sm leading-6 text-slate-600">{text}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* mission */}
        <section className="bg-[#06331f] text-white">
          <div className="mx-auto max-w-3xl px-4 py-16">
            <h2 data-reveal className="text-center font-display text-3xl font-bold sm:text-4xl">{t.missionTitle}</h2>
            <span aria-hidden className="mx-auto mt-5 block h-px w-24 bg-[#d9b95b]" />
            <ul className="mt-8">{t.mission.map((m) => <li data-reveal key={m} className="flex gap-4 border-b border-white/10 py-4 text-lg leading-8 last:border-0"><span aria-hidden className="text-[#d9b95b]">👉</span>{m}</li>)}</ul>
          </div>
        </section>

        {/* founder's message */}
        <section className="mx-auto max-w-4xl px-4 py-20 text-center">
          <p className={eyebrow}>{t.messageEyebrow}</p>
          <figure data-reveal className="mt-4">
            <span aria-hidden className="block font-serif text-8xl leading-[.8] text-[#cbb161]">“</span>
            <blockquote className="font-display text-2xl font-medium italic leading-relaxed text-[#06331f] sm:text-3xl sm:leading-relaxed">{t.quote}</blockquote>
            <figcaption className="mt-8 flex flex-col items-center gap-3">
              <Image src="/images/founder-face.webp" alt="" width={88} height={88} unoptimized className="h-22 w-22 rounded-full border-2 border-[#cbb161]" />
              <span><b className="block font-display text-lg text-[#06331f]">Sae Sathwikzz</b><span className="text-sm text-slate-500">{t.role}</span></span>
            </figcaption>
          </figure>
        </section>

        {/* follow and join */}
        <section className="border-y border-[#eee6cf] bg-white px-4 py-14 text-center">
          <div data-reveal>
            <h2 className={heading}>{t.followTitle}</h2>
            <p className="mx-auto mt-3 max-w-xl">{t.followText}</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/gallery" className={solid}>{t.gallery}</Link>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={outline}><InstagramIcon className="h-4 w-4" />{t.instagram}</a>
            </div>
          </div>
        </section>
        <section className="px-4 py-16 text-center">
          <div data-reveal>
            <h2 className={heading}>{t.joinTitle}</h2>
            <p className="mx-auto mt-3 max-w-xl">{t.joinText}</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/membership" className={solid}>{t.member}</Link>
              <Link href="/support" className={outline}>{t.support}</Link>
            </div>
          </div>
        </section>
      </div>
    </AboutMotion>
  );
}
