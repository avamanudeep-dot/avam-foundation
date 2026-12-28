import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Folder, Images, Leaf } from "lucide-react";
import YouTube from "@/components/YouTube";
import { FAMILY } from "@/lib/folders";
import { publicMedia } from "@/lib/server/media";

// all: every photo and video (Gallery page). Otherwise just the newest four photos.
// folder: only what is inside that folder.
export default async function Gallery({ all = false, folder = "" }: { all?: boolean; folder?: string }) {
  const everything = await publicMedia();
  const media = everything.filter((item) => item.folder === folder);
  const family = everything.filter((item) => item.folder === FAMILY);
  const photos = media.filter((item) => item.kind === "photo").slice(0, all ? undefined : 4);
  const videos = all ? media.filter((item) => item.youtube_id) : [];
  return (
    <section id="work" className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-green-pale text-brand-green">
            <Images size={20} />
          </span>
          <h2 className="text-xl font-bold text-neutral-900">{folder || "Our Work in Action"}</h2>
        </div>
        {folder ? (
          <Link href="/gallery" className="text-sm font-semibold text-brand-green underline">← Back to Gallery</Link>
        ) : !all && (
          <Link href="/gallery" className="flex items-center gap-2 rounded-full border border-neutral-300 px-5 py-2.5 text-sm font-semibold text-neutral-800 hover:border-brand-green hover:text-brand-green">
            View Gallery
            <ArrowRight size={14} />
          </Link>
        )}
      </div>

      {all && !folder && (
        <Link href="/gallery/family" className="mb-6 flex max-w-sm items-center gap-4 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm hover:border-brand-green">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-green-pale text-brand-green">
            <Folder size={28} />
          </span>
          <span>
            <span className="block font-bold text-neutral-900">{FAMILY}</span>
            <span className="text-sm text-slate-500">{family.length} {family.length === 1 ? "item" : "items"}</span>
          </span>
        </Link>
      )}

      {folder && media.length === 0 && <p className="mb-4 text-sm text-slate-500">No photos yet.</p>}

      <div id="gallery" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {photos.map((photo) => (
          <div
            key={photo.id}
            className="group relative aspect-square overflow-hidden rounded-2xl shadow-sm"
          >
            <Image
              src={photo.src}
              alt={photo.caption}
              fill
              sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"
              unoptimized={photo.src.startsWith("/api/")}
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/55 via-black/0 to-black/0" />
            <p className="absolute bottom-3 left-3 whitespace-pre-line text-xs font-semibold leading-tight text-white">
              {photo.caption}
            </p>
          </div>
        ))}

        {!folder && <div className="relative flex aspect-square flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl bg-brand-green-pale p-4 text-center">
          <Leaf className="text-brand-green" size={22} />
          <p className="font-display text-sm italic leading-snug text-brand-green">
            &ldquo;Kindness today, a brighter tomorrow.&rdquo;
          </p>
        </div>}
      </div>

      {videos.length > 0 && (
        <>
          <h2 className="mb-4 mt-10 text-xl font-bold text-neutral-900">Videos</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <figure key={video.id}>
                <YouTube id={video.youtube_id!} title={video.caption} />
                {video.caption && <figcaption className="mt-2 text-sm font-semibold text-neutral-800">{video.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
