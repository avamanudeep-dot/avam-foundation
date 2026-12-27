export const CATEGORIES = ["Single-parent family assistance", "School or college fees", "Medical assistance", "Food and essential needs", "Other genuine financial difficulties"];
export const SITUATIONS = ["Single mother", "Single father", "Guardian", "Other"];
export const OWNERSHIP = ["Own", "Rented"];

// the first eight are the steps of the timeline, in order
export const STATUSES = {
  submitted: "Application submitted", review: "Under review", verification: "Family verification", approved: "Application approved",
  searching: "Searching for a donor", assigned: "Donor assigned", supporting: "Support in progress", delivered: "Support delivered",
  more_info: "Additional information needed", rejected: "Not approved",
} as const;
export type Status = keyof typeof STATUSES;
export const STEPS = Object.keys(STATUSES).slice(0, 8) as Status[];
export const APPROVED: Status[] = ["approved", "searching", "assigned", "supporting", "delivered"];

export type FamilyMember = { name: string; age: string; relation: string };
export type Details = {
  firstName: string; surname: string; gothram: string; age: string; mandal: string; district: string; state: string; pin: string; address: string;
  situation: string; familyCount: string; income: string; ownership: string; houseType: string; family: FamilyMember[]; problem: string;
  publicConsent: boolean; membershipId: string;
};

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
