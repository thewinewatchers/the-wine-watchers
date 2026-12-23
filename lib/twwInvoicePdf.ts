import { jsPDF } from "jspdf";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { bankEs, countryEs, shippingEs, spanishOrder, vatEs } from "@/lib/twwLocale";

// Renders stored data only. This module cannot create, amend or pay an invoice.
type Row = Record<string, unknown>;
export type InvoicePdfInput = {
  order: Row;
  items: Row[];
  invoice?: Row;
  spanish: boolean;
};

const DARK = "#210e12";
const WINE = "#591c24";
const GOLD = "#c6b28a";
const IVORY = "#f7f3ed";
const LINE = "#e4dcd1";
const INK = "#302729";
const MUTED = "#685c54";
const WHITE = "#ffffff";
const LEFT = 14;
const RIGHT = 196;
const BODY_W = RIGHT - LEFT;
const BOTTOM = 274;
const QTY_X = 126;
const UNIT_X = 158;
const TOTAL_X = 192;

function clean(value: unknown): string {
  return String(value ?? "").trim();
}

// jsPDF's standard Latin fonts cannot render U+202F, which fr-FR emits for
// thousands grouping. Normalize whitespace and typography before writing text.
function printable(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u00a0\u202f\u2007]/g, " ")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\r\n?/g, "\n");
}

export function formatPlatineMoney(value: unknown, spanish = false): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "-";
  const fixed = num.toFixed(2);
  if (!fixed.includes(".")) return printable(fixed) + " EUR";
  const [whole, cents] = fixed.split(".");
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, spanish ? "." : " ") + "," + cents + " €";
}

export function orderDocumentNumber(order: Row): string {
  const stamp = clean(order.created_at);
  const date = stamp ? new Date(stamp) : new Date();
  const year = Number.isFinite(date.getTime()) ? date.getFullYear() : new Date().getFullYear();
  return `TWW-${year}-${clean(order.id).slice(0, 8).toUpperCase()}`;
}

export function displayedOrderDocumentNumber(order: Row, spanish: boolean): string {
  // ES summary filenames and references historically use the order UUID.
  return spanish ? clean(order.id) : orderDocumentNumber(order);
}

export function orderUsesSpanish(order: Row, requestUrl?: string): boolean {
  return spanishOrder(order.customer_comment) ||
    Boolean(requestUrl && new URL(requestUrl).searchParams.get("lang") === "es");
}

function dateLabel(value: unknown, spanish: boolean): string {
  if (!value) return "";
  const d = new Date(String(value));
  if (!Number.isFinite(d.getTime())) return "";
  return printable(d.toLocaleDateString(spanish ? "es-ES" : "fr-FR", { dateStyle: "long" }));
}

function deliveryData(order: Row) {
  const note = clean(order.shipping_note);
  // The order route appends its own shipping summary and locale marker after
  // the customer's actual comment. Remove only an EXACT known server suffix.
  const comment = clean(order.customer_comment).replace(/(?:^|\n)Langue de commande : ES$/, "").trim();
  const marker = /(?:^|\n)Mode retrait \/ livraison :\n/g;
  const matches = [...comment.matchAll(marker)];
  let label = "";
  let personalComment = comment;
  const last = matches[matches.length - 1];
  if (last && note) {
    const after = comment.slice((last.index ?? 0) + last[0].length);
    if (after.endsWith("\n" + note)) {
      const proposedLabel = after.slice(0, -(note.length + 1));
      if (proposedLabel && !proposedLabel.includes("\n")) {
        label = proposedLabel;
        personalComment = comment.slice(0, last.index).trim();
      }
    }
  }
  return { label, note, personalComment };
}

