"use client";

import {anada,productor,origen} from "./rutas";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { compareCatalogueWines, paginateCatalogueWines } from "@/lib/catalogueSort";

type Wine = {
  id: string;
  slug?: string;
  name?: string;
  title?: string;
  chateau?: string;
  vintage?: string | number;
  millesime?: string | number;
  price?: string | number;
  prix?: string | number;
  compare_at_price?: string | number;
  quantity?: string | number;
  stock?: string | number;
  category?: string;
  categorie?: string;
  region?: string;
  appellation?: string;
  image_url?: string;
  image?: string;
  imageUrl?: string;
  description?: string;
  rating?: string | number;
  producer?: string;
  classification?: string;
  color?: string;
  bottle_size?: string;
  packaging?: string;
  hidden_from_site?: boolean | null;
};

type BoutiqueClientProps = {
  slug: string;
  categoryTitle: string;
  wines: Wine[];
};

const WINES_PER_PAGE = 24;

function normalize(value?: string | number | null) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "")
    .replace(/-/g, " ")
    .trim();
}

function isAllSelectionsPage(slug: string, categoryTitle: string) {
  const normalizedSlug = normalize(slug);
  const normalizedTitle = normalize(categoryTitle);

  return (
    normalizedSlug === "toutes les selections" ||
    normalizedSlug === "tous les vins" ||
    normalizedSlug === "all" ||
    normalizedSlug === "boutique" ||
    normalizedTitle === "toutes les selections" ||
    normalizedTitle === "tous les vins"
  );
}

const SEARCH_ALIASES: Record<string, string[]> = {
  caja: ["cbo","caisse","owc"],
  caisse: ["caisse", "cbo", "owc"],
  caisses: ["caisse", "cbo", "owc"],
  magnum: ["magnum", "1.5l", "150cl"],
  primeur: ["primeur", "primeurs", "2025"],
  primeurs: ["primeur", "primeurs", "2025"],
};

function getSearchWords(value?: string | number | null) {
  return normalize(value)
    .split(/[\s/]+/)
    .map((word) => word.trim())
    .filter(Boolean);
}

function getWineSearchFields(wine: Wine) {
  return {
    name: normalize(
      [wine.name, wine.title, wine.chateau].filter(Boolean).join(" ")
    ),
    producer: normalize(wine.producer),
    other: normalize(
      [
        wine.appellation,
        wine.region,
        wine.vintage,
        wine.millesime,
        wine.classification,
        wine.bottle_size,
        wine.packaging,
        wine.category,
        wine.categorie,
      ]
        .filter(Boolean)
        .join(" ")
    ),
  };
}

function wineMatchesSearch(wine: Wine, search: string) {
  const searchWords = getSearchWords(search);

  if (searchWords.length === 0) return true;

  const fields = getWineSearchFields(wine);
  const identityWords = getSearchWords(
    [fields.name, fields.producer].join(" ")
  );
  const allWineWords = getSearchWords(
    [fields.name, fields.producer, fields.other].join(" ")
  );

  const identityMarkers = new Set([
    "chateau",
    "domaine",
    "domaines",
    "tenuta",
    "bodega",
    "bodegas",
  ]);

  const searchesNamedEstate = searchWords.some((word) =>
    identityMarkers.has(word)
  );

  return searchWords.every((searchWord) => {
    const acceptedWords = SEARCH_ALIASES[searchWord] || [searchWord];
    const isTechnicalWord =
      Boolean(SEARCH_ALIASES[searchWord]) || /^\d{4}$/.test(searchWord);

    const wordsToSearch =
      searchesNamedEstate && !isTechnicalWord ? identityWords : allWineWords;

    return acceptedWords.some((acceptedWord) =>
      wordsToSearch.some(
        (wineWord) =>
          wineWord === acceptedWord ||
          wineWord.startsWith(acceptedWord) ||
          acceptedWord.startsWith(wineWord)
      )
    );
  });
}

function isVisibleWine(wine: Wine) {
  return wine.hidden_from_site !== true;
}

function getWineName(wine: Wine) {
  return wine.name || wine.title || wine.chateau || "Vino sin nombre";
}

function getWineVintage(wine: Wine) {
  return wine.vintage || wine.millesime || "";
}

function getWinePrice(wine: Wine) {
  return wine.price || wine.prix || "";
}

