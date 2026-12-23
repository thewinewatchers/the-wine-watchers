import { randomUUID } from "node:crypto";
import { orderDb } from "@/lib/orderAccess";
import { orderUsesSpanish, renderPlatinePdf } from "@/lib/twwInvoicePdf";
import { issuePaidInvoice } from "@/lib/twwPaidInvoice";

const TABLE="tww_payment_confirmations";
const TRACKING_COLUMNS="order_id,created_at,invoice_number,customer_started_at,customer_sent_at,customer_resend_id,admin_started_at,admin_sent_at,admin_resend_id,last_error,lease_until";
const SITE="https://www.thewinewatchers.com";
const FROM="The Wine Watchers <contact@thewinewatchers.com>";
const ADMIN="contact@thewinewatchers.com";
const RETRY_WINDOW_MS=23*60*60*1000;
const MAX_PDF_BYTES=8*1024*1024;
type Db=ReturnType<typeof orderDb>;
type Row=Record<string,unknown>;
type Recipient="customer"|"admin";
type Message={to:string;subject:string;text:string;html:string};
type Snapshot={
  version:1;
  amountCents:number;
  invoiceNumber:string;
  customer:Message;
  admin:Message;
  attachment:{filename:string;content:string};
};
type Tracking=Row & {order_id:string;snapshot?:unknown};
type RecipientState="accepted"|"pending"|"review";
export type PaymentNotificationView={
  invoiceNumber:string|null;
  customer:RecipientState;
  admin:RecipientState;
  state:"sent"|"pending"|"review"|"in_progress";
  canRetry:boolean;
  lastError:string|null;
};
export type PaymentNotificationResult={
  state:PaymentNotificationView["state"]|"not_tracked"|"not_paid"|"unavailable";
  notification:PaymentNotificationView|null;
  message:string;
};

const clean=(v:unknown)=>String(v??"").trim();
const esc=(v:unknown)=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");
const money=(cents:number,es:boolean)=>(cents/100).toLocaleString(es?"es-ES":"fr-FR",{style:"currency",currency:"EUR"});
const numCents=(v:unknown)=>{
  if(v==null || v==="")return NaN;
  const n=Math.round(Number(v)*100);
  return Number.isSafeInteger(n)?n:NaN;
};
const epoch=(v:unknown)=>typeof v==="string"?Date.parse(v):NaN;

function recipientState(row:Row,recipient:Recipient,now:number):RecipientState {
  if(row[recipient+"_sent_at"]&&row[recipient+"_resend_id"])return "accepted";
  const first=epoch(row[recipient+"_started_at"]);
  if(Number.isFinite(first)&&now-first>=RETRY_WINDOW_MS)return "review";
  return "pending";
}
export function paymentNotificationView(row:Row,now=Date.now()):PaymentNotificationView {
  const customer=recipientState(row,"customer",now);
  const admin=recipientState(row,"admin",now);
  const active=epoch(row.lease_until)>now;
  const canRetry=(customer==="pending"||admin==="pending")&&!active;
  const state=customer==="accepted"&&admin==="accepted"?"sent":
    active?"in_progress":customer==="review"||admin==="review"?"review":"pending";
  return {invoiceNumber:clean(row.invoice_number)||null,customer,admin,state,canRetry,lastError:clean(row.last_error)||null};
}

function result(row:Row|null,stateOverride?:PaymentNotificationResult["state"],overrideMessage?:string):PaymentNotificationResult {
  const notification=row?paymentNotificationView(row):null;
  const state=stateOverride||notification?.state||"not_tracked";
  const message=overrideMessage||({
    sent:"Confirmation de paiement et facture acquittée acceptées par Resend pour le client et The Wine Watchers.",
    pending:"Paiement enregistré. Un ou plusieurs envois restent en attente ; vous pouvez réessayer depuis les commandes.",
    review:"Paiement enregistré. Un envoi doit être vérifié dans Resend avant toute nouvelle tentative.",
    in_progress:"Traitement déjà en cours. Actualisez la page après quelques instants.",
    not_tracked:"Cette commande ne possède pas de suivi automatique de confirmation (commande antérieure à l’activation ou migration non installée).",
    not_paid:"Le paiement n’est pas confirmé. Aucun e-mail de paiement ne peut être envoyé.",
    unavailable:"Paiement enregistré. Le suivi des notifications est indisponible ; vérifiez la configuration."
  } as Record<PaymentNotificationResult["state"],string>)[state];
  return {state,notification,message};
}

