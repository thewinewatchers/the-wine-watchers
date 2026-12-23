import { NextResponse } from "next/server";
import { orderDb, orderAccess } from "@/lib/orderAccess";
import { renderPlatinePdf, orderUsesSpanish } from "@/lib/twwInvoicePdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function todayInvoicePrefix() {
  const now = new Date();
  return `F-${now.getFullYear()}`;
}

async function getOrCreateInvoice(order: any) {
  const supabase = orderDb();
  const { data: existingInvoice } = await supabase
    .from("invoices")
    .select("*")
    .eq("order_id", order.id)
    .maybeSingle();

  if (existingInvoice) return existingInvoice;

  const prefix = todayInvoicePrefix();

  const { count } = await supabase
    .from("invoices")
    .select("id", { count: "exact", head: true });

  const nextNumber = String((count || 0) + 1).padStart(5, "0");
  const invoiceNumber = `${prefix}-${nextNumber}`;

  const { data: newInvoice, error } = await supabase
    .from("invoices")
    .insert({
      order_id: order.id,
      invoice_number: invoiceNumber,
      customer_email: order.customer_email,
      total_excl_vat: Number(order.total_excl_vat || 0),
      vat_amount: Number(order.vat_amount || 0),
      total_incl_vat: Number(order.total_incl_vat || order.total_amount || 0),
      status: "issued",
    })
    .select("*")
    .single();

  if (error) throw error;

  return newInvoice;
}

export async function GET(
  request: Request,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  try {
    const access = await orderAccess(request);
    if (!access) return NextResponse.json({error:"Authentification requise."},{status:401});
    const supabase = orderDb();
    const params = await context.params;
    const orderId = String(params.id || "").trim();

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)) {
      return NextResponse.json(
        { error: "Commande introuvable." },
        { status: 404 }
      );
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (orderError) {
      return NextResponse.json(
        {
          error: "Erreur Supabase lors de la lecture de la commande.",
        },
        { status: 500 }
      );
    }

    if (!order || (!access.admin && order.user_id !== access.userId)) {
      return NextResponse.json(
        {
          error: "Commande non trouvée.",
          searchedId: orderId,
        },
        { status: 404 }
      );
    }

    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });

    if (itemsError) {
      return NextResponse.json(
        {
          error: "Impossible de charger les lignes de commande.",
        },
        { status: 500 }
      );
    }

    if (order.payment_status !== "paid") return NextResponse.json({error:"Paiement non confirmé."},{status:409});
    const invoice = await getOrCreateInvoice(order);
    const rendered = renderPlatinePdf({
      order, items: items || [], invoice, spanish: orderUsesSpanish(order, request.url),
    });

    return new NextResponse(rendered.buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="${rendered.filename}"`,
      },
    });
  } catch (error) {
    console.error("Erreur génération facture PDF :", error);
    return NextResponse.json({error:"Erreur serveur lors de la génération de la facture PDF."},{status:500});
  }
}
