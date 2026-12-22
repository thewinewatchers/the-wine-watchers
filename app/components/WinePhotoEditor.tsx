"use client";

import { useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import {
  MAX_PHOTO_BYTES, TARGET_PHOTO_BYTES, MAX_NEW_PHOTOS, MAX_PHOTO_EDGE,
  MAX_ADDITIONAL_PHOTOS, normalizePhotoSet, samePhotoSet, validPhotoUrl,
} from "@/lib/winePhotoRules";
import type { PhotoSet, PhotoRef, PhotoManifest } from "@/lib/winePhotoRules";

type Slot = { id: string; url: string; file?: Blob; preview?: string; filename?: string };
type Props = {
  wineId: string;
  initialImage: string;
  initialAdditional: string[];
  disabled?: boolean;
  onSaved: (photos: PhotoSet) => void;
  onBusyChange: (busy: boolean) => void;
};

const types = ["image/jpeg", "image/png", "image/webp"];
const inputClass = "w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm disabled:opacity-50";
const outlineClass = "rounded-full border border-[#8a6a2f] px-4 py-2 text-sm text-[#8a6a2f] disabled:cursor-not-allowed disabled:opacity-40";
const primaryClass = "rounded-full bg-[#8a1f1f] px-5 py-3 text-sm font-semibold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-40";

function slot(id: string, url = ""): Slot { return { id, url }; }

function canvasBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob?.type === "image/webp") resolve(blob);
      else reject(new Error("Le navigateur ne permet pas la conversion WebP."));
    }, "image/webp", quality);
  });
}

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Aperçu impossible."));
    reader.readAsDataURL(blob);
  });
}

async function preparePhoto(file: File, id: string): Promise<Slot> {
  if (!types.includes(file.type) || !file.size || file.size > 25 * 1024 * 1024) {
    throw new Error("Choisis un fichier JPG, PNG ou WebP de moins de 25 Mo.");
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Photo illisible. Choisis un autre fichier.");
  }
  try {
    if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 50_000_000) {
      throw new Error("Les dimensions de cette photo sont trop importantes.");
    }
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Conversion de la photo impossible.");
    let edge = Math.min(MAX_PHOTO_EDGE, Math.max(bitmap.width, bitmap.height));
    let best: Blob | null = null;
    // Keep detail first, then reduce dimensions if needed. No paid image service.
    for (let attempt = 0; attempt < 8; attempt++) {
      const ratio = edge / Math.max(bitmap.width, bitmap.height);
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.88, 0.79, 0.70, 0.62]) {
        const blob = await canvasBlob(canvas, quality);
        if (!best || blob.size < best.size) best = blob;
        if (blob.size <= TARGET_PHOTO_BYTES) {
          return { id, url: "", file: blob, preview: await dataUrl(blob), filename: file.name };
        }
      }
      if (edge <= 600) break;
      edge = Math.max(600, Math.floor(edge * 0.8));
    }
    if (!best || best.size > MAX_PHOTO_BYTES) throw new Error("La photo reste trop volumineuse après compression.");
    return { id, url: "", file: best, preview: await dataUrl(best), filename: file.name };
  } finally {
    bitmap.close();
  }
}

function preventEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === "Enter") event.preventDefault();
}

function Preview({ item, label }: { item: Slot; label: string }) {
  // Existing local paths and HTTP(S) URLs remain supported.
  const source = item.preview || (validPhotoUrl(item.url.trim()) ? item.url.trim() : "");
  return (
    <div className="flex h-44 items-center justify-center overflow-hidden rounded-xl border border-[#e6dcc8] bg-white">
      {source ? (
        <img key={source} src={source.startsWith("images/") || source.startsWith("uploads/") ? "/" + source : source}
          alt={label} className="h-full w-full object-contain" />
      ) : <span className="px-3 text-center text-sm text-stone-500">Aucune photo</span>}
    </div>
  );
}

