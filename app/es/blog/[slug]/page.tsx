import { links, publicEs } from "@/lib/seoTww";
import Vinos from "../Vinos";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { blogPosts } from "../blogPosts";

export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{
    slug: string;
  }>;
};

const articleLinks: Record<
  string,
  {
    internal: { label: string; href: string }[];
    external: { label: string; href: string }[];
  }
> = {
  "vendanges-2026-bordeaux": {
    internal: [
      {
        label: "Ver los vinos de Burdeos",
        href: "/es/boutique?seccion=bordeaux",
      },
      {
        label: "Explorar la denominación Pauillac",
        href: "/es/appellation/pauillac",
      },
      {
        label: "Explorar la denominación Margaux",
        href: "/es/appellation/margaux",
      },
      {
        label: "Explorar la denominación Saint-Julien",
        href: "/es/appellation/saint-julien",
      },
      {
        label: "Explorar la denominación Saint-Estèphe",
        href: "/es/appellation/saint-estephe",
      },
      {
        label: "Explorar la denominación Pomerol",
        href: "/es/appellation/pomerol",
      },
      {
        label: "Explorar la denominación Saint-Émilion",
        href: "/es/appellation/saint-emilion",
      },
      {
        label: "Explorar la denominación Pessac-Léognan",
        href: "/es/appellation/pessac-leognan",
      },
      {
        label: "Leer nuestro análisis de Burdeos en primeur 2025",
        href: "/es/blog/primeurs-bordeaux-2025",
      },
    ],
    external: [
      {
        label: "Sitio oficial de los vinos de Burdeos",
        href: "https://www.bordeaux.com/",
      },
      {
        label: "Institut des Sciences de la Vigne et du Vin",
        href: "https://www.isvv.u-bordeaux.fr/",
      },
    ],
  },

  "primeurs-bordeaux-2025": {
    internal: [
      {
        label: "Descubrir la selección en primeur 2025",
        href: "/es/boutique?seccion=primeurs",
      },
      {
        label: "Ver los vinos de Burdeos",
        href: "/es/boutique?seccion=bordeaux",
      },
      {
        label: "Explorar la denominación Pauillac",
        href: "/es/appellation/pauillac",
      },
      {
        label: "Explorar la denominación Margaux",
        href: "/es/appellation/margaux",
      },
      {
        label: "Explorar la denominación Saint-Julien",
        href: "/es/appellation/saint-julien",
      },
      {
        label: "Explorar la denominación Saint-Estèphe",
        href: "/es/appellation/saint-estephe",
      },
      {
        label: "Explorar la denominación Pomerol",
        href: "/es/appellation/pomerol",
      },
      {
        label: "Explorar la denominación Saint-Émilion",
        href: "/es/appellation/saint-emilion",
      },
      {
        label: "Explorar la denominación Pessac-Léognan",
        href: "/es/appellation/pessac-leognan",
      },
    ],
    external: [
      {
        label: "Sitio oficial de los vinos de Burdeos",
        href: "https://www.bordeaux.com/",
      },
      {
        label: "El comercio del vino y la venta en primeur en Burdeos",
        href: "https://www.bordeaux.com/fr/metiers/negoce/",
      },
    ],
  },

  "comment-constituer-une-cave-de-grands-vins": {
    internal: [
      {
        label: "Visitar la tienda de The Wine Watchers",
        href: "/es/boutique",
      },
      {
        label: "Ver los vinos de Burdeos",
        href: "/es/boutique?seccion=bordeaux",
      },
      {
        label: "Ver los vinos de Borgoña",
        href: "/es/boutique?seccion=bourgogne",
      },
      {
        label: "Ver los vinos del Ródano",
        href: "/es/boutique?seccion=rhone",
      },
      {
        label: "Ver los vinos de Italia",
        href: "/es/boutique?seccion=italie",
      },
      {
        label: "Ver los vinos de España",
        href: "/es/boutique?seccion=espagne",
      },
      {
        label: "Ver los vinos de Estados Unidos",
        href: "/es/boutique?seccion=usa",
      },
      {
        label: "Ver los champanes",
        href: "/es/boutique?seccion=champagne",
      },
    ],
    external: [
      {
        label: "Sitio oficial de los vinos de Burdeos",
        href: "https://www.bordeaux.com/",
      },
    ],
  },

  "grands-millesimes-pauillac": {
    internal: [
      {
        label: "Explorar la denominación Pauillac",
        href: "/es/appellation/pauillac",
      },
      {
        label: "Ver los vinos de Burdeos",
        href: "/es/boutique?seccion=bordeaux",
      },
      {
        label: "Descubrir Château Lafite Rothschild",
        href: "/es/producteur/chateau-lafite-rothschild",
      },
      {
        label: "Descubrir Château Mouton Rothschild",
        href: "/es/producteur/chateau-mouton-rothschild",
      },
      {
        label: "Descubrir Château Latour",
        href: "/es/producteur/chateau-latour",
      },
      {
        label: "Descubrir Château Lynch-Bages",
        href: "/es/producteur/chateau-lynch-bages",
      },
      {
        label: "Descubrir Château Pichon Baron",
        href: "/es/producteur/chateau-pichon-baron",
      },
      {
        label: "Leer el artículo sobre Château Lafite Rothschild",
        href: "/es/blog/chateau-lafite-rothschild-histoire-et-terroir",
      },
    ],
    external: [
      {
        label: "Ficha oficial de la denominación Pauillac en el INAO",
        href: "https://www.inao.gouv.fr/produit/pauillac-24316",
      },
      {
        label: "Conseil des Grands Crus Classés en 1855",
        href: "https://gcc-1855.fr/",
      },
    ],
  },

  "chateau-lafite-rothschild-histoire-et-terroir": {
    internal: [
      {
        label: "Descubrir Château Lafite Rothschild",
        href: "/es/producteur/chateau-lafite-rothschild",
      },
      {
        label: "Explorar la denominación Pauillac",
        href: "/es/appellation/pauillac",
      },
      {
        label: "Ver los vinos de Burdeos",
        href: "/es/boutique?seccion=bordeaux",
      },
      {
        label: "Leer el artículo sobre las grandes añadas de Pauillac",
        href: "/es/blog/grands-millesimes-pauillac",
      },
    ],
    external: [
      {
        label: "Sitio oficial de Château Lafite Rothschild",
        href: "https://www.lafite.com/domaines/chateau-lafite-rothschild/",
      },
      {
        label: "Conseil des Grands Crus Classés en 1855",
        href: "https://gcc-1855.fr/",
      },
    ],
  },

  "romanee-conti-un-domaine-legendaire": {
    internal: [
      {
        label: "Descubrir el Domaine de la Romanée-Conti",
        href: "/es/producteur/domaine-de-la-romanee-conti",
      },
      {
        label: "Ver los vinos de Borgoña",
        href: "/es/boutique?seccion=bourgogne",
      },
      {
        label: "Explorar Vosne-Romanée",
        href: "/es/appellation/vosne-romanee",
      },
      {
        label: "Explorar La Tâche",
        href: "/es/appellation/la-tache",
      },
      {
        label: "Explorar Richebourg",
        href: "/es/appellation/richebourg",
      },
      {
        label: "Explorar Romanée-Saint-Vivant",
        href: "/es/appellation/romanee-saint-vivant",
      },
      {
        label: "Explorar Échezeaux",
        href: "/es/appellation/echezeaux",
      },
      {
        label: "Explorar Grands-Échezeaux",
        href: "/es/appellation/grands-echezeaux",
      },
    ],
    external: [
      {
        label: "Sitio oficial del Domaine de la Romanée-Conti",
        href: "https://www.romanee-conti.fr/",
      },
    ],
  },
};

