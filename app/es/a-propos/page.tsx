import { links, publicEs } from "@/lib/seoTww";
import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = "https://www.thewinewatchers.com";

export const metadata: Metadata = {
  title: "Acerca de The Wine Watchers SL",
  description:
    "Descubre The Wine Watchers SL, empresa española con sede en Roses especializada en grandes vinos, etiquetas poco comunes y añadas excepcionales.",
  alternates: links("/a-propos",true), robots:{index:publicEs,follow:publicEs},
  openGraph: {
    type: "website",
    url: `${SITE_URL}/es/a-propos`,
    title: "Acerca de The Wine Watchers SL",
    description:
      "The Wine Watchers SL es una empresa española con sede en Roses especializada en la selección de grandes vinos y vinos difíciles de encontrar.",
    siteName: "The Wine Watchers",
    locale: "es_ES",
  },
};

const aboutPageStructuredData = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  "@id": `${SITE_URL}/es/a-propos#aboutpage`,
  url: `${SITE_URL}/es/a-propos`,
  name: "Acerca de The Wine Watchers SL",
  description:
    "Presentación oficial de The Wine Watchers SL, empresa española con sede en Roses dedicada a la selección de grandes vinos.",
  inLanguage: "es-ES",
  isPartOf: {
    "@id": `${SITE_URL}/#website`,
  },
  about: {
    "@id": `${SITE_URL}/#organization`,
  },
  mainEntity: {
    "@id": `${SITE_URL}/#organization`,
  },
  publisher: {
    "@id": `${SITE_URL}/#organization`,
  },
};

const sectionClass = "border-b border-stone-200 py-6";
const headingClass = "mb-4 font-serif text-2xl text-stone-900";
const paragraphClass = "mb-4 text-sm leading-7 text-stone-600";
const linkClass = "text-[#8a1f1f] underline underline-offset-4";

