import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import textes from "@/app/es/textes.json";
import { eligible, resolveSpanishText } from "@/lib/esTranslations";
import type { SpanishText } from "@/lib/esTranslations";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const SITE_URL = "https://www.thewinewatchers.com";
const VAT_RATE = 0.21;

type Wine = {
  id: string | number;
  slug: string | null;
  name: string | null;
  producer: string | null;
  price: number | string | null;
  stock: number | string | null;
  weight_kg: number | string | null;
  bottle_size: string | null;
  packaging: string | null;
  image: string | null;
  additional_images: string[] | null;
  hidden_from_site: boolean | null;
  es_translation?: unknown;
};

function parseNumber(value: number | string | null): number {
  if (value === null || value === undefined) return NaN;
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;

  let text = value.trim().replace(/\s/g, "").replace(/€/g, "");

  if (text.includes(",") && text.includes(".")) {
    if (text.lastIndexOf(",") > text.lastIndexOf(".")) {
      text = text.replace(/\./g, "").replace(",", ".");
    } else {
      text = text.replace(/,/g, "");
    }
  } else if (text.includes(",")) {
    text = text.replace(",", ".");
  }

  const result = Number(text);
  return Number.isFinite(result) ? result : NaN;
}

function xmlEscape(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function cleanText(value: unknown): string {
  return (typeof value === "string" ? value : "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function absoluteUrl(value: string | null): string | null {
  if (!value?.trim()) return null;

  try {
    const url = new URL(value.trim(), SITE_URL);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (url.hostname === "localhost") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function spanishText(wine: Wine): SpanishText | null {
  return eligible(wine) ? resolveSpanishText(wine, textes) : null;
}

function packagingEs(value: string | null): string {
  const pack = cleanText(value);
  const match = /^CBO\s*\/\s*(\d+)$/i.exec(pack);

  if (match) {
    const quantity = Number(match[1]);

    return quantity === 1
      ? "Caja original de madera de 1 botella"
      : `Caja original de madera de ${quantity} botellas`;
  }

  return pack;
}

function descriptionEs(wine: Wine, es: SpanishText, title: string): string {
  const parts: string[] = [title + "."];

  const add = (label: string, value: unknown) => {
    const text = cleanText(value);
    if (text) parts.push(`${label}: ${text}.`);
  };

  add("Productor", wine.producer);
  add("Origen", es.region || es.country);
  add("Clasificación", es.classification);
  add("Tipo", es.color);
  add("Formato", wine.bottle_size);
  add("Presentación", packagingEs(wine.packaging));

  add("Descripción", es.description);
  add("Nariz", es.nose);
  add("Boca", es.palate);
  add("Temperatura de servicio", es.serving_temperature);
  add("Maridaje", es.pairing);
  add("Potencial de guarda", es.aging_potential);


  return parts.join(" ").slice(0, 5000);
}

async function getWines(): Promise<Wine[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Configuration Supabase manquante.");
  }

  const supabase = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const allWines: Wine[] = [];
  const pageSize = 500;

  for (let start = 0; ; start += pageSize) {
    const { data, error } = await supabase
      .from("wines")
      .select("id,slug,name,producer,price,stock,weight_kg,bottle_size,packaging,image,additional_images,hidden_from_site,es_translation")
      .order("id", { ascending: true })
      .range(start, start + pageSize - 1);

    if (error) {
      throw new Error(`Lecture Supabase impossible : ${error.message}`);
    }

    const batch = (data || []) as unknown as Wine[];

    allWines.push(...batch);
    if (batch.length < pageSize) break;
  }

  return allWines;
}


function additionalImageXml(wine: Wine, main: string): string {
  const urls = new Set<string>();

  for (const raw of Array.isArray(wine.additional_images)
    ? wine.additional_images : []) {
    if (typeof raw !== "string") continue;

    const url = absoluteUrl(raw);

    if (url && url !== main) urls.add(url);
    if (urls.size >= 10) break;
  }

  return Array.from(urls)
    .map(url => `<g:additional_image_link>${xmlEscape(url)}</g:additional_image_link>`)
    .join("\n      ");
}

function createItem(wine: Wine): string | null {
  const es = spanishText(wine);
  if (!es) return null;

  const priceExclVat = parseNumber(wine.price);
  const stock = parseNumber(wine.stock);
  const weight = parseNumber(wine.weight_kg);

  if (!Number.isFinite(priceExclVat) || priceExclVat <= 0) return null;
  if (!Number.isFinite(weight) || weight <= 0) return null;

  const title = cleanText(es.name) || cleanText(wine.name);
  if (!title || !wine.slug) return null;

  const image = absoluteUrl(wine.image);
  if (!image) return null;

  const productUrl = `${SITE_URL}/es/boutique/vin/${encodeURIComponent(wine.slug)}`;

  const priceInclVat = Math.round(
    (priceExclVat * (1 + VAT_RATE) + Number.EPSILON) * 100
  ) / 100;

  const availability = Number.isFinite(stock) && stock > 0
    ? "in_stock"
    : "out_of_stock";

  const brand = cleanText(wine.producer) || "The Wine Watchers";

  return `
    <item>
      <g:id>${xmlEscape(wine.id)}</g:id>
      <title>${xmlEscape(title.slice(0, 150))}</title>
      <description>${xmlEscape(descriptionEs(wine, es, title))}</description>
      <link>${xmlEscape(productUrl)}</link>
      <g:image_link>${xmlEscape(image)}</g:image_link>
      ${additionalImageXml(wine, image)}
      <g:availability>${availability}</g:availability>
      <g:price>${priceInclVat.toFixed(2)} EUR</g:price>
      <g:condition>new</g:condition>
      <g:brand>${xmlEscape(brand)}</g:brand>
      <g:identifier_exists>no</g:identifier_exists>
      <g:shipping_weight>${weight.toFixed(2)} kg</g:shipping_weight>
      <g:adult>yes</g:adult>
      <g:google_product_category>499676</g:google_product_category>
      <g:product_type>Vinos</g:product_type>
    </item>`;
}

function createFeed(wines: Wine[]): string {
  const items: string[] = [];
  const slugs = new Set<string>();

  for (const wine of wines) {
    const item = createItem(wine);
    if (!item || !wine.slug) continue;
    if (slugs.has(wine.slug)) throw new Error("Slug ES dupliqué.");

    slugs.add(wine.slug);
    items.push(item);
  }

  if (items.length === 0) {
    throw new Error("Aucun produit espagnol éligible.");
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>The Wine Watchers - España</title>
    <link>${SITE_URL}/es</link>
    <description>Catálogo de The Wine Watchers para España, en español</description>
    ${items.join("\n")}
  </channel>
</rss>`;
}

export async function GET() {
  try {
    const wines = await getWines();

    return new NextResponse(createFeed(wines), {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Erreur Merchant Feed ES :", error);

    return NextResponse.json(
      { error: "No se ha podido generar el catálogo en español." },
      { status: 500 }
    );
  }
}
