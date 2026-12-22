"use client";

import { Fragment, Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { adminRead } from "@/lib/adminCatalogueClient";
import { compareCatalogueWines, sameCatalogueAppellation, sameCatalogueProducer } from "@/lib/catalogueSort";
import ImageGalleryEditor from "../../components/ImageGalleryEditor";

type Wine = {
  id: string;
  slug: string | null;
  name: string | null;
  producer: string | null;
  region: string | null;
  appellation: string | null;
  category: string | null;
  vintage: string | null;
  price: number | string | null;
  compare_at_price: number | string | null;
  image: string | null;
  bottle_size: string | null;
  packaging: string | null;
  weight_kg: number | string | null;
  hidden_from_site?: boolean | null;
  created_at?: string | null;
};

type WineForm = {
  slug: string;
  name: string;
  producer: string;
  region: string;
  appellation: string;
  country: string;
  color: string;
  vintage: string;
  price: string;
  compare_at_price: string;
  bottle_size: string;
  packaging: string;
  weight_kg: string;
  image: string;
  additional_images: string[];
  category: string;
  rating: string;
  seo_title: string;
  seo_description: string;
  keywords: string;
  grape_varieties: string;
  classification: string;
  soil: string;
  style: string;
  description: string;
  story: string;
  tasting_notes: string;
  nose: string;
  palate: string;
  pairing: string;
  serving_temperature: string;
  aging_potential: string;
  meta_content: string;
};

const emptyForm: WineForm = {
  slug: "",
  name: "",
  producer: "",
  region: "",
  appellation: "",
  country: "",
  color: "",
  vintage: "",
  price: "",
  compare_at_price: "",
  bottle_size: "",
  packaging: "",
  weight_kg: "",
  image: "",
  additional_images: [],
  category: "",
  rating: "",
  seo_title: "",
  seo_description: "",
  keywords: "",
  grape_varieties: "",
  classification: "",
  soil: "",
  style: "",
  description: "",
  story: "",
  tasting_notes: "",
  nose: "",
  palate: "",
  pairing: "",
  serving_temperature: "",
  aging_potential: "",
  meta_content: "",
};

function createSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function removeTechnicalWordsFromSlug(slug: string) {
  return slug
    .split("-")
    .filter(
      (part) =>
        ![
          "bouteille",
          "caisse",
          "copie",
          "copy",
          "primeur",
          "primeurs",
        ].includes(part)
    )
    .join("-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function removeYearsFromName(value: string) {
  return value
    .replace(/\b(19|20)\d{2}\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function createWineSlug(
  name: string,
  producer: string,
  vintage: string,
  customSlug?: string
) {
  const cleanedVintage = String(vintage || "").trim();

  if (customSlug?.trim()) {
    const custom = removeTechnicalWordsFromSlug(createSlug(customSlug));

    if (!cleanedVintage) return custom;

    const vintageSlug = createSlug(cleanedVintage);
    const withoutDuplicateVintage = custom
      .replace(new RegExp(`-${vintageSlug}-${vintageSlug}$`), `-${vintageSlug}`)
      .replace(new RegExp(`^${vintageSlug}-${vintageSlug}$`), vintageSlug);

    return withoutDuplicateVintage;
  }

  const baseName = removeYearsFromName(name);
  const baseSlug = removeTechnicalWordsFromSlug(createSlug(baseName));
  const producerSlug = removeTechnicalWordsFromSlug(createSlug(producer));
  const vintageSlug = createSlug(cleanedVintage);

  const slugParts = [baseSlug, producerSlug, vintageSlug].filter(Boolean);

  return slugParts.join("-");
}

function getSlugWarning(form: WineForm) {
  const warnings: string[] = [];

  if (
    form.vintage.trim() &&
    new RegExp(`\\b${form.vintage.trim()}\\b`).test(form.name)
  ) {
    warnings.push(
      "Le millésime était présent dans le nom : il n’est pas répété dans le slug."
    );
  }

  if (/\b(bouteille|caisse|copie|copy|primeur|primeurs)\b/i.test(form.name)) {
    warnings.push(
      "Les mots techniques bouteille, caisse, copie ou primeur sont exclus du slug."
    );
  }

  return warnings.join(" ");
}

function parseNumber(value?: number | string | null) {
  if (value === null || value === undefined || value === "") return null;

  if (typeof value === "number") {
    return Number.isNaN(value) ? null : value;
  }

  const cleaned = String(value)
    .trim()
    .replace(/[€\s]/g, "")
    .replace(",", ".");

  const parsed = Number(cleaned);

  return Number.isNaN(parsed) ? null : parsed;
}

function parsePrice(value?: number | string | null) {
  return parseNumber(value);
}

function formatPrice(value?: number | string | null) {
  const price = parsePrice(value);

  if (price === null) return "Prix sur demande";

  return price.toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
  });
}

function getDiscountInfo(
  priceValue?: number | string | null,
  compareAtPriceValue?: number | string | null
) {
  const price = parsePrice(priceValue);
  const compareAtPrice = parsePrice(compareAtPriceValue);

  if (
    price === null ||
    compareAtPrice === null ||
    compareAtPrice <= price ||
    compareAtPrice <= 0
  ) {
    return null;
  }

  const saving = compareAtPrice - price;
  const percent = Math.round((saving / compareAtPrice) * 100);

  return {
    saving,
    percent,
  };
}

function getAutomaticWeightKg(packaging?: string | null) {
  const normalized = String(packaging || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");

  const match = normalized.match(/CBO\/(\d+)/);

  if (!match) return 11;

  const bottleCount = Number(match[1]);

  if (bottleCount === 1) return 5;
  if (bottleCount === 3) return 10;
  if (bottleCount === 6) return 11;
  if (bottleCount === 12) return 20;

  return 11;
}

async function readApiResponse(response: Response) {
  const rawText = await response.text();
  const contentType = response.headers.get("content-type") || "";

  if (!rawText.trim()) {
    return {
      data: null,
      rawText: "",
    };
  }

  if (contentType.includes("application/json")) {
    try {
      return {
        data: JSON.parse(rawText),
        rawText,
      };
    } catch {
      return {
        data: null,
        rawText,
      };
    }
  }

  try {
    return {
      data: JSON.parse(rawText),
      rawText,
    };
  } catch {
    return {
      data: null,
      rawText,
    };
  }
}

function getApiErrorMessage(
  response: Response,
  data: Record<string, unknown> | null,
  rawText: string,
  fallback: string
) {
  const details =
    typeof data?.details === "string" ? data.details : "";
  const error = typeof data?.error === "string" ? data.error : "";

  if (details) return details;
  if (error) return error;

  const cleanedText = rawText
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleanedText) {
    return `${fallback} Réponse serveur : ${cleanedText.slice(0, 300)}`;
  }

  return `${fallback} Code HTTP : ${response.status}.`;
}

function AdminCatalogueContent() {
  const searchParams = useSearchParams();

  const [wines, setWines] = useState<Wine[]>([]);
  const [form, setForm] = useState<WineForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingVisibilityId, setUpdatingVisibilityId] = useState<string | null>(
    null
  );
  const searchWine = searchParams.get("search") || "";
  const selectedCategory = searchParams.get("category") || "";
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadWines() {
    setLoading(true);
    setErrorMessage("");

    const { data, error } = await adminRead("q2");

    if (error) {
      console.error("Erreur chargement vins :", error);
      setErrorMessage("Impossible de charger le catalogue.");
      setLoading(false);
      return;
    }

    setWines((data || []) as Wine[]);
    setLoading(false);
  }

  async function loadCatalogueReferences() {
    const [
      { data: producerData, error: producerError },
      { data: appellationData, error: appellationError },
    ] = await Promise.all([
      adminRead("q3"),
      adminRead("q4"),
    ]);

    if (producerError || appellationError) {
      console.error(
        "Erreur chargement référentiels :",
        producerError || appellationError
      );
      setErrorMessage(
        "Impossible de charger les listes de producteurs et d’appellations."
      );
      return;
    }

    setProducerOptions(
      Array.from(
        new Set(
          ((producerData || []) as { name: string | null }[])
            .map((item) => String(item.name || "").trim())
            .filter(Boolean)
        )
      )
    );

    setAppellationOptions(
      Array.from(
        new Set(
          ((appellationData || []) as { name: string | null }[])
            .map((item) => String(item.name || "").trim())
            .filter(Boolean)
        )
      )
    );
  }

  useEffect(() => {
    loadWines();
    loadCatalogueReferences();
  }, []);

  function updateCatalogueFilter(key: "search" | "category", value: string) {
    const params = new URLSearchParams(window.location.search);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    const query = params.toString();
    window.history.replaceState(null, "", query ? `/admin/catalogue?${query}` : "/admin/catalogue");
  }

  const categoryOptions = useMemo(() => {
    const categories = new Set(
      wines.map((wine) => (wine.category || "").trim()).filter(Boolean)
    );
    categories.add("Primeurs 2025");
    categories.add("Primeurs 2026");
    return Array.from(categories).sort((a, b) => a.localeCompare(b, "fr"));
  }, [wines]);

  const filteredAdminWines = useMemo(() => {
    const search = searchWine.trim().toLocaleLowerCase("fr");
    return wines.filter((wine) => {
      if (selectedCategory && wine.category !== selectedCategory) return false;
      if (!search) return true;
      return [wine.name, wine.producer, wine.appellation, wine.vintage]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("fr")
        .includes(search);
    }).sort(compareCatalogueWines);
  }, [wines, searchWine, selectedCategory]);

  const [producerOptions, setProducerOptions] = useState<string[]>([]);
  const [appellationOptions, setAppellationOptions] = useState<string[]>([]);

  const previewSlug = useMemo(() => {
    return createWineSlug(
      form.name,
      form.producer,
      form.vintage,
      form.slug
    );
  }, [form.slug, form.name, form.producer, form.vintage]);

  const slugWarning = useMemo(() => getSlugWarning(form), [form]);

  const catalogueFilters = new URLSearchParams();
  if (searchWine.trim()) catalogueFilters.set("search", searchWine.trim());
  if (selectedCategory) catalogueFilters.set("category", selectedCategory);
  const catalogueQueryString = catalogueFilters.toString();
  const catalogueSearchQuery = catalogueQueryString ? `?${catalogueQueryString}` : "";

  async function handleExportExcel() {
    if (exporting) return;

    setExporting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const ExcelJS = (await import("exceljs")).default;
      const allWines: Record<string, unknown>[] = [];
      const batchSize = 500;
      let offset = 0;

      while (true) {
        const { data, error } = await adminRead("q5" , offset, batchSize);

        if (error) {
          throw new Error(error.message);
        }

        const batch = (data || []) as Record<string, unknown>[];
        allWines.push(...batch);

        if (batch.length < batchSize) break;
        offset += batchSize;
      }

      if (allWines.length === 0) {
        setErrorMessage("Aucun vin disponible pour l'export.");
        return;
      }

      const preferredColumns = [
        "id",
        "slug",
        "product_url",
        "name",
        "producer",
        "appellation",
        "region",
        "country",
        "category",
        "color",
        "vintage",
        "price",
        "compare_at_price",
        "stock",
        "bottle_size",
        "packaging",
        "weight_kg",
        "classification",
        "rating",
        "hidden_from_site",
        "image",
        "additional_images",
        "description",
        "story",
        "tasting_notes",
        "nose",
        "palate",
        "pairing",
        "serving_temperature",
        "aging_potential",
        "grape_varieties",
        "soil",
        "style",
        "meta_content",
        "seo_title",
        "seo_description",
        "keywords",
        "created_at",
      ];

      const allKeys = Array.from(
        new Set([
          ...allWines.flatMap((wine) => Object.keys(wine)),
          "product_url",
        ])
      );

      const columns = [
        ...preferredColumns.filter((key) => allKeys.includes(key)),
        ...allKeys.filter((key) => !preferredColumns.includes(key)).sort(),
      ];

      const workbook = new ExcelJS.Workbook();
      workbook.creator = "The Wine Watchers";
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet("Catalogue complet", {
        views: [{ state: "frozen", ySplit: 1 }],
      });

      worksheet.columns = columns.map((key) => ({
        header: key,
        key,
        width:
          key === "product_url"
            ? 75
            : Math.min(Math.max(key.length + 4, 18), 45),
      }));

      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
      headerRow.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1F1A17" },
      };
      headerRow.height = 28;
      headerRow.alignment = { vertical: "middle" };

      for (const wine of allWines) {
        const row: Record<string, string | number | boolean | null> = {};

        for (const key of columns) {
          if (key === "product_url") {
            const slug =
              typeof wine.slug === "string" ? wine.slug.trim() : "";

            row[key] = slug
              ? `https://www.thewinewatchers.com/boutique/vin/${encodeURIComponent(slug)}`
              : null;

            continue;
          }

          const value = wine[key];

          if (value === null || value === undefined) {
            row[key] = null;
          } else if (
            typeof value === "string" ||
            typeof value === "number" ||
            typeof value === "boolean"
          ) {
            row[key] = value;
          } else {
            row[key] = JSON.stringify(value);
          }
        }

        const excelRow = worksheet.addRow(row);
        const productUrl = row.product_url;

        if (typeof productUrl === "string" && productUrl) {
          const urlCell = excelRow.getCell("product_url");

          urlCell.value = {
            text: productUrl,
            hyperlink: productUrl,
            tooltip: "Ouvrir la fiche vin The Wine Watchers",
          };

          urlCell.font = {
            color: { argb: "FF0563C1" },
            underline: true,
          };
        }
      }

      worksheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: allWines.length + 1, column: columns.length },
      };

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer as BlobPart], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const date = new Date().toISOString().slice(0, 10);

      link.href = url;
      link.download = `the-wine-watchers-catalogue-${date}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setSuccessMessage(
        `Export Excel terminé : ${allWines.length} références exportées.`
      );
    } catch (error) {
      console.error("Erreur export Excel :", error);
      setErrorMessage(
        error instanceof Error
          ? `Erreur export Excel : ${error.message}`
          : "Erreur inconnue lors de l'export Excel."
      );
    } finally {
      setExporting(false);
    }
  }

  function handleChange(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = event.target;

    setForm((previous) => {
      if (name === "packaging") {
        return {
          ...emptyForm,
          ...previous,
          packaging: value,
          weight_kg: String(getAutomaticWeightKg(value)),
        };
      }

      return {
        ...emptyForm,
        ...previous,
        [name]: value ?? "",
      };
    });
  }

  async function handleDeleteWine(wineId: string, wineName?: string | null) {
    const confirmed = window.confirm(
      `Supprimer définitivement ce vin du catalogue ?\n\n${
        wineName || "Vin sélectionné"
      }`
    );

    if (!confirmed) return;

    setDeletingId(wineId);
    setErrorMessage("");
    setSuccessMessage("");

    const response = await fetch(`/api/admin/wines/${wineId}`, {
      method: "DELETE",
    });

    const result = await response.json();

    if (!response.ok) {
      setErrorMessage(
        result?.details ||
          result?.error ||
          "Erreur lors de la suppression du vin."
      );
      setDeletingId(null);
      return;
    }

    setSuccessMessage("Vin supprimé du catalogue.");
    setDeletingId(null);
    await loadWines();
  }

  async function handleDuplicateWine(wineId: string, wineName?: string | null) {
    const confirmed = window.confirm(
      `Dupliquer cette fiche vin ?\n\n${wineName || "Vin sélectionné"}`
    );

    if (!confirmed) return;

    setDuplicatingId(wineId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch(`/api/admin/wines/${wineId}`, {
        method: "POST",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const { data, rawText } = await readApiResponse(response);
      const result =
        data && typeof data === "object"
          ? (data as Record<string, unknown>)
          : null;

      if (!response.ok) {
        setErrorMessage(
          getApiErrorMessage(
            response,
            result,
            rawText,
            "Erreur lors de la duplication du vin."
          )
        );
        return;
      }

      const duplicatedWine =
        result?.wine && typeof result.wine === "object"
          ? (result.wine as Record<string, unknown>)
          : null;
      const duplicatedWineId =
        typeof duplicatedWine?.id === "string" ? duplicatedWine.id : "";

      if (!duplicatedWineId) {
        setErrorMessage(
          "La duplication semble avoir répondu correctement, mais aucun identifiant de fiche n’a été renvoyé."
        );
        return;
      }

      setSuccessMessage("Fiche vin dupliquée avec succès.");
      await loadWines();

      window.location.href = `/admin/catalogue/${duplicatedWineId}${catalogueSearchQuery}`;
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? `Erreur lors de la duplication : ${error.message}`
          : "Erreur inconnue lors de la duplication du vin."
      );
    } finally {
      setDuplicatingId(null);
    }
  }

  async function handleToggleVisibility(wine: Wine) {
    setUpdatingVisibilityId(wine.id);
    setErrorMessage("");
    setSuccessMessage("");

    const newHiddenValue = !Boolean(wine.hidden_from_site);

    const response = await fetch(`/api/admin/wines/${wine.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        hidden_from_site: newHiddenValue,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      setErrorMessage(
        result?.details ||
          result?.error ||
          "Erreur lors de la modification de visibilité."
      );
      setUpdatingVisibilityId(null);
      return;
    }

    setSuccessMessage(
      newHiddenValue ? "Vin masqué du site." : "Vin affiché sur le site."
    );

    setUpdatingVisibilityId(null);
    await loadWines();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    const slug = previewSlug;

    if (!form.name.trim()) {
      setErrorMessage("Le nom du vin est obligatoire.");
      setSaving(false);
      return;
    }

    if (!slug) {
      setErrorMessage("Impossible de générer le slug du vin.");
      setSaving(false);
      return;
    }

    const parsedPrice = parsePrice(form.price);
    const parsedCompareAtPrice = parsePrice(form.compare_at_price);
    const parsedRating = parsePrice(form.rating);
    const parsedWeight =
      parseNumber(form.weight_kg) ?? getAutomaticWeightKg(form.packaging);

    const payload = {
      slug,
      name: form.name.trim(),
      producer: form.producer.trim() || null,
      region: form.region.trim() || null,
      appellation: form.appellation.trim() || null,
      country: form.country.trim() || null,
      color: form.color.trim() || null,
      vintage: form.vintage.trim() || null,
      price: parsedPrice,
      compare_at_price: parsedCompareAtPrice,
      hidden_from_site: form.category.trim() === "Primeurs 2026",
      bottle_size: form.bottle_size.trim() || null,
      packaging: form.packaging.trim() || null,
      weight_kg: parsedWeight,
      image: form.image.trim() || null,
      additional_images: form.additional_images,
      category: form.category.trim() || form.region.trim() || null,
      rating: parsedRating,
      seo_title: form.seo_title.trim() || null,
      seo_description: form.seo_description.trim() || null,
      keywords: form.keywords
        ? form.keywords
            .split(",")
            .map((keyword) => keyword.trim())
            .filter(Boolean)
        : [],
      grape_varieties: form.grape_varieties
        ? form.grape_varieties
            .split(",")
            .map((grape) => grape.trim())
            .filter(Boolean)
        : [],
      classification: form.classification.trim() || null,
      soil: form.soil.trim() || null,
      style: form.style.trim() || null,
      description: form.description.trim() || null,
      story: form.story.trim() || null,
      tasting_notes: form.tasting_notes
        ? form.tasting_notes
            .split(",")
            .map((note) => note.trim())
            .filter(Boolean)
        : [],
      nose: form.nose.trim() || null,
      palate: form.palate.trim() || null,
      pairing: form.pairing.trim() || null,
      serving_temperature: form.serving_temperature.trim() || null,
      aging_potential: form.aging_potential.trim() || null,
      meta_content: form.meta_content.trim() || null,
    };

    try {
      const response = await fetch("/api/admin/wines", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(()=>({error:`Réponse serveur non valide (HTTP ${response.status}).`}));

      if (!response.ok || !result?.success) {
        setErrorMessage(
          result?.details || result?.error || "Erreur lors de l’enregistrement."
        );
        return;
      }

      setSuccessMessage("Vin enregistré dans Supabase. "+(result.translation?.message||""));
      setForm(emptyForm);
      await Promise.all([loadWines(), loadCatalogueReferences()]);
    } catch {
      setErrorMessage("Connexion interrompue. Vérifie le catalogue avant de recréer le vin.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f3ea] px-6 py-12 text-[#1f1a17]">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center gap-5">
          <Link
            href="/admin"
            className="text-sm uppercase tracking-[0.25em] text-[#8a6a2f] hover:text-black"
          >
            ← Retour admin
          </Link>

          <Link
            href="/admin/editorial-assistant/ai"
            className="text-sm uppercase tracking-[0.25em] text-[#8a6a2f] hover:text-black"
          >
            ← Retour Editorial Assistant AI
          </Link>
        </div>

        <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-[#8a6a2f]">
              Catalogue
            </p>

            <h1 className="mt-3 text-4xl font-serif text-black md:text-6xl">
              Ajouter un vin
            </h1>

            <p className="mt-4 max-w-3xl text-sm leading-7 text-neutral-700">
              Ajout manuel d’un vin directement dans Supabase. Pour un volume
              important de références, utilisez plutôt l’import Excel.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/admin/import"
              className="rounded-full border border-black px-5 py-3 text-center text-sm uppercase tracking-[0.18em] text-black hover:bg-black hover:text-white"
            >
              Import Excel
            </Link>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exporting}
              className="rounded-full border border-[#8a6a2f] px-5 py-3 text-center text-sm uppercase tracking-[0.18em] text-[#8a6a2f] hover:bg-[#8a6a2f] hover:text-white disabled:opacity-50"
            >
              {exporting ? "Export en cours..." : "Export Excel"}
            </button>

            <Link
              href="/boutique/bordeaux"
              className="rounded-full bg-black px-5 py-3 text-center text-sm uppercase tracking-[0.18em] text-white hover:bg-[#8a6a2f]"
            >
              Voir boutique
            </Link>
          </div>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-[#e6dcc8] bg-white p-6 shadow-sm md:p-8"
          >
            {errorMessage && (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div className="mb-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                {successMessage}
              </div>
            )}
            <div className="grid gap-5 md:grid-cols-2">
              <input name="name" value={form.name} onChange={handleChange} placeholder="Nom du vin *" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <div>
                <input
                  name="producer"
                  value={form.producer}
                  onChange={handleChange}
                  list="producer-options"
                  placeholder="Domaine / Château"
                  autoComplete="off"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-3"
                />
                <datalist id="producer-options">
                  {producerOptions.map((producer) => (
                    <option key={producer} value={producer} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="new-wine-category" className="mb-2 block text-sm font-medium text-neutral-700">
                  Catégorie
                </label>
                <select
                  id="new-wine-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-3"
                >
                  <option value="">Sélectionner une catégorie</option>
                  {categoryOptions.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <input name="region" value={form.region} onChange={handleChange} placeholder="Région" className="rounded-xl border border-neutral-300 px-4 py-3" />

              <div>
                <input
                  name="appellation"
                  value={form.appellation}
                  onChange={handleChange}
                  list="appellation-options"
                  placeholder="Appellation"
                  autoComplete="off"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-3"
                />
                <datalist id="appellation-options">
                  {appellationOptions.map((appellation) => (
                    <option key={appellation} value={appellation} />
                  ))}
                </datalist>
              </div>

              <input name="country" value={form.country} onChange={handleChange} placeholder="Pays" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <input name="color" value={form.color} onChange={handleChange} placeholder="Couleur" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <input name="vintage" value={form.vintage} onChange={handleChange} placeholder="Millésime" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <input name="price" value={form.price} onChange={handleChange} placeholder="Prix HT" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <input name="compare_at_price" value={form.compare_at_price} onChange={handleChange} placeholder="Prix avant remise HT optionnel" className="rounded-xl border border-[#d6b36a] bg-[#fffaf3] px-4 py-3" />
              <input name="bottle_size" value={form.bottle_size} onChange={handleChange} placeholder="Flaconnage ex: 75cl" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <input name="packaging" value={form.packaging} onChange={handleChange} placeholder="Caissage ex: CBO/6" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <input name="weight_kg" value={form.weight_kg} onChange={handleChange} placeholder="Poids kg auto / modifiable" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <input name="image" value={form.image} onChange={handleChange} placeholder="Image principale ex: /images/chateau-margaux-2020.jpg" className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2" />

              <div className="md:col-span-2">
                <ImageGalleryEditor
                  images={form.additional_images}
                  onChange={(images) =>
                    setForm((previous) => ({
                      ...previous,
                      additional_images: images,
                    }))
                  }
                />
              </div>

              <input name="slug" value={form.slug} onChange={handleChange} placeholder="Slug personnalisé optionnel" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <input name="rating" value={form.rating} onChange={handleChange} placeholder="Note ex: 98" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <input name="classification" value={form.classification} onChange={handleChange} placeholder="Classification" className="rounded-xl border border-neutral-300 px-4 py-3" />

              <input name="seo_title" value={form.seo_title} onChange={handleChange} placeholder="Titre SEO" className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2" />
              <textarea name="seo_description" value={form.seo_description} onChange={handleChange} rows={3} placeholder="Description SEO" className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2" />
              <input name="keywords" value={form.keywords} onChange={handleChange} placeholder="Mots-clés séparés par virgules" className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2" />
              <input name="grape_varieties" value={form.grape_varieties} onChange={handleChange} placeholder="Cépages séparés par virgules" className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2" />

              <input name="soil" value={form.soil} onChange={handleChange} placeholder="Sol" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <input name="style" value={form.style} onChange={handleChange} placeholder="Style" className="rounded-xl border border-neutral-300 px-4 py-3" />

              <textarea name="description" value={form.description} onChange={handleChange} rows={4} placeholder="Description" className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2" />
              <textarea name="story" value={form.story} onChange={handleChange} rows={4} placeholder="Histoire / domaine" className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2" />
              <textarea name="tasting_notes" value={form.tasting_notes} onChange={handleChange} rows={4} placeholder="Notes de dégustation" className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2" />

              <textarea name="nose" value={form.nose} onChange={handleChange} rows={3} placeholder="Nez" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <textarea name="palate" value={form.palate} onChange={handleChange} rows={3} placeholder="Bouche" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <textarea name="pairing" value={form.pairing} onChange={handleChange} rows={3} placeholder="Accords mets-vins" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <textarea name="serving_temperature" value={form.serving_temperature} onChange={handleChange} rows={3} placeholder="Température de service" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <textarea name="aging_potential" value={form.aging_potential} onChange={handleChange} rows={3} placeholder="Potentiel de garde" className="rounded-xl border border-neutral-300 px-4 py-3" />
              <textarea name="meta_content" value={form.meta_content} onChange={handleChange} rows={4} placeholder="Contenu complémentaire / méta" className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2" />
            </div>

            <div className="mt-6 rounded-2xl bg-[#fffaf3] p-4 text-sm text-neutral-700">
              Slug généré :{" "}
              <strong className="text-black">{previewSlug || "—"}</strong>
              {slugWarning && (
                <p className="mt-2 rounded-xl border border-[#d6b36a]/40 bg-white px-3 py-2 text-xs text-[#8a6a2f]">
                  {slugWarning}
                </p>
              )}
              <br />
              Poids automatique :{" "}
              <strong className="text-black">
                {getAutomaticWeightKg(form.packaging)} kg
              </strong>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-6 w-full rounded-full bg-black px-6 py-4 text-sm font-semibold uppercase tracking-[0.22em] text-white hover:bg-[#8a6a2f] disabled:bg-neutral-400"
            >
              {saving ? "Enregistrement FR / traduction ES…" : "Enregistrer dans Supabase"}
            </button>
          </form>

          <aside className="rounded-3xl border border-[#e6dcc8] bg-white p-6 shadow-sm md:p-8">
            <h2 className="text-2xl font-serif text-black">Vins enregistrés</h2>

            <div className="mt-4">
              <input
                type="text"
                value={searchWine}
                onChange={(e) => updateCatalogueFilter("search", e.target.value)}
                placeholder="Rechercher un vin..."
                className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm"
              />
            </div>

            <div className="mt-4">
              <label htmlFor="catalogue-category-filter" className="mb-2 block text-sm font-medium text-neutral-700">
                Filtrer par catégorie
              </label>
              <select
                id="catalogue-category-filter"
                value={selectedCategory}
                onChange={(event) => updateCatalogueFilter("category", event.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm"
              >
                <option value="">Toutes les catégories</option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              {!loading && (
                <p className="mt-2 text-xs text-neutral-600">
                  {filteredAdminWines.length} fiche(s) correspondant aux filtres
                </p>
              )}
            </div>

            {loading ? (
              <p className="mt-5 text-sm text-neutral-600">
                Chargement du catalogue...
              </p>
            ) : filteredAdminWines.length === 0 ? (
              <p className="mt-5 text-sm text-neutral-600">
                Aucun vin enregistré.
              </p>
            ) : (
              <div className="mt-5 max-h-[900px] space-y-4 overflow-y-auto pr-2">
                {filteredAdminWines.map((wine, index) => {
                  const previous = filteredAdminWines[index - 1];
                  const newProducer = !previous || !sameCatalogueProducer(previous, wine);
                  const newAppellation = newProducer || !previous || !sameCatalogueAppellation(previous, wine);
                  const isHidden = Boolean(wine.hidden_from_site);
                  const discountInfo = getDiscountInfo(
                    wine.price,
                    wine.compare_at_price
                  );

                  return (
                    <Fragment key={wine.id}>
                      {newProducer && (
                        <h3 className="mt-5 rounded-xl bg-[#24110d] px-4 py-2 font-serif text-lg text-[#d8b56d]">
                          {wine.producer || "Producteur non précisé"}
                        </h3>
                      )}
                      {newAppellation && (
                        <h4 className="rounded-lg border border-[#e6dcc8] bg-[#fffaf3] px-4 py-2 text-sm font-medium text-neutral-700">
                          {wine.appellation || "Appellation non précisée"}
                        </h4>
                      )}
                    <div
                      className={`rounded-2xl border p-4 ${
                        isHidden
                          ? "border-orange-300 bg-orange-50"
                          : "border-[#eee2cf]"
                      }`}
                    >
                      <div className="flex gap-4">
                        {wine.image ? (
                          <img
                            src={wine.image}
                            alt={wine.name || "Vin"}
                            className="h-20 w-16 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="h-20 w-16 rounded-xl bg-[#f0e7d8]" />
                        )}

                        <div className="flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h3 className="font-serif text-lg text-black">
                              {wine.name || "Vin sans nom"}
                            </h3>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] ${
                                isHidden
                                  ? "bg-orange-200 text-orange-900"
                                  : "bg-green-100 text-green-800"
                              }`}
                            >
                              {isHidden ? "Masqué" : "Visible"}
                            </span>
                          </div>

                          <p className="mt-1 text-sm text-neutral-600">
                            {[wine.producer, wine.appellation, wine.vintage]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>

                          <p className="mt-1 text-sm text-neutral-600">
                            {[wine.bottle_size, wine.packaging]
                              .filter(Boolean)
                              .join(" · ")}
                            {wine.weight_kg ? ` · ${wine.weight_kg} kg` : ""}
                          </p>

                          {discountInfo ? (
                            <div className="mt-2 rounded-xl bg-[#fffaf3] p-3 text-sm">
                              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8a6a2f]">
                                🏷️ Offre exceptionnelle
                              </p>

                              <p className="mt-1 text-neutral-500 line-through">
                                {formatPrice(wine.compare_at_price)} HT
                              </p>

                              <p className="text-base font-semibold text-black">
                                {formatPrice(wine.price)} HT
                              </p>

                              <p className="mt-1 text-xs text-neutral-700">
                                Vous économisez{" "}
                                <strong>
                                  {formatPrice(discountInfo.saving)} HT
                                </strong>{" "}
                                (-{discountInfo.percent} %)
                              </p>
                            </div>
                          ) : (
                            <p className="mt-1 text-sm font-semibold text-black">
                              {formatPrice(wine.price)} HT
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap gap-2">
                            <Link
                              href={`/boutique/vin/${wine.slug || wine.id}`}
                              target="_blank"
                              className="rounded-full bg-black px-3 py-2 text-xs uppercase tracking-[0.14em] text-white hover:bg-[#8a6a2f]"
                            >
                              Voir fiche
                            </Link>

                            <Link
                              href={`/admin/catalogue/${wine.id}${catalogueSearchQuery}`}
                              className="rounded-full border border-[#8a6a2f] px-3 py-2 text-xs uppercase tracking-[0.14em] text-[#8a6a2f] hover:bg-[#fffaf3]"
                            >
                              Modifier
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleToggleVisibility(wine)}
                              disabled={updatingVisibilityId === wine.id}
                              className={`rounded-full border px-3 py-2 text-xs uppercase tracking-[0.14em] disabled:opacity-50 ${
                                isHidden
                                  ? "border-green-300 text-green-700 hover:bg-green-50"
                                  : "border-orange-300 text-orange-700 hover:bg-orange-50"
                              }`}
                            >
                              {updatingVisibilityId === wine.id
                                ? "Mise à jour..."
                                : isHidden
                                ? "Afficher sur le site"
                                : "Ne pas afficher"}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDuplicateWine(wine.id, wine.name)
                              }
                              disabled={duplicatingId === wine.id}
                              className="rounded-full border border-blue-300 px-3 py-2 text-xs uppercase tracking-[0.14em] text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                            >
                              {duplicatingId === wine.id
                                ? "Copie..."
                                : "Dupliquer"}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteWine(wine.id, wine.name)
                              }
                              disabled={deletingId === wine.id}
                              className="rounded-full border border-red-300 px-3 py-2 text-xs uppercase tracking-[0.14em] text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              {deletingId === wine.id
                                ? "Suppression..."
                                : "Supprimer"}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                    </Fragment>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}

export default function AdminCataloguePage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#f8f3ea] px-6 py-12 text-[#1f1a17]">Chargement du catalogue...</main>}>
      <AdminCatalogueContent />
    </Suspense>
  );
}