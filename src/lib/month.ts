// all dates follow India time
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export const currentMonth = () => today().slice(0, 7);
export const dayOfMonth = (iso?: string) => Number((iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : today()).slice(8, 10));
export const LAST_PAY_DAY = 12;

export const nextMonth = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1)).toISOString().slice(0, 7);

export const monthName = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