export async function generateStaticParams() {
  return blogPosts.map((post) => ({
    slug: post.slug,
  }));
}

const SITE_URL = "https://www.thewinewatchers.com";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = blogPosts.find((article) => article.slug === slug);

  if (!post) return {};

  const url = `${SITE_URL}/es/blog/${post.slug}`;
  const title = `${post.title} | The Wine Watchers`;

  return {
    title,
    description: post.description,
    alternates: links("/blog/"+post.slug,true), robots:{index:publicEs,follow:publicEs},
    openGraph: {
      type: "article",
      locale: "es_ES",
      siteName: "The Wine Watchers",
      url,
      title,
      description: post.description,
      publishedTime: post.datePublished,
      images: [
        {
          url: `${SITE_URL}${post.image}`,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: post.title,
        },
      ],
    },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;
  const post = blogPosts.find((article) => article.slug === slug);

  if (!post) {
    notFound();
  }

  const contentBlocks = post.content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.startsWith("## ")) {
        return {
          type: "heading" as const,
          text: line.replace(/^##\s+/, ""),
        };
      }

      return {
        type: "paragraph" as const,
        text: line,
      };
    });

  const links = articleLinks[post.slug];
  const url = `${SITE_URL}/es/blog/${post.slug}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: post.title,
    description: post.description,
    datePublished: post.datePublished,
    image: [`${SITE_URL}${post.image}`],
    articleSection: post.category,
    inLanguage: "es-ES",
    author: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "The Wine Watchers",
      url: `${SITE_URL}/a-propos`,
    },
    publisher: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "The Wine Watchers",
      url: SITE_URL,
    },
  };

  return (
    <main className="min-h-screen bg-white text-stone-800">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
        <nav
          aria-label="Ruta de navegación"
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-6 text-stone-500"
        >
          <Link href="/es" className="hover:text-[#8a1f1f]">
            Inicio
          </Link>

          <span aria-hidden="true">/</span>

          <Link href="/es/blog" className="hover:text-[#8a1f1f]">
            Blog
          </Link>

          <span aria-hidden="true">/</span>
          <span aria-current="page">{post.title}</span>
        </nav>

        <article className="mx-auto mt-6 max-w-4xl">
          <header className="border-b border-stone-200 pb-6">
            <p className="text-xs font-medium text-[#8a1f1f]">
              {post.category}
            </p>

            <h1 className="mt-3 font-serif text-3xl leading-tight md:text-4xl">
              {post.title}
            </h1>

            <p className="mt-4 text-base leading-7 text-stone-600">
              {post.description}
            </p>

            <p className="mt-4 text-xs text-stone-500">
              Por{" "}
              <Link href="/es/a-propos" className="font-medium text-[#8a1f1f] hover:underline">
                The Wine Watchers
              </Link>
              {" · "}{post.date}
            </p>
          </header>

          <div className="py-6 text-base leading-8 text-stone-700">
            {contentBlocks.map((block, index) =>
              block.type === "heading" ? (
                <h2
                  key={index}
                  className="mb-4 mt-8 font-serif text-2xl leading-snug text-stone-900 first:mt-0"
                >
                  {block.text}
                </h2>
              ) : (
                <p key={index} className="mb-5 last:mb-0">
                  {block.text}
                </p>
              )
            )}
          </div>

          <Vinos slug={post.slug} />
          {links && (
            <section
              aria-labelledby="further-reading-title"
              className="border-t border-stone-200 py-6"
            >
              <h2
                id="further-reading-title"
                className="font-serif text-2xl text-stone-900"
              >
                Para saber más
              </h2>

              <div className="mt-5 grid items-start gap-6 md:grid-cols-2">
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-stone-800">
                    En The Wine Watchers
                  </h3>

                  <ul className="space-y-2 text-sm leading-6">
                    {links.internal.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="text-[#8a1f1f] underline-offset-4 hover:underline"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="mb-3 text-sm font-semibold text-stone-800">
                    Fuentes de consulta
                  </h3>

                  <ul className="space-y-2 text-sm leading-6">
                    {links.external.map((link) => (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#8a1f1f] underline-offset-4 hover:underline"
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}

          <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 pt-5 text-sm">
            <Link
              href="/es/blog"
              className="font-medium text-[#8a1f1f] hover:underline"
            >
              ← Volver al blog
            </Link>

            <Link
              href="/es/boutique"
              className="text-[#8a1f1f] hover:underline"
            >
              Descubrir nuestros vinos →
            </Link>
          </footer>
        </article>
      </div>
    </main>
  );
}