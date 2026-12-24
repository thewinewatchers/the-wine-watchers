"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { gallery, groupImages, groupMatches, groupShortcut } from "@/lib/illustrativeVisuals";
import type { VisualWine, VisualGroup } from "@/lib/illustrativeVisuals";
import { validPhotoUrl } from "@/lib/winePhotoRules";

const API = "/api/admin/visuels-generiques";
const PAGE_SIZE = 24;
const BATCH_SIZE = 40;
const outline = "rounded-lg border border-[#8a6a2f] px-4 py-2 text-sm font-medium text-[#765a2c] disabled:opacity-40";
const primary = "rounded-lg bg-[#8a1f1f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40";
const field = "rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm";

function Preview({ url, alt, small = false }: { url: string; alt: string; small?: boolean }) {
  const [failed, setFailed] = useState(false);
  const height = small ? "h-16 w-16" : "h-44 w-full sm:h-40 sm:w-48";
  if (!validPhotoUrl(url) || failed) return <div className={`${height} flex items-center justify-center rounded-lg border bg-stone-50 text-center text-xs text-stone-500`}>Aperçu indisponible</div>;
  const src = /^(images|uploads)\//i.test(url) ? "/" + url : url;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} className={`${height} rounded-lg border border-stone-200 bg-white object-contain`} />;
}

