import { processPaymentConfirmation } from "@/lib/twwPaymentConfirmation";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const key = process.env.STRIPE_SECRET_KEY;
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!key || !secret || !url || !serviceKey) return reply({ error: "Configuration indisponible." }, 500);
    const stripe = new Stripe(key);
    const signature = request.headers.get("stripe-signature");
    if (!signature) return reply({ error: "Signature manquante." }, 400);
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
    } catch {
      return reply({ error: "Signature invalide." }, 400);
    }
    if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") return reply({ received: true });
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.mode !== "payment" || session.payment_status !== "paid") return reply({ received: true });
    const id = session.metadata?.orderId;
    if (!id) return reply({ received: true });
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return reply({ error: "Commande invalide." }, 409);
    const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: o, error } = await db.from("orders").select("id,total_incl_vat,total_amount,currency,payment_method,payment_status,status,stripe_session_id,customer_comment,customer_email,stripe_payment_intent_id").eq("id", id).maybeSingle();
    if (error) throw error;
    const amount = Math.round(Number(o?.total_incl_vat) * 100);
    if (!o || o.payment_method !== "card" || o.currency !== "EUR" || session.currency !== "eur" || !Number.isSafeInteger(amount) || amount <= 0 || amount !== Math.round(Number(o.total_amount) * 100) || session.amount_total !== amount || o.stripe_session_id !== session.id) {
      console.error("Stripe: rapprochement impossible", event.id, id);
      return reply({ error: "Rapprochement de paiement requis." }, 409);
    }
    const intent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
    const acknowledgePaid=async(newlyPaid:boolean)=>{
      const result=await processPaymentConfirmation(id);
      // The queue contains only future real payment transitions; historical
      // already-paid orders are never re-notified by a webhook retry.
      if(result.state==="sent" || (result.state==="not_tracked" && !newlyPaid) ||
         (result.state==="review" && !result.notification?.canRetry)) return reply({received:true});
      return reply({error:"Notification en attente."},503);
    };
    if (o.payment_status === "paid") {
      // Only a matching previously reconciled intent may resume notification.
      if(intent && o.stripe_payment_intent_id===intent)return await acknowledgePaid(false);
      return reply({received:true});
    }
    if (o.payment_status !== "unpaid" || o.status !== "pending") return reply({ error: "Etat de commande incompatible." }, 409);
    if (!intent) return reply({ error: "Paiement non identifiable." }, 409);
    const { data: updated, error: updateError } = await db.from("orders").update({ status: "paid", payment_status: "paid", stripe_payment_intent_id: intent }).eq("id", id).eq("stripe_session_id", session.id).eq("payment_method", "card").eq("payment_status", "unpaid").eq("status", "pending").eq("total_incl_vat", o.total_incl_vat).eq("total_amount", o.total_amount).eq("currency", "EUR").select("id").maybeSingle();
    if (updateError) throw updateError;
    if (!updated) return reply({ error: "Commande modifiee, nouvelle verification requise." }, 503);
    return await acknowledgePaid(true);
  } catch (error) {
    console.error("Erreur webhook Stripe", error);
    return reply({ error: "Erreur serveur webhook Stripe." }, 500);
  }
}
