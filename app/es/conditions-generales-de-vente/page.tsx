import { infoEs } from "@/lib/seoTww";
import Link from "next/link"
import { notFound } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
export const dynamic = "force-dynamic"
const SITE_URL = "https://www.thewinewatchers.com"
const slug = "conditions-generales-de-vente"
export const metadata=infoEs("/conditions-generales-de-vente","Condiciones generales de venta | The Wine Watchers","Consulta las condiciones generales de venta de The Wine Watchers SL aplicables a los pedidos de grandes vinos y vinos en primeur, las entregas y los servicios asociados.")
const page: { page_title:string, eyebrow:string|null, intro:string, sections:{title:string, blocks:{type:string,text:string}[]}[] } = {
  "page_title": "Condiciones generales de venta",
  "eyebrow": null,
  "intro": "Condiciones aplicables a los pedidos realizados a The Wine Watchers SL.",
  "sections": [
    {
      "title": "Artículo 1 – Objeto",
      "blocks": [
        {
          "text": "Las presentes condiciones generales de venta (CGV) regulan la oferta de The Wine Watchers SL a clientes particulares y profesionales para la venta de vinos, grandes crus, vinos poco comunes y vinos en primeur, así como la prestación de servicios de almacenamiento y otros servicios asociados.",
          "type": "paragraph"
        },
        {
          "text": "Todo pedido implica la aceptación plena, íntegra y sin reservas de las presentes CGV.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 2 – Identidad del vendedor",
      "blocks": [
        {
          "text": "Las ventas las realiza The Wine Watchers SL, con domicilio social en Riera Ginjolers, 99, 17480 Roses, España.",
          "type": "paragraph"
        },
        {
          "text": "The Wine Watchers SL está inscrita en el Registro Mercantil de Girona, España, con el número B55053219.",
          "type": "paragraph"
        },
        {
          "text": "Teléfono: +34 972 15 08 78\nCorreo electrónico: contact@thewinewatchers.com\nSitio web: www.thewinewatchers.com",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 3 – Productos y disponibilidad",
      "blocks": [
        {
          "text": "Los vinos ofrecidos a la venta están sujetos a disponibilidad. Las fotografías, descripciones, notas de cata, presentaciones, tipos de caja, formatos de botella, añadas, clasificaciones, denominaciones de origen y demás información del sitio web tienen carácter orientativo.",
          "type": "paragraph"
        },
        {
          "text": "The Wine Watchers SL procura garantizar la exactitud de la información publicada, aunque no puede garantizar la ausencia total de errores, omisiones o modificaciones procedentes de productores, proveedores o comerciantes de vinos.",
          "type": "paragraph"
        },
        {
          "text": "La disponibilidad indicada en el sitio web no constituye un compromiso firme hasta que el pedido se haya validado y confirmado definitivamente.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 4 – Condición de corredor, intermediación y compras en primeur",
      "blocks": [
        {
          "text": "The Wine Watchers SL actúa como sociedad de corretaje e intermediación en el sector de los vinos finos y los grandes crus.",
          "type": "paragraph"
        },
        {
          "text": "La sociedad declara que no dispone de cupos directos de los châteaux, bodegas, productores o fincas vitivinícolas de referencia, en particular para los vinos comercializados en primeur.",
          "type": "paragraph"
        },
        {
          "text": "Los vinos ofrecidos a la venta, incluidos los vinos en primeur, se adquieren a comerciantes de vinos, corredores, plataformas especializadas u otros proveedores que operan en el mercado de los vinos finos y los grandes crus.",
          "type": "paragraph"
        },
        {
          "text": "El cliente reconoce que la adquisición de vinos a través de estos canales conlleva riesgos inherentes al mercado, entre ellos retrasos de suministro, reducciones de cantidades, cancelaciones parciales o totales de cupos, retrasos en la puesta a disposición, incumplimientos financieros o comerciales de un proveedor o la imposibilidad de entrega por parte de un proveedor externo.",
          "type": "paragraph"
        },
        {
          "text": "En caso de indisponibilidad definitiva de un producto por causas imputables a un proveedor externo, The Wine Watchers SL podrá ofrecer un producto sustitutivo o un vale de compra, o reembolsar las cantidades cobradas por los productos no disponibles. No podrá reclamarse indemnización adicional alguna ni compensación por pérdida de oportunidad, lucro cesante o daños indirectos.",
          "type": "paragraph"
        },
        {
          "text": "Los vinos adquiridos en primeur se entregarán una vez que los productores, châteaux, bodegas o proveedores correspondientes los pongan efectivamente a disposición. Salvo indicación en contrario, las entregas suelen realizarse a partir del 15 de junio del año en que se liberan los vinos, siempre que se hayan recibido en su totalidad.",
          "type": "paragraph"
        },
        {
          "text": "Para los Burdeos en primeur 2025, la entrega se estima para el primer semestre de 2027, a condición de que las propiedades o proveedores correspondientes pongan efectivamente los vinos a disposición.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 5 – Precios",
      "blocks": [
        {
          "text": "Los precios publicados en el sitio web se expresan en euros, sin impuestos, salvo indicación expresa en contrario.",
          "type": "paragraph"
        },
        {
          "text": "Los precios publicados no incluyen los impuestos aplicables, los gastos de transporte, almacenamiento y administración, los posibles gastos bancarios ni ningún otro gasto accesorio que pueda derivarse del pedido.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 6 – IVA y fiscalidad",
      "blocks": [
        {
          "text": "La fiscalidad aplicable depende, entre otros factores, de la condición del cliente, su lugar de residencia, el lugar de entrega, el régimen aduanero aplicable y la normativa vigente en el momento de la entrega de los vinos.",
          "type": "paragraph"
        },
        {
          "text": "Para los particulares, el IVA aplicable se calcula durante la tramitación del pedido conforme a la normativa vigente. Los profesionales acogidos a un régimen especial de IVA o a una exención legal deberán aportar todos los justificantes necesarios antes de validar el pedido.",
          "type": "paragraph"
        },
        {
          "text": "No podrá efectuarse entrega, recogida, transmisión de la propiedad ni cambio de asignación de los vinos hasta que se hayan abonado íntegramente los impuestos, derechos, IVA y demás importes legalmente exigibles.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 7 – Pedidos",
      "blocks": [
        {
          "text": "Todo pedido realizado en el sitio web constituye una oferta de compra sujeta a la aceptación de The Wine Watchers SL. El registro del pedido no supone su aceptación definitiva.",
          "type": "paragraph"
        },
        {
          "text": "The Wine Watchers SL se reserva el derecho de rechazar o cancelar un pedido en caso de falta de disponibilidad, error manifiesto en el precio, datos del cliente incompletos o erróneos, sospecha de fraude, conducta abusiva o impago de un pedido anterior.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 8 – Venta de alcohol",
      "blocks": [
        {
          "text": "Los productos comercializados por The Wine Watchers SL contienen alcohol. La venta de alcohol se reserva exclusivamente a las personas que hayan alcanzado la edad legal exigida tanto en su país de residencia como en el país de destino de los productos solicitados.",
          "type": "paragraph"
        },
        {
          "text": "Al validar un pedido, el cliente declara tener la edad legal exigida para comprar, poseer y consumir bebidas alcohólicas. The Wine Watchers SL se reserva el derecho de rechazar, suspender o cancelar cualquier pedido en caso de duda legítima sobre la edad del cliente, la identidad del destinatario o la legalidad de la entrega.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 9 – Prevención del blanqueo de capitales y de la financiación del terrorismo",
      "blocks": [
        {
          "text": "En el marco de sus obligaciones legales y de su política de cumplimiento, The Wine Watchers SL se reserva el derecho de realizar las comprobaciones que considere necesarias sobre la identidad del cliente, el origen de los fondos utilizados para pagar un pedido o la legitimidad económica de una operación.",
          "type": "paragraph"
        },
        {
          "text": "El cliente se compromete a facilitar, al primer requerimiento, cualquier documento o justificante razonablemente necesario para confirmar su identidad, domicilio, situación fiscal u origen de los fondos utilizados.",
          "type": "paragraph"
        },
        {
          "text": "The Wine Watchers SL podrá suspender la ejecución de un pedido, rechazar una operación o aplazar una entrega, una transmisión de propiedad o una salida de almacén cuando sea necesaria una comprobación adicional o la operación presente un riesgo jurídico, normativo o reputacional.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 10 – Pago",
      "blocks": [
        {
          "text": "Los pagos podrán efectuarse con tarjeta bancaria a través de Stripe o por transferencia bancaria, según las modalidades ofrecidas al tramitar el pedido.",
          "type": "paragraph"
        },
        {
          "text": "En caso de pago por transferencia bancaria, el pedido podrá quedar en suspenso hasta la recepción efectiva de los fondos. Los gastos bancarios, de cambio de divisa o de transferencia correrán exclusivamente a cargo del cliente.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 11 – Reserva de dominio",
      "blocks": [
        {
          "text": "Los vinos vendidos por The Wine Watchers SL seguirán siendo de su exclusiva propiedad hasta el pago íntegro de todas las cantidades adeudadas por el cliente, incluidos el precio de los vinos, el IVA que corresponda, los gastos de almacenamiento, administración, logística y transporte, los gastos accesorios y cualquier otra cantidad debida por el pedido.",
          "type": "paragraph"
        },
        {
          "text": "La entrega de un certificado de asignación, de tenencia o de cualquier documento equivalente no implica la transmisión inmediata de la propiedad. Estos documentos acreditan únicamente la asignación o reserva de los vinos a favor del cliente.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 12 – Almacenamiento y conservación de los vinos",
      "blocks": [
        {
          "text": "Los vinos podrán conservarse en almacenes de colaboradores, depósitos aduaneros u otras instalaciones logísticas seleccionadas por The Wine Watchers SL.",
          "type": "paragraph"
        },
        {
          "text": "Los gastos anuales de almacenamiento ascienden a 30 € sin impuestos por caja y año de almacenamiento, más una cuota anual del 0,60 % sin impuestos sobre el valor sin impuestos de los vinos almacenados.",
          "type": "paragraph"
        },
        {
          "text": "Los importes percibidos por The Wine Watchers SL en concepto de almacenamiento, conservación, manipulación o gestión administrativa le corresponden con carácter definitivo y no serán reembolsables en ningún caso.",
          "type": "paragraph"
        },
        {
          "text": "El cliente no podrá vender, ceder, transferir, pignorar, ofrecer en garantía ni disponer de los vinos almacenados sin el consentimiento previo y por escrito de The Wine Watchers SL.",
          "type": "paragraph"
        },
        {
          "text": "Incluso en caso de autorización excepcional, no podrá efectuarse transferencia, entrega, salida de almacén ni cambio de asignación o de propietario hasta el pago íntegro del IVA que proceda, los gastos de almacenamiento, los gastos accesorios y todas las cantidades adeudadas a The Wine Watchers SL.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 13 – Entrega y recogida",
      "blocks": [
        {
          "text": "Los vinos podrán recogerse en el almacén designado por The Wine Watchers SL o enviarse a la dirección indicada en la factura. Las entregas se efectuarán exclusivamente en la dirección que figure en la factura o en la que haya aprobado por escrito The Wine Watchers SL.",
          "type": "paragraph"
        },
        {
          "text": "Los plazos de entrega son orientativos. El cliente deberá comprobar el estado aparente de los paquetes al recibirlos y formular las reservas oportunas ante el transportista dentro de los plazos legales aplicables.",
          "type": "paragraph"
        },
        {
          "text": "Para los nuevos pedidos de Burdeos en primeur 2025, los gastos de envío se facturarán en el momento de la entrega. Al realizar el pedido inicial no se cobrará ningún gasto de envío por estos vinos. El seguro de transporte está incluido en los gastos de envío.",
          "type": "paragraph"
        },
        {
          "text": "Los pedidos anteriores a la entrada en vigor de esta disposición seguirán sujetos a las condiciones comerciales aceptadas en el momento de su validación.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 14 – Derecho de desistimiento",
      "blocks": [
        {
          "text": "Los clientes particulares disponen de un plazo legal de catorce (14) días desde la recepción de los productos para ejercer el derecho de desistimiento cuando resulte aplicable.",
          "type": "paragraph"
        },
        {
          "text": "Los productos deberán devolverse completos, en su estado original, sin abrir ni alterar y en su embalaje original. Los gastos de devolución correrán a cargo del cliente, salvo disposición legal en contrario.",
          "type": "paragraph"
        },
        {
          "text": "Exclusión del derecho de desistimiento para los vinos en primeur",
          "type": "subheading"
        },
        {
          "text": "Los pedidos de vinos en primeur son firmes y definitivos una vez validados por el cliente y aceptados por The Wine Watchers SL.",
          "type": "paragraph"
        },
        {
          "text": "Dado que los vinos en primeur requieren un aprovisionamiento específico y una asignación individualizada a favor del cliente, The Wine Watchers SL inicia de inmediato las gestiones de compra correspondientes con sus proveedores en cuanto se valida el pedido.",
          "type": "paragraph"
        },
        {
          "text": "En consecuencia, el cliente no podrá cancelar los pedidos de vinos en primeur tras su validación. El derecho de desistimiento no se aplica a los pedidos de vinos en primeur, salvo disposición legal imperativa en contrario aplicable al cliente en cuestión.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 15 – Responsabilidad",
      "blocks": [
        {
          "text": "The Wine Watchers SL se compromete a cumplir sus obligaciones con diligencia. Solo incurrirá en responsabilidad por culpa probada que le sea directamente imputable.",
          "type": "paragraph"
        },
        {
          "text": "La sociedad no responderá de actos u omisiones de terceros, incumplimientos de proveedores, retrasos en el transporte, sucesos de fuerza mayor, pérdidas indirectas, pérdidas de explotación, pérdidas de oportunidad ni pérdidas financieras indirectas.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 16 – Fuerza mayor",
      "blocks": [
        {
          "text": "Ninguna de las partes será responsable cuando el incumplimiento de sus obligaciones se deba a un suceso de fuerza mayor, en particular una catástrofe natural, incendio, inundación, conflicto armado, acto de terrorismo, epidemia, pandemia, huelga, bloqueo del transporte, ciberataque grave, decisión administrativa o cualquier suceso que escape razonablemente al control de las partes.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 17 – Datos personales",
      "blocks": [
        {
          "text": "The Wine Watchers SL recoge y trata determinados datos personales en el marco de su actividad comercial y de la ejecución de los pedidos. Las modalidades de tratamiento se describen en la política de privacidad disponible en el sitio web.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 18 – Reclamaciones y resolución amistosa",
      "blocks": [
        {
          "text": "En caso de dificultad relacionada con un pedido, se invita al cliente a ponerse primero en contacto con The Wine Watchers SL para buscar una solución amistosa. Toda reclamación deberá dirigirse por escrito a la dirección de correo electrónico o postal indicada en las presentes CGV.",
          "type": "paragraph"
        }
      ]
    },
    {
      "title": "Artículo 19 – Ley aplicable y jurisdicción competente",
      "blocks": [
        {
          "text": "Las presentes condiciones generales de venta se rigen por el derecho español.",
          "type": "paragraph"
        },
        {
          "text": "No obstante, cuando el cliente actúe como consumidor, gozará asimismo de la protección que le otorguen las disposiciones imperativas de la normativa aplicable en su país de residencia habitual.",
          "type": "paragraph"
        },
        {
          "text": "En los litigios entre The Wine Watchers SL y profesionales, se atribuye expresamente la competencia a los juzgados y tribunales de la demarcación de Girona, España, salvo disposición legal imperativa en contrario.",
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