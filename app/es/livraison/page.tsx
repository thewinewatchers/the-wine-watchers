import { infoEs } from "@/lib/seoTww";
import Link from "next/link"
import { notFound } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
export const dynamic = "force-dynamic"
const SITE_URL = "https://www.thewinewatchers.com"
const slug = "livraison"
export const metadata=infoEs("/livraison","Envíos, recogidas, devoluciones y reembolsos | The Wine Watchers","Información sobre envíos, recogidas, devoluciones, derecho de desistimiento y reembolsos en The Wine Watchers.")
const page: { page_title:string, eyebrow:string|null, intro:string, sections:{title:string, blocks:{type:string,text:string}[]}[] } = {
  "page_title": "Envíos, recogidas, devoluciones y reembolsos",
  "eyebrow": "Atención al cliente",
  "intro": "Esta página recoge las condiciones de envío, recogida, devolución y reembolso de los pedidos realizados en The Wine Watchers. Complementa nuestras condiciones generales de venta.",
  "sections": [
    {
      "title": "Envíos y altas temperaturas",
      "blocks": [
        {
          "text": "Para proteger la integridad de los vinos y preservar sus condiciones de conservación, The Wine Watchers suspende automáticamente los envíos en caso de calor intenso u ola de calor.",
          "type": "paragraph"
        },
        {
          "text": "Los pedidos afectados se conservan en condiciones adecuadas y se envían en cuanto las temperaturas vuelven a permitir un transporte en condiciones satisfactorias.",
          "type": "paragraph"
        },
        {
          "text": "Esta precaución protege los vinos de las variaciones de temperatura que podrían afectar a su calidad durante el transporte.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "1. Zonas de envío",
      "blocks": [
        {
          "text": "The Wine Watchers organiza envíos de vinos principalmente a España, Francia metropolitana, Bélgica, Luxemburgo, Alemania, Italia y los Países Bajos. Podemos estudiar otros destinos a petición del cliente, en función de su viabilidad logística, aduanera y normativa.",
          "type": "paragraph"
        },
        {
          "text": "Las entregas se realizan exclusivamente en la dirección indicada al realizar el pedido y que figura en la factura, salvo acuerdo previo por escrito de The Wine Watchers.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "2. Plazos de preparación y entrega",
      "blocks": [
        {
          "text": "Los pedidos se preparan una vez confirmado el pago y comprobada la disponibilidad efectiva de los vinos.",
          "type": "paragraph"
        },
        {
          "text": "• Preparación habitual de 2 a 5 días laborables tras el pago.\n• Entrega estimada generalmente de 3 a 10 días laborables según el destino, el transportista y el tipo de vino.\n• Para vinos poco comunes, grandes formatos, cajas de madera o pedidos de gran volumen, el plazo se confirma individualmente.",
          "type": "paragraph"
        },
        {
          "text": "Estos plazos son orientativos. Pueden variar según las condiciones de transporte, los periodos de mayor actividad, los días festivos, las condiciones climáticas o los trámites administrativos.",
          "type": "paragraph"
        },
        {
          "text": "Para los vinos adquiridos en primeur 2025, la entrega se estima para el primer semestre de 2027, tras la crianza y el embotellado.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "3. Gastos de envío",
      "blocks": [
        {
          "text": "Los gastos de envío dependen del destino, el volumen, el peso, el embalaje, el valor de los vinos y el medio de transporte elegido.",
          "type": "paragraph"
        },
        {
          "text": "Cuando no sea posible calcular los gastos automáticamente al finalizar el pedido, se confirmarán al cliente antes del envío. No se realizará ningún envío adicional de pago sin informar previamente al cliente.",
          "type": "paragraph"
        },
        {
          "text": "Para los nuevos pedidos de vinos en primeur 2025, los gastos de envío se facturarán en el momento de la entrega. No se cobrarán gastos de envío al realizar el pedido inicial. Seguro de transporte incluido.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "4. Recogida y almacenamiento",
      "blocks": [
        {
          "text": "Según las características del pedido, podrá ofrecerse la opción de recoger los vinos o mantenerlos almacenados. The Wine Watchers confirmará las condiciones concretas en cada caso.",
          "type": "paragraph"
        },
        {
          "text": "Los vinos que permanezcan almacenados podrán estar sujetos a los gastos previstos en nuestras condiciones generales de venta.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "5. Recepción de los vinos",
      "blocks": [
        {
          "text": "El cliente deberá comprobar el estado aparente de los paquetes al recibirlos. Si un paquete está dañado, abierto, mojado o roto, o presenta alguna anomalía visible, se recomienda dejar constancia detallada de la incidencia ante el transportista y contactar con The Wine Watchers lo antes posible.",
          "type": "paragraph"
        },
        {
          "text": "Siempre que sea posible, las reclamaciones deberán ir acompañadas de fotografías del paquete, las protecciones, las botellas y la etiqueta de transporte.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "6. Derecho de desistimiento",
      "blocks": [
        {
          "text": "Para los clientes que actúen como consumidores, el plazo legal de desistimiento es de 14 días desde la recepción del pedido, salvo excepción legal o contractual aplicable.",
          "type": "paragraph"
        },
        {
          "text": "Para ejercer este derecho, el cliente deberá contactar con The Wine Watchers por correo electrónico en contact@thewinewatchers.com antes de que venza el plazo de 14 días.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "7. Excepciones a la devolución",
      "blocks": [
        {
          "text": "Determinados productos o situaciones pueden quedar excluidos del derecho de desistimiento o estar sujetos a condiciones especiales. Entre ellos se encuentran los siguientes:",
          "type": "paragraph"
        },
        {
          "text": "• Vinos en primeur.\n• Vinos encargados específicamente para el cliente.\n• Productos personalizados o reservados a petición expresa.\n• Vinos cuyo precio dependa de fluctuaciones del mercado ajenas a The Wine Watchers.\n• Botellas abiertas, alteradas, deterioradas o devueltas en un estado que impida volver a ponerlas a la venta.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "8. Condiciones de devolución",
      "blocks": [
        {
          "text": "Toda devolución requiere la aceptación previa de The Wine Watchers. Los vinos deberán devolverse en su estado original, sin abrir ni consumir, debidamente protegidos y, cuando proceda, en su embalaje original.",
          "type": "paragraph"
        },
        {
          "text": "El cliente deberá utilizar un medio de transporte adecuado al valor y la fragilidad de los vinos. Los riesgos de la devolución correrán a cargo del cliente hasta la recepción efectiva por The Wine Watchers o por el proveedor de servicios que esta designe.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "9. Gastos de devolución",
      "blocks": [
        {
          "text": "En caso de desistimiento o de devolución que no se deba a un error de The Wine Watchers, los gastos de devolución correrán a cargo del cliente.",
          "type": "paragraph"
        },
        {
          "text": "En caso de error imputable a The Wine Watchers o de producto no conforme, se comunicará cómo se asumirán los gastos tras estudiar cada caso.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "10. Reembolso",
      "blocks": [
        {
          "text": "Una vez recibidos y revisados los vinos devueltos, se efectuará el reembolso en un plazo máximo de 14 días si se cumplen las condiciones de devolución.",
          "type": "paragraph"
        },
        {
          "text": "Salvo acuerdo en contrario, el reembolso se realizará por el mismo medio de pago utilizado para el pedido. Los gastos adicionales de transporte, almacenamiento, seguro o servicios especiales podrían no ser reembolsables si ya se ha incurrido en ellos.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "11. Productos dañados o incidencias en la entrega",
      "blocks": [
        {
          "text": "Si se detectan daños en la entrega, el cliente deberá contactar cuanto antes con The Wine Watchers en contact@thewinewatchers.com, adjuntando las fotografías pertinentes y una descripción precisa de la incidencia.",
          "type": "paragraph"
        },
        {
          "text": "The Wine Watchers estudiará la situación con el transportista o proveedor correspondiente para proponer una solución adecuada.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "12. Contacto",
      "blocks": [
        {
          "text": "Para cualquier consulta sobre un envío, una recogida, una devolución o un reembolso, puedes ponerte en contacto con nosotros.",
          "type": "paragraph"
        },
        {
          "text": "The Wine Watchers SL\nCorreo electrónico: contact@thewinewatchers.com\nSitio web: www.thewinewatchers.com",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Información importante",
      "blocks": [
        {
          "text": "Esta página tiene por objeto explicar con claridad nuestras condiciones de envío, devolución y reembolso. En caso de contradicción con las condiciones generales de venta, prevalecerán estas últimas dentro de los límites de la legislación aplicable.",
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
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MerchantReturnPolicy",
    name: "Política de envíos, devoluciones y reembolsos The Wine Watchers",
    url: `${SITE_URL}/es/livraison`,
    applicableCountry: ["FR", "BE", "LU", "ES", "IT", "DE", "NL"],
    returnPolicyCategory:
      "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: 14,
    returnMethod: "https://schema.org/ReturnByMail",
    returnFees: "https://schema.org/ReturnShippingFees",
    refundType: "https://schema.org/FullRefund",
  };

  return (
    <main className="bg-[#f8f4ef] text-[#1f1713]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd),
        }}
      />

      <section className="mx-auto max-w-5xl px-6 py-16">
        {page.eyebrow && (
          <p className="mb-4 text-sm uppercase tracking-[0.25em] text-[#8a6a3f]">
            {page.eyebrow}
          </p>
        )}

        <h1 className="mb-6 text-4xl font-serif text-[#2a120b] md:text-4xl md:text-5xl">
          {page.page_title}
        </h1>

        {page.intro && (
          <p className="mb-10 max-w-3xl text-lg leading-8 text-neutral-700">
            {linked(page.intro)}
          </p>
        )}
        <div className="space-y-8">
          {page.sections.map((section, sectionIndex) => {
            const isImportant =
              sectionIndex === 0 || section.title === "Información importante";

            return (
              <section
                key={`${section.title}-${sectionIndex}`}
                className={
                  isImportant
                    ? "rounded-2xl border border-[#d6c3a5] bg-[#fffaf2] p-6"
                    : "rounded-2xl bg-white p-6 shadow-sm"
                }
              >
                <h2
                  className={
                    isImportant
                      ? "mb-3 text-xl font-serif text-[#2a120b]"
                      : "mb-4 text-2xl font-serif text-[#2a120b]"
                  }
                >
                  {section.title}
                </h2>

                {section.blocks.map((block, blockIndex) => {
                  if (block.type === "subheading") {
                    return (
                      <h3
                        key={`${sectionIndex}-${blockIndex}`}
                        className="mt-6 text-xl font-serif text-[#2a120b]"
                      >
                        {linked(block.text)}
                      </h3>
                    );
                  }

                  return (
                    <div key={`${sectionIndex}-${blockIndex}`}>
                      <p className="mt-4 whitespace-pre-line leading-7 text-neutral-700">{linked(block.text)}</p>
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
      </section>
    </main>
  );
}