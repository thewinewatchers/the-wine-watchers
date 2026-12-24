export type VisualWine = {
  id: string;
  name: string;
  vintage: string;
  producer: string;
  packaging: string;
  slug: string;
  image: string | null;
  additional_images: string[];
  image_is_illustrative: boolean;
  hidden_from_site: boolean;
  token: string;
};

export type VisualGroup = { key: string; wines: VisualWine[] };

export function gallery(wine: VisualWine): string[] {
  return Array.from(new Set([wine.image, ...wine.additional_images]
    .filter((image): image is string => typeof image === "string")
    .map((image) => image.trim()).filter(Boolean)));
}

function searchable(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function groupImages(wines: VisualWine[]): VisualGroup[] {
  const groups = new Map<string, VisualWine[]>();
  for (const wine of wines) {
    const key = gallery(wine)[0];
    if (!key) continue;
    const entries = groups.get(key) || [];
    entries.push(wine);
    groups.set(key, entries);
  }
  return [...groups.entries()].map(([key, entries]) => ({
    key,
    wines: entries.sort((a, b) => a.name.localeCompare(b.name, "fr") ||
      b.vintage.localeCompare(a.vintage, "fr", { numeric: true }) ||
      a.packaging.localeCompare(b.packaging, "fr")),
  })).sort((a, b) => b.wines.length - a.wines.length || a.key.localeCompare(b.key, "fr"));
}

export function groupMatches(group: VisualGroup, query: string, scope: string, state: string) {
  if (scope === "shared" && group.wines.length < 2) return false;
  const marked = group.wines.filter((wine) => wine.image_is_illustrative).length;
  if (state === "unmarked" && marked === group.wines.length) return false;
  if (state === "marked" && marked === 0) return false;
  if (state === "mixed" && (marked === 0 || marked === group.wines.length)) return false;
  const needle = searchable(query.trim());
  return !needle || searchable(group.key).includes(needle) ||
    group.wines.some((wine) => searchable(
      [wine.name, wine.producer, wine.vintage, wine.slug, wine.packaging].join(" ")
    ).includes(needle));
}

// A group shortcut only selects fiches with a single distinct photo.
// Mixed galleries require individual selection after reviewing the photos.
export function groupShortcut(group: VisualGroup): string[] {
  return group.wines.filter((wine) => gallery(wine).length === 1).map((wine) => wine.id);
}
