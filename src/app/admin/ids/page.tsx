import type { Metadata } from "next";
import Link from "next/link";
import { IdList, IdTools } from "@/components/IdForms";
import { card, formatDate } from "@/components/MemberDetails";
import { FIRST_FREE, LAST_A, LAST_B, makeId } from "@/lib/fees";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ID_ACTIONS, readNumber } from "@/lib/server/ids";

export const metadata: Metadata = { title: "Membership ID Management — AVAM Admin" };

const PER_PAGE = 100;
const CATEGORIES = { all: "All categories", gold: `AVAM1–AVAM${LAST_A} (₹1,000)`, mid: `AVAM${LAST_A + 1}–AVAM${LAST_B} (₹365)`, free: `AVAM${FIRST_FREE} onwards (Free)` };
const STATUSES = { all: "All statuses", available: "Available", blocked: "Blocked", reserved: "Reserved", pending: "Payment Pending", assigned: "Assigned" };
type Status = Exclude<keyof typeof STATUSES, "all">;
const TONE: Record<Status, string> = { available: "bg-emerald-100 text-emerald-800", blocked: "bg-rose-100 text-rose-800", reserved: "bg-amber-100 text-amber-900", pending: "bg-sky-100 text-sky-800", assigned: "bg-slate-200 text-slate-700" };
type Info = { status: Status; note: string; member?: string };

