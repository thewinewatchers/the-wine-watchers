"use client";
import { chablisAppellationSlug } from "@/lib/editorial/chablisAppellation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { zona } from "@/app/es/rutas";
import { editorialFields, type EditorialChoice, type EditorialContent, type EditorialLocale } from "@/lib/editorial/editorialFields";

type Lists = Record<EditorialLocale, EditorialChoice[]>;
type Detail = { choice: EditorialChoice; defaults: EditorialContent; saved: EditorialContent; updatedAt: string | null };
const endpoint = "/api/admin/appellation-editorial";
const inputClass = "mt-2 w-full rounded-xl border border-[#d8c6ae] bg-white px-4 py-3 text-sm text-[#24110d] focus:outline-none focus:ring-2 focus:ring-[#8a6a2f]";
const buttonClass = "rounded-full border border-[#8a6a2f] px-5 py-2 text-sm font-medium text-[#8a6a2f] hover:bg-[#fff3db] disabled:opacity-50";

function match(items: EditorialChoice[], name: string) {
  const chablis = chablisAppellationSlug(name);
  if (chablis) return items.find(item => item.slug === chablis);
  if (!name) return undefined;
  const exact = items.find(item => item.name.toLocaleLowerCase("fr") === name.toLocaleLowerCase("fr"))
    || items.find(item => item.slug === name)
    || items.find(item => item.slug === zona(name));
  if (exact) return exact;
  const comparable = items.filter(item => zona(item.slug) === zona(name));
  return comparable.length === 1 ? comparable[0] : undefined;
}

async function json(response: Response) {
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Réponse administrative indisponible.");
  return result;
}

