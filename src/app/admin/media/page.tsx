import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { card } from "@/components/MemberDetails";
import { AddMediaForm, EditMediaForm } from "@/components/MediaForms";
import YouTube from "@/components/YouTube";
import { requireAdmin } from "@/lib/server/auth";
import { listMedia } from "@/lib/server/media";
import { ADMIN_SITE } from "@/lib/site";
import { logout } from "@/app/actions";

export const metadata: Metadata = { title: "Photos & Videos — AVAM Admin" };

export default async function MediaPage() {
  await requireAdmin();
  const items = await listMedia();

  return (
    <section className="mx-auto w-full max-w-5xl space-y-4 px-4 py-10">
      {ADMIN_SITE ? (
        <form action={logout} className="flex justify-end">
          <button className="rounded-full border border-brand-green px-4 py-2 text-sm font-semibold text-brand-green">Logout</button>
        </form>
      ) : <Link href="/admin" className="text-sm font-semibold text-brand-green underline">← Back to members</Link>}
      <h1 className="font-display text-3xl font-bold text-[#073c2c]">Photos &amp; Videos</h1>
      <p className="text-sm text-slate-500">These appear on the Gallery page. The newest four photos also show on the Home and Our Work pages. Items put in a folder show only inside that folder.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className={card}><AddMediaForm kind="photo" /></div>
        <div className={card}><AddMediaForm kind="video" /></div>
      </div>
      {items.length === 0 ? <p className="text-sm text-slate-500">Nothing in the gallery yet.</p> : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-3">
              {item.youtube_id ? <YouTube id={item.youtube_id} title={item.caption} /> : (
                <div className="relative aspect-video overflow-hidden rounded-2xl"><Image src={item.src} alt={item.caption} fill unoptimized className="object-cover" /></div>
              )}
              <EditMediaForm id={item.id} kind={item.kind} caption={item.caption} folder={item.folder} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
