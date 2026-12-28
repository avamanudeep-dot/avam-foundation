// Membership fee by member number. Members 1–100, then 101–9,999, then free.
export const PHASES = [
  { name: "Phase 1", from: 1, to: 100, fee: 1000 },
  { name: "Phase 2", from: 101, to: 9999, fee: 365 },
  { name: "Phase 3", from: 10000, to: Infinity, fee: 0 },
];
export const phaseFor = (memberNumber: number) => PHASES.find((p) => memberNumber <= p.to)!;
export const feeText = (fee: number) => (fee ? `₹${fee.toLocaleString("en-IN")}` : "Free");
export const rangeText = (p: (typeof PHASES)[number]) =>
  p.to === Infinity ? `Members ${p.from.toLocaleString("en-IN")} onwards` : `Members ${p.from.toLocaleString("en-IN")} – ${p.to.toLocaleString("en-IN")}`;
// a paid membership counts only after the admin has verified the payment
export const isActivated = (m: { fee_status: string }) => m.fee_status === "free" || m.fee_status === "approved";
