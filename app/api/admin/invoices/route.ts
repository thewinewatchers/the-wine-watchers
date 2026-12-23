import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";
import { orderDb } from "@/lib/orderAccess";
import { displayedOrderDocumentNumber, orderUsesSpanish } from "@/lib/twwInvoicePdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Row = Record<string, unknown>;
const string = (v: unknown) => String(v ?? "");
const reply = (body: object, status = 200) => NextResponse.json(body, {
  status, headers: { "Cache-Control":"private, no-store", "X-Robots-Tag":"noindex, nofollow" },
});

async function readAll(db: ReturnType<typeof orderDb>, table: "orders" | "invoices", columns: string) {
  const rows: Row[] = [];
  for(let offset=0;;offset+=500) {
    const { data, error } = await db.from(table).select(columns).order("id",{ascending:true}).range(offset,offset+499);
    if(error) throw error;
    const batch = (data || []) as unknown as Row[];
    rows.push(...batch);
    if(batch.length<500)return rows;
  }
}

// Read-only catalogue of documents. It never calls getOrCreateInvoice.
export async function GET(req: NextRequest) {
  if(!verifyAdminSession(req.cookies.get(ADMIN_COOKIE_NAME)?.value)) {
    return reply({error:"Authentification administrateur requise."},401);
  }
  try {
    const db=orderDb();
    const [orders,invoices] = await Promise.all([
      readAll(db,"orders","id,customer_first_name,customer_last_name,customer_email,customer_comment,created_at,total_incl_vat,total_amount,payment_method,payment_status,status"),
      readAll(db,"invoices","id,order_id,invoice_number,invoice_date,customer_email,total_incl_vat,status"),
    ]);
    const byId=new Map(orders.map(order=>[string(order.id),order]));
    const shared = (order?: Row) => ({
      customer:order ? [string(order.customer_first_name),string(order.customer_last_name)].filter(Boolean).join(" ") : "",
      email:string(order?.customer_email),
      paymentMethod:string(order?.payment_method),
      paymentStatus:string(order?.payment_status),
      orderStatus:string(order?.status),
      spanish:order ? orderUsesSpanish(order) : false,
    });
    const documents = orders.map(order=>{
      const id=string(order.id);
      const info=shared(order);
      return {
        key:"order-"+id,
        type:"order" as const,
        number:displayedOrderDocumentNumber(order,info.spanish),
        orderId:id,
        date:string(order.created_at),
        amount:order.total_incl_vat ?? order.total_amount ?? null,
        ...info,
        invoiceStatus:"",
        downloadUrl: "/api/orders/"+encodeURIComponent(id)+"/pdf"+(info.spanish?"?lang=es":""),
        unavailableReason:"",
      };
    });
    const issued=invoices.map(invoice=>{
      const id=string(invoice.id);
      const orderId=string(invoice.order_id);
      const order=byId.get(orderId);
      const info=shared(order);
      // Exactly the same paid gate as the current customer invoice route.
      const canDownload=Boolean(order && order.payment_status==="paid" && id);
      return {
        key:"invoice-"+id,
        type:"invoice" as const,
        number:string(invoice.invoice_number),
        orderId,
        date:string(invoice.invoice_date),
        amount:invoice.total_incl_vat ?? null,
        ...info,
        email:info.email||string(invoice.customer_email),
        invoiceStatus:string(invoice.status),
        downloadUrl:canDownload?"/api/admin/invoices/"+encodeURIComponent(id):null,
        unavailableReason:!order?"Commande liée indisponible.":!canDownload?"Paiement non confirmé.":"",
      };
    });
    const all=[...issued,...documents].sort((a,b)=>
      (Date.parse(b.date)||0)-(Date.parse(a.date)||0) || a.key.localeCompare(b.key));
    return reply({documents:all,invoiceCount:issued.length,orderCount:documents.length});
  } catch {
    return reply({error:"Impossible de charger les factures et documents de commande."},500);
  }
}
