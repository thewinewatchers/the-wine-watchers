import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";
import {
  PHOTO_BUCKET, MAX_PHOTO_BYTES, MAX_NEW_PHOTOS, MAX_PHOTO_EDGE,
  MAX_ADDITIONAL_PHOTOS, MAX_MANIFEST_BYTES, normalizePhotoSet,
  samePhotoSet, validPhotoUrl,
} from "@/lib/winePhotoRules";
import type { PhotoManifest, PhotoRef, PhotoSet } from "@/lib/winePhotoRules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const reply = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function photoRef(value: unknown): value is PhotoRef {
  if (!object(value) || Object.keys(value).length !== 1) return false;
  if (typeof value.url === "string") return value.url.trim() === value.url && value.url.length > 0 && value.url.length <= 2000;
  return typeof value.upload === "string" && /^photo-[1-8]$/.test(value.upload);
}

function ownPhotoSet(value: unknown): value is PhotoSet {
  return object(value) && (value.image === null || typeof value.image === "string") &&
    Array.isArray(value.additional_images) && value.additional_images.every((v) => typeof v === "string");
}

function parseManifest(raw: FormDataEntryValue | null): PhotoManifest | null {
  if (typeof raw !== "string" || Buffer.byteLength(raw, "utf8") > MAX_MANIFEST_BYTES) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!object(data) || !ownPhotoSet(data.expected) ||
      !(data.main === null || photoRef(data.main)) ||
      !Array.isArray(data.additional) || data.additional.length > Math.max(MAX_ADDITIONAL_PHOTOS, data.expected.additional_images.length) ||
      !data.additional.every(photoRef)) return null;
    return { expected: normalizePhotoSet(data.expected), main: data.main, additional: data.additional };
  } catch {
    return null;
  }
}

