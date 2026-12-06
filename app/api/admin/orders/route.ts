import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";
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
export async function GET(req: NextRequest) {
  if(!authorized(req)) return reply({error:"Authentification requise."},401);
  try {
    const client=db();
    const [orders,items]=await Promise.all([
      readAll(client,"orders","id,customer_first_name,customer_last_name,customer_email,customer_phone,customer_address,customer_postal_code,customer_city,customer_country,customer_comment,total_amount,currency,status,payment_status,payment_method,bank_transfer_reference,bank_transfer_instructions,created_at",false),
      readAll(client,"order_items","id,order_id,wine_id,wine_slug,wine_name,producer,appellation,vintage,bottle_size,packaging,image,quantity,unit_price,total_price",true)
    ]);
    return reply({orders,items});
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
    return reply(data);
  } catch {return reply({error:"Modification impossible."},500);}
}
