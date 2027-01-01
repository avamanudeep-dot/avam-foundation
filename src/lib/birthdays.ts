// Birthday dates. Everything is counted in India time, whatever the server's clock says.
export const todayIST = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);

export const addDays = (day: string, days: number) => new Date(Date.parse(day) + days * 86400000).toISOString().slice(0, 10);

// the date someone born on dob celebrates in that year; 29 February falls on the 28th in other years
export function celebration(dob: string, year: number) {
  const leap = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1;
  const monthDay = dob.slice(5);
  return `${year}-${monthDay === "02-29" && !leap ? "02-28" : monthDay}`;
}

// the next birthday on or after today, and how many days away it is
export function nextBirthday(dob: string, today: string) {
  const year = Number(today.slice(0, 4));
  const thisYear = celebration(dob, year);
  const date = thisYear < today ? celebration(dob, year + 1) : thisYear;
  return { date, days: (Date.parse(date) - Date.parse(today)) / 86400000 };
}

export const ageOn = (dob: string, date: string) => Number(date.slice(0, 4)) - Number(dob.slice(0, 4));

// empty when there is no usable mobile number
export function wishLink(mobile: string, name: string, membershipId: string) {
  const digits = mobile.replace(/\D/g, "").replace(/^0+/, "");
  const number = digits.length === 10 ? `91${digits}` : digits;
  if (number.length < 11) return "";
  const message = `Happy Birthday, ${name}! 🎂

On behalf of the entire AVAM Foundation family, we wish you a wonderful birthday filled with happiness, good health and success.

Membership ID: ${membershipId}

Thank you for being a valuable part of our AVAM family.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
