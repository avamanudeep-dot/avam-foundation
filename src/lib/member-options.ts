// A designation is only a title shown on the card. It gives no access to the admin pages.
export const DESIGNATIONS = ["Founder", "Co-Founder", "Member", "Volunteer", "Coordinator"];

export const CARD_TYPES = { gold: "Gold Card", silver: "Silver Card", green: "Standard Green Card" } as const;
export type CardType = keyof typeof CARD_TYPES;
