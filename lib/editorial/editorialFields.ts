export const editorialFields = [
  ["h1", "Titre principal (H1)", 180],
  ["seoTitle", "Titre SEO (sans le nom du site)", 200],
  ["seoDescription", "Méta-description", 500],
  ["intro", "Introduction", 12000],
  ["history", "Histoire de l’appellation", 12000],
  ["terroir", "Terroirs et climats", 12000],
  ["characteristics", "Caractéristiques des vins", 12000],
  ["producers", "Producteurs emblématiques", 12000],
  ["aging", "Potentiel de garde", 12000],
  ["opinion", "L’Avis The Wine Watchers", 12000],
  ["sources", "Sources documentaires (texte et URL)", 12000],
] as const;

export type EditorialLocale = "fr" | "es";
export type EditorialKey = (typeof editorialFields)[number][0];
export type EditorialContent = Partial<Record<EditorialKey, string>>;
export type EditorialChoice = { slug: string; name: string };
export const editorialKeyPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseEditorial(value: unknown): EditorialContent {
  const clean: EditorialContent = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return clean;
  const source = value as Record<string, unknown>;
  for (const [key, , limit] of editorialFields) {
    if (typeof source[key] === "string") {
      const field = source[key].trim().slice(0, limit);
      if (field) clean[key] = field;
    }
  }
  return clean;
}

export function editorialTitle(title: string) {
  return /\|\s*The Wine Watchers\s*$/i.test(title)
    ? title : title + " | The Wine Watchers";
}
