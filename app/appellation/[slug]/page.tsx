import { chablisAppellationSlug } from "@/lib/editorial/chablisAppellation";
import { appellationRedirects, appellations, appellationEditorial, frEditorialDefaults } from "@/lib/editorial/appellationDefaults";
import { readAppellationEditorial } from "@/lib/editorial/editorialRead";
import { editorialTitle } from "@/lib/editorial/editorialFields";
import AppellationEditorialSections from "@/app/components/AppellationEditorialSections";
import Link from "next/link";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { compareCatalogueWines, groupWinesByProducerAndAppellation } from "@/lib/catalogueSort";

export const dynamic = "force-dynamic";
const SITE_URL = "https://www.thewinewatchers.com";




type AppellationWine = {
  id: string;
  slug?: string | null;
  name?: string | null;
  producer?: string | null;
  vintage?: string | number | null;
  price?: string | number | null;
  image?: string | null;
  appellation?: string | null;
  region?: string | null;
  category?: string | null;
  classification?: string | null;
  bottle_size?: string | null;
  packaging?: string | null;
  hidden_from_site?: boolean | null;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getComparableAppellationSlug(value?: string | null) {
  const chablis = chablisAppellationSlug(value);
  if (chablis) return chablis;
  const normalized = slugify(String(value || ""));
  if (["toscana-igt", "toscana-igp", "toscana-indicazione-geografica-tipica"].includes(normalized)) {
    return "toscana-igt";
  }
  return normalized
    .replace(/^aoc-/, "")
    .replace(/-st-vivant(?=-|$)/, "-saint-vivant")
    .replace(/-monopole$/, "")
    .replace(/-grand-cru$/, "")
    .replace(/-premier-cru$/, "")
    .replace(/-1er-cru$/, "")
    .replace(/-aoc$/, "")
    .replace(/-docg$/, "")
    .replace(/-doc$/, "")
    .replace(/-igt$/, "")
    .replace(/-doca$/, "")
    .replace(/-do$/, "")
    .replace(/-vt$/, "")
    .replace(/-ava$/, "")
    .replace(/-american-viticultural-area$/, "")
    .replace(/-vino-de-la-tierra$/, "")
    .replace(/-denominacion-de-origen-calificada$/, "")
    .replace(/-denominacion-de-origen$/, "")
    .replace(/-denominazione-di-origine-controllata-e-garantita$/, "")
    .replace(/-denominazione-di-origine-controllata$/, "")
    .replace(/-indicazione-geografica-tipica$/, "")
    .replace(/-appellation-d-origine-controlee$/, "");
}

const regionalAppellations: Record<string, string[]> = {
  "cote-de-nuits": [
    "gevrey-chambertin", "chambertin", "chambertin-clos-de-beze",
    "chapelle-chambertin", "charmes-chambertin", "mazis-chambertin",
    "mazoyeres-chambertin", "griotte-chambertin", "latricieres-chambertin",
    "ruchottes-chambertin", "morey-saint-denis", "clos-de-la-roche",
    "clos-saint-denis", "clos-des-lambrays", "clos-de-tart",
    "chambolle-musigny", "musigny", "bonnes-mares", "vougeot",
    "clos-de-vougeot", "flagey-echezeaux", "echezeaux", "grands-echezeaux",
    "vosne-romanee", "richebourg", "romanee-saint-vivant", "la-tache",
    "romanee-conti", "la-romanee", "la-grande-rue", "nuits-saint-georges",
  ],
  "cote-de-beaune": [
    "aloxe-corton", "pernand-vergelesses", "savigny-les-beaune", "beaune",
    "pommard", "volnay", "meursault", "puligny-montrachet",
    "chassagne-montrachet", "saint-aubin", "auxey-duresses", "monthelie",
    "saint-romain", "corton", "corton-charlemagne", "montrachet",
    "chevalier-montrachet", "batard-montrachet", "bienvenues-batard-montrachet",
    "criots-batard-montrachet", "ladoix", "chorey-les-beaune", "santenay",
    "maranges", "blagny",
  ],
  californie: ["californie", "napa-valley", "oakville", "rutherford", "yountville", "st-helena", "stags-leap-district", "sonoma", "sonoma-county", "sonoma-coast", "russian-river-valley"],
  "napa-valley": ["napa-valley", "oakville", "rutherford", "yountville", "st-helena", "stags-leap-district"],
  toscana: ["toscana", "toscane", "toscana-igt", "bolgheri", "bolgheri-superiore",
    "bolgheri-sassicaia", "brunello-di-montalcino", "rosso-di-montalcino",
    "montalcino", "chianti", "chianti-classico", "vino-nobile-di-montepulciano"],
};

function matchesAppellation(wine: AppellationWine, slug: string, target: string) {
  const wineAppellation = getComparableAppellationSlug(wine.appellation);
  if (wineAppellation === target) return true;
  const members = regionalAppellations[slug];
  if (!members) return false;
  const region = slugify(String(wine.region || ""));
  return members.includes(wineAppellation) || region === slug ||
    (slug === "toscana" && region === "toscane");
}

function getProducerHref(producer?: string | null) {
  const producerSlug = slugify(String(producer || ""));

  if (!producerSlug) {
    return "/boutique";
  }

  if (
    producerSlug === "domaine-armand-rousseau" ||
    producerSlug.endsWith("-armand-rousseau") ||
    producerSlug.includes("armand-rousseau")
  ) {
    return "/producteur/domaine-armand-rousseau";
  }

  if (
    producerSlug === "opus-one" ||
    producerSlug.startsWith("opus-one-") ||
    producerSlug.endsWith("-opus-one") ||
    producerSlug.includes("opus-one")
  ) {
    return "/producteur/opus-one";
  }

  return `/producteur/${producerSlug}`;
}

function getWineHref(wine: AppellationWine) {
  return `/boutique/vin/${wine.slug || wine.id}`;
}

function getAbsoluteWineUrl(wine: AppellationWine) {
  return `${SITE_URL}${getWineHref(wine)}`;
}

function formatPrice(price?: string | number | null) {
  if (!price) return "Prix sur demande";

  const value =
    typeof price === "number"
      ? price
      : Number(
          price
            .toString()
            .replace(/[€\s]/g, "")
            .replace(/\./g, "")
            .replace(",", ".")
        );

  if (Number.isNaN(value) || value <= 0) return "Prix sur demande";

  return (
    value.toLocaleString("fr-FR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " € HT"
  );
}



export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const redirectSlug = appellationRedirects[slug];

  if (redirectSlug) {
    const targetAppellation = appellations[redirectSlug];

    return {
      title: `${targetAppellation.title} | The Wine Watchers`,
      description: targetAppellation.description,
      alternates: {
        canonical: `${SITE_URL}/appellation/${redirectSlug}`,
      },
      openGraph: {
        type: "website",
        locale: "fr_FR",
        siteName: "The Wine Watchers",
        url: `${SITE_URL}/appellation/${redirectSlug}`,
        title: `${targetAppellation.title} | The Wine Watchers`,
        description: targetAppellation.description,
        images: [{
          url: `${SITE_URL}/images/og/accueil.jpg`,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: "The Wine Watchers – Sélection de grands vins",
        }],
      },
      robots: {
        index: true,
        follow: true,
      },
    };
  }

  const appellation = appellations[slug];

  if (!appellation) {
    return {
      title: "Appellation introuvable | The Wine Watchers",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const editorial = await readAppellationEditorial(slug, "fr");
  return {
    title: editorialTitle(editorial.seoTitle || appellation.title),
    description: editorial.seoDescription || appellation.description,
    alternates: {
      canonical: `${SITE_URL}/appellation/${slug}`,
    },
    openGraph: {
      type: "website",
      locale: "fr_FR",
      siteName: "The Wine Watchers",
      url: `${SITE_URL}/appellation/${slug}`,
      title: editorialTitle(editorial.seoTitle || appellation.title),
      description: editorial.seoDescription || appellation.description,
      images: [{
        url: `${SITE_URL}/images/og/accueil.jpg`,
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "The Wine Watchers – Sélection de grands vins",
      }],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function AppellationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const redirectSlug = appellationRedirects[slug];

  if (redirectSlug) {
    permanentRedirect(`/appellation/${redirectSlug}`);
  }

  const appellation = appellations[slug];

  if (!appellation) {
    notFound();
  }

  const editorial = await readAppellationEditorial(slug, "fr");
  const baseEditorial = frEditorialDefaults(slug);
  const sectionsContent = { ...baseEditorial, ...editorial, opinion: slug === "corton" && !editorial.opinion ? appellationEditorial[slug]?.opinion : (editorial.opinion || baseEditorial.opinion) };
  const target = getComparableAppellationSlug(appellation.name);
  const wineMap = new Map<string, AppellationWine>();
  let error: { message: string } | null = null;
  const pageSize = 500;

  for (let offset = 0; ; offset += pageSize) {
    const result = await supabase
      .from("wines")
      .select(
        "id, slug, name, producer, vintage, price, image, appellation, region, category, classification, bottle_size, packaging, hidden_from_site"
      )
      .or("hidden_from_site.eq.false,hidden_from_site.is.null")
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (result.error) {
      error = result.error;
      wineMap.clear();
      break;
    }

    const rows = (result.data || []) as AppellationWine[];
    for (const wine of rows) {
      if (matchesAppellation(wine, slug, target)) {
        wineMap.set(wine.id, wine);
      }
    }

    if (rows.length < pageSize) break;
  }

  const visibleWines = Array.from(wineMap.values()).sort(compareCatalogueWines);

  const producers = Array.from(
    new Set(visibleWines.map((wine) => wine.producer).filter(Boolean))
  ) as string[];

  const producerGroups = groupWinesByProducerAndAppellation(visibleWines);

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Vins de ${appellation.name}`,
    description: editorial.seoDescription || appellation.description,
    url: `${SITE_URL}/appellation/${slug}`,
    numberOfItems: visibleWines.length,
    itemListElement: producerGroups.flatMap((group) => group.wineGroups.flatMap((appellation) => appellation.wines)).map((wine, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: getAbsoluteWineUrl(wine),
      name: wine.name || `${appellation.name} ${wine.vintage || ""}`.trim(),
    })),
  };

  return (
    <main className="min-h-screen bg-[#f8f5f0] px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemListJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <section className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-gray-600">
          <Link href="/" className="transition hover:text-[#8B1E2D]">
            Accueil
          </Link>
          <span>/</span>
          <Link href="/boutique" className="transition hover:text-[#8B1E2D]">
            Boutique
          </Link>
          {slug !== "vin-de-france" && (
            <>
              <span>/</span>
              <Link
                href={appellation.boutiqueHref}
                className="transition hover:text-[#8B1E2D]"
              >
                {appellation.boutiqueHref.includes("bourgogne")
                  ? "Bourgogne"
                  : appellation.boutiqueHref.includes("italie")
                    ? "Italie"
                    : appellation.boutiqueHref.includes("espagne")
                      ? "Espagne"
                      : appellation.boutiqueHref.includes("usa")
                        ? "États-Unis"
                        : appellation.boutiqueHref.includes("rhone")
                          ? "Vallée du Rhône"
                          : appellation.boutiqueHref.includes("champagne")
                            ? "Champagne"
                            : "Bordeaux"}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="font-medium text-[#3b1f1f]">{appellation.name}</span>
        </div>

        <div className="mb-10 rounded-[2rem] bg-white p-8 shadow-sm">
          <div className="mb-8 flex flex-wrap gap-3">
            <Link
              href={appellation.boutiqueHref}
              className="inline-flex rounded-full border border-[#8B1E2D] px-5 py-2 text-sm font-semibold text-[#8B1E2D] transition hover:bg-[#8B1E2D] hover:text-white"
            >
              ← {appellation.boutiqueLabel}
            </Link>
          </div>

          <p className="mb-2 text-sm uppercase tracking-[0.25em] text-gray-500">
            {slug === "vin-de-france" ? "Dénomination nationale" : "Appellation"}
          </p>

          <h1 className="mb-3 font-serif text-4xl text-[#3b1f1f] md:text-6xl">
            {editorial.h1 || appellation.name}
          </h1>

          <p className="mb-6 text-lg font-medium text-gray-700">
            {visibleWines.length} vin(s) disponible(s)
          </p>

          <p className="max-w-4xl text-lg leading-relaxed text-gray-700">
            {editorial.intro || appellation.intro}
          </p>

          <AppellationEditorialSections locale="fr" content={sectionsContent} />

          {appellationEditorial[slug] && (
            <section className="mt-8 space-y-6">
              <h2 className="font-serif text-2xl text-[#3b1f1f]">Explorer les terroirs associés</h2>
              <div className="flex flex-wrap gap-3">
                {appellationEditorial[slug].links.map((link) => (
                  <Link key={link.href} href={link.href} className="rounded-full border border-[#d8b56d]/50 bg-white px-5 py-2 text-sm text-[#6d5b50] hover:underline">{link.label}</Link>
                ))}
              </div>
              <p className="text-sm text-[#6d5b50]">{appellationEditorial[slug].sourceLabel ? "Source documentaire : " : "Annuaire des producteurs : "}<a className="underline" href={appellationEditorial[slug].source}>{appellationEditorial[slug].sourceLabel || "Vins de Bourgogne (BIVB)"}</a>.</p>
            </section>
          )}

          {slug === "corton" && !editorial.opinion && (
            <section className="mt-8 rounded-[1.75rem] border border-[#d8b56d]/45 bg-[#fffaf3] p-6 shadow-sm md:p-8">
              <p className="text-sm uppercase tracking-[0.28em] text-[#8a6a2f]">
                ✦ L’avis The Wine Watchers
              </p>

              <p className="mt-5 max-w-5xl text-base leading-8 text-[#6d5b50] md:text-lg md:leading-9">
                Chez The Wine Watchers, nous considérons Corton comme l’une des
                expressions les plus singulières et les plus nobles de la
                Bourgogne. Seul Grand Cru rouge majeur de la Côte de Beaune, il
                donne naissance à des vins profonds, structurés et capables
                d’évoluer avec majesté au fil des décennies. Leur puissance
                naturelle n’exclut jamais la précision : les meilleurs Corton
                associent une matière ample, une trame minérale affirmée et une
                fraîcheur qui soutient admirablement leur potentiel de garde.
                Les domaines de référence, parmi lesquels le Domaine de la
                Romanée-Conti et le Domaine Faiveley, révèlent ici toute la
                complexité du Pinot Noir sur la colline de Corton. Nous
                apprécions particulièrement cette appellation pour son
                caractère, sa profondeur et sa capacité à offrir une lecture
                différente des grands rouges bourguignons. Pour les amateurs
                comme pour les collectionneurs, Corton représente une valeur
                essentielle, parfois encore sous-estimée face aux crus les plus
                médiatisés de la Côte de Nuits, mais pleinement digne de leur
                prestige.
              </p>
            </section>
          )}

          {error && (
            <p className="mt-4 text-red-600">
              Erreur Supabase : {error.message}
            </p>
          )}
        </div>

        {producers.length > 0 && (
          <div
            id="producteurs"
            className="mb-10 scroll-mt-24 rounded-[2rem] border border-[#e1d1bd] bg-white p-8 shadow-sm"
          >
            <p className="text-sm uppercase tracking-[0.28em] text-[#8a6a2f]">
              Producteurs liés
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              {producers.map((producer) => (
                <Link
                  key={producer}
                  href={getProducerHref(producer)}
                  className="rounded-full border border-[#d8b56d]/50 bg-[#fffaf3] px-5 py-2 text-sm text-[#6d5b50] transition hover:border-[#8a1f1f] hover:text-[#8a1f1f]"
                >
                  {producer}
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mb-8">
          <p className="text-sm uppercase tracking-[0.28em] text-[#8a6a2f]">
            Sélection disponible
          </p>

          <h2 className="mt-3 font-serif text-4xl text-[#24110d]">
            Vins de {appellation.name}
          </h2>

          <p className="mt-4 max-w-3xl text-sm leading-7 text-[#6d5b50]">
            {appellationEditorial[slug] && visibleWines.length === 0
              ? "Notre catalogue évolue régulièrement. En attendant de nouvelles références, explorez les terroirs associés présentés ci-dessus."
              : "Découvrez les vins actuellement disponibles dans cette appellation. Comparez les domaines, les millésimes et les caractéristiques de chaque cuvée avant de consulter sa fiche détaillée."}
          </p>
        </div>

        {(slug === "oakville" || slug === "oakville-ava") && (
          <div className="mb-8 rounded-2xl border border-[#dfcfb8] bg-white p-6 text-[#6d5b50]">
            <p className="leading-7">
              Opus One est un domaine implanté à Oakville. Retrouvez ses vins
              commercialisés sous l’appellation Napa Valley dans notre sélection dédiée.
            </p>
            <div className="mt-4 flex flex-wrap gap-4">
              <Link href="/producteur/opus-one" className="underline">Découvrir Opus One</Link>
              <Link href="/appellation/napa-valley" className="underline">Voir les vins de Napa Valley</Link>
            </div>
          </div>
        )}

        {visibleWines.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-gray-600 shadow-sm">
            Aucun vin disponible actuellement pour cette appellation.
          </div>
        ) : (
          <div className="space-y-9">
            {producerGroups.map((producerGroup) => (
              <section key={producerGroup.title} className="space-y-5">
                <div className="rounded-xl border border-[#d8b56d]/40 bg-[#24110d] px-5 py-2.5 shadow-sm">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-white/50">
                      Producteur
                    </p>

                    <h3 className="font-serif text-2xl text-[#d8b56d]">
                      {producerGroup.title}
                    </h3>
                  </div>
                </div>

                <div className="space-y-6">
                  {producerGroup.wineGroups.map((wineGroup) => (
                    <section
                      key={`${producerGroup.title}-${wineGroup.title}`}
                    >
                      <div className="mb-4 rounded-xl border border-[#d8c6ae] bg-[#fffaf3] px-5 py-2.5 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#8a6a2f]">
                              Appellation
                            </p>

                            <h4 className="font-serif text-xl leading-tight text-[#24110d]">
                              {wineGroup.title}
                            </h4>
                          </div>

                          <p className="text-xs text-[#7d6b5e]">
                            {wineGroup.wines.length} référence
                            {wineGroup.wines.length > 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {wineGroup.wines.map((wine) => (
                          <article
                            key={wine.id}
                            className="group overflow-hidden rounded-[1.7rem] border border-[#dfcfb8] bg-[#fffaf3] shadow-sm transition hover:-translate-y-1 hover:border-[#d8b56d] hover:shadow-xl"
                          >
                            <Link href={getWineHref(wine)} className="block">
                              <div className="flex h-[245px] items-center justify-center bg-[#efe3d2] p-6">
                                {wine.image ? (
                                  wine.image.startsWith("/") && !wine.image.startsWith("//") ? (
                                  <div className="relative h-full w-full transition group-hover:scale-105">
                                    <Image
                                      src={wine.image}
                                      alt={`Bouteille de ${
                                        wine.name || "vin"
                                      } - ${appellation.name}`}
                                      fill
                                      sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                                      className="object-contain"
                                      loading="lazy"
                                    />
                                  </div>
                                  ) : (
                                  <img
                                    src={wine.image}
                                    alt={`Bouteille de ${
                                      wine.name || "vin"
                                    } - ${appellation.name}`}
                                    loading="lazy"
                                    className="max-h-[205px] w-auto object-contain transition group-hover:scale-105"
                                  />
                                  )
                                ) : (
                                  <span className="text-sm text-[#8a6a2f]">
                                    Image non disponible
                                  </span>
                                )}
                              </div>
                            </Link>

                            <div className="p-5">
                              {wine.producer && (
                                <Link
                                  href={getProducerHref(wine.producer)}
                                  className="mb-3 block rounded-full bg-[#24110d]/90 px-3 py-1.5 text-center text-[10px] uppercase tracking-[0.16em] text-[#d8b56d] transition hover:bg-[#8a1f1f]"
                                >
                                  {wine.producer}
                                </Link>
                              )}

                              <Link href={getWineHref(wine)} className="block">
                                <h3 className="min-h-[64px] font-serif text-sm leading-tight text-[#24110d] group-hover:text-[#8a1f1f]">
                                  {wine.name}
                                </h3>
                              </Link>

                              <div className="mb-3 mt-3 flex flex-wrap items-center gap-2">
                                {wine.classification && (
                                  <span className="rounded-full border border-[#dfcfb8] bg-white px-3 py-1 text-[11px] text-[#6d5b50]">
                                    {wine.classification}
                                  </span>
                                )}

                                {(wine.appellation || wine.region) && (
                                  <span className="rounded-full border border-[#dfcfb8] bg-white px-3 py-1 text-[11px] text-[#6d5b50]">
                                    {wine.appellation || wine.region}
                                  </span>
                                )}

                                {wine.bottle_size && (
                                  <span className="rounded-full border border-[#dfcfb8] bg-white px-3 py-1 text-[11px] text-[#6d5b50]">
                                    {wine.bottle_size}
                                  </span>
                                )}

                                {wine.packaging && (
                                  <span className="rounded-full border border-[#dfcfb8] bg-white px-3 py-1 text-[11px] text-[#6d5b50]">
                                    {wine.packaging}
                                  </span>
                                )}
                              </div>

                              <p className="mt-4 font-serif text-2xl text-[#8a1f1f]">
                                {formatPrice(wine.price)}
                              </p>

                              <Link
                                href={getWineHref(wine)}
                                className="mt-5 inline-flex w-full justify-center rounded-full bg-[#8a1f1f] px-5 py-3 text-center text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#641313]"
                              >
                                Voir le vin
                              </Link>
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}