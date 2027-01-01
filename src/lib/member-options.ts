import { isActivated, PRICE_A, PRICE_B } from "@/lib/fees";

// A designation is only a title shown on the card. It gives no access to the admin pages.
export const DESIGNATIONS = ["Founder", "Co-Founder", "Member", "Volunteer", "Coordinator"];

export const CARD_TYPES = { gold: "Gold Card", silver: "Silver Card", green: "Standard Green Card" } as const;
export type CardType = keyof typeof CARD_TYPES;

// The membership title goes with the card colour.
export const MEMBER_TITLES: Record<CardType, string> = { gold: "Premium Member", silver: "Supporting Member", green: "Volunteer Member" };
// ₹1,000 gets gold, ₹365 silver, everyone else green
export const cardForFee = (fee: number): CardType => (fee === PRICE_A ? "gold" : fee === PRICE_B ? "silver" : "green");
type Holder = { fee: number; fee_status: string; card_type: CardType | "" };
// an admin's choice of card wins; otherwise only a verified payment counts
export const cardType = (m: Holder): CardType => m.card_type || cardForFee(m.fee_status === "approved" ? m.fee : 0);
// empty until the person has finished joining
export const memberTitle = (m: Holder) => (isActivated(m) ? MEMBER_TITLES[cardType(m)] : "");
