import { db } from "./db";

export const DEFAULTS = {
  upi_id: "", account_name: "", admin_email: "", reservation_minutes: "30",
  reminders: "on", reminder_day: "10", late_eligible: "off", lucky_draw: "off", qr: "", qr_type: "", ssc_marksheets: "off",
};
export type Settings = typeof DEFAULTS;

export async function getSettings(): Promise<Settings> {
  const sql = await db();
  const rows = await sql<{ key: string; value: string }[]>`SELECT key, value FROM settings`;
  return { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
}

export async function putSettings(values: Partial<Settings>) {
  const sql = await db();
  for (const [key, value] of Object.entries(values)) {
    await sql`INSERT INTO settings (key, value) VALUES (${key}, ${value}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
  }
}

// the official QR code and UPI ID must both be saved before anyone is asked to pay
export const paymentsReady = (s: Settings) => Boolean(s.qr && s.upi_id && s.account_name);
