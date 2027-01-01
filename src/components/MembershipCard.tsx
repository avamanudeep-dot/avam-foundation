"use client";

import { useRef, useState } from "react";
import PremiumCardArt, { PREMIUM_VIEW } from "@/components/PremiumCardArt";
import { cardType, MEMBER_TITLES } from "@/lib/member-options";
import type { Member } from "@/lib/server/members";

const WIDTH = 1536;
const HEIGHT = 1024;
const DARK = "#0b5a1e";
const LIGHT = "#62b81f";
const FONT = "Arial, Helvetica, sans-serif";

const ICONS = {
  person: "M37 17a11 11 0 1 1 0 22 11 11 0 0 1 0-22ZM17 60c0-13 9-19 20-19s20 6 20 19Z",
  pin: "M37 14c-11 0-19 8-19 19 0 13 19 30 19 30s19-17 19-30c0-11-8-19-19-19Zm0 11a8 8 0 1 1 0 16 8 8 0 0 1 0-16Z",
  id: "M12 21h50v34H12Zm4 4v26h42V25ZM28 29a6 6 0 1 1 0 12 6 6 0 0 1 0-12ZM19 49c0-10 18-10 18 0ZM42 31h13v4H42Zm0 9h13v4H42Z",
  drop: "M37 14C28 29 21 38 21 47a16 16 0 0 0 32 0c0-9-7-18-16-33Z",
};

// Long values are squeezed to fit instead of running off the card.
const fit = (value: string, size: number, width: number) =>
  value.length * size * 0.55 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" as const } : {};

