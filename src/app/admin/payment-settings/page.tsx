/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { savePaymentSettings } from "@/app/donation-actions";
import ActionForm from "@/components/ActionForm";
import { card } from "@/components/MemberDetails";
import { requireAdmin } from "@/lib/server/auth";
import { getSettings, paymentsReady } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Payment Settings — AVAM Foundation" };
const input = "mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal";

export default async function PaymentSettings() {
  await requireAdmin();
  const s = await getSettings();
  const texts = [
    ["account_name", "Foundation account name", s.account_name, "text"], ["upi_id", "UPI ID", s.upi_id, "text"],
    ["admin_email", "Admin email for verification requests", s.admin_email, "email"],
    ["reservation_minutes", "Minutes a place is held while paying", s.reservation_minutes, "number"], ["reminder_day", "Day of month to send reminders (1–12)", s.reminder_day, "number"],
  ] as const;
  const boxes = [
    ["reminders", "Send donation reminder emails", s.reminders],
    ["late_eligible", "Members who paid after the 12th can be selected", s.late_eligible],
    ["lucky_draw", "Switch on the lucky draw (only after the foundation has confirmed it is legally allowed)", s.lucky_draw],
  ] as const;
  return (
    <section className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8">
      <Link href="/admin" className="text-sm font-semibold text-brand-green">← Admin Dashboard</Link>
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">Payment Settings</h1>
      {!paymentsReady(s) && <p className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">Members cannot donate until the official QR code, UPI ID and account name are saved.</p>}
      <ActionForm action={savePaymentSettings} submit="Save settings" className={`${card} space-y-3`}>
        {texts.map(([name, label, value, type]) => <label key={name} className="block text-sm font-semibold">{label}<input name={name} type={type} defaultValue={value} className={input} /></label>)}
        <label className="block text-sm font-semibold">Official payment QR code (JPG/PNG, up to 2 MB)<input type="file" name="qr" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-xs font-normal" /></label>
        {s.qr && <img src={`/api/qr?v=${s.qr.length}`} alt="Current QR code" className="w-48 rounded-xl border" />}
        {boxes.map(([name, label, value]) => <label key={name} className="flex items-start gap-2 text-sm"><input type="checkbox" name={name} defaultChecked={value === "on"} className="mt-1" />{label}</label>)}
      </ActionForm>
    </section>
  );
}
