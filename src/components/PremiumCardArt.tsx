import type { Member } from "@/lib/server/members";

// The gold and silver cards. They are drawn on the same 1536 x 1024 grid as the approved gold design.
export const PREMIUM_VIEW = { x: 66, y: 98, width: 1404, height: 828 };

const DARK = "#0d3311";
const SERIF = "Georgia, 'Times New Roman', serif";
const METAL = "url(#metal)";
const TIERS = {
  gold: { stops: ["#b8860b", "#f7e29a", "#c99a2e", "#fbeaa8", "#a8780f"], paper: ["#fffaea", "#fdf6dd", "#f6e8bd"], light: "#f5dc8c", edge: "#fff3c4", seal: "#f3d67c", rim: "#a8780f", heading: "PREMIUM", type: "Founding Member" },
  silver: { stops: ["#7d858d", "#f2f4f6", "#9aa2aa", "#ffffff", "#6f777f"], paper: ["#ffffff", "#f3f5f7", "#e3e7eb"], light: "#e6eaee", edge: "#ffffff", seal: "#dfe3e8", rim: "#6f777f", heading: "SILVER", type: "Supporting Member" },
};

// Long values are squeezed to fit instead of running off the card.
const fit = (value: string, size: number, width: number) =>
  value.length * size * 0.55 > width ? { textLength: width, lengthAdjust: "spacingAndGlyphs" as const } : {};

const ICONS = [
  // person, id card, star, calendar
  "M470 379a11.5 11.5 0 1 1 0 23 11.5 11.5 0 0 1 0-23ZM452 416c0-9 8-13 18-13s18 4 18 13Z",
  "M453 457h36a3 3 0 0 1 3 3v27a3 3 0 0 1-3 3h-36a3 3 0 0 1-3-3v-27a3 3 0 0 1 3-3Zm2 10v18h32v-18ZM459 471h9v9h-9Zm13 1h11v3h-11Zm0 6h11v3h-11Z",
  "M471 524l5.5 13.5 14.5 1-11 9.5 3.5 14-12.500-7.500-12.500 7.500 3.500-14-11-9.500 14.500-1Z",
  "M460 598h4v5h14v-5h4v5h6a2 2 0 0 1 2 2v26a2 2 0 0 1-2 2h-34a2 2 0 0 1-2-2v-26a2 2 0 0 1 2-2h6Zm-4 14v18h30v-18Zm4 3h5v5h-5Zm8 0h5v5h-5Zm8 0h5v5h-5Zm-16 8h5v5h-5Zm8 0h5v5h-5Z",
];