function buildSnapshot(order:Row,invoice:Row,items:Row[],cents:number):Snapshot {
  const es=orderUsesSpanish(order);
  const tr=(fr:string,sp:string)=>es?sp:fr;
  const orderId=clean(order.id);
  const invoiceNumber=clean(invoice.invoice_number);
  const customerName=[clean(order.customer_first_name),clean(order.customer_last_name)].filter(Boolean).join(" ");
  const customerEmail=clean(order.customer_email);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail))throw new Error("Adresse e-mail du client invalide. Vérification requise.");
  const payment=order.payment_method==="bank_transfer"?tr("Virement bancaire","Transferencia bancaria"):tr("Carte bancaire (Stripe)","Tarjeta bancaria (Stripe)");
  const paid=money(cents,es);
  const subject=tr("Paiement confirmé et facture acquittée","Pago confirmado y factura pagada")+" - "+invoiceNumber;
  const title=tr("Confirmation de réception de votre paiement","Confirmación de recepción de su pago");
  const intro=tr("Nous vous confirmons la bonne réception de votre règlement et vous remercions pour votre confiance.","Le confirmamos la recepción de su pago y le agradecemos su confianza.");
  const attachmentText=tr("Votre facture acquittée est jointe à cet e-mail au format PDF.","Adjuntamos su factura pagada en formato PDF.");
  const sign=tr("Bien cordialement,\nL’équipe The Wine Watchers","Reciba un cordial saludo,\nEl equipo de The Wine Watchers");
  const account=SITE+(es?"/es/mon-compte":"/mon-compte");
  const greeting=es?"Estimado/a "+customerName+":":"Bonjour "+customerName+",";
  const reference=tr("Référence de commande","Referencia de pedido");
  const invoiceLabel=tr("N° de facture","N.º de factura");
  const paymentLabel=tr("Mode de règlement","Método de pago");
  const amountLabel=tr("MONTANT REÇU","IMPORTE RECIBIDO");
  const accountLabel=tr("ACCÉDER À MON COMPTE","ACCEDER A MI CUENTA");
  const bank=order.payment_method==="bank_transfer"?"Virement bancaire":"Carte bancaire (Stripe)";
  const main='<div lang="'+(es?"es":"fr")+'" style="font:15px/1.6 Arial,sans-serif;color:#302729">'+
    '<p style="text-align:center;margin:0;color:#806b46;font-size:12px;font-weight:bold;">'+esc(tr("PAIEMENT CONFIRMÉ","PAGO CONFIRMADO"))+'</p>'+
    '<h1 style="text-align:center;font:27px/1.3 Georgia,serif;color:#591c24;margin:13px 0 22px;">'+esc(title)+'</h1>'+
    '<p>'+esc(greeting)+'</p><p>'+esc(intro)+'</p>'+
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td bgcolor="#f7f3ed" style="border:1px solid #c6b28a;padding:17px;">'+
    '<p style="margin:0;color:#806b46;font-size:12px;font-weight:bold;">'+esc(amountLabel)+'</p>'+
    '<p style="font-size:28px;line-height:1.2;color:#591c24;font-weight:bold;margin:5px 0 15px;">'+esc(paid)+'</p>'+
    '<p style="font-size:13px;overflow-wrap:anywhere;margin:0 0 5px;"><strong>'+esc(reference)+':</strong> '+esc(orderId)+'</p>'+
    '<p style="font-size:13px;margin:0 0 5px;"><strong>'+esc(invoiceLabel)+':</strong> '+esc(invoiceNumber)+'</p>'+
    '<p style="font-size:13px;margin:0;"><strong>'+esc(paymentLabel)+':</strong> '+esc(payment)+'</p></td></tr></table>'+
    '<p style="margin:20px 0;"><strong>'+esc(attachmentText)+'</strong></p>'+
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#591c24" style="padding:13px"><a href="'+account+'" style="color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px">'+esc(accountLabel)+'</a></td></tr></table>'+
    '<p>'+esc(tr("Notre équipe reste à votre entière disposition pour toute information complémentaire.","Nuestro equipo queda a su entera disposición para cualquier consulta."))+'</p>'+
    '<p>'+esc(sign).replaceAll("\n","<br>")+'</p></div>';
  const mainText=[title,greeting,intro,amountLabel+": "+paid,reference+": "+orderId,invoiceLabel+": "+invoiceNumber,paymentLabel+": "+payment,attachmentText,accountLabel+": "+account,sign,"The Wine Watchers SL\n"+ADMIN+"\n"+SITE].join("\n\n");
  function doc(body:string,lang:string) {
    return '<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>'+
      '<body style="background:#f5f1eb;margin:0;font:15px/1.5 Arial,sans-serif;color:#302729"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px 8px">'+
      '<table role="presentation" width="100%" bgcolor="#ffffff" cellpadding="0" cellspacing="0" style="max-width:680px;margin:auto;border:1px solid #e8dfd3">'+
      '<tr><td bgcolor="#210e12" align="center" style="padding:24px 12px;color:#e4d0a4">'+
      '<table role="presentation"><tr><td bgcolor="#ffffff" align="center" style="padding:8px 12px"><img width="170" src="'+SITE+'/images/logo-tww.jpg" alt="The Wine Watchers" style="display:block;width:170px;height:auto;color:#210e12"></td></tr></table>'+
      '<p style="margin:12px 0 0;font-size:11px;letter-spacing:2px">FINE &amp; RARE WINES</p></td></tr>'+
      '<tr><td style="padding:26px 22px">'+body+'</td></tr>'+
      '<tr><td bgcolor="#210e12" align="center" style="padding:20px;color:#e4d0a4"><p style="font:19px Georgia,serif;margin:0 0 6px">The Wine Watchers</p>'+
      '<p style="font:13px/1.6 Arial,sans-serif;margin:0">The Wine Watchers SL<br><a style="color:#e4d0a4" href="mailto:'+ADMIN+'">'+ADMIN+'</a><br><a style="color:#e4d0a4" href="'+SITE+'">www.thewinewatchers.com</a></p></td></tr></table></td></tr></table></body></html>';
  }
  // The internal panel never claims that the client accepted the e-mail; this
  // is a frozen message, and the actual two send states are shown in admin.
  const internalLines=[
    "Client : "+customerName,"E-mail : "+customerEmail,"Commande : "+orderId,
    "Facture : "+invoiceNumber,"Mode de règlement : "+bank,
    "Montant enregistré : "+money(cents,false),"Langue : "+(es?"Espagnol":"Français"),
    "Copie du message client. Consultez le suivi des deux envois dans l’administration."
  ];
  const internalHtml='<div lang="fr"><h1 style="font:25px Georgia,serif;color:#591c24;margin:0 0 12px">Paiement confirmé</h1>'+
    '<div style="background:#f7f3ed;border:1px solid #c6b28a;padding:14px"><p style="font-weight:bold;font-size:12px;color:#591c24;margin:0 0 12px">INFORMATIONS INTERNES - TWW</p>'+
    internalLines.map(v=>'<p style="margin:0 0 6px;font-size:13px;overflow-wrap:anywhere">'+esc(v)+'</p>').join("")+
    '<p><a style="color:#591c24;font-weight:bold" href="'+SITE+'/admin/invoices">Consulter les factures</a> · <a style="color:#591c24;font-weight:bold" href="'+SITE+'/admin/orders">Suivre la commande</a></p></div>'+
    '<p style="text-align:center;font-weight:bold;font-size:12px;color:#806b46;margin:25px 0">COPIE DE LA CONFIRMATION CLIENT</p></div>';
  const pdf=renderPlatinePdf({order,items,invoice,spanish:es});
  if(pdf.buffer.byteLength>MAX_PDF_BYTES)throw new Error("Facture PDF trop volumineuse pour un envoi automatique.");
  const filename=(es?"factura-pagada-":"facture-acquittee-")+invoiceNumber.replace(/[^A-Za-z0-9_-]/g,"_")+".pdf";
  return {
    version:1,amountCents:cents,invoiceNumber,
    customer:{to:customerEmail,subject,text:mainText,html:doc(main,es?"es":"fr")},
    admin:{to:ADMIN,subject:"Paiement confirmé - "+invoiceNumber,text:"INFORMATIONS INTERNES TWW\n"+internalLines.join("\n")+"\n\n"+SITE+"/admin/invoices\n\nCOPIE DE LA CONFIRMATION CLIENT\n\n"+mainText,html:doc(internalHtml+main,"fr")},
    attachment:{filename,content:Buffer.from(pdf.buffer).toString("base64")}
  };
}