export default function APropos() {
  return (
    <main className="min-h-screen bg-white text-stone-800">
      <script
        id="structured-data-about-page"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(aboutPageStructuredData).replace(
            /</g,
            "\\u003c"
          ),
        }}
      />

      <article className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
        <nav
          aria-label="Ruta de navegación"
          className="flex flex-wrap items-center gap-2 text-sm text-stone-500"
        >
          <Link href="/es" className="hover:text-[#8a1f1f]">
            Inicio
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Quiénes somos</span>
        </nav>

        <header className="mt-6 border-b border-stone-200 pb-6">
          <p className="text-xs font-medium uppercase tracking-widest text-[#8a1f1f]">
            The Wine Watchers SL
          </p>

          <h1 className="mt-3 font-serif text-3xl md:text-4xl">
            Acerca de The Wine Watchers
          </h1>

          <p className="mt-4 max-w-3xl text-base leading-7 text-stone-600">
            La pasión por los grandes vinos al servicio de los aficionados, coleccionistas y profesionales más exigentes.

          </p>
        </header>

        <div className="max-w-4xl">
          <section className={sectionClass}>
            <h2 className={headingClass}>
              Una empresa española dedicada a los grandes vinos
            </h2>

            <p className={paragraphClass}>
              The Wine Watchers SL es una empresa española con sede en Roses, en la Costa Brava, provincia de Girona. Desde nuestros inicios, nos guía un propósito sencillo. Queremos ofrecer a aficionados, coleccionistas y profesionales una selección rigurosa de los mejores vinos del mundo, cuidando la autenticidad, la calidad y la capacidad de guarda de cada botella.





            </p>

            <p className={paragraphClass}>
              Un vino excepcional es mucho más que un producto de consumo. Expresa un terruño, un clima, un saber hacer transmitido de generación en generación y una historia que se escribe añada tras añada. Esta convicción guía cada una de nuestras elecciones.




            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>
              Una selección en torno a los grandes terruños
            </h2>

            <p className={paragraphClass}>
              Nuestro catálogo se centra en las bodegas y denominaciones de origen de referencia internacional.

            </p>

            <p className={paragraphClass}>
              <Link href="/es/boutique?seccion=bordeaux" className={linkClass}>
                Burdeos
              </Link>{" "}
              ocupa un lugar destacado con sus Premiers Grands Crus Classés, las grandes propiedades de la orilla derecha y los nombres más prestigiosos de Pomerol, Saint-Émilion, Pauillac, Margaux, Saint-Julien, Saint-Estèphe y Pessac-Léognan.



            </p>

            <p className={paragraphClass}>
              <Link href="/es/boutique?seccion=bourgogne" className={linkClass}>
                Borgoña
              </Link>{" "}
              es otro de los pilares de nuestra selección. Los grandes climats de la Côte de Nuits, la Côte de Beaune y Chablis comparten protagonismo con prestigiosas bodegas cuyas cuvées se cuentan entre las más codiciadas del mundo.



            </p>

            <p className={paragraphClass}>
              Nuestra selección se extiende también al{" "}
              <Link href="/es/boutique?seccion=rhone" className={linkClass}>
                valle del Ródano
              </Link>
              , a{" "}
              <Link href="/es/boutique?seccion=italie" className={linkClass}>
                Italia
              </Link>
              , a{" "}
              <Link href="/es/boutique?seccion=espagne" className={linkClass}>
                España
              </Link>{" "}
              y a algunas grandes bodegas internacionales cuya fama traspasa fronteras.

            </p>

            <p className={paragraphClass}>
              A todos los vinos les exigimos que reflejen fielmente su terruño y ofrezcan un verdadero potencial de guarda o un especial interés en la cata.


            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>
              Experiencia en grandes crus
            </h2>

            <p className={paragraphClass}>
              Prestamos especial atención a las bodegas que han mantenido una calidad reconocida durante décadas.


            </p>

            <p className={paragraphClass}>
              Además de valorar la reputación de cada bodega, analizamos cada añada para elegir vinos de verdadero interés tanto para el aficionado como para el coleccionista. Así reunimos en una selección coherente grandes clásicos y cuvées menos conocidas.




            </p>

            <p className={paragraphClass}>
              Preferimos reservar un lugar en nuestro catálogo a los vinos que realmente lo merecen, sin buscar acumular referencias.


            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Vinos en primeur y grandes añadas</h2>

            <p className={paragraphClass}>
              Las campañas de venta en primeur de Burdeos son una cita ineludible para muchos aficionados. En cada campaña, The Wine Watchers ofrece una selección de vinos en suscripción que permite adquirir algunos de los grandes crus en el momento de su salida al mercado.




            </p>

            <p className={paragraphClass}>
              Nuestro catálogo también reúne añadas recientes, vinos listos para disfrutar y botellas más antiguas para quienes desean enriquecer su bodega o completar una colección.



            </p>

            <p className={paragraphClass}>
              Descubre nuestra selección de{" "}
              <Link href="/es/boutique?seccion=primeurs" className={linkClass}>
                Burdeos en primeur 2025
              </Link>
              .
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>
              Autenticidad, procedencia y trazabilidad
            </h2>

            <p className={paragraphClass}>
              La confianza es uno de los pilares de nuestra actividad.
            </p>

            <p className={paragraphClass}>
              Cuidamos especialmente la procedencia de los vinos, su estado de conservación y la calidad de la información de cada ficha. Presentamos cada vino en detalle para que puedas conocer mejor su historia, su terruño y su estilo.




            </p>

            <p className={paragraphClass}>
              Queremos que cada cliente pueda comprar con plena confianza, con información clara, transparente y fiable.


            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>
              Clientes europeos e internacionales
            </h2>

            <p className={paragraphClass}>
              Desde España, The Wine Watchers SL atiende a particulares, coleccionistas, restauradores y profesionales del vino de toda Europa.


            </p>

            <p className={paragraphClass}>
              Nuestra organización y nuestra logística especializada nos permiten ofrecer soluciones de envío adaptadas a las exigencias del transporte de grandes vinos, respetando las condiciones necesarias para su buena conservación.



            </p>

            <p className={paragraphClass}>
              Consulta los destinos disponibles y las condiciones de envío en nuestra página de{" "}

              <Link href="/es/livraison" className={linkClass}>
                Envíos y devoluciones
              </Link>
              .
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>
              Una experiencia basada en el conocimiento
            </h2>

            <p className={paragraphClass}>
              Además de vender vinos, The Wine Watchers desarrolla una biblioteca de contenidos dedicados a las bodegas, las denominaciones de origen, los grandes terruños y las añadas.


            </p>

            <p className={paragraphClass}>
              Con cada ficha de productor, presentación de una denominación y artículo publicado queremos aportar información útil a los aficionados y compradores que desean ampliar sus conocimientos.



            </p>

            <p className={paragraphClass}>
              Creemos que un gran vino merece presentarse con el mismo cuidado con el que se ha elaborado.

            </p>
          </section>

          <section className={sectionClass}>
            <h2 className={headingClass}>Nuestro compromiso</h2>

            <p className={paragraphClass}>
              Nos comprometemos a ofrecer una selección rigurosa de grandes vinos, información de calidad, un servicio atento y una relación de confianza duradera con cada cliente.



            </p>

            <p className={paragraphClass}>
              Desde Roses, en Cataluña, The Wine Watchers SL aspira a convertirse en un referente europeo para quienes buscan los mejores vinos con el mismo nivel de exigencia que las bodegas que los elaboran.



            </p>
          </section>
        </div>

        <footer className="flex flex-wrap gap-3 pt-6">
          <Link
            href="/es/boutique"
            className="rounded bg-[#8a1f1f] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#641313]"
          >
            Descubrir la tienda
          </Link>

          <Link
            href="/es/contact"
            className="rounded border border-stone-300 px-5 py-3 text-sm font-medium text-[#8a1f1f] transition-colors hover:border-[#8a1f1f]"
          >
            Contactar
          </Link>
        </footer>
      </article>
    </main>
  );
}