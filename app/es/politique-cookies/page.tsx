import { infoEs } from "@/lib/seoTww";
import Link from "next/link"
import { notFound } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
export const dynamic = "force-dynamic"
const SITE_URL = "https://www.thewinewatchers.com"
const slug = "politique-cookies"
export const metadata=infoEs("/politique-cookies","Política de cookies | The Wine Watchers","Consulta la política de cookies de The Wine Watchers SL y la información sobre las cookies técnicas, su gestión y su uso en el sitio web.")
const page: { page_title:string, eyebrow:string|null, intro:string, sections:{title:string, blocks:{type:string,text:string}[]}[] } = {
  "page_title": "Política de cookies",
  "eyebrow": null,
  "intro": "Información sobre el uso de cookies y tecnologías similares en el sitio web de The Wine Watchers.",
  "sections": [
    {
      "title": "¿Qué es una cookie?",
      "blocks": [
        {
          "text": "Una cookie es un pequeño archivo que se guarda en tu dispositivo cuando visitas un sitio web. Entre otras funciones, permite que el sitio funcione correctamente, recuerde determinada información y mejore la experiencia de uso.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Cookies estrictamente necesarias",
      "blocks": [
        {
          "text": "The Wine Watchers utiliza únicamente cookies técnicas indispensables para el funcionamiento del sitio, en particular para las siguientes funciones:",
          "type": "paragraph"
        },
        {
          "text": "• Inicio de sesión y autenticación de los usuarios.\n• Gestión de la cesta y del proceso de compra.\n• Seguridad del sitio y prevención del fraude.\n• Procesamiento de pagos seguros.\n• Correcto funcionamiento general de la plataforma.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Ausencia de cookies publicitarias",
      "blocks": [
        {
          "text": "En la actualidad, The Wine Watchers no utiliza cookies publicitarias, de remarketing ni de elaboración de perfiles de comportamiento.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Evolución futura del sitio",
      "blocks": [
        {
          "text": "Si en el futuro se instalaran herramientas estadísticas o publicitarias que requiriesen tu consentimiento, antes de activarlas se establecería un mecanismo para recabarlo conforme a la normativa aplicable.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Gestión de las cookies",
      "blocks": [
        {
          "text": "Puedes configurar tu navegador para bloquear o eliminar las cookies. En ese caso, algunas funciones esenciales del sitio podrían dejar de funcionar correctamente.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Contacto",
      "blocks": [
        {
          "text": "Para cualquier consulta sobre el uso de cookies, puedes escribirnos a través de nuestra página de contacto o a la dirección indicada en el aviso legal.",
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