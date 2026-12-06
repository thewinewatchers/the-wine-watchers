import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const COOKIE = "tww_cart_session_v2";
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // Ce lot est exclusivement destinÃ© au projet de test.
  if (!url || new URL(url).hostname !== "xrsnzxocoyoqghgaccxa.supabase.co" || !key) throw new Error("Projet de production requis");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
function reply(body: object, status = 200) { return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } }); }
function session(req: NextRequest) { const s = req.cookies.get(COOKIE)?.value; return s && /^[a-f0-9]{64}$/.test(s) ? s : null; }
function sameOrigin(req: NextRequest) { return req.headers.get("origin") === new URL(req.url).origin && (req.headers.get("content-type") || "").split(";")[0] === "application/json"; }
export async function GET(req: NextRequest) {
  const wineId = req.nextUrl.searchParams.get("wineId");
  if (!uuid(wineId)) return reply({ error: "Vin invalide" }, 400);
  try { const {data,error} = await db().rpc("tww_available_stock_v2", {p_wine_id:wineId}); if(error) throw error; return reply({availableStock:Number(data)}); } catch { return reply({error:"Stock indisponible"},503); }
}
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return reply({error:"RequÃªte interdite"},403);
  try {
    const body = await req.json();
    if (!body || !uuid(body.wineId) || !Number.isSafeInteger(body.quantity) || body.quantity < 1 || body.quantity > 2147483647) return reply({error:"QuantitÃ© ou vin invalide"},400);
    const sid = session(req) || randomBytes(32).toString("hex");
    const {data,error} = await db().rpc("tww_reserve_stock_v2", {p_wine_id:body.wineId,p_session_id:sid,p_quantity:body.quantity});
    if(error || !data || typeof data.ok !== "boolean") throw new Error("RÃ©servation impossible");
    const res = reply(data, data.ok ? 200 : 409);
    if(data.ok) res.cookies.set(COOKIE,sid,{httpOnly:true,secure:process.env.NODE_ENV === "production",sameSite:"strict",path:"/",maxAge:86400});
    return res;
  } catch { return reply({error:"RÃ©servation impossible"},503); }
}
export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req)) return reply({error:"RequÃªte interdite"},403);
  try {
    const body = await req.json();
    if (!body || (body.wineId !== undefined && !uuid(body.wineId))) return reply({error:"Vin invalide"},400);
    const sid = session(req); if(!sid) return reply({ok:true,released:0});
    const {data,error} = await db().rpc("tww_release_stock_v2",{p_session_id:sid,p_wine_id:body.wineId ?? null});
    if(error) throw error; return reply({ok:true,released:data});
  } catch { return reply({error:"LibÃ©ration impossible"},503); }
}
