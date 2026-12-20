import { infoEs } from "@/lib/seoTww";
import Link from "next/link"
import { notFound } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
export const dynamic = "force-dynamic"
const SITE_URL = "https://www.thewinewatchers.com"
const slug = "mentions-legales"
export const metadata=infoEs("/mentions-legales","Aviso legal | The Wine Watchers","Consulta el aviso legal de The Wine Watchers SL, con información sobre el titular, el alojamiento, los proveedores técnicos, la responsabilidad y la protección de datos.")
const page: { page_title:string, eyebrow:string|null, intro:string, sections:{title:string, blocks:{type:string,text:string}[]}[] } = {
  "page_title": "Aviso legal",
  "eyebrow": null,
  "intro": "Información legal del sitio web de The Wine Watchers.",
  "sections": [
    {
      "title": "Titular del sitio web",
      "blocks": [
        {
          "text": "Razón social: THE WINE WATCHERS SL\nForma jurídica: Sociedad Limitada (SL)\nNIF: B55053219\nCapital social: 4 000,00 €\nFecha de constitución: 09/10/2009\nInscripción: Registro Mercantil de Girona\nDatos registrales: Tomo 2751, Libro 0, Folio 5, Sección 8, Hoja GI-49090, Inscripción 1 de 27/10/2009.\nDirección: Carrer Ginjolers, 99, 17480 Roses, España\nCorreo electrónico: contact@thewinewatchers.com\nTeléfono: +34 972 15 08 78",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Actividad",
      "blocks": [
        {
          "text": "THE WINE WATCHERS SL se dedica a la exportación e importación de todo tipo de bebidas alcohólicas, en particular vinos y bebidas espirituosas, así como de productos alimentarios como los de charcutería, y a la comercialización al por mayor y al por menor de todos los productos relacionados, tanto en establecimientos permanentes como por Internet.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Responsable de la publicación",
      "blocks": [
        {
          "text": "Administrador: The Wine Watchers SL",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Alojamiento del sitio web",
      "blocks": [
        {
          "text": "Proveedor de alojamiento: Vercel Inc.\nDirección: 440 N Barranca Ave #4133, Covina, CA 91723, Estados Unidos\nSitio web: https://vercel.com",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Proveedores técnicos",
      "blocks": [
        {
          "text": "El sitio utiliza, entre otros servicios, Supabase para determinadas funciones de bases de datos y autenticación, Stripe para procesar los pagos en línea, Resend para enviar correos electrónicos transaccionales y Vercel para el alojamiento y el despliegue.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Responsabilidad",
      "blocks": [
        {
          "text": "La información de este sitio web tiene carácter orientativo. THE WINE WATCHERS SL procura mantenerla actualizada, pero no puede garantizar en todo momento la exactitud de la disponibilidad, los precios, las añadas, los cupos, las descripciones, las imágenes o los plazos de entrega. Las ofertas están sujetas a la disponibilidad efectiva de los productos.",
          "type": "paragraph"
        },
        {
          "text": "THE WINE WATCHERS SL no responderá de errores, omisiones, interrupciones temporales del sitio, indisponibilidad técnica ni daños indirectos derivados del uso del sitio.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Propiedad intelectual",
      "blocks": [
        {
          "text": "Los textos, imágenes, logotipos, elementos gráficos, fotografías, contenidos editoriales, fichas de producto, elementos de diseño y, en general, todos los contenidos de este sitio están protegidos por los derechos de propiedad intelectual aplicables.",
          "type": "paragraph"
        },
        {
          "text": "Queda prohibida cualquier reproducción, comunicación pública, modificación, adaptación, extracción, reutilización o difusión, total o parcial, sin la autorización previa y por escrito de THE WINE WATCHERS SL.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Enlaces",
      "blocks": [
        {
          "text": "El sitio puede contener enlaces a sitios web de terceros. THE WINE WATCHERS SL no ejerce control alguno sobre esos sitios externos ni responde de su contenido, funcionamiento o prácticas en materia de protección de datos.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Protección de datos personales",
      "blocks": [
        {
          "text": "Los tratamientos de datos personales realizados a través del sitio se describen en la política de privacidad disponible en él.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Cookies",
      "blocks": [
        {
          "text": "El uso de cookies y otras tecnologías de seguimiento se detalla en la política de cookies disponible en el sitio.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Venta de alcohol",
      "blocks": [
        {
          "text": "De conformidad con la normativa aplicable, las bebidas alcohólicas ofrecidas en este sitio se destinan exclusivamente a personas que hayan alcanzado la edad legal para comprar y consumir alcohol en su país de residencia. Al realizar un pedido, el cliente declara cumplir este requisito y se compromete a respetar todas las disposiciones legales aplicables en su país.",
          "type": "paragraph"
        },
        {
          "text": "THE WINE WATCHERS SL se reserva el derecho de rechazar o cancelar cualquier pedido cuando existan dudas legítimas sobre el cumplimiento de esta obligación.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Derecho aplicable",
      "blocks": [
        {
          "text": "El titular de este sitio web es una sociedad española. El presente aviso legal se rige por el derecho español, sin perjuicio de las disposiciones imperativas que puedan ser aplicables a los consumidores.",
          "type": "paragraph"
        }
      ]
    }
  ]
}
const links:Record<string,string>={
 "contact@thewinewatchers.com":"mailto:contact@thewinewatchers.com",
 "política de cookies":"/es/politique-cookies",
 "política de privacidad":"/es/politique-de-confidentialite",
 "condiciones generales de venta":"/es/conditions-generales-de-vente",
 "página de contacto":"/es/contact",
 "aviso legal":"/es/mentions-legales"
}
function linked(text:string){
 return text.split(/(contact@thewinewatchers\.com|política de cookies|política de privacidad|condiciones generales de venta|página de contacto|aviso legal)/gi).map((part,k)=>{
 const href=links[part.toLowerCase()]
 return typeof href==="string" && href!=="/es/"+slug ? <Link className="underline break-words" key={k} href={href}>{part}</Link>:part
 })
}
export default async function Page(){
 const {data,error}=await supabase.from("site_pages").select("slug").eq("slug",slug).eq("is_active",true).maybeSingle()
 if(error||!data) notFound()
  return (
    <main className="min-h-screen bg-[#f7f1e8] text-[#24110d]">
      <section className="bg-[#170606] px-6 py-20 text-white">
        <div className="mx-auto max-w-5xl">
          <Link
            href="/es"
            className="text-sm uppercase tracking-[0.25em] text-[#d8b56d]"
          >
            ← Volver al inicio
          </Link>

          {page.eyebrow && (
            <p className="mt-8 text-sm uppercase tracking-[0.25em] text-[#d8b56d]">
              {page.eyebrow}
            </p>
          )}

          <h1 className="mt-8 font-serif text-4xl md:text-5xl">
            {page.page_title}
          </h1>

          {page.intro && (
            <p className="mt-6 max-w-3xl text-white/70">
              {linked(page.intro)}
            </p>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-16">
        <div className="rounded-[2rem] border border-[#e1d1bd] bg-[#fffaf3] p-8 shadow-sm md:p-10">
          {page.sections.map((section, sectionIndex) => (
            <section key={`${section.title}-${sectionIndex}`}>
              <h2
                className={
                  sectionIndex === 0
                    ? "font-serif text-3xl"
                    : "mt-10 font-serif text-3xl"
                }
              >
                {section.title}
              </h2>

              {section.blocks.map((block, blockIndex) => {
                if (block.type === "subheading") {
                  return (
                    <h3
                      key={`${sectionIndex}-${blockIndex}`}
                      className="mt-8 font-serif text-2xl"
                    >
                      {linked(block.text)}
                    </h3>
                  );
                }

                return (
                  <p
                    key={`${sectionIndex}-${blockIndex}`}
                    className="mt-4 whitespace-pre-line leading-8 text-[#6d5b50]"
                  >
                    {linked(block.text)}
                  </p>
                );
              })}
            </section>
          ))}
        </div>
      </section>
    </main>
  );
}