export default function VisualsPage() {
  const [rows, setRows] = useState<VisualWine[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("all");
  const [state, setState] = useState("all");
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState("");
  const [confirmAction, setConfirmAction] = useState<boolean | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(API, { cache: "no-store" });
      const result = await res.json();
      if (!res.ok || !Array.isArray(result.rows)) throw new Error(result.error || "Chargement impossible.");
      setRows(result.rows);
      setSelected(new Set());
      setPage(0);
      return true;
    } catch (err) {
      setRows([]);
      setSelected(new Set());
      setError(err instanceof Error ? err.message : "Chargement impossible.");
      return false;
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  const groups = useMemo(() => groupImages(rows), [rows]);
  const filtered = useMemo(() => groups.filter((group) => groupMatches(group, query, scope, state)), [groups, query, scope, state]);
  const count = useMemo(() => rows.filter((row) => row.image_is_illustrative).length, [rows]);
  const withoutImage = rows.filter((row) => gallery(row).length === 0).length;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const shown = filtered.slice(Math.min(page, pages - 1) * PAGE_SIZE, (Math.min(page, pages - 1) + 1) * PAGE_SIZE);
  const selection = rows.filter((row) => selected.has(row.id));
  const targetCount = confirmAction === null ? 0 : selection.filter((row) => row.image_is_illustrative !== confirmAction).length;

  function toggle(ids: string[]) {
    setSelected((previous) => {
      const next = new Set(previous);
      const all = ids.every((id) => next.has(id));
      for (const id of ids) { if (all) next.delete(id); else next.add(id); }
      return next;
    });
  }

  async function apply(desired: boolean) {
    if (loading || saving || !selection.length) return;
    const targets = selection.filter((row) => row.image_is_illustrative !== desired);
    setSaving(true);
    setConfirmAction(null);
    setError("");
    setMessage("");
    let updated = 0, unchanged = 0, conflicts = 0, failures = 0, processed = 0;
    let interrupted = false;
    try {
      for (let offset = 0; offset < targets.length; offset += BATCH_SIZE) {
        const batch = targets.slice(offset, offset + BATCH_SIZE);
        setProgress(`Enregistrement ${processed} / ${targets.length}…`);
        const response = await fetch(API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ illustrative: desired, rows: batch.map(({ id, token }) => ({ id, token })) }),
        });
        const result = await response.json();
        if (!response.ok || !Array.isArray(result.results) || result.results.length !== batch.length) throw new Error(result.error || "Réponse incomplète.");
        for (const item of result.results) {
          if (item.status === "updated") updated++;
          else if (item.status === "unchanged") unchanged++;
          else if (item.status === "conflict") conflicts++;
          else failures++;
        }
        processed += batch.length;
      }
    } catch { interrupted = true; }
    const refreshed = await refresh();
    setProgress("");
    setSaving(false);
    setMessage(`${updated} fiche(s) modifiée(s), ${unchanged + selection.length - targets.length} inchangée(s), ${conflicts} conflit(s), ${failures} erreur(s).`);
    if (interrupted) {
      setError(`Enregistrement interrompu après ${processed} résultat(s) confirmé(s). Certaines écritures peuvent déjà avoir été effectuées. ${refreshed ? "La liste vient d’être actualisée." : "Actualisez la liste."}`);
    } else if (conflicts || failures || !refreshed) {
      setError("Certaines fiches n’ont pas été modifiées ou la vérification n’a pas abouti. Actualisez avant de réessayer.");
    }
  }

  function renderGroup(group: VisualGroup) {
    const shortcut = groupShortcut(group);
    const allSelected = shortcut.length > 0 && shortcut.every((id) => selected.has(id));
    const marked = group.wines.filter((row) => row.image_is_illustrative).length;
    const groupSelected = group.wines.filter((row) => selected.has(row.id)).length;
    return <article key={group.key} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row">
        <Preview key={group.key} url={group.key} alt={group.wines[0].name} />
        <div className="min-w-0 flex-1">
          <h2 className="break-all font-semibold text-stone-800">{group.key.split("/").pop() || group.key}</h2>
          <p className="mt-1 break-all text-xs text-stone-500" title={group.key}>{group.key}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-stone-100 px-3 py-1">{group.wines.length} fiche(s)</span>
            <span className="rounded-full bg-green-50 px-3 py-1 text-green-800">{marked} avec mention</span>
            {groupSelected > 0 && <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">{groupSelected} sélectionnée(s)</span>}
          </div>
          {shortcut.length > 0 && <button disabled={saving || loading || confirmAction !== null} onClick={() => toggle(shortcut)} className={`${outline} mt-3`}>
            {allSelected ? "Désélectionner" : "Sélectionner"} {shortcut.length} fiche(s) à photo unique
          </button>}
          {shortcut.length < group.wines.length && <p className="mt-2 text-xs text-stone-600">Les galeries de plusieurs photos sont à vérifier et sélectionner individuellement ci-dessous.</p>}
        </div>
      </div>
      <details className="mt-4 border-t border-stone-100 pt-3">
        <summary className="cursor-pointer text-sm font-medium text-[#765a2c]">Voir les {group.wines.length} fiches associées</summary>
        <div className="mt-3 divide-y divide-stone-100">
          {group.wines.map((row) => <div key={row.id} className="py-2">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex min-w-0 flex-1 items-start gap-2 text-sm">
                <input type="checkbox" checked={selected.has(row.id)} disabled={saving || loading || confirmAction !== null}
                  onChange={() => toggle([row.id])} className="mt-1 h-4 w-4 accent-[#8a1f1f]" />
                <span><strong>{row.name}</strong> {row.vintage && !row.name.includes(row.vintage) ? row.vintage : ""} {row.packaging && <span className="text-stone-500">· {row.packaging}</span>}</span>
              </label>
              <span className="text-xs text-stone-500">{row.hidden_from_site ? "Masqué · " : ""}{row.image_is_illustrative ? "Mention active" : "Sans mention"}</span>
              <Link href={`/admin/catalogue/${encodeURIComponent(row.id)}`} target="_blank" rel="noopener noreferrer" className="text-xs underline text-[#765a2c]">Ouvrir</Link>
            </div>
            {gallery(row).length > 1 && <div className="mt-2 ml-6 flex flex-wrap items-center gap-2">
              {gallery(row).slice(1).map((image) => <Preview key={image} url={image} alt="Photo supplémentaire" small />)}
              <span className="text-xs text-amber-800">La mention couvre toute la galerie.</span>
            </div>}
          </div>)}
        </div>
      </details>
    </article>;
  }

  return <main className="min-h-screen bg-[#f8f3ea] px-4 py-8 text-stone-800 lg:px-8">
    <div className="mx-auto max-w-7xl">
      <Link href="/admin" className="text-sm text-[#765a2c] hover:underline">← Centre de pilotage</Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl sm:text-4xl">Gestion des visuels génériques</h1>
        <button className={outline} disabled={loading || saving || confirmAction !== null} onClick={() => {setMessage(""); void refresh();}}>Actualiser</button>
      </div>
      <p className="mt-2 max-w-4xl text-sm text-stone-600">Vérifiez les images, sélectionnez les fiches concernées puis appliquez ou retirez la mention FR / ES. Aucun visuel partagé n'est classé automatiquement.</p>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[[rows.length,"Fiches"],[groups.length,"Visuels distincts"],[count,"Avec mention"],[withoutImage,"Sans photo"]].map(([value,label]) =>
          <div key={label} className="rounded-xl border bg-white p-4"><p className="text-2xl font-semibold tabular-nums">{value}</p><p className="text-xs text-stone-600">{label}</p></div>)}
      </div>
      <div className="mt-5 flex flex-wrap gap-2 rounded-xl border bg-white p-4">
        <input aria-label="Rechercher un vin ou fichier" placeholder="Rechercher vin, millésime ou fichier…" value={query} onChange={(e) => {setQuery(e.target.value); setPage(0);}} disabled={saving || confirmAction !== null} className={`${field} min-w-[220px] flex-1`} />
        <select aria-label="Nombre de fiches par visuel" value={scope} onChange={(e) => {setScope(e.target.value); setPage(0);}} disabled={saving || confirmAction !== null} className={field}>
          <option value="all">Tous les visuels</option><option value="shared">Visuels partagés</option>
        </select>
        <select aria-label="État de la mention" value={state} onChange={(e) => {setState(e.target.value); setPage(0);}} disabled={saving || confirmAction !== null} className={field}>
          <option value="all">Tous les états</option><option value="unmarked">Au moins une sans mention</option><option value="marked">Au moins une avec mention</option><option value="mixed">Groupes mixtes</option>
        </select>
      </div>
      <div className="sticky top-0 z-10 mt-4 rounded-xl border border-stone-300 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <strong>{selection.length} fiche(s) sélectionnée(s)</strong>
          <button className={primary} disabled={loading || saving || confirmAction !== null || !selection.some((row) => !row.image_is_illustrative)} onClick={() => setConfirmAction(true)}>Appliquer la mention</button>
          <button className={outline} disabled={loading || saving || confirmAction !== null || !selection.some((row) => row.image_is_illustrative)} onClick={() => setConfirmAction(false)}>Retirer la mention</button>
          <button className="text-sm underline disabled:opacity-40" disabled={saving || confirmAction !== null || !selection.length} onClick={() => setSelected(new Set())}>Vider la sélection</button>
          {progress && <span aria-live="polite" className="text-sm">{progress}</span>}
        </div>
        {confirmAction !== null && <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm">
          <p><strong>{confirmAction ? "Appliquer" : "Retirer"}</strong> la mention sur {targetCount} fiche(s), en français et en espagnol ? Vérifiez que cette décision concerne toute la galerie de chacune des fiches sélectionnées.</p>
          <div className="my-2 max-h-40 overflow-auto text-xs">{selection.filter((row) => row.image_is_illustrative !== confirmAction).map((row) => <p key={row.id}>{row.name} {row.vintage} {row.packaging}</p>)}</div>
          <div className="mt-2 flex gap-2"><button className={primary} onClick={() => void apply(confirmAction)}>Confirmer l'enregistrement</button><button className={outline} onClick={() => setConfirmAction(null)}>Annuler</button></div>
        </div>}
        {message && <p role="status" className="mt-2 text-sm text-green-800">{message}</p>}
        {error && <p role="alert" className="mt-2 text-sm text-red-800">{error}</p>}
      </div>
      {loading ? <p className="mt-6">Chargement du catalogue…</p> : <>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
          <p>{filtered.length} groupe(s) correspondant aux filtres.</p>
          <div className="flex items-center gap-2"><button className={outline} disabled={page <= 0 || saving || confirmAction !== null} onClick={() => setPage((v) => v - 1)}>Précédent</button><span>Page {Math.min(page, pages - 1) + 1} / {pages}</span><button className={outline} disabled={page >= pages - 1 || saving || confirmAction !== null} onClick={() => setPage((v) => v + 1)}>Suivant</button></div>
        </div>
        <div className="mt-3 grid gap-4 xl:grid-cols-2">{shown.map(renderGroup)}</div>
        {!shown.length && <p className="mt-6 rounded-xl border bg-white p-5 text-sm">Aucun visuel correspondant.</p>}
      </>}
    </div>
  </main>;
}
