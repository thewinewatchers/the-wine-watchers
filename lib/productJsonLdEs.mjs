const site = "https://www.thewinewatchers.com";

function absoluteImage(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim(), site + "/");
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

function priceOf(value) {
  if (value == null || value === "") return null;
  let input = String(value).trim().replace(/[€\s]/g, "");
  if (input.includes(",")) input = input.replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(input)) return null;
  const price = Number(input);
  return Number.isFinite(price) && price > 0 ? price.toFixed(2) : null;
}

export function productAndBreadcrumbEs(wine) {
  const name = String(wine.name || "Vino");
  const vintage = String(wine.vintage ?? "");
  const displayName = vintage && !name.includes(vintage) ? name + " " + vintage : name;
  const url = site + "/es/boutique/vin/" + encodeURIComponent(wine.slug);
  const price = priceOf(wine.price);
  const image = absoluteImage(wine.image);
  const rawStock = wine.stock;
  const stock = rawStock == null || rawStock === "" ? NaN : Number(rawStock);
  const availability = Number.isFinite(stock)
    ? stock > 0
      ? String(wine.category || "").toLowerCase().includes("primeur")
        ? "https://schema.org/PreOrder" : "https://schema.org/InStock"
      : "https://schema.org/OutOfStock"
    : null;
  const product = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": url + "#product",
    name: displayName,
    url,
    ...(image ? { image: [image] } : {}),
    description: String(wine.seo_description || wine.description || displayName).replace(/<[^>]*>/g, " ").trim(),
    ...(wine.producer ? { brand: { "@type": "Brand", name: wine.producer } } : {}),
    ...(price ? { offers: {
      "@type": "Offer", url, priceCurrency: "EUR", price,
      ...(availability ? { availability } : {})
    } } : {})
  };
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: site + "/es" },
      { "@type": "ListItem", position: 2, name: "Tienda", item: site + "/es/boutique" },
      { "@type": "ListItem", position: 3, name: displayName, item: url },
    ]
  };
  return [product, breadcrumb];
}

// Avoid embedding executable HTML in a JSON-LD script.
export const jsonLdEs = (value) => JSON.stringify(value).replace(/</g, "\\u003c");
