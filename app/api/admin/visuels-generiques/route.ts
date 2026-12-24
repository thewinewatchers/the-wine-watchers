import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";
import { normalizePhotoSet } from "@/lib/winePhotoRules";
import type { VisualWine } from "@/lib/illustrativeVisuals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const SELECT = "id,name,vintage,producer,packaging,slug,image,additional_images,image_is_illustrative,hidden_from_site";
const MAX_BATCH = 40;

function db() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
function authenticated(req: NextRequest) {
  return verifyAdminSession(req.cookies.get(ADMIN_COOKIE_NAME)?.value);
}
type RawRow = {
  id: string | number;
  name?: string | null;
  vintage?: string | number | null;
  producer?: string | null;
  packaging?: string | null;
  slug?: string | null;
  image: string | null;
  additional_images: unknown;
  image_is_illustrative: boolean;
  hidden_from_site?: boolean | null;
};
function token(row: RawRow): string {
  return createHash("sha256").update(JSON.stringify([
    String(row.id), row.image, row.additional_images, row.image_is_illustrative,
  ])).digest("hex");
}
function toVisual(row: RawRow): VisualWine {
  return {
    id: String(row.id), name: row.name || "Vin", vintage: String(row.vintage ?? ""),
    producer: row.producer || "", packaging: row.packaging || "", slug: row.slug || "",
    ...normalizePhotoSet(row),
    image_is_illustrative: row.image_is_illustrative === true,
    hidden_from_site: row.hidden_from_site === true, token: token(row),
  };
}
export async function GET(req: NextRequest) {
  if (!authenticated(req)) return reply({ error: "Authentification requise." }, 401);
  try {
    const client = db();
    const rows: VisualWine[] = [];
    for (let offset = 0; offset < 20000; offset += 500) {
      const { data, error } = await client.from("wines").select(SELECT)
        .order("id", { ascending: true }).range(offset, offset + 499);
      if (error) throw error;
      const batch = (data || []) as RawRow[];
      rows.push(...batch.map(toVisual));
      if (batch.length < 500) return reply({ rows });
    }
    return reply({ error: "Catalogue trop volumineux pour cette liste." }, 503);
  } catch (error) {
    console.error("Chargement visuels génériques", error);
    return reply({ error: "Impossible de charger les visuels." }, 500);
  }
}

type Selection = { id: string; token: string };
type Result = { id: string; status: "updated" | "unchanged" | "conflict" | "error" };
function validSelection(value: unknown): value is Selection {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === "string" && /^[a-zA-Z0-9-]{1,128}$/.test(row.id) &&
    typeof row.token === "string" && /^[0-9a-f]{64}$/.test(row.token);
}
export async function POST(req: NextRequest) {
  if (!authenticated(req)) return reply({ error: "Authentification requise." }, 401);
  if (req.headers.get("origin") !== req.nextUrl.origin) return reply({ error: "Origine interdite." }, 403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reply({ error:"Format invalide." }, 400);
  if (Number(req.headers.get("content-length") || 0) > 65536) return reply({ error:"Envoi trop volumineux." }, 413);
  let body: { illustrative?: unknown; rows?: unknown };
  try { body = await req.json(); } catch { return reply({ error:"Envoi invalide." }, 400); }
  if (!body || typeof body.illustrative !== "boolean" || !Array.isArray(body.rows) ||
      !body.rows.length || body.rows.length > MAX_BATCH || !body.rows.every(validSelection) ||
      new Set(body.rows.map((row) => row.id)).size !== body.rows.length) {
    return reply({ error: "Sélection invalide." }, 400);
  }
  const desired = body.illustrative;
  const selection = body.rows as Selection[];
  try {
    const client = db();
    const { data, error } = await client.from("wines").select(SELECT).in("id", selection.map((row) => row.id));
    if (error) throw error;
    const byId = new Map(((data || []) as RawRow[]).map((row) => [String(row.id), row]));
    const results: Result[] = [];
    const pending: RawRow[] = [];
    for (const item of selection) {
      const row = byId.get(item.id);
      if (!row || token(row) !== item.token) results.push({ id: item.id, status: "conflict" });
      else if (row.image_is_illustrative === desired) results.push({ id: item.id, status: "unchanged" });
      else pending.push(row);
    }
    // Deliberately update only the flag. Recheck the complete gallery above and
    // use optimistic guards for the primary image and previous flag on each write.
    // Small parallel batches limit the time spent on large selections.
    for (let offset = 0; offset < pending.length; offset += 5) {
      const batch = await Promise.all(pending.slice(offset, offset + 5).map(async (row): Promise<Result> => {
        const id = String(row.id);
        try {
          let query = client.from("wines").update({ image_is_illustrative: desired })
            .eq("id", id).eq("image_is_illustrative", row.image_is_illustrative);
          query = row.image === null ? query.is("image", null) : query.eq("image", row.image);
          const { data: updated, error: failure } = await query.select("id").maybeSingle();
          if (failure) { console.error("Mise à jour visuel", failure); return { id, status: "error" }; }
          return { id, status: updated ? "updated" : "conflict" };
        } catch { return { id, status: "error" }; }
      }));
      results.push(...batch);
    }
    return reply({ results });
  } catch (error) {
    console.error("Mise à jour des visuels", error);
    return reply({ error: "Impossible de vérifier la sélection. Actualisez avant de réessayer." }, 500);
  }
}
