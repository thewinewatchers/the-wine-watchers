import { NextResponse } from "next/server";
import { orderDb, orderAccess } from "@/lib/orderAccess";
import { renderPlatinePdf, orderUsesSpanish } from "@/lib/twwInvoicePdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
      console.error("Erreur lecture commande PDF :", orderError);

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
      console.error("Erreur lecture lignes PDF :", itemsError);

      return NextResponse.json(
        {
          error: "Impossible de charger les lignes de commande.",
        },
        { status: 500 }
      );
    }

    const rendered = renderPlatinePdf({
      order, items: items || [], spanish: orderUsesSpanish(order, request.url),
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
    console.error("Erreur génération PDF de commande :", error);
    return NextResponse.json({error:"Erreur serveur lors de la génération du PDF de commande."},{status:500});
  }
}
