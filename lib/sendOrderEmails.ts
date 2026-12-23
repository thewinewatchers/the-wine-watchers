import { bankEs, countryEs, shippingEs, vatEs, euros } from "@/lib/twwLocale";
import { Resend } from "resend";

// The order route already passes its verified catalogue rows (orderItems).
// Additional fields are presentation-only; the existing totals remain authoritative.
type SendOrderEmailItem = {
  wine_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  image?: string | null;
  producer?: string | null;
  appellation?: string | null;
  vintage?: string | number | null;
  bottle_size?: string | null;
  packaging?: string | null;
};

type SendOrderEmailsParams = {
  spanish?: boolean;
  orderId: string;
  customerFirstName: string;
  customerLastName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress?: string | null;
  customerPostalCode?: string | null;
  customerCity?: string | null;
  customerCountry?: string | null;
  customerComment?: string | null;
  companyName?: string | null;
  vatNumber?: string | null;
  items: SendOrderEmailItem[];
  totalExclVat: number;
  vatAmount: number;
  finalTotalToPay: number;
  vatNote: string;
  deliveryLabel: string;
  safeDeliveryNote: string;
  selectedDeliveryMethod: "pickup" | "delivery";
  selectedPaymentMethod: "card" | "bank_transfer";
  bankTransferInstructions?: string | null;
};

export type SendOrderEmailsDiagnostic = {
  started: boolean;
  hasResendApiKey: boolean;
  emailFrom: string | null;
  adminEmail: string | null;
  customerEmail: string | null;
  clientEmailSent: boolean;
  adminEmailSent: boolean;
  clientResult?: unknown;
  adminResult?: unknown;
  error?: string;
};

const SITE = "https://www.thewinewatchers.com";
const LOGO = SITE + "/images/logo-tww.jpg";
const EMAIL_FROM = "The Wine Watchers <contact@thewinewatchers.com>";
const ADMIN_EMAIL = "contact@thewinewatchers.com";
const BURGUNDY = "#591c24";
const DARK = "#210e12";
const GOLD = "#c6b28a";
const IVORY = "#f7f3ed";
const INK = "#302729";

function clean(value: unknown): string {
  return String(value ?? "").trim();
}

