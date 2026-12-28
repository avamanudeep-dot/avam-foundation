"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/actions";
import { FAMILY } from "@/lib/folders";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { readPhoto } from "@/lib/server/photo";
import { youtubeId } from "@/lib/youtube";

const caption = (data: FormData) => String(data.get("caption") ?? "").trim().slice(0, 80);
const folder = (data: FormData) => (data.get("folder") === FAMILY ? FAMILY : "");
const BAD_LINK = { message: "Paste a YouTube video link, like https://youtu.be/xxxxxxxxxxx" };

export async function addMedia(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const sql = await db();
  if (data.get("kind") === "video") {
    const id = youtubeId(String(data.get("link") ?? ""));
    if (!id) return BAD_LINK;
    await sql`INSERT INTO media (kind, caption, youtube_id, folder) VALUES ('video', ${caption(data)}, ${id}, ${folder(data)})`;
  } else {
    const picture = await readPhoto(data.get("photo"));
    if ("error" in picture) return { message: picture.error! };
    if (!picture.photo) return { message: "Choose a photo first." };
    await sql`INSERT INTO media (kind, caption, data, data_type, folder) VALUES ('photo', ${caption(data)}, ${picture.photo}, ${picture.photo_type}, ${folder(data)})`;
  }
  revalidatePath("/", "layout");
  return { message: "Added to the gallery.", ok: true };
}

export async function updateMedia(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(data.get("id"));
  if (!Number.isInteger(id)) return { message: "That item no longer exists." };
  const sql = await db();
  const link = String(data.get("link") ?? "").trim();
  const videoId = link ? youtubeId(link) : null;
  if (link && !videoId) return BAD_LINK;
  const picture = await readPhoto(data.get("photo"));
  if ("error" in picture) return { message: picture.error! };

  await sql`UPDATE media SET caption = ${caption(data)}, folder = ${folder(data)} WHERE id = ${id}`;
  if (videoId) await sql`UPDATE media SET youtube_id = ${videoId} WHERE id = ${id} AND kind = 'video'`;
  if (picture.photo) {
    await sql`UPDATE media SET data = ${picture.photo}, data_type = ${picture.photo_type}, src = NULL, version = version + 1 WHERE id = ${id} AND kind = 'photo'`;
  }
  revalidatePath("/", "layout");
  return { message: "Saved.", ok: true };
}

export async function deleteMedia(data: FormData) {
  await requireAdmin();
  const id = Number(data.get("id"));
  if (!Number.isInteger(id)) return;
  const sql = await db();
  await sql`DELETE FROM media WHERE id = ${id}`;
  revalidatePath("/", "layout");
}
