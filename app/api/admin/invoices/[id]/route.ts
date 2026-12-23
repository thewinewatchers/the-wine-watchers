import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";
import { orderDb } from "@/lib/orderAccess";
import { orderUsesSpanish, renderPlatinePdf } from "@/lib/twwInvoicePdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const PRIVATE = { "Cache-Control":"private, no-store", "X-Robots-Tag":"noindex, nofollow" };
const reply=(body:object,status:number)=>NextResponse.json(body,{status,headers:PRIVATE});

// Downloads an existing invoice row by its primary key. No creation or mutation.
export async function GET(req: NextRequest, context: {params:Promise<{id:string}>}) {
  if(!verifyAdminSession(req.cookies.get(ADMIN_COOKIE_NAME)?.value)) {
    return reply({error:"Authentification administrateur requise."},401);
  }
  try {
    const id=String((await context.params).id||"").trim();
    if(!/^[A-Za-z0-9_-]{1,128}$/.test(id))return reply({error:"Facture introuvable."},404);
    const db=orderDb();
    const {data:invoice,error:invoiceError}=await db.from("invoices").select("*").eq("id",id).maybeSingle();
    if(invoiceError)throw invoiceError;
    if(!invoice)return reply({error:"Facture introuvable."},404);
    const orderId=String(invoice.order_id||"");
    const {data:order,error:orderError}=await db.from("orders").select("*").eq("id",orderId).maybeSingle();
    if(orderError)throw orderError;
    if(!order)return reply({error:"Commande liée introuvable."},404);
    if(order.payment_status!=="paid")return reply({error:"Paiement non confirmé."},409);
    const {data:items,error:itemsError}=await db.from("order_items").select("*").eq("order_id",orderId).order("created_at",{ascending:true});
    if(itemsError)throw itemsError;
    const rendered=renderPlatinePdf({order,items:items||[],invoice,spanish:orderUsesSpanish(order)});
    return new NextResponse(rendered.buffer,{
      status:200,headers:{...PRIVATE,"Content-Type":"application/pdf","Content-Disposition":`attachment; filename="${rendered.filename}"`},
    });
  } catch {
    return reply({error:"Impossible de télécharger cette facture."},500);
  }
}