function h(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function linesHtml(value: unknown): string {
  return h(value).replace(/\r\n|\r|\n/g, "<br>");
}

function price(value: number, es: boolean): string {
  return es ? euros(value) : Number(value || 0).toLocaleString("fr-FR", {
    style: "currency", currency: "EUR",
  });
}

// Never use a cart-supplied external HTML fragment or load images on the server.
// Insecure, malformed, missing or unsupported legacy photo URLs are omitted.
function photoUrl(value: unknown): string | null {
  const raw = clean(value);
  if (!raw || raw.length > 2000 || /[\u0000-\u001f\u007f\\]/.test(raw) || raw.startsWith("//")) return null;
  try {
    let url: URL;
    if (raw.startsWith("/") || /^(images|uploads)\//i.test(raw)) {
      url = new URL(raw, SITE + "/");
      if (url.origin !== SITE) return null;
    } else {
      url = new URL(raw);
    }
    return url.protocol === "https:" && url.hostname && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function nameOf(item: SendOrderEmailItem): string {
  const name = clean(item.wine_name) || "Vin";
  const vintage = clean(item.vintage);
  return vintage && !name.includes(vintage) ? name + " " + vintage : name;
}

function detailsOf(item: SendOrderEmailItem): string {
  const name = nameOf(item).toLocaleLowerCase();
  const details = [item.producer, item.appellation, item.bottle_size, item.packaging]
    .map(clean).filter(Boolean);
  return Array.from(new Set(details)).filter(x => !name.includes(x.toLocaleLowerCase())).join(" · ");
}

function title(text: string): string {
  return '<h2 style="margin:28px 0 12px;padding-bottom:8px;border-bottom:1px solid '+GOLD+';font:normal 21px/1.3 Georgia,serif;color:'+BURGUNDY+';">'+h(text)+'</h2>';
}

function paragraph(text: string): string {
  return '<p style="margin:0 0 13px;font-size:15px;line-height:1.55;">'+linesHtml(text)+'</p>';
}

function button(label: string, url: string): string {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td bgcolor="'+BURGUNDY+'" align="center" style="border-radius:4px;padding:14px 12px"><a href="'+h(url)+'" style="display:block;color:#ffffff;font-weight:bold;font-size:14px;text-decoration:none;">'+h(label)+'</a></td></tr></table>';
}

function moneyRow(label: string, amount: string, strong = false): string {
  return '<tr><td valign="top" style="padding:6px 8px 6px 0;color:'+INK+';font-size:14px;'+(strong?'font-weight:bold;':'')+'">'+h(label)+'</td><td valign="top" align="right" style="padding:6px 0 6px 4px;white-space:nowrap;font-size:14px;'+(strong?'font-weight:bold;':'')+'">'+h(amount)+'</td></tr>';
}

function sectionBox(content: string): string {
  return '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0"><tr><td bgcolor="'+IVORY+'" style="border:1px solid '+GOLD+';padding:16px;border-radius:4px;">'+content+'</td></tr></table>';
}

function documentHtml(content: string, lang: "fr" | "es"): string {
  return '<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"></head><body style="margin:0;padding:0;background:#f5f1eb;color:'+INK+';font-family:Arial,sans-serif;">'+
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f5f1eb"><tr><td align="center" style="padding:16px 8px;">'+
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:680px;margin:0 auto;border:1px solid #e8dfd3;">'+
    '<tr><td bgcolor="'+DARK+'" align="center" style="padding:24px 12px;">'+
    '<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#ffffff" align="center" style="padding:8px 12px"><img src="'+LOGO+'" alt="The Wine Watchers" width="170" style="display:block;width:170px;max-width:100%;height:auto;border:0;color:'+DARK+';font:20px Georgia,serif;"></td></tr></table>'+
    '<p style="margin:14px 0 0;color:#e4d0a4;font-size:11px;letter-spacing:2px;">FINE &amp; RARE WINES</p></td></tr>'+
    '<tr><td style="padding:26px 22px 30px;background:#ffffff;">'+content+'</td></tr>'+
    '<tr><td bgcolor="'+DARK+'" align="center" style="padding:22px 12px;line-height:1.6;color:#ffffff;">'+
    '<p style="margin:0 0 6px;font:normal 19px Georgia,serif;color:#e4d0a4;">The Wine Watchers</p>'+
    '<p style="margin:0;font-size:13px;">The Wine Watchers SL<br><a style="color:#e4d0a4;text-decoration:none;" href="mailto:'+ADMIN_EMAIL+'">'+ADMIN_EMAIL+'</a><br><a style="color:#e4d0a4;text-decoration:none;" href="'+SITE+'">www.thewinewatchers.com</a></p>'+
    '</td></tr></table></td></tr></table></body></html>';
}

function formalBankEs(raw: string): string {
  // Reuse the official bank-field translations without changing actual account data.
  return bankEs(raw).split("\n").map(line => {
    if (line === "Indica siempre el número de pedido en el concepto de la transferencia.") return "Indique siempre el número de pedido en el concepto de la transferencia.";
    if (line === "Confirmaremos tu pedido cuando recibamos el pago.") return "Confirmaremos su pedido cuando recibamos el pago.";
    if (line === "The Wine Watchers SL se pondrá en contacto contigo si necesita información adicional.") return "The Wine Watchers SL se pondrá en contacto con usted si necesita información adicional.";
    return line;
  }).join("\n");
}

function bankInstructions(p: SendOrderEmailsParams, es: boolean): { text: string; complete: boolean } {
  const raw = clean(p.bankTransferInstructions);
  // A missing/fallback IBAN must never be treated as an instruction to transfer money.
  const iban = raw.match(/^IBAN\s*:\s*(.+)$/mi)?.[1]?.trim() || "";
  const complete = !!iban && !/à confirmer|pendiente de confirmar/i.test(raw);
  if (!complete) {
    return { complete: false, text: es
      ? "Los datos bancarios todavía no están completos. Póngase en contacto con nosotros en "+ADMIN_EMAIL+" antes de efectuar la transferencia."
      : "Les coordonnées bancaires ne sont pas complètes. Merci de nous contacter à "+ADMIN_EMAIL+" avant d'effectuer votre virement." };
  }
  return { complete: true, text: es ? formalBankEs(raw) : raw };
}

// One renderer supplies both the actual customer notification and the complete copy.
function buildConfirmation(p: SendOrderEmailsParams) {
  const es = p.spanish === true;
  const tr = (fr: string, sp: string) => es ? sp : fr;
  const fmt = (n: number) => price(n, es);
  const pickup = p.selectedDeliveryMethod === "pickup";
  const bank = p.selectedPaymentMethod === "bank_transfer";
  const deferred = !pickup && p.deliveryLabel === "Livraison Primeurs — facturation différée";
  const winesTotal = p.items.reduce((sum, item) => sum + Number(item.total_price || 0), 0);
  // This is the same display-only subtraction as in the previous template.
  const fee = Math.round((p.totalExclVat - winesTotal) * 100) / 100;
  const feeLabel = pickup ? tr("Gratuit", "Gratis")
    : fee === 0 && deferred ? tr("Facturation différée", "Facturación aplazada")
    : fmt(fee);
  const account = SITE + (es ? "/es/mon-compte" : "/mon-compte");
  const orderName = tr("Confirmation de commande", "Confirmación de pedido");
  const subject = (es ? "Pedido recibido - " : "Confirmation de commande - ") + p.orderId;
  const name = [p.customerFirstName, p.customerLastName].map(clean).filter(Boolean).join(" ");
  const country = clean(p.customerCountry);
  const address = [
    clean(p.customerAddress),
    [clean(p.customerPostalCode), clean(p.customerCity)].filter(Boolean).join(" "),
    es && country ? countryEs(country) : country,
  ].filter(Boolean);
  const customerLines = [
    name,
    clean(p.companyName) ? tr("Société", "Empresa") + ": " + clean(p.companyName) : "",
    clean(p.vatNumber) ? tr("N° TVA", "NIF-IVA") + ": " + clean(p.vatNumber) : "",
  ].filter(Boolean);
  const paymentLabel = bank ? tr("Virement bancaire", "Transferencia bancaria") : tr("Carte bancaire", "Tarjeta bancaria");
  const status = bank ? tr("En attente de virement", "Pendiente de transferencia") : tr("En attente de confirmation du paiement", "Pendiente de confirmación del pago");
  const unpaid = tr(
    "Ce message confirme l’enregistrement de votre commande, mais ne constitue pas une confirmation de paiement.",
    "Este mensaje confirma el registro de su pedido, pero no acredita la recepción del pago."
  );
  const deliveryLabel = es ? shippingEs(p.deliveryLabel) : p.deliveryLabel;
  const deliveryNote = es ? shippingEs(p.safeDeliveryNote) : p.safeDeliveryNote;
  const vatNote = es ? vatEs(p.vatNote) : p.vatNote;
  const greeting = es ? "Estimado/a " + name + ":" : "Bonjour " + name + ",";
  const introduction = tr(
    "Nous sommes heureux de vous confirmer l’enregistrement de votre commande auprès de The Wine Watchers. Nous vous remercions d’avoir choisi notre maison pour l’acquisition de ces grands vins.",
    "Nos complace confirmarle que hemos registrado su pedido en The Wine Watchers. Le agradecemos que haya elegido nuestra casa para la adquisición de estos grandes vinos."
  );
  const date = new Intl.DateTimeFormat(es ? "es-ES" : "fr-FR", { dateStyle: "long", timeZone: "Europe/Madrid" }).format(new Date());
  const selectionTitle = tr("Votre sélection de grands vins", "Su selección de grandes vinos");
  const summaryTitle = tr("Récapitulatif financier", "Resumen económico del pedido");
  const deliveryTitle = pickup ? tr("Votre retrait", "Información de recogida") : tr("Votre livraison", "Información de entrega");
  const paymentTitle = bank ? tr("Votre règlement par virement bancaire", "Pago mediante transferencia bancaria") : tr("Informations de paiement", "Información de pago");
  const amountDue = tr("Total TTC à régler maintenant", "Total a pagar ahora (IVA incluido)");
  const ref = tr("Référence de votre commande", "Referencia de su pedido");
  const method = tr("Mode de paiement", "Método de pago");
  const totals: [string, string][] = [
    [tr("Total des vins HT", "Total vinos sin IVA"), fmt(winesTotal)],
    [tr("Frais de livraison à la commande (HT)", "Gastos de envío al hacer el pedido (sin IVA)"), feeLabel],
    [tr("Total commande HT", "Base imponible"), fmt(p.totalExclVat)],
    [tr("TVA", "IVA"), fmt(p.vatAmount)],
  ];
  const prep = pickup
    ? tr("La préparation des vins disponibles débutera après validation du règlement. Veuillez nous contacter pour les modalités de retrait.", "La preparación de los vinos disponibles comenzará tras la validación del pago. Póngase en contacto con nosotros para acordar la recogida.")
    : deferred
      ? "" // The existing server delivery note describes the actual primeur schedule.
      : tr("Pour les vins disponibles en stock, délai habituel de préparation : 2 à 5 jours ouvrés après validation du règlement. Chaque bouteille est conditionnée avec soin pour préserver son intégrité durant le transport.",
           "Para los vinos disponibles en stock, el plazo habitual de preparación es de 2 a 5 días laborables tras la validación del pago. Cada botella se embala cuidadosamente para preservar su integridad durante el transporte.");
  const paymentText = bank
    ? tr("Votre commande est enregistrée. Elle sera validée après réception et identification de votre règlement.", "Su pedido está registrado. Se validará una vez recibida e identificada su transferencia.")
    : tr("Paiement sécurisé par carte bancaire via Stripe. Le statut de votre commande sera mis à jour après validation du paiement.", "Pago seguro con tarjeta a través de Stripe. El estado de su pedido se actualizará una vez validado el pago.");
  const bankData = bank ? bankInstructions(p, es) : null;
  const bankAmount = tr("Montant du virement", "Importe de la transferencia");
  const bankHeading = tr("Coordonnées bancaires", "Datos bancarios");
  const closing = tr("Notre équipe reste à votre entière disposition pour toute information complémentaire concernant votre commande. Nous vous souhaitons de merveilleux moments de dégustation.", "Nuestro equipo queda a su entera disposición para cualquier consulta relacionada con su pedido. Le deseamos momentos inolvidables de degustación.");
  const signature = tr("Bien cordialement,\nL’équipe The Wine Watchers", "Reciba un cordial saludo,\nEl equipo de The Wine Watchers");
  const accountLabel = tr("ACCÉDER À MON COMPTE", "ACCEDER A MI CUENTA");

  const itemRows = p.items.map(item => {
    const photo = photoUrl(item.image);
    const details = detailsOf(item);
    const itemName = nameOf(item);
    return '<tr><td style="border-bottom:1px solid #e7ded2;padding:13px 0;">'+
      '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>'+
      (photo ? '<td width="78" valign="top" style="padding-right:13px;"><img src="'+h(photo)+'" width="68" alt="'+h(itemName)+'" style="display:block;width:68px;max-width:100%;height:auto;border:0;color:'+BURGUNDY+';font-size:11px;"></td>' : '')+
      '<td valign="middle"><p style="margin:0 0 4px;font-size:16px;font-weight:bold;color:'+BURGUNDY+';">'+h(itemName)+'</p>'+
      (details ? '<p style="margin:0 0 5px;color:#625b55;font-size:12px;line-height:1.4;">'+h(details)+'</p>' : '')+
      '<p style="margin:0;font-size:13px;line-height:1.5;">'+h(tr("Quantité", "Cantidad"))+' : '+h(item.quantity)+'<br>'+h(tr("Prix unitaire HT", "Precio unitario sin IVA"))+' : '+h(fmt(item.unit_price))+'<br><strong>'+h(tr("Total ligne HT", "Total línea sin IVA"))+' : '+h(fmt(item.total_price))+'</strong></p></td></tr></table></td></tr>';
  }).join("");

  const bankHtml = bankData ? sectionBox(
    '<p style="margin:0 0 12px;font-size:13px;font-weight:bold;color:'+BURGUNDY+';">'+h(bankHeading.toLocaleUpperCase())+'</p>'+
    bankData.text.split("\n").filter(Boolean).map(line => {
      const field = line.match(/^([^:]+):\s*(.*)$/);
      return '<p style="margin:0 0 7px;font-size:14px;line-height:1.45;overflow-wrap:anywhere;word-break:break-word;">'+
        (field ? '<strong>'+h(field[1])+': </strong>'+h(field[2]) : h(line))+'</p>';
    }).join("")+
    (bankData.complete ? '<p style="margin:0 0 4px;font-size:12px;color:#665a4d;">'+h(bankAmount)+'</p><p style="margin:0;font-size:23px;font-weight:bold;color:'+BURGUNDY+';">'+h(fmt(p.finalTotalToPay))+'</p>' : '')
  ) : "";

  const mainHtml =
    '<div style="text-align:center;margin:0 0 22px;"><p style="margin:0 0 8px;color:#806b46;font-size:12px;letter-spacing:1px;">'+h(orderName.toLocaleUpperCase())+'</p>'+
    '<h1 style="margin:0 0 6px;font:normal 30px/1.25 Georgia,serif;color:'+BURGUNDY+';">'+h(tr("Merci pour votre confiance", "Gracias por su confianza"))+'</h1>'+
    '<p style="margin:0;color:#625b55;font-size:12px;">'+h(date)+'</p></div>'+
    paragraph(greeting)+paragraph(introduction)+
    sectionBox('<p style="margin:0 0 5px;font-size:12px;color:#665a4d;">'+h(ref.toLocaleUpperCase())+'</p>'+
      '<p style="margin:0 0 12px;font-size:17px;font-weight:bold;color:'+BURGUNDY+';overflow-wrap:anywhere;word-break:break-all;">'+h(p.orderId)+'</p>'+
      '<p style="margin:0 0 7px;font-size:13px;font-weight:bold;color:#795318;">'+h(status)+'</p>'+
      '<p style="margin:0;font-size:13px;line-height:1.5;">'+h(unpaid)+'</p>')+
    title(selectionTitle)+'<table role="presentation" width="100%" cellpadding="0" cellspacing="0">'+itemRows+'</table>'+
    title(summaryTitle)+'<table role="presentation" width="100%" cellspacing="0" cellpadding="0">'+totals.map(([label, amount], i) => moneyRow(label, amount, i===2)).join("")+'</table>'+
    '<p style="margin:6px 0 12px;font-size:12px;color:#625b55;">'+linesHtml(vatNote)+'</p>'+
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td bgcolor="'+BURGUNDY+'" style="padding:14px;color:#ffffff;font-size:14px;font-weight:bold;">'+h(amountDue)+'</td><td bgcolor="'+BURGUNDY+'" align="right" style="padding:14px 12px;color:#ffffff;font-size:20px;font-weight:bold;white-space:nowrap;">'+h(fmt(p.finalTotalToPay))+'</td></tr></table>'+
    title(paymentTitle)+paragraph(method+" : "+paymentLabel)+paragraph(paymentText)+bankHtml+
    title(deliveryTitle)+
    '<p style="margin:0 0 10px;font-size:13px;color:#665a4d;font-weight:bold;">'+h(tr("Client / adresse renseignée", "Cliente / dirección indicada"))+'</p>'+
    paragraph([...customerLines, ...address].join("\n"))+
    '<p style="margin:0 0 8px;font-size:15px;font-weight:bold;color:'+BURGUNDY+';">'+h(deliveryLabel)+'</p>'+
    (deliveryNote ? paragraph(deliveryNote) : "")+(prep ? paragraph(prep) : "")+
    button(accountLabel, account)+paragraph(closing)+paragraph(signature);

  const mainText = [
    "THE WINE WATCHERS — FINE & RARE WINES",
    orderName+" — "+date, greeting, introduction,
    ref+" : "+p.orderId+"\n"+status+"\n"+unpaid,
    selectionTitle,
    ...p.items.map(item => [nameOf(item), detailsOf(item),
      tr("Quantité", "Cantidad")+" : "+item.quantity,
      tr("Prix unitaire HT", "Precio unitario sin IVA")+" : "+fmt(item.unit_price),
      tr("Total ligne HT", "Total línea sin IVA")+" : "+fmt(item.total_price)
    ].filter(Boolean).join("\n")),
    summaryTitle+"\n"+totals.map(([label, amount])=>label+" : "+amount).join("\n")+"\n"+vatNote+"\n"+amountDue+" : "+fmt(p.finalTotalToPay),
    paymentTitle+"\n"+method+" : "+paymentLabel+"\n"+paymentText,
    bankData ? bankHeading+"\n"+bankData.text+(bankData.complete ? "\n"+bankAmount+" : "+fmt(p.finalTotalToPay) : "") : "",
    deliveryTitle+"\n"+[...customerLines,...address].join("\n")+"\n"+deliveryLabel+"\n"+deliveryNote,
    prep, accountLabel+" : "+account, closing, signature,
    "The Wine Watchers SL\n"+ADMIN_EMAIL+"\n"+SITE,
  ].filter(Boolean).join("\n\n");

  return { es, subject, name, mainHtml, mainText,
    client: { subject, html: documentHtml(mainHtml, es ? "es" : "fr"), text: mainText } };
}

function buildAdmin(p: SendOrderEmailsParams, built: ReturnType<typeof buildConfirmation>, clientAccepted: boolean) {
  const adminLines = [
    "Référence : "+p.orderId,
    "Client : "+built.name,
    "E-mail : "+clean(p.customerEmail),
    "Téléphone : "+clean(p.customerPhone),
    "Langue de commande : "+(built.es ? "Espagnol" : "Français"),
    "Mode de paiement : "+(p.selectedPaymentMethod === "bank_transfer" ? "Virement bancaire" : "Carte bancaire"),
    "Statut de la commande : "+(p.selectedPaymentMethod === "bank_transfer" ? "En attente de virement" : "En attente de confirmation du paiement"),
    "Envoi client : "+(clientAccepted ? "Accepté par Resend (la remise en boîte de réception n’est pas garantie)." : "Non confirmé — vérifier Resend."),
    "Livraison : "+p.deliveryLabel,
    clean(p.customerComment) ? "Commentaire du client : "+clean(p.customerComment) : "",
  ].filter(Boolean);
  const adminSubject = "Nouvelle commande reçue - "+p.orderId;
  const adminUrl = SITE+"/admin/orders";
  const adminPanel =
    '<div lang="fr"><h1 style="margin:0 0 12px;font:normal 25px Georgia,serif;color:'+BURGUNDY+';">Nouvelle commande reçue</h1>'+
    sectionBox('<p style="margin:0 0 10px;font-size:12px;font-weight:bold;color:'+BURGUNDY+';">INFORMATIONS INTERNES – TWW</p>'+
      adminLines.map(line=>'<p style="margin:0 0 7px;font-size:13px;line-height:1.5;overflow-wrap:anywhere;">'+linesHtml(line)+'</p>').join("")+
      button("OUVRIR LA LISTE DES COMMANDES DANS L’ADMINISTRATION", adminUrl))+
    '<p style="font-size:12px;font-weight:bold;text-align:center;margin:25px 0;padding-top:14px;border-top:1px solid '+GOLD+';color:#665a4d;">COPIE INTÉGRALE DE LA CONFIRMATION CLIENT</p></div>';
  return {
    subject: adminSubject,
    html: documentHtml(adminPanel+'<div lang="'+(built.es?"es":"fr")+'">'+built.mainHtml+'</div>', "fr"),
    text: ["NOUVELLE COMMANDE REÇUE — INFORMATIONS INTERNES TWW", ...adminLines,
      "Administration : "+adminUrl, "COPIE INTÉGRALE DE LA CONFIRMATION CLIENT", built.mainText].join("\n\n"),
  };
}

// Pure renderer for local previews; no sends or writes.
export function renderOrderConfirmation(p: SendOrderEmailsParams, clientAccepted: boolean = true) {
  const built = buildConfirmation(p);
  return { client: built.client, admin: buildAdmin(p, built, clientAccepted) };
}

function errText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function sendOrderEmails(p: SendOrderEmailsParams): Promise<SendOrderEmailsDiagnostic> {
  const diagnostic: SendOrderEmailsDiagnostic = {
    started: true,
    hasResendApiKey: Boolean(process.env.RESEND_API_KEY),
    emailFrom: EMAIL_FROM,
    adminEmail: ADMIN_EMAIL,
    customerEmail: p.customerEmail,
    clientEmailSent: false,
    adminEmailSent: false,
  };
  if (!diagnostic.hasResendApiKey) {
    diagnostic.error = "Configuration Resend manquante.";
    return diagnostic;
  }

  const errors: string[] = [];
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    // Generate the shared content once, then reuse it verbatim even if the client send fails.
    const built = buildConfirmation(p);
    try {
      const result = await resend.emails.send({ from: EMAIL_FROM, to: p.customerEmail, ...built.client });
      diagnostic.clientResult = result;
      diagnostic.clientEmailSent = !result.error && Boolean(result.data?.id);
      if (!diagnostic.clientEmailSent) errors.push("Envoi client non confirmé par Resend.");
    } catch (error) {
      errors.push("Envoi client : "+errText(error));
    }

    try {
      const admin = buildAdmin(p, built, diagnostic.clientEmailSent);
      const result = await resend.emails.send({ from: EMAIL_FROM, to: ADMIN_EMAIL, ...admin });
      diagnostic.adminResult = result;
      diagnostic.adminEmailSent = !result.error && Boolean(result.data?.id);
      if (!diagnostic.adminEmailSent) errors.push("Envoi interne non confirmé par Resend.");
    } catch (error) {
      errors.push("Envoi interne : "+errText(error));
    }
  } catch (error) {
    errors.push(errText(error));
  }

  if (errors.length) diagnostic.error = errors.join(" | ");
  console.log("TWW confirmations", { orderId: p.orderId, client: diagnostic.clientEmailSent, admin: diagnostic.adminEmailSent });
  return diagnostic;
}
