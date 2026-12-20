import { spanishOrder } from "@/lib/twwLocale";
import { NextResponse } from "next/server";
import { orderDb } from "@/lib/orderAccess";
export const runtime = "nodejs";
function reply(body: object, status = 200) { return NextResponse.json(body, {status, headers:{"Cache-Control":"no-store"}}); }
export async function POST(req: Request) {
  try {
    const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return reply({error:"Connexion requise."},401);
    const db = orderDb();
    const {data:auth,error:authError} = await db.auth.getUser(token);
    if(authError || !auth.user) return reply({error:"Session invalide."},401);
    const {orderId} = await req.json();
    if(typeof orderId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)) return reply({error:"Commande invalide."},400);
    const {data:o,error} = await db.from("orders").select("id,total_incl_vat,total_amount,currency,customer_email,payment_method,payment_status,status,stripe_session_id,customer_comment").eq("id",orderId).eq("user_id",auth.user.id).maybeSingle();
    if(error) throw error;
    if(!o) return reply({error:"Commande introuvable."},404);
    if(o.payment_method !== "card" || o.payment_status !== "unpaid" || o.status !== "pending" || o.currency !== "EUR") return reply({error:"Commande non payable."},409);
    const amount = Math.round(Number(o.total_incl_vat)*100);
    if(!Number.isSafeInteger(amount) || amount<=0 || amount!==Math.round(Number(o.total_amount)*100)) return reply({error:"Montant invalide."},409);
    const key=process.env.STRIPE_SECRET_KEY;
    const es=spanishOrder(o.customer_comment)
    const local=process.env.NODE_ENV==="development" && es
    const site=local?"http://localhost:3000":(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/,"")
    const base=site+(es?"/es":"")
    if(local && !key?.startsWith("sk_test_") && !key?.startsWith("rk_test_"))return reply({error:"Stripe en modo de prueba no configurado."},409);
    if(!key) throw new Error("Stripe indisponible");
    const headers={Authorization:`Bearer ${key}`};
    if(o.stripe_session_id) {
      const r=await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(o.stripe_session_id)}`,{headers,cache:"no-store"});
      const s=await r.json();
      if(r.ok && s.status==="open" && s.url && s.amount_total===amount && s.currency==="eur" && s.metadata?.orderId===orderId) return reply({url:s.url});
      return reply({error:"Session de paiement existante. Contactez-nous."},409);
    }
    const params=new URLSearchParams({mode:"payment","payment_method_types[]":"card","line_items[0][quantity]":"1","line_items[0][price_data][currency]":"eur","line_items[0][price_data][unit_amount]":String(amount),"line_items[0][price_data][product_data][name]":es?"Pedido The Wine Watchers":"Commande The Wine Watchers","metadata[orderId]":orderId,success_url:`${base}/paiement/succes?session_id={CHECKOUT_SESSION_ID}`,cancel_url:`${base}/paiement/annule?order_id=${orderId}`});
    params.set("locale",es?"es":"fr")
    params.set("metadata[locale]",es?"es":"fr")
    if(o.customer_email) params.set("customer_email",o.customer_email);
    const r=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{...headers,"Content-Type":"application/x-www-form-urlencoded","Idempotency-Key":`tww-order-${orderId}`},body:params.toString()});
    const s=await r.json();
    if(!r.ok || !s.id || !s.url) return reply({error:"Paiement Stripe indisponible."},502);
    const {data:saved,error:saveError}=await db.from("orders").update({stripe_session_id:s.id}).eq("id",orderId).eq("payment_status","unpaid").is("stripe_session_id",null).select("id").maybeSingle();
    if(saveError) throw saveError;
    if(!saved) { const {data:current}=await db.from("orders").select("stripe_session_id,payment_status").eq("id",orderId).single(); if(current?.stripe_session_id!==s.id || current?.payment_status!=="unpaid") return reply({error:"Commande modifiée."},409); }
    return reply({url:s.url});
  } catch(error) { console.error("Stripe checkout",error); return reply({error:"Impossible de préparer le paiement."},500); }
}