async function toDataUrl(url: string) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Could not load ${url}`);
  const blob = await response.blob();
  return new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result as string);
    reader.onerror = fail;
    reader.readAsDataURL(blob);
  });
}

export default function MembershipCard({ member }: { member: Member }) {
  const svg = useRef<SVGSVGElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const type = cardType(member);
  const premium = type !== "green";
  const view = premium ? PREMIUM_VIEW : { x: 0, y: 0, width: WIDTH, height: HEIGHT };

  const rows = [
    { label: "Name", value: member.name, icon: ICONS.person },
    { label: "Surname", value: member.surname, icon: ICONS.person },
    { label: "Mandal", value: member.mandal, icon: ICONS.pin },
    { label: "District", value: member.district, icon: ICONS.pin },
    { label: "Membership ID", value: member.membership_id, icon: ICONS.id },
    { label: "Blood Group", value: member.blood_group, icon: ICONS.drop },
    { label: "Designation", value: member.designation, icon: ICONS.id },
  // newer members type name and surname together, so there is no separate surname line
  ].filter((row) => row.value !== "" || (row.label !== "Surname" && row.label !== "Designation"));
  const gap = 407.5 / (rows.length - 1);

  async function download() {
    setBusy(true);
    setError("");
    try {
      const copy = svg.current!.cloneNode(true) as SVGSVGElement;
      copy.setAttribute("width", String(view.width));
      copy.setAttribute("height", String(view.height));
      // a saved picture cannot load other files, so the logo and photo go inside it
      for (const image of copy.querySelectorAll("image")) image.setAttribute("href", await toDataUrl(image.getAttribute("href")!));
      const picture = new Image();
      picture.src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml" }));
      await picture.decode();
      const canvas = document.createElement("canvas");
      canvas.width = view.width;
      canvas.height = view.height;
      canvas.getContext("2d")!.drawImage(picture, 0, 0, view.width, view.height);
      URL.revokeObjectURL(picture.src);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `${member.membership_id}-card.png`;
      link.click();
    } catch {
      setError("The card could not be saved. Please take a screenshot instead.");
    }
    setBusy(false);
  }

  return (
    <div>
      <svg ref={svg} xmlns="http://www.w3.org/2000/svg" viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} fontFamily={FONT} role="img" aria-label={`Membership card of ${member.name}, ${member.membership_id}`} className="block h-auto w-full drop-shadow-lg">
        {type !== "green" ? <PremiumCardArt member={member} tier={type} /> : <>
        <defs>
          <clipPath id="card-shape"><rect x="12" y="24" width="1512" height="978" rx="56" /></clipPath>
          <clipPath id="card-photo"><rect x="101" y="357" width="314" height="394" rx="30" /></clipPath>
        </defs>

        <g clipPath="url(#card-shape)">
          <rect width={WIDTH} height={HEIGHT} fill="#fff" />
          <path d="M0 0h330C190 30 60 130 0 300Z" fill={LIGHT} />
          <g fill="#e3f3d4">
            <path d="M1380 560c-10-110 40-190 100-240" fill="none" stroke="#e3f3d4" strokeWidth="14" />
            <path d="M1385 470c-70 5-110-35-120-100 75-5 115 30 120 100ZM1400 420c-10-75 20-125 85-140 15 70-15 125-85 140ZM1430 520c25-60 70-85 130-70-25 60-70 85-130 70ZM1370 360c-55-20-75-60-65-115 55 20 75 60 65 115Z" />
          </g>
          <path d="M0 770C150 870 330 824 520 814c240-12 330 56 560 46 220-10 360-100 456-180v360H0Z" fill={LIGHT} />
          <path d="M0 960C200 960 290 836 560 842c270 6 330 56 580 42 170-10 300-60 396-135v300H0Z" fill="#fff" />
          <path d="M0 1010C190 990 300 858 560 862c260 4 340 48 590 34 160-10 290-52 386-118v260H0Z" fill={DARK} />
        </g>
        <rect x="12" y="24" width="1512" height="978" rx="56" fill="none" stroke={DARK} strokeWidth="14" />

        <image href="/images/logo.png" x="80" y="52" width="272" height="272" />
        <rect x="372" y="96" width="3" height="168" fill={DARK} />
        <text x="408" y="178" fontSize="112" fontWeight="bold" fill={DARK} textLength="388" lengthAdjust="spacingAndGlyphs">AVAM</text>
        <rect x="406" y="204" width="36" height="5" fill={LIGHT} />
        <text x="458" y="218" fontSize="36" fontWeight="bold" fill={LIGHT} textLength="272">FOUNDATION</text>
        <rect x="746" y="204" width="48" height="5" fill={LIGHT} />

        <path d="M906 128h568c14 0 20 10 12 22l-40 66c-6 10-16 14-30 14H872c-12 0-16-8-10-18l22-68c4-10 10-16 22-16Z" fill={DARK} stroke={LIGHT} strokeWidth="7" />
        <g fill="#fff">
          <circle cx="937" cy="158" r="14" /><circle cx="912" cy="165" r="10" /><circle cx="962" cy="165" r="10" />
          <path d="M914 200c0-34 46-34 46 0ZM896 196c0-22 16-26 24-18-8 6-11 12-11 18ZM978 196c0-22-16-26-24-18 8 6 11 12 11 18Z" />
        </g>
        <text x="992" y="182" fontSize="42" fontWeight="bold" fill="#fff" textLength="442" lengthAdjust="spacingAndGlyphs">MEMBERSHIP CARD</text>

        <rect x="89" y="345" width="338" height="418" rx="40" fill="#fff" stroke={DARK} strokeWidth="7" />
        <g clipPath="url(#card-photo)">
          <rect x="101" y="357" width="314" height="394" fill="#dcdcdc" />
          {member.has_photo ? (
            <image href={`/api/photo/${member.id}`} x="101" y="357" width="314" height="394" preserveAspectRatio="xMidYMid slice" />
          ) : (
            <g fill="#6f6f6f">
              <circle cx="258" cy="500" r="82" />
              <path d="M101 751c0-110 70-150 157-150s157 40 157 150Z" />
            </g>
          )}
        </g>

        <rect x="89" y="778" width="338" height="60" rx="30" fill={DARK} stroke="#fff" strokeWidth="5" />
        <text x="258" y="819" textAnchor="middle" fontSize="30" fontWeight="bold" fill="#fff" {...fit(MEMBER_TITLES.green, 30, 300)}>{MEMBER_TITLES.green}</text>

        {rows.map((row, i) => {
          const y = 349 + i * gap;
          return (
            <g key={row.label}>
              <rect x="509" y={y - 29} width="75" height="62" rx="12" fill="#e3f3d4" />
              <path d={row.icon} transform={`translate(509 ${y - 34}) scale(1 .96)`} fill={row.label === "Blood Group" ? "#b30000" : DARK} fillRule="evenodd" />
              <text x="615" y={y + 13} fontSize="34" fontWeight="bold" fill="#111">{row.label}</text>
              <text x="910" y={y + 13} fontSize="34" fontWeight="bold" fill="#111">:</text>
              {row.label === "Membership ID" ? (
                <>
                  <rect x="968" y={y - 30} width="306" height="62" rx="14" fill={DARK} />
                  <text x="1121" y={y + 14} textAnchor="middle" fontSize="38" fontWeight="bold" fill="#fff" {...fit(row.value, 38, 280)}>{row.value}</text>
                </>
              ) : row.label === "Blood Group" ? (
                <>
                  <rect x="968" y={y - 30} width="138" height="62" rx="12" fill="#e8f1e2" />
                  <text x="1037" y={y + 14} textAnchor="middle" fontSize="40" fontWeight="bold" fill="#a00000">{row.value}</text>
                </>
              ) : (
                <text x="968" y={y + 10} fontSize="36" fill="#111" {...fit(row.value, 36, 420)}>{row.value}</text>
              )}
              {i < rows.length - 1 && <rect x="500" y={y + 40} width="850" height="2" fill="#cfe3c4" />}
            </g>
          );
        })}

        <rect x="340" y="943" width="105" height="3" fill="#fff" />
        <text x="768" y="957" textAnchor="middle" fontSize="40" fontWeight="bold" fill="#fff" letterSpacing="1">www.avamfoundation.org</text>
        <rect x="1092" y="943" width="105" height="3" fill="#fff" />
        </>}
      </svg>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={download} disabled={busy} className="rounded-xl bg-brand-green px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Please wait…" : "Download card"}</button>
        <button type="button" onClick={() => window.location.reload()} className="rounded-xl border border-brand-green bg-white px-5 py-2.5 text-sm font-semibold text-brand-green">Refresh</button>
        {error && <p role="status" className="text-sm text-rose-600">{error}</p>}
      </div>
    </div>
  );
}
