import type { Metadata } from "next";
import Link from "next/link";
import BirthdayPanel from "@/components/Birthdays";
import { requireAdmin } from "@/lib/server/auth";
import { getBirthdays } from "@/lib/server/birthdays";

export const metadata: Metadata = { title: "Birthday Notifications — AVAM Foundation" };

export default async function BirthdaysPage() {
  await requireAdmin();
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-8">
      <Link href="/admin" className="text-sm font-semibold text-brand-green">← Admin Dashboard</Link>
      <BirthdayPanel data={await getBirthdays()} showMonth />
    </section>
  );
}
