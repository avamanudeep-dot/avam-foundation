// JPG, PNG, WebP or PDF up to 2 MB, recognised by the first bytes rather than the name
export async function readDocument(file: File) {
  if (file.size > 2 * 1024 * 1024) return null;
  const data = new Uint8Array(await file.arrayBuffer());
  const hex = Buffer.from(data.slice(0, 12)).toString("hex");
  const type = hex.startsWith("ffd8ff") ? "image/jpeg" : hex.startsWith("89504e470d0a1a0a") ? "image/png"
    : hex.startsWith("52494646") && hex.endsWith("57454250") ? "image/webp" : hex.startsWith("255044462d") ? "application/pdf" : null;
  return type && { name: file.name.slice(-80), data, data_type: type };
}
