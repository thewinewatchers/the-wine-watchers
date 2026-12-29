// Ne pas supprimer le niveau de classement : Chablis, Premier Cru et Grand Cru
// partagent un nom, mais ont des pages éditoriales et des sélections distinctes.
export function chablisAppellationSlug(value?: string | null): string | null {
  const slug = String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/^aoc-/, "")
    .replace(/-aoc$/, "");
  if (slug === "chablis" || slug === "chablis-village") return "chablis";
  if (/^chablis-(?:premier|1er|1-er|1)-cru(?:-|$)/.test(slug)) return "chablis-premier-cru";
  if (/^chablis-grand-cru(?:-|$)/.test(slug)) return "chablis-grand-cru";
  return null;
}
