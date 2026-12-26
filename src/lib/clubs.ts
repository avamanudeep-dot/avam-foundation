// Monthly donation in rupees. Used by the website and by the server when recording a purchase.
export const CLUBS = [
  { slug: "star", name: "AVAM Star Club", amount: 153, limit: 100 },
  { slug: "sky", name: "AVAM Sky Club", amount: 273, limit: 70 },
  { slug: "earth", name: "AVAM Earth Club", amount: 393, limit: 50 },
  { slug: "universe", name: "AVAM Universe Club", amount: 673, limit: 35 },
  { slug: "vip", name: "AVAM VIP Club", amount: 1013, limit: 25 },
  { slug: "vvip", name: "AVAM VVIP Club", amount: 1513, limit: 15 },
] as const;

export type ClubSlug = (typeof CLUBS)[number]["slug"];