export default function PremiumCardArt({ member, tier }: { member: Member; tier: keyof typeof TIERS }) {
  const look = TIERS[tier];
  // an amount is printed only if this member really paid it
  const paid = member.fee_status === "approved" ? member.fee : 0;
  const joined = new Date(member.joined_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  const name = [member.name, member.surname].filter(Boolean).join(" ");
  const rows = [
    { label: "Name", wide: 79, value: name, y: 399, size: 36 },
    { label: "Membership ID", wide: 205, value: member.membership_id, y: 473, size: 46, strong: true },
    { label: member.designation ? "Designation" : "Membership Type", wide: member.designation ? 171 : 224, value: member.designation || look.type, y: 545, size: 40, strong: true },
    { label: "Joined On", wide: 138, value: joined, y: 618, size: 37 },
  ];

  return (
    <>
      <defs>
        <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
          {look.stops.map((color, i) => <stop key={i} offset={i / 4} stopColor={color} />)}
        </linearGradient>
        <linearGradient id="cream" x1="0" y1="0" x2="1" y2="1">
          {look.paper.map((color, i) => <stop key={i} offset={i / 2} stopColor={color} />)}
        </linearGradient>
        <linearGradient id="deep" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#143f12" /><stop offset="0.55" stopColor="#082808" /><stop offset="1" stopColor="#12380f" />
        </linearGradient>
        <clipPath id="premium-shape"><rect x="78" y="110" width="1380" height="804" rx="58" /></clipPath>
        <clipPath id="premium-photo"><rect x="142" y="342" width="260" height="289" rx="18" /></clipPath>
      </defs>

      <g clipPath="url(#premium-shape)">
        <rect x="78" y="110" width="1380" height="804" fill="url(#cream)" />
        <image href="/images/logo.png" x="610" y="262" width="580" height="580" opacity="0.1" />

        {/* top right corner */}
        <path d="M1030 110c70 90 110 190 250 215 80 14 130 2 178 14V110Z" fill="url(#deep)" />
        <path d="M1030 118c70 90 110 186 250 211 80 14 130 2 178 14" fill="none" stroke={METAL} strokeWidth="10" />
        <path d="M1098 110c62 76 86 150 190 180 66 18 122 6 170 18" fill="none" stroke={METAL} strokeWidth="4" />

        {/* bottom wave */}
        <path d="M78 650C180 718 300 745 470 741c200-5 330 92 560 100 190 6 310-80 428-188v261H78Z" fill="url(#deep)" />
        <path d="M78 650C180 718 300 745 470 741c200-5 330 92 560 100 190 6 310-80 428-188" fill="none" stroke={METAL} strokeWidth="13" />
      </g>
      <rect x="78" y="110" width="1380" height="804" rx="58" fill="none" stroke={METAL} strokeWidth="10" />
      <rect x="86" y="118" width="1364" height="788" rx="51" fill="none" stroke={look.edge} strokeWidth="2" />

      <image href="/images/logo.png" x="141" y="133" width="182" height="182" />
      <rect x="362" y="172" width="3" height="120" fill="#4d6b3a" />
      <text x="399" y="233" fontFamily={SERIF} fontSize="70" fontWeight="bold" fill={DARK} textLength="589" lengthAdjust="spacingAndGlyphs">AVAM FOUNDATION</text>
      <text x="401" y="277" fontSize="25" fontWeight="bold" fill={DARK} textLength="589">TOGETHER FOR A BETTER TOMORROW</text>

      {/* crown */}
      <path d="M1296 186l-8-30 18 13 16-23 16 23 18-13-8 30Zm0 4h52v7h-52Z" fill={METAL} />
      <g fill={look.light}>
        <circle cx="1287" cy="153" r="4" /><circle cx="1322" cy="143" r="4" /><circle cx="1357" cy="153" r="4" />
      </g>
      <g textAnchor="middle" fontSize="24" fontWeight="bold" fill={look.light}>
        <text x="1322" y="224" textLength="132">{look.heading}</text>
        <text x="1322" y="250" textLength="172">MEMBERSHIP</text>
      </g>

      <rect x="138" y="338" width="268" height="297" rx="22" fill="#d9d9d9" stroke={METAL} strokeWidth="6" />
      <g clipPath="url(#premium-photo)">
        {member.has_photo ? (
          <image href={`/api/photo/${member.id}`} x="142" y="342" width="260" height="289" preserveAspectRatio="xMidYMid slice" />
        ) : (
          <g fill="#6f6f6f">
            <circle cx="272" cy="440" r="62" />
            <path d="M157 631c0-70 45-96 82-104 12-3 14-12 14-28h38c0 16 2 25 14 28 37 8 82 34 82 104Z" />
          </g>
        )}
      </g>

      {rows.map((row, i) => (
        <g key={row.label}>
          <path d={ICONS[i]} fill={DARK} fillRule="evenodd" />
          <text x="516" y={row.y + 11} fontSize="31" fill="#111" textLength={row.wide} lengthAdjust="spacingAndGlyphs">{row.label}</text>
          <text x="762" y={row.y + 13} textAnchor="middle" fontSize="33" fontWeight="bold" fill="#111">:</text>
          <text x="798" y={row.y + 14} fontSize={row.size} fontWeight={row.strong ? "bold" : "normal"} fill={row.strong ? DARK : "#111"} {...fit(row.value, row.size, 580)}>{row.value}</text>
        </g>
      ))}

      {paid > 0 && <>
        <text x="143" y="829" fontFamily={SERIF} fontSize="104" fontWeight="bold" fill={METAL} textLength="332" lengthAdjust="spacingAndGlyphs">₹{paid.toLocaleString("en-IN")}</text>
        <text x="144" y="868" fontSize="24" fontWeight="bold" fill="#fdf6dd" textLength="416">MEMBERSHIP CONTRIBUTION</text>
      </>}
      <rect x="616" y="860" width="78" height="2" fill={look.light} />
      <text x="713" y="870" fontSize="26" fill="#fdf6dd" textLength="307">www.avamfoundation.org</text>
      <rect x="1038" y="860" width="78" height="2" fill={look.light} />

      {/* seal */}
      <path d={`M${Array.from({ length: 48 }, (_, i) => {
        const r = i % 2 ? 93 : 101, a = (i * Math.PI) / 24;
        return `${(1326 + r * Math.cos(a)).toFixed(1)} ${(792 + r * Math.sin(a)).toFixed(1)}`;
      }).join("L")}Z`} fill={METAL} />
      <circle cx="1326" cy="792" r="78" fill={look.seal} stroke={look.rim} strokeWidth="4" />
      <g fill="#3b2c05">
        {[-1, 1].map((side) => Array.from({ length: 7 }, (_, i) => {
          const a = Math.PI / 2 + side * (0.45 + i * 0.32);
          const x = 1326 + 62 * Math.cos(a), y = 792 + 62 * Math.sin(a);
          return <ellipse key={`${side}-${i}`} cx={x.toFixed(1)} cy={y.toFixed(1)} rx="10" ry="4" transform={`rotate(${((a * 180) / Math.PI + side * 60).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})`} />;
        }))}
        <path d="M1326 800l5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1Z" />
      </g>
      <text x="1326" y="788" textAnchor="middle" fontFamily={SERIF} fontSize="36" fontWeight="bold" fill="#1d1602" textLength="92" lengthAdjust="spacingAndGlyphs">AVAM</text>
    </>
  );
}
