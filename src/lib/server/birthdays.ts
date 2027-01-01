import { addDays, ageOn, celebration, nextBirthday, todayIST } from "@/lib/birthdays";
import { cardType, memberTitle, type CardType } from "@/lib/member-options";
import { db } from "./db";

type Row = {
  id: number; membership_id: string; name: string; surname: string; dob: string; mobile: string; mandal: string; district: string;
  fee: number; fee_status: string; card_type: CardType | ""; has_photo: boolean; read: boolean;
};
export type Birthday = {
  id: number; membershipId: string; name: string; dob: string; mobile: string; mandal: string; district: string; hasPhoto: boolean;
  card: CardType; title: string; age: number; date: string; days: number; read: boolean;
};

// Worked out fresh on every visit, so there is nothing to run each night.
export async function getBirthdays(now = new Date()) {
  const today = todayIST(now);
  const year = Number(today.slice(0, 4));
  const month = today.slice(5, 7);
  // only people born in this month, or the month the next 7 days run into
  const months = [...new Set([month, addDays(today, 7).slice(5, 7)])];
  const sql = await db();
  const rows = await sql<Row[]>`SELECT m.id, m.membership_id, m.name, m.surname, m.dob, m.mobile, m.mandal, m.district, m.fee, m.fee_status, m.card_type,
      m.photo IS NOT NULL AS has_photo, r.member_id IS NOT NULL AS read
    FROM members m LEFT JOIN birthday_reads r ON r.member_id = m.id AND r.year = ${year}
    WHERE m.status = 'Active' AND m.fee_status IN ('free','approved') AND m.dob ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      AND substring(m.dob from 6 for 2) IN ${sql(months)}
    ORDER BY m.name`;

  const people = rows.map((r) => {
    const next = nextBirthday(r.dob, today);
    return {
      id: r.id, membershipId: r.membership_id, name: [r.name, r.surname].filter(Boolean).join(" "), dob: r.dob, mobile: r.mobile,
      mandal: r.mandal, district: r.district, hasPhoto: r.has_photo, card: cardType(r), title: memberTitle(r),
      age: ageOn(r.dob, next.date), date: next.date, days: next.days, read: r.read,
    } satisfies Birthday;
  });
  // this month includes birthdays already gone by, which show the age reached this year
  const thisMonth = people.filter((p) => p.dob.slice(5, 7) === month).map((p) => {
    const date = celebration(p.dob, year);
    return { ...p, date, days: (Date.parse(date) - Date.parse(today)) / 86400000, age: ageOn(p.dob, date) };
  }).sort((a, b) => a.date.localeCompare(b.date));

  return {
    day: today,
    today: people.filter((p) => p.days === 0),
    upcoming: people.filter((p) => p.days >= 1 && p.days <= 7).sort((a, b) => a.days - b.days),
    month: thisMonth,
  };
}