function parsePrice(price?: string | number) {
  if (price === undefined || price === null || price === "") return 0;
  if (typeof price === "number") return price;

  const raw = price.toString().replace(/[€\s\u00a0\u202f]/g, "");
  const cleaned = raw.includes(",")
    ? raw.replace(/\./g, "").replace(",", ".")
    : raw;

  const value = Number(cleaned);
  return Number.isNaN(value) ? 0 : value;
}

function formatPrice(price: string | number | undefined) {
  const value = parsePrice(price);

  if (value <= 0) return "";

  return (
    value.toLocaleString("es-ES", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " € sin IVA"
  );
}

function getDiscountInfo(
  priceValue?: string | number,
  compareAtPriceValue?: string | number
) {
  const price = parsePrice(priceValue);
  const compareAtPrice = parsePrice(compareAtPriceValue);

  if (price <= 0 || compareAtPrice <= price) return null;

  const saving = compareAtPrice - price;
  const percent = Math.round((saving / compareAtPrice) * 100);

  return {
    saving,
    percent,
  };
}

function getWineImage(wine: Wine) {
  const image = wine.image_url || wine.imageUrl || wine.image || "";

  if (!image) return "";

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  const normalizedImage = image.replace(/\\/g, "/");

  return normalizedImage.startsWith("/")
    ? normalizedImage
    : `/${normalizedImage}`;
}

function getWineHref(wine: Wine) {
  return `/es/boutique/vin/${wine.slug || wine.id}`;
}

function uniqueSorted(values: Array<string | number | undefined | null>) {
  return Array.from(
    new Set(values.map((value) => String(value ?? "").trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, "fr"));
}

export function WineCard({
  wine,
  categoryTitle,
  categorySlug,
}: {
  wine: Wine;
  categoryTitle: string;
  categorySlug: string;
}) {
  const image = getWineImage(wine);
  const name = getWineName(wine);
  const vintage = String(getWineVintage(wine));
  const price = getWinePrice(wine);
  const discount = getDiscountInfo(price, wine.compare_at_price);
  const href = getWineHref(wine);
  const stock = wine.stock ?? wine.quantity;
  const knownStock =
    stock !== undefined &&
    stock !== null &&
    String(stock).trim() !== "" &&
    Number.isFinite(Number(stock));

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border border-stone-200 bg-white transition-colors hover:border-[#8a1f1f]">
      <Link
        href={href}
        className="relative flex h-44 items-center justify-center p-3"
        aria-label={name}
      >
        {discount && (
          <span className="absolute left-3 top-3 rounded bg-[#8a1f1f] px-2 py-1 text-xs font-semibold text-white">
            −{discount.percent} %
          </span>
        )}

        {wine.rating && (
          <span className="absolute right-3 top-3 rounded bg-stone-100 px-2 py-1 text-xs text-stone-700">
            {wine.rating}
          </span>
        )}

        {image ? (
          <Image
            src={image}
            unoptimized={/^https?:\/\//i.test(image)}
            alt={name}
            width={180}
            height={160}
            sizes="180px"
            className="max-h-40 w-auto max-w-full object-contain"
          />
        ) : (
          <span className="text-sm text-stone-400">Imagen no disponible</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4 pt-2">
        {wine.appellation ? (
          <Link
            href={origen(wine.appellation)}
            className="text-xs text-stone-500 hover:text-[#8a1f1f]"
          >
            {wine.appellation}
          </Link>
        ) : (
          <p className="text-xs text-stone-500">
            {wine.region || categoryTitle}
          </p>
        )}

        <Link href={href} className="mt-2 hover:text-[#8a1f1f]">
          <h3 className="font-serif text-lg leading-snug">
            {name}
            {vintage && !name.includes(vintage) ? ` ${vintage}` : ""}
          </h3>
        </Link>

        {/^[0-9]{4}$/.test(vintage) && <Link prefetch={false} href={anada(vintage)} className="mt-1 text-xs text-[#8a1f1f] hover:underline">Añada {vintage}</Link>}
        {wine.producer && (
          <Link
            href={productor(wine.producer)}
            className="mt-1 text-xs text-stone-500 hover:text-[#8a1f1f]"
          >
            {wine.producer}
          </Link>
        )}

        <p className="mt-3 text-xs leading-5 text-stone-600">
          {[wine.bottle_size, wine.packaging].filter(Boolean).join(" · ")}
        </p>

        {wine.classification && (
          <p className="text-xs leading-5 text-stone-500">
            {wine.classification}
          </p>
        )}

        <div className="mt-auto pt-4">
          {discount && (
            <p className="text-xs text-stone-400 line-through">
              {formatPrice(wine.compare_at_price)}
            </p>
          )}

          <p className="text-lg font-semibold text-[#8a1f1f]">
            {formatPrice(price) || "Precio a consultar"}
          </p>

          <p className="mt-1 text-xs text-stone-500">
            {categorySlug === "primeurs" && Number(stock)>0
              ? "En preventa"
              : knownStock
                ? Number(stock) > 0
                  ? `${stock} unidad${Number(stock) > 1 ? "es" : ""} disponible${Number(stock) > 1 ? "s" : ""}`
                  : "Agotado"
                : "Consultar disponibilidad"}
          </p>

          <Link
            href={href}
            className="mt-3 block rounded border border-[#8a1f1f] px-3 py-2 text-center text-sm font-medium text-[#8a1f1f] transition-colors hover:bg-[#8a1f1f] hover:text-white"
          >
            Ver el vino
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function BoutiqueClient({
  wines, slug,
  categoryTitle,
}: BoutiqueClientProps) {
  const searchParams = useSearchParams();
  const selectedAppellationFromUrl = searchParams.get("appellation");
  const selectedSearchFromUrl = searchParams.get("search");

  const loading = false, errorMessage = "";
  const [search, setSearch] = useState("");
  const [selectedAppellation, setSelectedAppellation] = useState("");
  const [selectedClassification, setSelectedClassification] = useState("");
  const [selectedVintage, setSelectedVintage] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const normalizedSlug = normalize(slug);
  const normalizedCategoryTitle = normalize(categoryTitle);
  useEffect(() => {
    setSelectedAppellation(selectedAppellationFromUrl || "");
    setSearch(selectedSearchFromUrl || "");
    setCurrentPage(1);
  }, [selectedAppellationFromUrl, selectedSearchFromUrl, slug]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    selectedAppellation,
    selectedClassification,
    selectedVintage,
  ]);

  const categoryWines = useMemo(() => {
    const showAllWines = isAllSelectionsPage(slug, categoryTitle);

    return wines.filter((wine) => {
      if (!isVisibleWine(wine)) return false;
      if(slug==="ofertas")return Boolean(getDiscountInfo(wine.price,wine.compare_at_price))
      if(slug==="primeurs")return /^primeurs[- ]2025$/i.test((wine.category||"").trim())
      if (showAllWines) return true;

      const wineCategory = normalize(wine.category);
      const wineCategorie = normalize(wine.categorie);

      return (
        wineCategory === normalizedSlug ||
        wineCategorie === normalizedSlug ||
        wineCategory === normalizedCategoryTitle ||
        wineCategorie === normalizedCategoryTitle
      );
    });
  }, [
    wines,
    slug,
    categoryTitle,
    normalizedSlug,
    normalizedCategoryTitle,
  ]);

  const appellationOptions = useMemo(() => {
    return uniqueSorted(
      categoryWines.filter(isVisibleWine).map((wine) => wine.appellation)
    );
  }, [categoryWines]);

  const classificationOptions = useMemo(() => {
    return uniqueSorted(
      categoryWines.filter(isVisibleWine).map((wine) => wine.classification)
    );
  }, [categoryWines]);

  const vintageOptions = useMemo(() => {
    return uniqueSorted(
      categoryWines
        .filter(isVisibleWine)
        .map((wine) => wine.vintage || wine.millesime)
    ).sort((a, b) => Number(b) - Number(a));
  }, [categoryWines]);
  const filteredWines = useMemo(() => {
    const winesToFilter = categoryWines;
    return winesToFilter
      .filter((wine) => {
        if (!isVisibleWine(wine)) return false;

        const wineAppellation = normalize(wine.appellation);
        const wineRegion = normalize(wine.region);
        const wineClassification = normalize(wine.classification);
        const wineVintage = normalize(wine.vintage || wine.millesime);

        const matchesAppellation = selectedAppellation
          ? wineAppellation === normalize(selectedAppellation) ||
            wineRegion === normalize(selectedAppellation)
          : true;

        const matchesClassification = selectedClassification
          ? wineClassification === normalize(selectedClassification)
          : true;

        const matchesVintage = selectedVintage
          ? wineVintage === normalize(selectedVintage)
          : true;

        const matchesSearch = search
          ? wineMatchesSearch(wine, search)
          : true;

        return (
          matchesAppellation &&
          matchesClassification &&
          matchesVintage &&
          matchesSearch
        );
      })
      .sort(compareCatalogueWines);
  }, [
    wines,
    categoryWines,
    search,
    selectedAppellation,
    selectedClassification,
    selectedVintage,
    slug,
    categoryTitle,
  ]);

  // Les millesimes d'une meme cuvee restent sur la meme page si possible.
  const pages = useMemo(
    () => paginateCatalogueWines(filteredWines, WINES_PER_PAGE),
    [filteredWines]
  );
  const totalPages = Math.max(1, pages.length);
  const paginatedWines = pages[currentPage - 1] || [];

  function resetFilters() {
    setSearch("");
    setSelectedAppellation("");
    setSelectedClassification("");
    setSelectedVintage("");
    setCurrentPage(1);
  }

  return (
    <section className="bg-white px-5 pb-12 text-stone-800 md:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 border-y border-stone-200 py-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-medium text-stone-600">
              Buscar
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                type="search"
                placeholder="Nombre, bodega, añada…"
                className="mt-1 block w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-[#8a1f1f]"
              />
            </label>

            <label className="text-xs font-medium text-stone-600">
              Denominación
              <select
                value={selectedAppellation}
                onChange={(event) =>
                  setSelectedAppellation(event.target.value)
                }
                className="mt-1 block w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900"
              >
                <option value="">Todas las denominaciones</option>
                {appellationOptions.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-medium text-stone-600">
              Clasificación
              <select
                value={selectedClassification}
                onChange={(event) =>
                  setSelectedClassification(event.target.value)
                }
                className="mt-1 block w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900"
              >
                <option value="">Todas las clasificaciones</option>
                {classificationOptions.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-medium text-stone-600">
              Añada
              <select
                id="anadas" value={selectedVintage}
                onChange={(event) => setSelectedVintage(event.target.value)}
                className="mt-1 block w-full rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900"
              >
                <option value="">Todas las añadas</option>
                {vintageOptions.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <p role="status">
              {loading
                ? "Cargando…"
                : `${filteredWines.length} referencia${filteredWines.length > 1 ? "s" : ""}`}
            </p>

            <div className="flex flex-wrap gap-4">
              {slug === "bordeaux" && (
                <Link
                  href="/es/boutique?seccion=primeurs"
                  className="text-[#8a1f1f] hover:underline"
                >
                  En primeur 2025
                </Link>
              )}

              {(search ||
                selectedAppellation ||
                selectedClassification ||
                selectedVintage) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[#8a1f1f] hover:underline"
                >
                  Borrar filtros
                </button>
              )}
            </div>
          </div>

          {search && (
            <p className="mt-2 text-xs text-stone-500">
              Búsqueda en la selección actual.
            </p>
          )}
        </div>

        {!loading && errorMessage && (
          <p role="alert" className="py-8 text-center text-red-700">
            No se ha podido cargar el catálogo.
            Inténtalo de nuevo.
          </p>
        )}

        {!loading && !errorMessage && filteredWines.length === 0 && (
          <p className="py-8 text-center text-stone-600">
            No hay vinos que coincidan con estos filtros.
          </p>
        )}

        {!loading && !errorMessage && paginatedWines.length > 0 && (
          <>
            <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {paginatedWines.map((wine) => (
                <WineCard
                  key={wine.id}
                  wine={wine}
                  categoryTitle={categoryTitle}
                  categorySlug={slug}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Paginación del catálogo"
                className="mt-8 flex flex-wrap items-center justify-center gap-4 text-sm"
              >
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  disabled={currentPage === 1}
                  className="rounded border border-stone-300 px-4 py-2 hover:border-[#8a1f1f] disabled:opacity-40"
                >
                  ← Anterior
                </button>

                <span aria-live="polite">
                  Página {currentPage} / {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="rounded border border-stone-300 px-4 py-2 hover:border-[#8a1f1f] disabled:opacity-40"
                >
                  Siguiente →
                </button>
              </nav>
            )}
          </>
        )}

      </div>
    </section>
  );
}
