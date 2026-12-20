import { links, publicEs } from "@/lib/seoTww";
import type { Metadata } from "next";
import Link from "next/link";
import { blogPosts } from "./blogPosts";

const title = "Blog de vinos – Análisis y grandes añadas | The Wine Watchers";
const description =
  "Análisis de grandes vinos, Burdeos en primeur, bodegas de Borgoña, denominaciones de origen, añadas y consejos para los aficionados a los vinos difíciles de encontrar.";

export const metadata: Metadata = {
  title,
  description,
  alternates: links("/blog",true), robots:{index:publicEs,follow:publicEs},
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: "The Wine Watchers",
    url: "https://www.thewinewatchers.com/es/blog",
    title,
    description,
    images: [
      {
        url: "https://www.thewinewatchers.com/images/og/accueil.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Blog de grandes vinos – The Wine Watchers",
      },
    ],
  },
};

export default function BlogPage() {
  return (
    <main className="min-h-screen bg-white text-stone-800">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
        <nav
          aria-label="Ruta de navegación"
          className="flex flex-wrap items-center gap-2 text-sm text-stone-500"
        >
          <Link href="/es" className="hover:text-[#8a1f1f]">
            Inicio
          </Link>

          <span aria-hidden="true">/</span>
          <span aria-current="page">Blog</span>
        </nav>

        <header className="mt-6 border-b border-stone-200 pb-6">
          <p className="text-xs font-medium uppercase tracking-widest text-[#8a1f1f]">
            Revista
          </p>

          <h1 className="mt-3 font-serif text-3xl md:text-4xl">
            Blog de The Wine Watchers
          </h1>

          <p className="mt-3 max-w-3xl text-sm leading-7 text-stone-600">
            Análisis, vinos en primeur, grandes añadas, denominaciones de origen y consejos
            para conocer mejor el mundo de los grandes vinos.
          </p>
        </header>

        <section aria-label="Artículos del blog" className="py-6">
          <div className="grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
            {blogPosts.map((post) => (
              <article
                key={post.slug}
                className="flex flex-col rounded-lg border border-stone-200 bg-white p-5 transition-colors hover:border-[#8a1f1f]"
              >
                <p className="text-xs font-medium text-[#8a1f1f]">
                  {post.category}
                </p>

                <h2 className="mt-3 font-serif text-xl leading-snug text-stone-900">
                  <Link
                    href={`/es/blog/${post.slug}`}
                    className="transition-colors hover:text-[#8a1f1f]"
                  >
                    {post.title}
                  </Link>
                </h2>

                <p className="mt-3 flex-1 text-sm leading-7 text-stone-600">
                  {post.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
                  <p className="text-xs text-stone-500">
                    {post.date}
                  </p>

                  <Link
                    href={`/es/blog/${post.slug}`}
                    aria-label={`Leer el artículo sobre ${post.title}`}
                    className="text-sm font-medium text-[#8a1f1f] underline-offset-4 hover:underline"
                  >
                    Leer el artículo →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 pt-5 text-sm">
          <Link
            href="/es/boutique"
            className="font-medium text-[#8a1f1f] hover:underline"
          >
            Descubrir nuestros vinos →
          </Link>

          <Link
            href="/es/contact"
            className="text-stone-600 hover:text-[#8a1f1f]"
          >
            Contactar con nuestro equipo
          </Link>
        </div>
      </div>
    </main>
  );
}