function logoData() {
  // Keep the existing candidates, including the logo already used in e-mails.
  const candidates = [
    "public/logo.png", "public/logo.jpg", "public/logo.jpeg",
    "public/images/logo.png", "public/images/logo.jpg", "public/images/logo.jpeg",
    "public/logo-tww.png", "public/images/logo-tww.jpg", "public/favicon-tww.png",
  ];
  for (const relative of candidates) {
    const absolute = path.join(process.cwd(), relative);
    if (!existsSync(absolute)) continue;
    try {
      const jpeg = /\.jpe?g$/i.test(absolute);
      return {
        dataUrl: `data:image/${jpeg ? "jpeg" : "png"};base64,${readFileSync(absolute).toString("base64")}`,
        format: jpeg ? "JPEG" : "PNG",
      };
    } catch { /* Continue to the next existing logo candidate. */ }
  }
  return null;
}

export function renderPlatinePdf(input: InvoicePdfInput) {
  const { order, items, invoice, spanish: es } = input;
  const issued = Boolean(invoice);
  const tr = (fr: string, sp: string) => es ? sp : fr;
  const money = (value: unknown) => formatPlatineMoney(value, es);
  const number = issued ? clean(invoice?.invoice_number) : displayedOrderDocumentNumber(order, es);
  const date = dateLabel(issued ? (invoice?.invoice_date || (es ? order.created_at : "")) : order.created_at, es);
  const documentTitle = issued
    ? order.payment_status === "paid" && order.status !== "cancelled"
      ? tr("FACTURE ACQUITTÉE", "FACTURA PAGADA")
      : tr("FACTURE", "FACTURA")
    : tr("RÉCAPITULATIF DE COMMANDE", "RESUMEN DE PEDIDO");
  const documentReference = issued ? tr("N° facture", "N.º factura") : tr("Référence PDF", "Referencia de pedido");
  const paymentMethod = clean(order.payment_method);
  const paymentStatus = clean(order.payment_status);
  const cancelled = order.status === "cancelled";
  const paid = paymentStatus === "paid";
  const paymentLabel = paymentMethod === "bank_transfer" ? tr("Virement bancaire", "Transferencia bancaria")
    : paymentMethod === "card" ? tr("Carte bancaire", "Tarjeta bancaria") : tr("Non renseigné", "No indicado");
  const statusLabel = cancelled ? tr("Commande annulée", "Pedido cancelado")
    : paid ? tr("Paiement confirmé", "Pago confirmado")
    : paymentStatus === "failed" ? tr("Échec du paiement", "Pago fallido")
    : paymentStatus === "unpaid" ? tr("Paiement en attente", "Pago pendiente")
    : tr("Statut du paiement non confirmé", "Estado del pago sin confirmar");
  // Issued invoice amounts are always read from its stored invoice row.
  const totalHt = issued ? invoice?.total_excl_vat : order.total_excl_vat ?? order.total_amount ?? 0;
  const vat = issued ? invoice?.vat_amount : order.vat_amount ?? 0;
  const totalTtc = issued ? (invoice?.total_incl_vat ?? (es ? order.total_amount : 0)) : order.total_incl_vat ?? order.total_amount ?? 0;
  const winesTotal = items.reduce((sum, item) => sum + Number(item.total_price || 0), 0);
  const delivery = deliveryData(order);
  const deliveryFee = Number(order.shipping_price_excl_vat ?? 0);
  const noteLower = delivery.note.toLowerCase();
  const deliveryFeeLabel = deliveryFee > 0 ? money(deliveryFee)
    : deliveryFee === 0 && noteLower.includes("retrait gratuit") ? tr("Gratuit", "Gratis")
    : deliveryFee === 0 && noteLower.includes("frais de livraison seront facturés au moment de la livraison") ? tr("Différée", "Aplazado")
    : money(deliveryFee);
  const deliveryLabel = es ? shippingEs(delivery.label) : delivery.label;
  const shippingNote = es ? shippingEs(delivery.note) : delivery.note;
  const vatNote = es ? vatEs(clean(order.vat_note)) : clean(order.vat_note);
  const logo = logoData();
  const doc = new jsPDF({unit:"mm",format:"a4",compress:true,putOnlyUsedFonts:true});
  doc.setProperties({title: printable(documentTitle+" "+number),author:"The Wine Watchers SL"});
  let y = 0;

  function font(size = 9.5, bold = false, color = INK, family: "helvetica" | "times" = "helvetica") {
    doc.setFont(family, bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color);
  }
  function txt(s: unknown, x: number, at: number, align: "left" | "right" | "center" = "left") {
    doc.text(printable(s), x, at, {align});
  }
  function fitted(s: unknown, x: number, at: number, width: number, size = 10, bold = false, color = INK, align: "left"|"right" = "left", family: "helvetica"|"times" = "helvetica") {
    font(size,bold,color,family);
    const value = printable(s);
    while (doc.getTextWidth(value)>width && size>6) {
      size -= .25;
      font(size,bold,color,family);
    }
    txt(value,x,at,align);
  }
  function line(x: number, yy: number, end: number, color=LINE, sw=.22) {
    doc.setDrawColor(color); doc.setLineWidth(sw); doc.line(x,yy,end,yy);
  }
  function rect(x: number, yy: number, w: number, ht: number, fill: string, border?: string) {
    doc.setFillColor(fill);
    if (border) {doc.setDrawColor(border);doc.setLineWidth(.22);}
    doc.roundedRect(x,yy,w,ht,1.3,1.3,border?"FD":"F");
  }
  function wrap(value: unknown, width: number, size = 9.5, bold = false): string[] {
    font(size,bold);
    const s = printable(value);
    if (!s.trim()) return [];
    return s.split("\n").flatMap(part => part.trim() ? doc.splitTextToSize(part.trim(),width) as string[] : [""]);
  }
  function header(first: boolean) {
    doc.setFillColor(DARK);doc.rect(0,0,210,4,"F");
    if (first) {
      let brandX = LEFT;
      if (logo) {
        try {
          const props = doc.getImageProperties(logo.dataUrl);
          const scale = Math.min(24/props.width,24/props.height);
          const lw=props.width*scale, lh=props.height*scale;
          doc.addImage(logo.dataUrl,logo.format,LEFT+(24-lw)/2,10+(24-lh)/2,lw,lh);
          brandX = LEFT+28;
        } catch { /* Text masthead remains available. */ }
      }
      fitted("THE WINE WATCHERS",brandX,15,88-brandX+LEFT,14,false,WINE,"left","times");
      font(9.5,true);txt("The Wine Watchers SL",brandX,19.5);
      font(8,false,MUTED);txt("Riera Ginjolers, 99 · 17480 Roses",brandX,23.5);
      txt(tr("Espagne","España")+" · NIF B55053219",brandX,27.5);
      txt("contact@thewinewatchers.com",brandX,31.5);txt("www.thewinewatchers.com",brandX,35.5);
      fitted(documentTitle,RIGHT,17,88,issued?25:17,false,WINE,"right","times");
      fitted(documentReference+": "+number,RIGHT,24,86,10,true,INK,"right");
      font(9,false,MUTED);txt(tr("Date","Fecha")+": "+date,RIGHT,30,"right");
      if (!issued) {
        font(8.5,true,WINE);txt(tr("Document de commande - pas une facture","Documento de pedido - no es una factura"),RIGHT,35,"right");
      }
      line(LEFT,39,RIGHT,GOLD,.4);
      y=43;
    } else {
      font(10,true,WINE);txt("THE WINE WATCHERS",LEFT,13);
      fitted(documentTitle+" - "+number,RIGHT,13,116,9,true,WINE,"right");
      line(LEFT,18,RIGHT,GOLD,.35);
      y=23;
    }
  }
  function nextPage() {doc.addPage();header(false);}
  function ensure(height: number) {if (y+height>BOTTOM) nextPage();}
  function section(title: string, height=8) {
    ensure(height+6);
    font(15,false,WINE,"times");txt(title,LEFT,y+5);
    y+=height;
  }
  function flowingLines(lines: string[], x=LEFT, size=9.4, bold=false, gap=4.2, color=INK) {
    for (const value of lines) {
      if (!value.trim()) continue;
      ensure(gap+2);
      font(size,bold,color);txt(value,x,y+3.1);
      y+=gap;
    }
  }

  header(true);
  // Customer and order metadata in balanced cards, with a paginated fallback
  // for unusually long data instead of clipping it or shrinking it excessively.
  const name=[clean(order.customer_first_name),clean(order.customer_last_name)].filter(Boolean).join(" ");
  const country=clean(order.customer_country);
  const customerRows=[
    name,
    clean(order.customer_company_name),
    clean(order.customer_vat_number) ? tr("N° TVA","NIF-IVA")+": "+clean(order.customer_vat_number) : "",
    clean(order.customer_address),
    [clean(order.customer_postal_code),clean(order.customer_city),es?countryEs(country):country].filter(Boolean).join(" "),
    clean(order.customer_email),
    clean(order.customer_phone),
  ].filter(Boolean);
  const half=(BODY_W-4)/2;
  const second=LEFT+half+4;
  const infoLines=customerRows.flatMap(v=>wrap(v,half-8,9.3));
  const orderLines=wrap(clean(order.id),half-8,8.5);
  const statusLines=wrap(statusLabel,half-8,9.2,true);
  const cardH=Math.max(37,13+infoLines.length*4.4,29+orderLines.length*4.2+statusLines.length*4.2);
  if(cardH<=110) {
    ensure(cardH+5);
    rect(LEFT,y,half,cardH,IVORY,LINE);rect(second,y,half,cardH,IVORY,LINE);
    font(9,true,WINE);txt(issued?tr("FACTURÉ À","FACTURADO A"):tr("CLIENT","CLIENTE"),LEFT+4,y+6.6);
    let at=y+12;
    infoLines.forEach((value,i)=>{font(9.3,i===0);txt(value,LEFT+4,at);at+=4.4;});
    font(9,true,WINE);txt(tr("RÉFÉRENCE COMMANDE","REFERENCIA DE PEDIDO"),second+4,y+6.6);
    at=y+12;
    orderLines.forEach(value=>{font(8.5);txt(value,second+4,at);at+=4.2;});
    at+=2;
    font(8.2,false,MUTED);txt(tr("Mode de règlement","Método de pago"),second+4,at);at+=4.8;
    font(10,true);txt(paymentLabel,second+4,at);at+=5.5;
    statusLines.forEach(value=>{font(9.2,true,paid?"#355b3a":WINE);txt(value,second+4,at);at+=4.2;});
    y+=cardH+4;
  } else {
    section(issued?tr("Facturé à","Facturado a"):tr("Client","Cliente"));
    flowingLines(customerRows.flatMap(v=>wrap(v,BODY_W,9.4)));
    y+=3;section(tr("Référence commande","Referencia de pedido"));
    flowingLines(wrap(clean(order.id),BODY_W));
    flowingLines(wrap(paymentLabel+" - "+statusLabel,BODY_W));
    y+=4;
  }

  function tableHeader() {
    rect(LEFT,y,BODY_W,9,WINE);
    font(9,true,WHITE);
    txt(tr("DÉSIGNATION","DESCRIPCIÓN"),LEFT+3,y+5.9);
    txt(tr("QTÉ","CANT."),QTY_X,y+5.9,"right");
    txt(tr("PU HT","PU SIN IVA"),UNIT_X,y+5.9,"right");
    txt(tr("TOTAL HT","TOTAL SIN IVA"),TOTAL_X,y+5.9,"right");
    y+=9;
  }
  function tablePage() {nextPage();tableHeader();}
  ensure(25);
  section(tr("Votre sélection","Su selección"));
  tableHeader();
  for (const item of items) {
    const itemName=clean(item.wine_name)||tr("Vin","Vino");
    const vintage=clean(item.vintage);
    const title=vintage&&!itemName.includes(vintage)?itemName+" "+vintage:itemName;
    const details=Array.from(new Set([clean(item.producer),clean(item.appellation),clean(item.bottle_size),clean(item.packaging)].filter(Boolean)))
      .filter(v=>!title.toLowerCase().includes(v.toLowerCase())).join(" · ");
    const itemLines=[
      ...wrap(title,99,10.5,true).map(s=>({s,size:10.5,bold:true,gap:4.7,color:WINE})),
      ...wrap(details,99,8.7).map(s=>({s,size:8.7,bold:false,gap:4.0,color:MUTED})),
    ];
    const required=5+itemLines.reduce((sum,v)=>sum+v.gap,0);
    if (required<=BOTTOM-35 && y+required>BOTTOM) tablePage();
    if(y+10>BOTTOM)tablePage();
    y+=2;
    let first=true;
    for(const entry of itemLines){
      if(y+entry.gap+3>BOTTOM){tablePage();y+=2;}
      font(entry.size,entry.bold,entry.color);txt(entry.s,LEFT+3,y+3.4);
      if(first) {
        fitted(clean(item.quantity || 0),QTY_X,y+3.4,10,9.8,false,INK,"right");
        fitted(money(item.unit_price),UNIT_X,y+3.4,30,9.8,false,INK,"right");
        fitted(money(item.total_price),TOTAL_X,y+3.4,32,10,true,INK,"right");
        first=false;
      }
      y+=entry.gap;
    }
    y+=2;
    line(LEFT,y,RIGHT);
  }
  if (!items.length) {
    font(9,false,MUTED);txt(tr("Aucune ligne enregistrée","No hay líneas registradas"),LEFT+3,y+6);y+=10;
  }
  y+=4;

  const leftWidth=78;
  const summaryX=101;
  const storedRate=order.vat_rate==null ? "" : clean(order.vat_rate);
  const vatLabel=tr("TVA","IVA")+(storedRate?" ("+storedRate.replace(".",",")+" %)":"");
  const sumRows=[
    [tr("Total HT vins","Total vinos sin IVA"),money(winesTotal)],
    [tr("Livraison HT","Envío sin IVA"),deliveryFeeLabel],
    [tr("Total HT","Base imponible"),money(totalHt)],
    [vatLabel,money(vat)],
  ];
  const shippingEntries=[
    ...wrap(deliveryLabel,leftWidth,9.6,true).map(s=>({s,bold:true,size:9.6})),
    ...wrap(shippingNote,leftWidth,9.1).map(s=>({s,bold:false,size:9.1})),
    ...wrap(vatNote,leftWidth,9.1).map(s=>({s,bold:false,size:9.1})),
  ].filter(v=>v.s.trim());
  const summaryH=48;
  const shippingH=11+shippingEntries.length*4.3;
  function summaryAt(x: number, at: number) {
    font(14.5,false,WINE,"times");txt(tr("Récapitulatif financier","Resumen económico"),x,at+5);
    line(x,at+8,RIGHT,GOLD);
    sumRows.forEach(([label,value],i)=>{
      const yy=at+15+i*6.2;
      if(i===2)line(x,yy-4.1,RIGHT);
      font(9.6,i===2);txt(label,x,yy);
      fitted(value,RIGHT-4,yy,39,10,i===2,INK,"right");
    });
    rect(x,at+39,RIGHT-x,12,WINE);
    font(10.3,true,WHITE);txt(tr("TOTAL TTC","TOTAL CON IVA"),x+4,at+46.8);
    fitted(money(totalTtc),RIGHT-4,at+46.9,43,17,true,WHITE,"right");
  }
  if(shippingH<=110){
    const blockHeight=Math.max(summaryH+3,shippingH);
    ensure(blockHeight+4);
    font(14.5,false,WINE,"times");txt(tr("Livraison / retrait","Envío / recogida"),LEFT,y+5);
    line(LEFT,y+8,LEFT+leftWidth,GOLD);
    let at=y+14;
    shippingEntries.forEach(v=>{font(v.size,v.bold);txt(v.s,LEFT,at);at+=4.3;});
    summaryAt(summaryX,y);
    y+=blockHeight+4;
  } else {
    ensure(summaryH+7);summaryAt(summaryX,y);y+=summaryH+8;
    section(tr("Livraison / retrait","Envío / recogida"));
    flowingLines(wrap([deliveryLabel,shippingNote,vatNote].filter(Boolean).join("\n"),BODY_W,9.3));
    y+=5;
  }

  // Never ask a paid or cancelled customer to transfer money again.
  if (!issued && !paid && !cancelled && paymentMethod==="bank_transfer") {
    const raw=clean(order.bank_transfer_instructions);
    const localized=es ? bankEs(raw).split("\n").map(v=>v
      .replace("Indica siempre el número de pedido","Indique siempre el número de pedido")
      .replace("Confirmaremos tu pedido","Confirmaremos su pedido")
      .replace("en contacto contigo","en contacto con usted")).join("\n") : raw;
    const heading=tr("Règlement par virement bancaire","Pago mediante transferencia bancaria");
    const allLines=(localized || tr("Les coordonnées bancaires seront communiquées séparément.","Los datos bancarios se comunicarán por separado."))
      .split("\n").map(v=>v.trim()).filter(Boolean);
    const fields=allLines.filter(v=>!/^Coordonnées bancaires\s*:|^Datos bancarios\s*:/i.test(v))
      .map(value=>{
        const match=value.match(/^([^:]{1,41}):\s*(.+)$/);
        if(!match)return {label:"",values:wrap(value,BODY_W-8,9)};
        return {label:match[1],values:wrap(match[2],BODY_W-54,9)};
      });
    const height=10.5+fields.reduce((sum,field)=>sum+Math.max(1,field.values.length)*4.0,0)+11;
    if(height<=160) {
      ensure(height+11);section(heading);
      rect(LEFT,y,BODY_W,height,IVORY,GOLD);
      font(8.7,true,WINE);txt(tr("COORDONNÉES BANCAIRES","DATOS BANCARIOS"),LEFT+4,y+6);
      let at=y+11.5;
      for(const field of fields){
        for(let i=0;i<field.values.length;i++){
          font(8.8,false,field.label?MUTED:INK);
          if(field.label&&i===0)fitted(field.label,LEFT+4,at,43,8.8,false,MUTED);
          font(9);txt(field.values[i],field.label?LEFT+49:LEFT+4,at);
          at+=4.0;
        }
      }
      line(LEFT+4,y+height-10,RIGHT-4,GOLD);
      font(9,true,WINE);txt(tr("MONTANT À RÉGLER","IMPORTE A PAGAR"),LEFT+4,y+height-3.6);
      fitted(money(totalTtc),RIGHT-4,y+height-3.4,66,13,true,WINE,"right");
      y+=height+3;
    } else {
      section(heading);
      flowingLines(wrap(allLines.join("\n"),BODY_W,9));
      flowingLines(wrap(tr("Montant à régler","Importe a pagar")+": "+money(totalTtc),BODY_W,10,true),LEFT,10,true,4.7,WINE);
      y+=4;
    }
  }
  if(!issued && delivery.personalComment) {
    section(tr("Commentaire","Observaciones"));
    flowingLines(wrap(delivery.personalComment,BODY_W,9.3));
    y+=4;
  }
  const closing=issued
    ? tr("Facture générée automatiquement par The Wine Watchers. Merci de conserver ce document.","Factura generada automáticamente por The Wine Watchers. Conserve este documento.")
    : tr("Ce document récapitule la commande et ne constitue pas une facture émise.","Este documento resume el pedido y no constituye una factura emitida.");
  // Keep the closing notice in the footer to avoid a page containing only
  // a boilerplate line after an otherwise full document.
  const pages=doc.getNumberOfPages();
  for(let page=1;page<=pages;page++){
    doc.setPage(page);
    line(LEFT,280,RIGHT,GOLD,.3);
    font(8.5,true,WINE);txt("The Wine Watchers SL",LEFT,284.3);
    fitted(closing,LEFT,288.0,BODY_W,7.5,false,MUTED);
    font(8,false,MUTED);
    txt("contact@thewinewatchers.com  |  www.thewinewatchers.com",LEFT,292);
    txt(`${page} / ${pages}`,RIGHT,292,"right");
  }

  const prefix=issued ? tr("facture-","factura-") : tr("facture-","pedido-");
  // Preserve the established FR order-document filename and both reference systems;
  // only remove characters that are unsafe inside HTTP headers.
  const filename=prefix+(number.replace(/[^A-Za-z0-9_-]/g,es?"-":"_")||"document")+".pdf";
  return {buffer:doc.output("arraybuffer"),filename,number};
}
