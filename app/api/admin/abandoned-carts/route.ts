import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
function authorize(request: NextRequest) {
  if (!verifyAdminSession(request.cookies.get(ADMIN_COOKIE_NAME)?.value))
    return json({ error: "Authentification administrateur requise." }, 401);
  if (request.method !== "GET" && request.headers.get("origin") !== request.nextUrl.origin)
    return json({ error: "Origine non autorisée." }, 403);
  return null;
}
function database() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configuration Supabase manquante.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function cartId(request: NextRequest) {
  const body = await request.json().catch(() => null);
  return typeof body?.cartId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.cartId) ? body.cartId : null;
}
export async function GET(request: NextRequest) {
  const denied = authorize(request); if (denied) return denied;
  try {
    const db = database();
    const carts = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await db.from("abandoned_carts").select("id,customer_email,cart,total_amount,status,last_activity_at,created_at").eq("status", "open").order("last_activity_at", { ascending: false }).order("id").range(offset, offset + 499);
      if (error) throw error;
      carts.push(...(data || []));
      if (!data || data.length < 500) break;
    }
    return json({ carts });
  } catch (error) { console.error("Lecture paniers", error); return json({ error: "Impossible de charger les paniers." }, 500); }
}
export async function DELETE(request: NextRequest) {
  const denied = authorize(request); if (denied) return denied;
  try {
    const id = await cartId(request); if (!id) return json({ error: "Identifiant invalide." }, 400);
    const { data, error } = await database().from("abandoned_carts").delete().eq("id", id).eq("status", "open").select("id");
    if (error) throw error;
    if (!data?.length) return json({ error: "Panier ouvert introuvable." }, 404);
    return json({ success: true });
  } catch (error) { console.error("Suppression panier", error); return json({ error: "Impossible de supprimer le panier." }, 500); }
}
export async function POST(request: NextRequest) {
  const denied = authorize(request); if (denied) return denied;
  try {
    const id = await cartId(request); if (!id) return json({ error: "Identifiant invalide." }, 400);
    const { data, error } = await database().from("abandoned_carts").select("customer_email").eq("id", id).eq("status", "open").maybeSingle();
    if (error) throw error;
    if (!data) return json({ error: "Panier ouvert introuvable." }, 404);
    const email = String(data.customer_email || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Adresse client invalide." }, 400);
    const key = process.env.RESEND_API_KEY; if (!key) throw new Error("Configuration Resend manquante.");
    const result = await new Resend(key).emails.send({
      from: "The Wine Watchers <contact@thewinewatchers.com>", to: email,
      subject: "Votre sélection de vins vous attend",
      html: `<p>Bonjour,</p><p>Nous avons remarqué que vous aviez laissé une sélection de vins dans votre panier.</p><p>Si vous souhaitez finaliser votre commande, vous pouvez revenir sur notre boutique.</p><p>Nous restons à votre disposition pour toute question ou conseil.</p><p>Cordialement,<br/>The Wine Watchers</p>`,
    });
    if (result.error || !result.data?.id) throw new Error("Envoi Resend non confirmé.");
    return json({ success: true, cartId: id });
  } catch (error) { console.error("Relance panier", error); return json({ error: "Impossible d’envoyer l’email." }, 500); }
}