export default function WinePhotoEditor({ wineId, initialImage, initialAdditional, disabled, onSaved, onBusyChange }: Props) {
  const [saved, setSaved] = useState<PhotoSet>(() => normalizePhotoSet({ image: initialImage, additional_images: initialAdditional }));
  const [main, setMain] = useState(() => slot("main", saved.image || ""));
  const [additional, setAdditional] = useState(() => saved.additional_images.map((url, i) => slot("old-" + i, url)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const locked = !!disabled || busy;
  const newCount = [main, ...additional].filter((item) => item.file).length;
  const limit = Math.max(MAX_ADDITIONAL_PHOTOS, saved.additional_images.length);
  const dirty = newCount > 0 || !samePhotoSet(saved, normalizePhotoSet({
    image: main.url,
    additional_images: additional.map((item) => item.url),
  }));

  function begin() {
    setBusy(true); onBusyChange(true); setError(""); setNotice("");
  }
  function finish() { setBusy(false); onBusyChange(false); }
  function changed() { setError(""); setNotice(""); }
  function reset() {
    setMain(slot("main", saved.image || ""));
    setAdditional(saved.additional_images.map((url, i) => slot("old-" + i, url)));
    changed();
  }

  async function pickMain(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || locked) return;
    if (newCount - (main.file ? 1 : 0) >= MAX_NEW_PHOTOS) { setError("Enregistre d’abord les photos en attente."); return; }
    begin();
    try { setMain(await preparePhoto(file, "main")); }
    catch (e) { setError(e instanceof Error ? e.message : "Import impossible."); }
    finally { finish(); }
  }

  async function pickAdditional(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length || locked) return;
    if (newCount + files.length > MAX_NEW_PHOTOS || additional.length + files.length > limit) {
      setError("Ajoute au maximum 8 nouvelles photos par enregistrement, dans la limite de la galerie."); return;
    }
    begin();
    try {
      const prepared: Slot[] = [];
      for (const file of files) prepared.push(await preparePhoto(file, crypto.randomUUID()));
      setAdditional((previous) => [...previous, ...prepared]);
    } catch (e) { setError(e instanceof Error ? e.message : "Import impossible."); }
    finally { finish(); }
  }

  function updateUrl(id: string, url: string) {
    changed();
    if (id === "main") setMain(slot(id, url));
    else setAdditional((previous) => previous.map((item) => item.id === id ? slot(id, url) : item));
  }
  function remove(id: string) {
    changed();
    if (id === "main") setMain(slot(id));
    else setAdditional((previous) => previous.filter((item) => item.id !== id));
  }
  function move(index: number, offset: number) {
    changed();
    setAdditional((previous) => {
      const next = [...previous], target = index + offset;
      if (target < 0 || target >= next.length) return previous;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function savePhotos() {
    if (!dirty || locked) return;
    const previouslyUsed = new Set([saved.image, ...saved.additional_images]);
    for (const item of [main, ...additional]) {
      const url = item.url.trim();
      if (!item.file && url && !previouslyUsed.has(url) && !validPhotoUrl(url)) {
        setError("Vérifie les chemins ou les adresses des images."); return;
      }
    }
    if (saved.image && !main.file && !main.url.trim() &&
        !window.confirm("Retirer la photo principale de la fiche ? Le fichier original ne sera pas supprimé.")) return;
    begin();
    try {
      const form = new FormData();
      let count = 0;
      function reference(item: Slot): PhotoRef | null {
        if (item.file) {
          const key = "photo-" + ++count;
          form.append(key, item.file, key + ".webp");
          return { upload: key };
        }
        const url = item.url.trim();
        return url ? { url } : null;
      }
      const manifest: PhotoManifest = {
        expected: saved,
        main: reference(main),
        additional: additional.map(reference).filter((ref): ref is PhotoRef => ref !== null),
      };
      form.append("manifest", JSON.stringify(manifest));
      const response = await fetch(`/api/admin/wines/${encodeURIComponent(wineId)}/photos`, {
        method: "POST", credentials: "same-origin", body: form,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success || !result.photos) {
        setError(result?.error || `Enregistrement non confirmé (HTTP ${response.status}). Recharge la fiche pour vérifier.`);
        return;
      }
      const photos = normalizePhotoSet(result.photos);
      setSaved(photos);
      setMain(slot("main", photos.image || ""));
      setAdditional(photos.additional_images.map((url, index) => slot("old-" + index, url)));
      onSaved(photos);
      setNotice("Photos enregistrées sur les versions française et espagnole. Aucun appel de traduction.");
    } catch {
      setError("Connexion interrompue. Recharge la fiche pour vérifier si les photos ont été enregistrées.");
    } finally { finish(); }
  }

  return (
    <section className="rounded-3xl border border-[#e6dcc8] bg-[#fffaf3] p-5 md:col-span-2 md:p-6">
      <h2 className="font-serif text-2xl text-[#24110d]">Photos du vin</h2>
      <p className="mt-2 text-sm text-[#6d5b50]">Images communes aux fiches française et espagnole. Choisis les fichiers, vérifie les aperçus, puis enregistre les photos séparément.</p>

      <div className="mt-5 grid items-start gap-4 rounded-2xl border border-[#e1d1bd] bg-white p-4 md:grid-cols-[160px_1fr]">
        <Preview item={main} label="Aperçu de la photo principale" />
        <div className="space-y-3">
          <h3 className="font-semibold text-[#24110d]">Photo principale</h3>
          <label className="block text-sm font-medium text-[#24110d]">
            Importer une nouvelle photo
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={locked}
              onChange={pickMain} className="mt-2 block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#8a1f1f] file:px-4 file:py-2 file:text-white disabled:opacity-50" />
          </label>
          {main.file ? (
            <p className="text-sm text-[#6d5b50] break-words">{main.filename} · WebP · {Math.ceil(main.file.size / 1024)} Ko</p>
          ) : (
            <label className="block text-sm text-[#6d5b50]">Chemin ou URL existante
              <input value={main.url} onChange={(e) => updateUrl("main", e.target.value)} onKeyDown={preventEnter}
                disabled={locked} placeholder="/images/nom-du-vin.webp" className={inputClass + " mt-1"} />
            </label>
          )}
          {(main.file || main.url) && <button type="button" disabled={locked} onClick={() => remove("main")} className={outlineClass}>Retirer la photo principale</button>}
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="font-serif text-xl text-[#24110d]">Photos supplémentaires</h3>
          <p className="mt-1 text-sm text-[#6d5b50]">Facultatif : bouteille, étiquette, caisse ou détails.</p></div>
        <button type="button" className={outlineClass} disabled={locked || additional.length >= limit}
          onClick={() => { changed(); setAdditional((previous) => [...previous, slot(crypto.randomUUID())]); }}>+ Ajouter une URL</button>
      </div>
      <label className="mt-3 block text-sm font-medium text-[#24110d]">
        Importer une ou plusieurs photos
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={locked || additional.length >= limit || newCount >= MAX_NEW_PHOTOS}
          onChange={pickAdditional} className="mt-2 block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#8a1f1f] file:px-4 file:py-2 file:text-white disabled:opacity-50" />
      </label>
      <p className="mt-2 text-xs text-stone-600">JPG, PNG, WebP · 25 Mo maximum par fichier source · compression automatique · 8 nouvelles photos par enregistrement.</p>

      {!additional.length && <p className="mt-4 rounded-xl border border-dashed border-[#d8c8b2] bg-white p-4 text-sm text-[#6d5b50]">Aucune photo supplémentaire.</p>}
      <div className="mt-4 grid gap-3">
        {additional.map((item, index) => (
          <div key={item.id} className="grid items-start gap-4 rounded-2xl border border-[#e1d1bd] bg-white p-4 md:grid-cols-[140px_1fr]">
            <Preview item={item} label={`Aperçu photo supplémentaire ${index + 1}`} />
            <div className="space-y-3">
              <h4 className="text-sm font-semibold">Photo {index + 1}</h4>
              {item.file ? (
                <p className="text-sm text-[#6d5b50] break-words">{item.filename} · WebP · {Math.ceil(item.file.size / 1024)} Ko</p>
              ) : (
                <input aria-label={`Chemin ou URL de la photo ${index + 1}`} value={item.url}
                  onChange={(event) => updateUrl(item.id, event.target.value)} onKeyDown={preventEnter}
                  disabled={locked} placeholder="/images/nom-image.webp ou URL complète" className={inputClass} />
              )}
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={locked || index === 0} onClick={() => move(index, -1)} className={outlineClass}>Monter</button>
                <button type="button" disabled={locked || index === additional.length - 1} onClick={() => move(index, 1)} className={outlineClass}>Descendre</button>
                <button type="button" disabled={locked} onClick={() => remove(item.id)} className="rounded-full border border-red-300 px-4 py-2 text-sm text-red-700 disabled:opacity-40">Retirer</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 border-t border-[#e7d8c1] pt-5">
        {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="mb-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
        {dirty && !notice && <p className="mb-3 text-sm text-[#8a6a2f]">Photos en attente d’enregistrement. Elles ne sont pas encore publiées.</p>}
        {busy && <p role="status" className="mb-3 text-sm text-[#6d5b50]">Traitement des photos en cours…</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={savePhotos} disabled={locked || !dirty} className={primaryClass}>{busy ? "Traitement…" : "Enregistrer les photos"}</button>
          <button type="button" onClick={reset} disabled={locked || !dirty} className={outlineClass}>Annuler les modifications photo</button>
        </div>
        <p className="mt-2 text-xs text-[#6d5b50]">Cette action ne modifie aucun texte, prix ou stock et ne lance aucune traduction. Les fichiers d’origine ne sont pas effacés.</p>
      </div>
    </section>
  );
}
