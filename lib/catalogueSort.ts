// Tri commun aux catalogues TWW, sans modification des donnees Supabase.
export type CatalogueWine = {
  id?: string | number | null;
  slug?: string | null;
  producer?: string | null;
  appellation?: string | null;
  vintage?: string | number | null;
  millesime?: string | number | null;
  name?: string | null;
  title?: string | null;
  chateau?: string | null;
};

const collator = new Intl.Collator("fr", {
  sensitivity: "base",
  numeric: true,
});

function clean(value: string | number | null | undefined): string {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

function compareText(a: string, b: string): number {
  // Les informations non renseignees viennent apres les valeurs connues.
  if (!a || !b) return a ? -1 : b ? 1 : 0;
  return collator.compare(a, b);
}

function key(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function year(wine: CatalogueWine): number {
  const value = clean(wine.vintage) || clean(wine.millesime);
  return /^\d{4}$/.test(value) ? Number(value) : 0;
}

function producer(wine: CatalogueWine): string {
  return clean(wine.producer);
}

function appellation(wine: CatalogueWine): string {
  return clean(wine.appellation);
}

// Retire seulement les mentions techniques, pas les distinctions blanc/rose,
// les noms de climats, les seconds vins ou les caisses d'assortiment.
function removeTechnicalWords(value: string): string {
  return value
    .replace(/\bprimeurs?\b/g, " ")
    .replace(/\b(?:cbo|owc)\s*\d+\b/g, " ")
    .replace(/\b\d+\s*(?:bt|bts|bouteilles?)\b/g, " ")
    .replace(/\b(?:75|150|300|600)\s*cl\b/g, " ")
    .replace(/\b(?:1\s*5|0\s*75|3|6)\s*l\b/g, " ")
    .replace(/\b(?:magnums?|double magnum|jeroboam|imperiale)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Certaines fiches ajoutent apres le millesime le nom du domaine ou de l'AOC.
// Ces suffixes ne definissent pas une nouvelle cuvee.
function isIdentitySuffix(suffix: string, wine: CatalogueWine): boolean {
  if (!suffix) return true;
  const estate = key(producer(wine));
  const area = key(appellation(wine));
  if (suffix === estate || suffix === area) return true;

  const shortEstate = estate.replace(/^(?:domaine|maison|chateau|bodegas?)\s+/, "");
  if (shortEstate && suffix === shortEstate) return true;

  // Signatures observees dans le catalogue, ignorees uniquement pour leur domaine.
  if (estate.includes("romanee conti") && suffix === "drc") return true;
  if (estate === "domaine guigal" && suffix === "e guigal") return true;
  return false;
}

// Cle de tri uniquement. Le nom, le slug et l'appellation affiches restent intacts.
export function getCatalogueCuveeKey(wine: CatalogueWine): string {
  const name = key(clean(wine.name || wine.title || wine.chateau));
  const vintage = year(wine);
  if (!name) return "";
  if (!vintage) return removeTechnicalWords(name) || name;

  const parts = name.split(new RegExp(`\\b${vintage}\\b`, "g"));
  const before = removeTechnicalWords(parts[0] || "");
  const after = removeTechnicalWords(parts.slice(1).join(" "));
  const suffix = isIdentitySuffix(after, wine) ? "" : after;
  return clean([before, suffix].filter(Boolean).join(" ")) || name;
}

function compareCuveeAndVintage(a: CatalogueWine, b: CatalogueWine): number {
  return (
    compareText(getCatalogueCuveeKey(a), getCatalogueCuveeKey(b)) ||
    year(b) - year(a) ||
    compareText(clean(a.name || a.title || a.chateau), clean(b.name || b.title || b.chateau)) ||
    compareText(clean(a.slug), clean(b.slug)) ||
    compareText(clean(a.id), clean(b.id))
  );
}

export function sameCatalogueProducer(a: CatalogueWine, b: CatalogueWine): boolean {
  return compareText(producer(a), producer(b)) === 0;
}

export function sameCatalogueAppellation(a: CatalogueWine, b: CatalogueWine): boolean {
  return compareText(appellation(a), appellation(b)) === 0;
}

export function sameCatalogueCuvee(a: CatalogueWine, b: CatalogueWine): boolean {
  return sameCatalogueProducer(a, b) &&
    sameCatalogueAppellation(a, b) &&
    compareText(getCatalogueCuveeKey(a), getCatalogueCuveeKey(b)) === 0;
}

export function compareCatalogueWines(a: CatalogueWine, b: CatalogueWine): number {
  return (
    compareText(producer(a), producer(b)) ||
    compareText(appellation(a), appellation(b)) ||
    compareCuveeAndVintage(a, b)
  );
}

type WineGroup<T> = { title: string; wines: T[] };

// Les variantes de casse/accents sont classees ensemble sans modifier les noms.
function groupSorted<T extends CatalogueWine>(
  wines: T[],
  label: (wine: T) => string,
  fallback: string
): WineGroup<T>[] {
  const groups: WineGroup<T>[] = [];
  let previousLabel = "";
  for (const wine of wines) {
    const currentLabel = label(wine);
    const previousGroup = groups[groups.length - 1];
    if (!previousGroup || compareText(previousLabel, currentLabel) !== 0) {
      groups.push({ title: currentLabel || fallback, wines: [wine] });
      previousLabel = currentLabel;
    } else {
      previousGroup.wines.push(wine);
    }
  }
  return groups;
}

// Sur la fiche d'un producteur, le producteur est deja selectionne.
export function groupWinesByAppellation<T extends CatalogueWine>(
  wines: readonly T[]
): WineGroup<T>[] {
  return groupSorted(
    [...wines].sort(
      (a, b) => compareText(appellation(a), appellation(b)) || compareCuveeAndVintage(a, b)
    ),
    appellation,
    "Appellation non précisée"
  );
}

export function groupWinesByProducerAndAppellation<T extends CatalogueWine>(
  wines: readonly T[]
): { title: string; wineGroups: WineGroup<T>[] }[] {
  return groupSorted([...wines].sort(compareCatalogueWines), producer, "Producteur non précisé")
    .map((group) => ({
      title: group.title,
      wineGroups: groupWinesByAppellation(group.wines),
    }));
}

// Entree deja triee. Conserve une cuvee sur une meme page si elle tient dans
// la limite, sans perdre de reference ni modifier le tri global.
export function paginateCatalogueWines<T extends CatalogueWine>(
  sortedWines: readonly T[],
  pageSize: number
): T[][] {
  if (!Number.isSafeInteger(pageSize) || pageSize < 1) {
    throw new Error("Taille de page invalide");
  }

  const pages: T[][] = [];
  let page: T[] = [];

  for (let start = 0; start < sortedWines.length;) {
    let end = start + 1;
    while (end < sortedWines.length && sameCatalogueCuvee(sortedWines[start], sortedWines[end])) {
      end += 1;
    }

    const length = end - start;
    if (page.length && page.length + length > pageSize) {
      pages.push(page);
      page = [];
    }

    for (let i = start; i < end; i += 1) {
      page.push(sortedWines[i]);
      if (page.length === pageSize) {
        pages.push(page);
        page = [];
      }
    }

    start = end;
  }

  if (page.length) pages.push(page);
  return pages;
}