// Verify a single, complete RIFF/WebP with a supported still-image bitstream
// and bounded dimensions. The browser has already decoded/re-encoded it.
function isValidWebP(bytes: Buffer): boolean {
  if (bytes.length < 20 || bytes.length > MAX_PHOTO_BYTES ||
    bytes.toString("ascii", 0, 4) !== "RIFF" ||
    bytes.toString("ascii", 8, 12) !== "WEBP" ||
    bytes.readUInt32LE(4) !== bytes.length - 8) return false;

  let offset = 12, imageChunks = 0, canvasWidth = 0, canvasHeight = 0;
  let width = 0, height = 0;
  let extendedFlags = 0, hasIccProfile = false, hasAlphaChunk = false;
  while (offset + 8 <= bytes.length) {
    const tag = bytes.toString("ascii", offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    const start = offset + 8, end = start + size;
    if (end > bytes.length || end + (size & 1) > bytes.length) return false;
    if (tag === "ANIM" || tag === "ANMF") return false;
    if (tag === "VP8X") {
      if (size !== 10 || canvasWidth || offset !== 12 || (bytes[start] & 2)) return false;
      extendedFlags = bytes[start];
      canvasWidth = 1 + bytes.readUIntLE(start + 4, 3);
      canvasHeight = 1 + bytes.readUIntLE(start + 7, 3);
    } else if (tag === "VP8 ") {
      if (size < 10 || (bytes[start] & 1) !== 0 || bytes[start + 3] !== 0x9d ||
        bytes[start + 4] !== 0x01 || bytes[start + 5] !== 0x2a) return false;
      width = bytes.readUInt16LE(start + 6) & 0x3fff;
      height = bytes.readUInt16LE(start + 8) & 0x3fff;
      imageChunks++;
    } else if (tag === "VP8L") {
      if (size < 5 || bytes[start] !== 0x2f) return false;
      const fields = bytes.readUInt32LE(start + 1);
      width = 1 + (fields & 0x3fff);
      height = 1 + ((fields >>> 14) & 0x3fff);
      if ((fields >>> 29) !== 0) return false;
      imageChunks++;
    } else if (tag === "ICCP") {
      // Chrome may attach an ICC color profile (including to transparent
      // PNGs converted via canvas.toBlob). A flagged ICCP chunk is valid
      // WebP; verify its header and bounds rather than rejecting it.
      if (!(extendedFlags & 0x20) || hasIccProfile || hasAlphaChunk ||
        imageChunks || size < 132 || bytes.readUInt32BE(start) !== size ||
        bytes.toString("ascii", start + 36, start + 40) !== "acsp") return false;
      const tags = bytes.readUInt32BE(start + 128);
      if (tags > Math.floor((size - 132) / 12)) return false;
      for (let i = 0; i < tags; i++) {
        const entry = start + 132 + 12 * i;
        const pos = bytes.readUInt32BE(entry + 4), length = bytes.readUInt32BE(entry + 8);
        if (pos < 132 + 12 * tags || pos > size || length > size - pos) return false;
      }
      hasIccProfile = true;
    } else if (tag === "ALPH") {
      hasAlphaChunk = true;
    } else {
      // Reject unexpected chunks and animation, as before.
      return false;
    }
    offset = end + (size & 1);
  }
  return offset === bytes.length && imageChunks === 1 &&
    hasIccProfile === Boolean(extendedFlags & 0x20) &&
    width > 0 && height > 0 && width <= MAX_PHOTO_EDGE && height <= MAX_PHOTO_EDGE &&
    (!canvasWidth || (canvasWidth === width && canvasHeight === height));
}

function slugPart(value: unknown): string {
  return String(value || "vin").toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "").slice(0, 100) || "vin";
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // Defense in depth: the global admin proxy already enforces both checks.
  if (!verifyAdminSession(request.cookies.get(ADMIN_COOKIE_NAME)?.value)) {
    return reply({ error: "Session administrateur expirée. Reconnecte-toi." }, 401);
  }
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return reply({ error: "Origine de la requête non autorisée." }, 403);
  }
  const { id } = await params;
  if (!/^[a-zA-Z0-9-]{1,128}$/.test(id)) return reply({ error: "Identifiant de vin invalide." }, 400);
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;")) {
    return reply({ error: "Format d’envoi invalide." }, 400);
  }
  // 8 x 300 KiB + small manifest, comfortably below the Vercel body limit.
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 3 * 1024 * 1024) return reply({ error: "Envoi trop volumineux." }, 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply({ error: "Impossible de lire les photos." }, 400);
  }
  const manifest = parseManifest(form.get("manifest"));
  if (!manifest || form.getAll("manifest").length !== 1) return reply({ error: "Liste de photos invalide." }, 400);
  const refs = [manifest.main, ...manifest.additional].filter((ref): ref is PhotoRef => ref !== null);
  const uploads = refs.flatMap((ref) => "upload" in ref ? [ref.upload] : []);
  if (uploads.length > MAX_NEW_PHOTOS || new Set(uploads).size !== uploads.length ||
    [...form.keys()].some((key) => key !== "manifest" && !uploads.includes(key))) {
    return reply({ error: "Trop de fichiers ou envoi incohérent." }, 400);
  }

  const bytesByKey = new Map<string, Buffer>();
  for (const key of uploads) {
    const entries = form.getAll(key);
    const file = entries[0];
    if (entries.length !== 1 || typeof file === "string" || !file ||
      file.type !== "image/webp" || !file.size || file.size > MAX_PHOTO_BYTES) {
      return reply({ error: "Une photo est invalide ou trop volumineuse." }, 400);
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!isValidWebP(bytes)) return reply({ error: "Une photo WebP est illisible ou non conforme." }, 400);
    bytesByKey.set(key, bytes);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return reply({ error: "Stockage Supabase non configuré." }, 503);
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const storage = db.storage.from(PHOTO_BUCKET);
  const created: string[] = [];
  let writing = false;

  async function cleanupUnpublished() {
    if (!created.length) return;
    try {
      const { error } = await storage.remove(created);
      if (error) console.error("Nettoyage photos TWW", error.message);
    } catch (error) {
      console.error("Nettoyage photos TWW", error);
    }
  }

  try {
    const { data: row, error: loadError } = await db.from("wines")
      .select("id,slug,image,additional_images").eq("id", id).maybeSingle();
    if (loadError) return reply({ error: "Impossible de lire les photos actuelles." }, 500);
    if (!row) return reply({ error: "Vin introuvable." }, 404);

    const before = normalizePhotoSet(row);
    if (!samePhotoSet(before, manifest.expected)) {
      return reply({ error: "Les photos ont été modifiées ailleurs. Recharge la fiche avant de recommencer." }, 409);
    }
    const previousUrls = new Set([before.image, ...before.additional_images]);
    for (const ref of refs) {
      if ("url" in ref && !previousUrls.has(ref.url) && !validPhotoUrl(ref.url)) {
        return reply({ error: "Un chemin ou une adresse d’image est invalide." }, 400);
      }
    }

    // The setup SQL creates the bucket separately. Never silently create or
    // change a bucket / access policy when a photo is saved.
    if (uploads.length) {
      const { data: bucket, error } = await db.storage.getBucket(PHOTO_BUCKET);
      if (error || !bucket || !bucket.public) {
        return reply({ error: "Le stockage des photos n’est pas encore activé dans Supabase." }, 503);
      }
    }

    const uploaded = new Map<string, string>();
    for (const [uploadKey, bytes] of bytesByKey) {
      const path = `${slugPart(row.slug)}-${randomUUID()}.webp`;
      const { error } = await storage.upload(path, bytes, {
        contentType: "image/webp", cacheControl: "31536000", upsert: false,
      });
      if (error) {
        console.error("Import photo TWW", error.message);
        await cleanupUnpublished();
        return reply({ error: "Import impossible. Vérifie le stockage disponible dans Supabase. Les anciennes photos sont conservées." }, 502);
      }
      created.push(path);
      uploaded.set(uploadKey, storage.getPublicUrl(path).data.publicUrl);
    }

    function resolve(ref: PhotoRef): string {
      if ("url" in ref) return ref.url;
      const value = uploaded.get(ref.upload);
      if (!value) throw new Error("Fichier non résolu.");
      return value;
    }
    const next: PhotoSet = {
      image: manifest.main ? resolve(manifest.main) : null,
      additional_images: manifest.additional.map(resolve),
    };

    // The restricted SQL function atomically compares the raw DB values
    // under a row lock, then updates ONLY image and additional_images.
    // No existing catalogue save or translation endpoint is called.
    writing = true;
    const { data, error } = await db.rpc("tww_save_wine_photos", {
      p_wine_id: id,
      p_expected: { image: row.image, additional_images: row.additional_images },
      p_image: next.image,
      p_additional_images: next.additional_images,
    });
    if (error) {
      console.error("Enregistrement photos TWW", error.message);
      // A transport failure may happen after commit; do not delete objects
      // that could already be linked to the published wine.
      return reply({ error: "Enregistrement non confirmé. Recharge la fiche pour vérifier les photos. Aucun texte n’a été modifié." }, 502);
    }
    if (data?.status === "conflict" || data?.status === "not_found") {
      writing = false;
      await cleanupUnpublished();
      return reply({ error: "La fiche a été modifiée ailleurs. Recharge-la avant de recommencer." }, 409);
    }
    if (data?.status !== "saved" || !ownPhotoSet(data.photos)) {
      return reply({ error: "Enregistrement non confirmé. Recharge la fiche." }, 502);
    }
    // FR home and offers use an hour-long fetch cache; ask Next to refresh
    // them on the next visit. The product pages already fetch without cache.
    try {
      revalidatePath("/");
      revalidatePath("/offres");
    } catch (error) {
      // The photo save is already committed; never report it as failed.
      console.error("Rafraîchissement cache photos TWW", error);
    }
    return reply({ success: true, photos: normalizePhotoSet(data.photos) });
  } catch (error) {
    console.error("Photos TWW", error);
    if (!writing) await cleanupUnpublished();
    return reply({ error: writing ? "Enregistrement non confirmé. Recharge la fiche pour vérifier." : "Import impossible. Les photos précédentes sont conservées." }, 500);
  }
}
