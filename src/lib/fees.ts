// Contributing members: AVAM-00001 to 00100 pay ₹1,000, AVAM-00101 to 09999 pay ₹365.
// Free members are numbered separately from AVAM-10001.
export const PRICE_A = 1000, PRICE_B = 365;
export const LAST_A = 100, LAST_B = 9999, FIRST_FREE = 10001;

// minutes a chosen number stays held while the member pays
export const HOLD_MINUTES = 30;
// the numbers each paid amount may choose from
export const band = (fee: number) => (fee === PRICE_A ? ([1, LAST_A] as const) : fee === PRICE_B ? ([LAST_A + 1, LAST_B] as const) : null);

export const makeId = (n: number) => `AVAM-${String(n).padStart(5, "0")}`;
export const feeText = (fee: number) => (fee ? `₹${fee.toLocaleString("en-IN")}` : "Free");
// a membership counts only once it is free, or the payment has been verified
export const isActivated = (m: { fee_status: string }) => m.fee_status === "free" || m.fee_status === "approved";
export const idText = (id: string) => (id.startsWith("NEW-") ? "Not assigned yet" : id);
