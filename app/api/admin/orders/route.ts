import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";
import { paymentNotificationView, processPaymentConfirmation } from "@/lib/twwPaymentConfirmation";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: object, status = 200) => NextResponse.json(body, {status, headers:{"Cache-Control":"no-store"}});
const authorized = (req: NextRequest) => verifyAdminSession(req.cookies.get(ADMIN_COOKIE_NAME)?.value);
const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {auth:{persistSession:false,autoRefreshToken:false}});
async function readAll(client: ReturnType<typeof db>, table: "orders" | "order_items", columns: string, ascending: boolean) {
  const rows: unknown[] = [];
  for (let offset=0;;offset+=500) {
    const {data,error} = await client.from(table).select(columns).order("created_at",{ascending}).order("id",{ascending:true}).range(offset,offset+499);
    if(error) throw error;
    rows.push(...data);
    if(data.length<500) return rows;
  }
}
// Only expose notification status, never the saved PDF/email payload.
async function readNotificationTracking(client: ReturnType<typeof db>) {
  const rows: Record<string,unknown>[]=[];
  for(let offset=0;;offset+=500) {
    const {data,error}=await client.from("tww_payment_confirmations")
      .select("order_id,invoice_number,customer_started_at,customer_sent_at,customer_resend_id,admin_started_at,admin_sent_at,admin_resend_id,last_error,lease_until")
      .order("order_id",{ascending:true}).range(offset,offset+499);
    if(error)throw error;
    const batch=(data||[]) as unknown as Record<string,unknown>[];
    rows.push(...batch);
    if(batch.length<500)return rows;
  }
}
function notificationFields(result: Awaited<ReturnType<typeof processPaymentConfirmation>>) {
  return {paymentNotification:result.notification,paymentNotificationState:result.state,paymentNotificationMessage:result.message};
}
export async function GET(req: NextRequest) {
  if(!authorized(req)) return reply({error:"Authentification requise."},401);
  try {
    const client=db();
    const [orders,items]=await Promise.all([
      readAll(client,"orders","id,customer_first_name,customer_last_name,customer_email,customer_phone,customer_address,customer_postal_code,customer_city,customer_country,customer_comment,total_amount,currency,status,payment_status,payment_method,bank_transfer_reference,bank_transfer_instructions,created_at",false),
      readAll(client,"order_items","id,order_id,wine_id,wine_slug,wine_name,producer,appellation,vintage,bottle_size,packaging,image,quantity,unit_price,total_price",true)
    ]);
    let paymentNotificationTrackingAvailable=true;
    let tracked: Record<string,unknown>[]=[];
    try{tracked=await readNotificationTracking(client);}catch{paymentNotificationTrackingAvailable=false;}
    const map=new Map(tracked.map(value=>[String(value.order_id),paymentNotificationView(value)]));
    const withTracking=(orders as Record<string,unknown>[]).map(order=>({...order,payment_notification:map.get(String(order.id))||null}));
    return reply({orders:withTracking,items,paymentNotificationTrackingAvailable});
  } catch {return reply({error:"Chargement impossible."},500);}
}
export async function PATCH(req: NextRequest) {
  if(!authorized(req)) return reply({error:"Authentification requise."},401);
  if(req.headers.get("origin")!==new URL(req.url).origin) return reply({error:"Requête interdite."},403);
  try {
    const {orderId,nextStatus}=await req.json();
    if(typeof orderId!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId) || !["paid","bank_transfer_pending"].includes(nextStatus)) return reply({error:"Paramètres invalides."},400);
    const {data,error}=await db().from("orders").update({status:nextStatus,payment_status:nextStatus==="paid"?"paid":"unpaid"}).eq("id",orderId).eq("payment_method","bank_transfer").neq("status","cancelled").select("id,status,payment_status").maybeSingle();
    if(error) throw error;
    if(!data) return reply({error:"Commande non modifiable."},409);
    // A mail failure must never undo a payment already recorded.
    if(nextStatus==="paid"){
      try {
        const result=await processPaymentConfirmation(orderId);
        return reply({...data,...notificationFields(result)});
      }catch{
        return reply({...data,paymentNotification:null,paymentNotificationState:"unavailable",paymentNotificationMessage:"Paiement enregistré. Le traitement de la confirmation est indisponible ; actualisez la page."});
      }
    }
    return reply(data);
  } catch {return reply({error:"Modification impossible."},500);}
}

// Manual recovery of a previously queued payment confirmation, not a way to
// create a new paid order or to send mail for historical untracked orders.
export async function POST(req: NextRequest) {
  if(!authorized(req))return reply({error:"Authentification requise."},401);
  if(req.headers.get("origin")!==new URL(req.url).origin)return reply({error:"Requête interdite."},403);
  try {
    const {orderId,action}=await req.json();
    if(action!=="retry_payment_confirmation"||typeof orderId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId))return reply({error:"Paramètres invalides."},400);
    const {data,error}=await db().from("orders").select("id,payment_status,status").eq("id",orderId).maybeSingle();
    if(error)throw error;
    if(!data||data.payment_status!=="paid"||data.status==="cancelled")return reply({error:"Le paiement doit être confirmé."},409);
    const result=await processPaymentConfirmation(orderId);
    return reply(notificationFields(result));
  }catch{return reply({error:"Impossible de reprendre l’envoi."},500);}
}

