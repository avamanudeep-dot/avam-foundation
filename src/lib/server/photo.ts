const MAX_BYTES = 2 * 1024 * 1024;

// Checks the file's first bytes, not the name or type the browser claims.
export async function readPhoto(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size === 0) return { photo: null, photo_type: null };
  if (value.size > MAX_BYTES) return { error: "The photo must be 2 MB or smaller." };
  const photo = new Uint8Array(await value.arrayBuffer());
  const hex = Buffer.from(photo.slice(0, 12)).toString("hex");
  const photo_type = hex.startsWith("ffd8ff") ? "image/jpeg"
    : hex.startsWith("89504e470d0a1a0a") ? "image/png"
    : hex.startsWith("52494646") && hex.endsWith("57454250") ? "image/webp"
    : null;
  return photo_type ? { photo, photo_type } : { error: "The photo must be a JPG, PNG or WebP image." };
}