export default function AppellationEditor() {
  const [lists, setLists] = useState<Lists>({ fr: [], es: [] });
  const [locale, setLocale] = useState<EditorialLocale>("fr");
  const [slug, setSlug] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [draft, setDraft] = useState<EditorialContent>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const dirty = Boolean(detail && editorialFields.some(([key]) =>
    (draft[key] || "") !== (detail.saved[key] || detail.defaults[key] || "")));

  useEffect(() => {
    let alive = true;
    fetch(endpoint, { cache: "no-store" }).then(json).then((data: Lists) => {
      if (!alive) return;
      const name = new URLSearchParams(window.location.search).get("name") || "";
      const selected = match(data.fr, name);
      setLists(data);
      setSlug(selected?.slug || "");
      setLoading(false);
      if (name && !selected) setMessage("Aucune correspondance française certaine : choisis la page exacte dans la liste.");
    }).catch(e => { if (alive) { setError(e.message); setLoading(false); } });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!slug) return;
    let alive = true;
    setLoading(true); setDetail(null); setDraft({}); setMessage(""); setError("");
    fetch(endpoint + "?" + new URLSearchParams({ slug, locale }), { cache: "no-store" }).then(json)
      .then((data: Detail) => {
        if (!alive) return;
        setDetail(data); setDraft({ ...data.defaults, ...data.saved }); setLoading(false);
      }).catch(e => { if (alive) { setError(e.message); setLoading(false); } });
    return () => { alive = false; };
  }, [slug, locale, refresh]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function allowChange() {
    return !saving && (!dirty || window.confirm("Abandonner les modifications non enregistrées ?"));
  }

  function switchLocale(next: EditorialLocale) {
    if (next === locale || !allowChange()) return;
    const name = detail?.choice.name || slug;
    const found = match(lists[next], slug) || match(lists[next], name);
    setDetail(null); setDraft({}); setMessage(""); setError(""); setLocale(next); setSlug(found?.slug || "");
    if (!found) { setLoading(false); setMessage("Choisis la page existante correspondante."); }
  }

  function switchSlug(next: string) {
    if (next === slug || !allowChange()) return;
    setDetail(null); setDraft({}); setMessage(""); setError(""); setSlug(next);
    if (!next) setLoading(false);
  }

  async function save() {
    if (!detail || loading || saving) return;
    if (!window.confirm("Publier le contenu " + (locale === "fr" ? "français" : "espagnol") + " de " + detail.choice.name + " dans Supabase ?")) return;
    setSaving(true); setError(""); setMessage("");
    const content: EditorialContent = {};
    for (const [key, , limit] of editorialFields) {
      const current = (draft[key] || "").trim();
      if (current.length > limit) { setError("Un champ dépasse sa longueur maximale."); setSaving(false); return; }
      // Empty fields and unchanged historical texts retain their code defaults.
      if (current && current !== (detail.defaults[key] || "").trim()) content[key] = current;
    }
    try {
      const result = await json(await fetch(endpoint, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, locale, content, expectedUpdatedAt: detail.updatedAt }),
      }));
      setDetail({ ...detail, saved: content, updatedAt: result.updatedAt });
      setDraft({ ...detail.defaults, ...content });
      setMessage("Contenu enregistré. La prochaine consultation de la page publique utilisera ces valeurs.");
    } catch (e) { setError(e instanceof Error ? e.message : "Enregistrement impossible."); }
    finally { setSaving(false); }
  }

  const items = [...lists[locale]].sort((a,b) => a.name.localeCompare(b.name, locale));
  const publicHref = (locale === "es" ? "/es" : "") + "/appellation/" + slug;
  return (
    <main className="min-h-screen bg-[#f8f3ea] px-5 py-10 text-[#24110d]">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin/appellations" onClick={e => { if (!allowChange()) e.preventDefault(); }} className="text-sm text-[#8a6a2f] hover:underline">← Retour aux appellations</Link>
        <h1 className="mt-6 font-serif text-4xl md:text-5xl">Contenu SEO des appellations</h1>
        <section className="mt-6 rounded-3xl border border-[#e6dcc8] bg-white p-5 md:p-8">
          <div className="flex flex-wrap gap-3">
            {(["fr", "es"] as const).map(lang => (
              <button key={lang} type="button" disabled={saving || loading} onClick={() => switchLocale(lang)}
                aria-pressed={locale === lang} className={locale === lang ? "rounded-full bg-[#24110d] px-5 py-2 text-sm font-medium text-white" : buttonClass}>
                {lang === "fr" ? "Français" : "Espagnol"}
              </button>
            ))}
          </div>
          <label className="mt-6 block text-sm font-semibold">Page existante
            <select className={inputClass} value={slug} onChange={event => switchSlug(event.target.value)} disabled={saving || loading}>
              <option value="">Choisir une appellation</option>
              {items.map(item => <option key={item.slug} value={item.slug}>{item.name} — /{item.slug}</option>)}
            </select>
          </label>
          {slug && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6d5b50]">
            <span>{publicHref}</span><Link href={publicHref} target="_blank" rel="noopener noreferrer" className={buttonClass}>Voir la page publique ↗</Link>
          </div>}
          {loading && <p className="mt-5 text-sm" role="status">Chargement…</p>}
          {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
          {message && <p className="mt-5 rounded-xl bg-[#f7f1e8] p-4 text-sm" role="status">{message}</p>}
          {detail && !loading && <>
            <div className="mt-6 border-t border-[#e6dcc8] pt-5">
              <h2 className="font-serif text-2xl">{detail.choice.name}</h2>
              <p className="mt-2 text-sm text-[#6d5b50]">Les textes historiques sont préremplis. Un champ vide conserve le contenu d’origine. Les liens, les sources existantes et les associations du catalogue sont conservés. Enregistre chaque langue séparément.</p>
              <p className="mt-2 text-xs text-[#6d5b50]">{detail.updatedAt ? "Dernier enregistrement : " + new Date(detail.updatedAt).toLocaleString("fr-FR") : "Aucune personnalisation enregistrée."}</p>
            </div>
            <form className="mt-6 space-y-5" onSubmit={event => { event.preventDefault(); void save(); }}>
              {editorialFields.map(([key, label, limit]) => <label key={key} className="block text-sm font-semibold">
                <span className="flex justify-between gap-4">{label}<span className="font-normal text-neutral-500">{(draft[key] || "").length}/{limit}</span></span>
                {key === "h1" || key === "seoTitle" ?
                  <input className={inputClass} maxLength={limit} value={draft[key] || ""} disabled={saving}
                    onChange={event => setDraft(old => ({ ...old, [key]: event.target.value }))} placeholder={detail.defaults[key] || ""}/> :
                  <textarea className={inputClass} rows={key === "seoDescription" ? 3 : key === "sources" ? 4 : 7} maxLength={limit}
                    value={draft[key] || ""} disabled={saving} placeholder={detail.defaults[key] || ""}
                    onChange={event => setDraft(old => ({ ...old, [key]: event.target.value }))}/>}
              </label>)}
              <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e6dcc8] bg-white p-4 shadow-sm">
                <button type="button" onClick={() => { if (allowChange()) setRefresh(old => old + 1); }} disabled={saving} className={buttonClass}>Recharger</button>
                <span className="text-xs text-[#6d5b50]">{dirty ? "Modifications non enregistrées" : "Aucune modification"}</span>
                <button type="submit" disabled={!dirty || saving} className="rounded-full bg-[#24110d] px-6 py-3 text-sm font-semibold text-white hover:bg-[#8a6a2f] disabled:opacity-50">{saving ? "Enregistrement…" : "Enregistrer le contenu"}</button>
              </div>
            </form>
          </>}
        </section>
      </div>
    </main>
  );
}
