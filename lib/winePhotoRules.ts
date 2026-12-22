// Shared (browser/server) limits for the dedicated bottle-photo editor.
export const PHOTO_BUCKET = "tww-wine-photos";
export const MAX_PHOTO_BYTES = 300 * 1024;
export const TARGET_PHOTO_BYTES = 200 * 1024;
export const MAX_NEW_PHOTOS = 8;
export const MAX_PHOTO_EDGE = 1600;
export const MAX_ADDITIONAL_PHOTOS = 50;
export const MAX_MANIFEST_BYTES = 180 * 1024;

export type PhotoRef = { url: string } | { upload: string };
export type PhotoSet = { image: string | null; additional_images: string[] };
export type PhotoManifest = {
  expected: PhotoSet;
  main: PhotoRef | null;
  additional: PhotoRef[];
};

export function normalizePhotoSet(value: { image?: unknown; additional_images?: unknown }): PhotoSet {
  return {
    image: typeof value.image === "string" ? value.image.trim() || null : null,
    additional_images: Array.isArray(value.additional_images)
      ? value.additional_images.map((v) => typeof v === "string" ? v.trim() : "").filter(Boolean)
      : [],
  };
}

export function samePhotoSet(a: PhotoSet, b: PhotoSet): boolean {
  return a.image === b.image && a.additional_images.length === b.additional_images.length &&
    a.additional_images.every((image, index) => image === b.additional_images[index]);
}

// Keep existing relative or HTTP(S) links usable. No data:, blob:, javascript:,
// protocol-relative or backslash paths may be newly entered.
export function validPhotoUrl(input: string): boolean {
  if (!input || input.length > 2000 || /[\u0000-\u001f\u007f\\]/.test(input)) return false;
  if (input.startsWith("/") && !input.startsWith("//")) return true;
  if (/^images\/[^/]/i.test(input) || /^uploads\/[^/]/i.test(input)) return true;
  try {
    const url = new URL(input);
    return ["https:", "http:"].includes(url.protocol) && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}