export default async function IdsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const query = await searchParams;
  const sql = await db();
  const [members, blocks, history] = await Promise.all([
    sql<{ membership_id: string; name: string; fee_status: string; wanted_no: number | null; wanted_until: string | null }[]>`SELECT membership_id, name, fee_status, wanted_no, wanted_until FROM members ORDER BY id`,
    sql<{ number: number; kind: "blocked" | "reserved"; reason: string }[]>`SELECT number, kind, reason FROM id_blocks ORDER BY number`,
    sql<{ id: number; action: string; detail: string; at: string }[]>`SELECT id, action, detail, at FROM audit_log WHERE action IN ${sql(ID_ACTIONS)} ORDER BY id DESC LIMIT 200`,
  ]);

  // what each used number is; the later lines win, so Assigned beats everything
  const used = new Map<number, Info>();
  const now = new Date().toISOString();
  for (const m of members) if (m.wanted_no && m.wanted_until && m.wanted_until > now) used.set(m.wanted_no, { status: "reserved", note: `Held while ${m.name} pays` });
  for (const b of blocks) used.set(b.number, { status: b.kind, note: b.reason });
  for (const m of members) if (m.wanted_no && (m.fee_status === "pending" || m.fee_status === "correction")) used.set(m.wanted_no, { status: "pending", note: m.name });
  for (const m of members) {
    const n = readNumber(m.membership_id);
    if (n) used.set(n, { status: "assigned", note: m.name, member: m.membership_id });
  }

  const count = (status: Status) => [...used.values()].filter((i) => i.status === status).length;
  const available = LAST_B - [...used.keys()].filter((n) => n <= LAST_B).length;
  const stats: [string, number, Status][] = [[`Available (1–${LAST_B})`, available, "available"], ["Blocked", count("blocked"), "blocked"], ["Reserved", count("reserved"), "reserved"], ["Pending payments", count("pending"), "pending"], ["Assigned", count("assigned"), "assigned"]];

  const category = (query.cat && query.cat in CATEGORIES ? query.cat : "all") as keyof typeof CATEGORIES;
  const status = (query.status && query.status in STATUSES ? query.status : "all") as keyof typeof STATUSES;
  const search = String(query.q ?? "").slice(0, 20);
  const wanted = readNumber(search);

  // free numbers never end, so the list stops a little after the last one in use
  const lastFree = Math.max(FIRST_FREE, ...[...used.keys()]) + 100;
  const span = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  let numbers = search ? (wanted ? [wanted] : []) : [
    ...(category === "all" || category === "gold" ? span(1, LAST_A) : []),
    ...(category === "all" || category === "mid" ? span(LAST_A + 1, LAST_B) : []),
    ...(category === "all" || category === "free" ? span(FIRST_FREE, lastFree) : []),
  ];
  if (!search && status !== "all") numbers = numbers.filter((n) => (used.get(n)?.status ?? "available") === status);
  const pages = Math.max(1, Math.ceil(numbers.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(query.page) || 1));
  const shown = numbers.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const link = (extra: Record<string, string>) => `/admin/ids?${new URLSearchParams({ cat: category, status, page: String(page), ...extra })}`;
  const select = "rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm";

  return (
    <section className="mx-auto w-full max-w-6xl space-y-4 px-4 py-10">
      <Link href="/admin" className="text-sm font-semibold text-brand-green underline">← Back to members</Link>
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">Membership ID Management</h1>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map(([label, value, key]) => (
          <li key={key}>
            <Link href={`/admin/ids?status=${key}`} className={`${card} block`}>
              <span className="block text-2xl font-extrabold text-[#06331f]">{value.toLocaleString("en-IN")}</span>
              <span className="text-xs font-semibold text-slate-500">{label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <IdTools assign={String(query.assign ?? "").slice(0, 12)} />

      <form className={`${card} flex flex-wrap gap-2`}>
        <input name="q" defaultValue={search} placeholder="Search an ID, e.g. AVAM7" aria-label="Search a membership ID" className={`${select} min-w-0 flex-1`} />
        <select name="cat" defaultValue={category} aria-label="Category" className={select}>{Object.entries(CATEGORIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select name="status" defaultValue={status} aria-label="Status" className={select}>{Object.entries(STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <button className="rounded-xl bg-brand-green px-5 py-2 text-sm font-semibold text-white">Show</button>
      </form>

      <IdList key={`${category}-${status}-${page}-${search}`}>
        {shown.length === 0 ? <p className="text-sm text-slate-500">{search && !wanted ? "Type an ID like AVAM7 or 7." : "No IDs match."}</p> : (
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs text-slate-400"><tr>{["", "Membership ID", "Status", "Member or reason", "Actions"].map((h) => <th key={h} className="pb-2 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {shown.map((n) => {
                const info = used.get(n) ?? { status: "available" as const, note: "" };
                const locked = info.status === "assigned" || info.status === "pending";
                const act = (value: string, text: string) => <button name="only" value={`${value}:${n}`} className="font-semibold text-brand-green underline">{text}</button>;
                return (
                  <tr key={n} data-id={makeId(n)} className="border-t border-emerald-50">
                    <td className="py-2.5 pr-3"><input type="checkbox" name="n" value={n} aria-label={`Tick ${makeId(n)}`} disabled={locked} className="h-4 w-4" /></td>
                    <td className="pr-3 font-bold text-[#06331f]">{makeId(n)}</td>
                    <td className="pr-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${TONE[info.status]}`}>{STATUSES[info.status]}</span></td>
                    <td className="pr-3 text-slate-600">{info.note}</td>
                    <td className="space-x-3 whitespace-nowrap">
                      {info.status === "assigned" && <Link href={`/admin/members/${info.member}`} className="font-semibold text-brand-green underline">Edit member</Link>}
                      {info.status === "pending" && <Link href="/admin/memberships" className="font-semibold text-brand-green underline">Verify payment</Link>}
                      {!locked && <>
                        {info.status !== "blocked" && act("block", "Block")}
                        {info.status !== "reserved" && act("reserve", "Reserve")}
                        {(info.status === "blocked" || info.status === "reserved") && act("unblock", "Unblock")}
                        <Link href={`${link({ assign: makeId(n) })}#assign`} className="font-semibold text-brand-green underline">Assign</Link>
                      </>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </IdList>

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-center gap-4 text-sm font-semibold">
          {page > 1 && <Link href={link({ page: String(page - 1) })} className="text-brand-green underline">← Previous</Link>}
          <span className="text-slate-500">Page {page} of {pages}</span>
          {page < pages && <Link href={link({ page: String(page + 1) })} className="text-brand-green underline">Next →</Link>}
        </nav>
      )}

      <div className={card}>
        <h2 className="mb-2 font-bold text-[#093c2c]">History of ID changes</h2>
        {history.length === 0 ? <p className="text-sm text-slate-500">No changes yet.</p> : (
          <ul className="max-h-96 overflow-y-auto text-sm">
            {history.map((h) => (
              <li key={h.id} className="border-t border-emerald-50 py-2">
                <span className="font-semibold text-[#06331f]">{h.action}</span> <span className="text-slate-600">{h.detail}</span>
                <span className="block text-xs text-slate-400">{formatDate(h.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
