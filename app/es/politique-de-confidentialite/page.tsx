import { infoEs } from "@/lib/seoTww";
import Link from "next/link"
import { notFound } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
export const dynamic = "force-dynamic"
const SITE_URL = "https://www.thewinewatchers.com"
const slug = "politique-de-confidentialite"
export const metadata=infoEs("/politique-de-confidentialite","Política de privacidad | The Wine Watchers","Consulta la política de privacidad de The Wine Watchers SL sobre la recogida, el uso, la conservación y la protección de los datos personales.")
const page: { page_title:string, eyebrow:string|null, intro:string, sections:{title:string, blocks:{type:string,text:string}[]}[] } = {
  "page_title": "Política de privacidad",
  "eyebrow": null,
  "intro": "Información sobre el tratamiento de datos personales en el sitio web de The Wine Watchers.",
  "sections": [
    {
      "title": "Responsable del tratamiento",
      "blocks": [
        {
          "text": "La responsable del tratamiento de los datos personales recogidos en el sitio web es The Wine Watchers SL, sociedad establecida en España.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Datos recogidos",
      "blocks": [
        {
          "text": "Durante el uso del sitio web, The Wine Watchers puede recoger los siguientes datos:",
          "type": "paragraph"
        },
        {
          "text": "• Nombre y apellidos.\n• Dirección de correo electrónico.\n• Número de teléfono.\n• Direcciones de facturación y entrega.\n• Razón social y número de identificación a efectos del IVA, cuando proceda.\n• Información relativa a los pedidos.\n• Mensajes enviados a través del formulario de contacto.\n• Datos necesarios para crear y gestionar la cuenta de cliente.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Finalidades del tratamiento",
      "blocks": [
        {
          "text": "Los datos personales se utilizan exclusivamente para los siguientes fines:",
          "type": "paragraph"
        },
        {
          "text": "• Creación y gestión de la cuenta de cliente.\n• Tramitación de pedidos.\n• Emisión de presupuestos, confirmaciones de pedido y facturas.\n• Gestión del pago.\n• Organización de la recogida o la entrega.\n• Seguimiento de la relación comercial.\n• Respuesta a las solicitudes enviadas a través del formulario de contacto.\n• Cumplimiento de las obligaciones legales, fiscales y contables.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Pago seguro",
      "blocks": [
        {
          "text": "Stripe, proveedor de servicios de pago seguro, procesa los pagos con tarjeta bancaria. The Wine Watchers no almacena los datos completos de las tarjetas bancarias de los clientes. Stripe trata la información estrictamente necesaria para el pago conforme a sus propias normas de seguridad y privacidad.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Correos electrónicos transaccionales",
      "blocks": [
        {
          "text": "The Wine Watchers puede utilizar la dirección de correo electrónico del cliente para enviar los mensajes necesarios para la ejecución del pedido, en particular confirmaciones de pedido, información de pago, comunicaciones sobre la entrega, presupuestos o facturas.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Cookies",
      "blocks": [
        {
          "text": "El sitio utiliza cookies estrictamente necesarias para el correcto funcionamiento del servicio, en particular para el inicio de sesión, la cesta, el pedido, la seguridad y el pago. Actualmente no se utilizan cookies publicitarias ni de elaboración de perfiles.",
          "type": "paragraph"
        },
        {
          "text": "Para más información, puedes consultar nuestra política de cookies.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Destinatarios de los datos",
      "blocks": [
        {
          "text": "Los datos personales se destinan a The Wine Watchers y, si es necesario, a sus proveedores técnicos y de servicios de pago, transportistas, colaboradores logísticos y asesores contables o jurídicos, únicamente en la medida necesaria para prestar el servicio o cumplir las obligaciones legales.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Conservación de los datos",
      "blocks": [
        {
          "text": "Los datos se conservan durante el tiempo necesario para gestionar la relación comercial, ejecutar los pedidos y cumplir las obligaciones legales, fiscales y contables aplicables.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Seguridad",
      "blocks": [
        {
          "text": "The Wine Watchers adopta medidas técnicas y organizativas razonables para proteger los datos personales frente al acceso no autorizado, la pérdida, la alteración o la divulgación.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Tus derechos",
      "blocks": [
        {
          "text": "Conforme a la normativa aplicable, puedes solicitar el acceso a tus datos personales, su rectificación o supresión, la limitación del tratamiento u oponerte a determinados tratamientos cuando sea legalmente posible.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Contacto",
      "blocks": [
        {
          "text": "Para cualquier consulta relacionada con tus datos personales, puedes ponerte en contacto con The Wine Watchers SL en la siguiente dirección:",
          "type": "paragraph"
        },
        {
          "text": "Correo electrónico: contact@thewinewatchers.com",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Modificación de la política",
      "blocks": [
        {
          "text": "The Wine Watchers se reserva el derecho de modificar esta política de privacidad para adaptarla a la evolución del sitio web, los servicios ofrecidos o la normativa aplicable.",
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