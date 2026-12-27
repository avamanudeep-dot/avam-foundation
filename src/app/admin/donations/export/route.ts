import { getSession } from "@/lib/server/auth";
import { listDonations, statusLabel } from "@/lib/server/donations";

// stops spreadsheet programs from running a cell as a formula
const cell = (v: unknown) => `"${String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;

export async function GET() {
  if ((await getSession())?.role !== "admin") return new Response("Not allowed", { status: 403 });
  const rows = (await listDonations()).map((d) => [d.membership_id, `${d.name} ${d.surname}`, d.club_name, d.amount, d.month, d.utr, d.submitted_at, statusLabel(d), d.receipt_no, d.ref, d.reject_reason]);
  const header = ["Membership ID", "Member Name", "Club", "Amount", "Donation Month", "UTR Number", "Payment Date", "Status", "Receipt", "Reference", "Reject reason"];
  return new Response("﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="avam-donations.csv"', "Cache-Control": "private, no-store" },
  });
}
