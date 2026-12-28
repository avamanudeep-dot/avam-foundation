import { db } from "./db";

export type Media = { id: number; kind: "photo" | "video"; caption: string; src: string; youtube_id: string | null; folder: string };

// shown only if the database cannot be reached
const DEFAULTS: Media[] = ["education", "food", "plant", "together"].map((name, i) => ({
  id: -i - 1, kind: "photo", caption: ["Education Changes Lives", "Food Brings Hope", "Support Builds Tomorrows", "Together We Grow"][i],
  src: `/images/gallery-${name}.png`, youtube_id: null, folder: "",
}));

export async function listMedia(): Promise<Media[]> {
  const sql = await db();
  // newest first; the version in the address makes browsers fetch a replaced photo again
  return sql<Media[]>`SELECT id, kind, caption, youtube_id, folder,
    coalesce(src, '/api/media/' || id || '?v=' || version) AS src FROM media ORDER BY id DESC`;
}

export async function publicMedia(): Promise<Media[]> {
  try {
    return await listMedia();
  } catch (error) {
    console.error("Could not load the gallery:", (error as Error).message);
    return DEFAULTS;
  }
}