function snapshotOf(value:unknown):Snapshot|null {
  if(!value||typeof value!=="object"||Array.isArray(value))return null;
  const s=value as Partial<Snapshot>;
  if(s.version!==1||!Number.isSafeInteger(s.amountCents)||!s.invoiceNumber||!s.customer?.to||!s.customer?.html||!s.customer?.subject||!s.customer?.text||s.admin?.to!==ADMIN||!s.admin.html||!s.admin.subject||!s.admin.text||!s.attachment?.filename||!s.attachment.content)return null;
  return s as Snapshot;
}

async function tracking(db:Db,id:string):Promise<Row|null> {
  const {data,error}=await db.from(TABLE).select(TRACKING_COLUMNS).eq("order_id",id).maybeSingle();
  if(error)throw new Error("Suivi des confirmations indisponible.");
  return (data as Row|null)||null;
}

export async function processPaymentConfirmation(orderId:string):Promise<PaymentNotificationResult> {
  let db:Db;
  try {db=orderDb();}catch{return result(null,"unavailable");}
  const lease=randomUUID();
  let row:Tracking|null=null;
  try{
    const claim=await db.rpc("tww_claim_payment_confirmation",{p_order_id:orderId,p_lease_token:lease});
    if(claim.error)return result(null,"unavailable");
    if(!claim.data){
      const existing=await tracking(db,orderId);
      if(existing && paymentNotificationView(existing).state!=="sent"){
        const {data,error}=await db.from("orders").select("payment_status,status").eq("id",orderId).maybeSingle();
        if(error)return result(existing,"unavailable");
        if(!data||data.payment_status!=="paid"||data.status==="cancelled")return result(existing,"not_paid");
      }
      return result(existing);
    }
    row=claim.data as Tracking;
    if(row.order_id!==orderId)return result(null,"unavailable");
  }catch{return result(null,"unavailable");}
  // Only the holder of this lease can update its snapshot and send markers.
  async function save(patch:Row) {
    const {data,error}=await db.from(TABLE).update(patch).eq("order_id",orderId).eq("lease_token",lease).select("order_id").maybeSingle();
    if(error||!data)throw new Error("Impossible d’enregistrer le suivi d’envoi.");
    row={...row!,...patch};
  }
  async function readPaidOrder():Promise<Row> {
    const {data,error}=await db.from("orders").select("*").eq("id",orderId).maybeSingle();
    if(error||!data)throw new Error("Commande introuvable.");
    if(data.payment_status!=="paid"||data.status==="cancelled"||!["card","bank_transfer"].includes(data.payment_method)||data.currency!=="EUR")throw new Error("Paiement non confirmé ou commande incompatible.");
    return data as Row;
  }
  const errors:string[]=[];
  try {
    let order=await readPaidOrder();
    const cents=numCents(order.total_incl_vat);
    const ht=numCents(order.total_excl_vat);
    const vat=numCents(order.vat_amount);
    if(!Number.isSafeInteger(cents)||cents<=0||cents!==numCents(order.total_amount)||!Number.isSafeInteger(ht)||!Number.isSafeInteger(vat)||ht<0||vat<0||ht+vat!==cents)throw new Error("Montant payé à contrôler avant envoi.");
    let snapshot=snapshotOf(row.snapshot);
    if(!snapshot){
      // Never regenerate an already-started message: a different PDF body
      // would break the provider's idempotency contract.
      if(row.snapshot||row.customer_started_at||row.admin_started_at)throw new Error("Message initial indisponible. Vérification manuelle requise.");
      const {data:items,error}=await db.from("order_items").select("*").eq("order_id",orderId).order("created_at",{ascending:true});
      if(error||!items?.length)throw new Error("Lignes de facture indisponibles.");
      const invoice=await issuePaidInvoice(db,orderId);
      if(cents!==numCents(invoice.total_incl_vat)||ht!==numCents(invoice.total_excl_vat)||vat!==numCents(invoice.vat_amount))throw new Error("Montants de la facture et de la commande différents. Vérification requise.");
      snapshot=buildSnapshot(order,invoice,items,cents);
      await save({snapshot,invoice_number:snapshot.invoiceNumber});
    }
    if(snapshot.amountCents!==cents||snapshot.customer.to!==clean(order.customer_email))throw new Error("Données de commande modifiées depuis la préparation. Vérification requise.");
    for(const recipient of ["customer","admin"] as const){
      const label=recipient==="customer"?"Client":"Copie interne";
      const current=recipientState(row!,recipient,Date.now());
      if(current==="accepted")continue;
      if(current==="review"){errors.push(label+" : délai anti-doublon expiré ; vérifier dans Resend.");continue;}
      // Read the persisted payment state again immediately before an external send.
      order=await readPaidOrder();
      if(numCents(order.total_incl_vat)!==snapshot.amountCents||numCents(order.total_amount)!==snapshot.amountCents||clean(order.customer_email)!==snapshot.customer.to)throw new Error("Données de commande modifiées. Aucun envoi supplémentaire.");
      const apiKey=process.env.RESEND_API_KEY;
      if(!apiKey){errors.push(label+" : configuration Resend manquante.");continue;}
      if(!row![recipient+"_started_at"])await save({[recipient+"_started_at"]:new Date().toISOString()});
      const msg=snapshot[recipient];
      try{
        const response=await fetch("https://api.resend.com/emails",{
          method:"POST",
          headers:{Authorization:"Bearer "+apiKey,"Content-Type":"application/json","Idempotency-Key":"tww-paid-v2-"+recipient+"-"+orderId},
          body:JSON.stringify({from:FROM,to:[msg.to],subject:msg.subject,text:msg.text,html:msg.html,attachments:[{filename:snapshot.attachment.filename,content:snapshot.attachment.content}]}),
          signal:AbortSignal.timeout(15000),
        });
        if(!response.ok){errors.push(label+" : Resend n’a pas confirmé l’envoi (HTTP "+response.status+").");continue;}
        const responseData=await response.json().catch(()=>null);
        const accepted=typeof responseData?.id==="string"?responseData.id:"";
        if(!accepted){errors.push(label+" : réponse Resend non identifiable.");continue;}
        // Persist the provider ID immediately; retry with the same key if
        // the connection ends between acceptance and this database write.
        await save({[recipient+"_sent_at"]:new Date().toISOString(),[recipient+"_resend_id"]:accepted});
      }catch{errors.push(label+" : envoi ou suivi non confirmé. Nouvelle tentative protégée possible.");}
    }
  }catch(error){
    errors.push(error instanceof Error?error.message:"Préparation de la confirmation impossible.");
  }
  try{
    const both=row!.customer_sent_at&&row!.customer_resend_id&&row!.admin_sent_at&&row!.admin_resend_id;
    await save({last_error:errors.length?errors.join(" | ").slice(0,600):null,lease_token:null,lease_until:null,...(both?{snapshot:null}:{})});
    return result(row);
  }catch{
    // Do not assume the release succeeded. The lease expires and the same
    // immutable request can be retried without resending accepted messages.
    return result(row,"pending","Paiement enregistré. Le suivi de l’envoi n’a pas pu être finalisé ; réessayez après deux minutes.");
  }
}
