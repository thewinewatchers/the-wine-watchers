import { orderDb } from "@/lib/orderAccess";

export type InvoiceRow = Record<string, unknown>;

// The database serializes issuance and returns the pre-existing invoice if any.
// The invoice-number format and stored monetary inputs are unchanged.
export async function issuePaidInvoice(db: ReturnType<typeof orderDb>, orderId: string): Promise<InvoiceRow> {
  const {data,error}=await db.rpc("tww_issue_paid_invoice",{p_order_id:orderId});
  if(error || !data || typeof data!=="object" || Array.isArray(data)) {
    throw new Error("Impossible de créer ou retrouver la facture. Vérifiez le suivi Supabase.");
  }
  const row=data as InvoiceRow;
  if(String(row.order_id||"")!==orderId || !String(row.invoice_number||"").trim()) {
    throw new Error("La référence de la facture n’a pas pu être confirmée.");
  }
  return row;
}
