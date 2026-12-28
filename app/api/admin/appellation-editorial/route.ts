import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";
import { zona } from "@/app/es/rutas";
import { defaultFrChoices, defaultEsChoices, frEditorialDefaults, esEditorialDefaults } from "@/lib/editorial/appellationDefaults";
import { editorialFields, editorialKeyPattern, parseEditorial, type EditorialLocale, type EditorialChoice } from "@/lib/editorial/editorialFields";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configuration Supabase absente.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function authenticated(request: NextRequest) {
  return verifyAdminSession(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
}

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    const host = request.headers.get("host") || new URL(request.url).host;
    return (parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.host === host;
  } catch { return false; }
}

async function choices(db: ReturnType<typeof adminClient>) {
  const fr = defaultFrChoices();
  const es = new Map(defaultEsChoices().map(item => [item.slug, item]));
  // Spanish catalogue routes can exist even without a static zonas.json entry.
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db.from("wines").select("appellation")
      .or("hidden_from_site.eq.false,hidden_from_site.is.null").order("id").range(offset, offset + pageSize - 1);
    if (error) throw new Error("Impossible de charger le catalogue.");
    for (const wine of data || []) {
      const slug = zona(wine.appellation);
      if (slug && editorialKeyPattern.test(slug) && !es.has(slug)) {
        es.set(slug, { slug, name: String(wine.appellation || slug) });
      }
    }
    if (!data || data.length < pageSize) break;
  }
  return { fr, es: Array.from(es.values()) };
}

async function resolve(db: ReturnType<typeof adminClient>, locale: unknown, slug: unknown): Promise<EditorialChoice | undefined> {
  if ((locale !== "fr" && locale !== "es") || typeof slug !== "string" || !editorialKeyPattern.test(slug)) return undefined;
  if (locale === "fr") return defaultFrChoices().find(item => item.slug === slug);
  return (await choices(db)).es.find(item => item.slug === slug);
}

export async function GET(request: NextRequest) {
  if (!authenticated(request)) return reply({ error: "Session administrateur requise." }, 401);
  try {
    const db = adminClient();
    const slug = request.nextUrl.searchParams.get("slug");
    const locale = request.nextUrl.searchParams.get("locale");
    if (!slug && !locale) return reply(await choices(db));
    const choice = await resolve(db, locale, slug);
    if (!choice) return reply({ error: "Page appellation non reconnue." }, 404);
    const { data, error } = await db.from("appellation_editorial").select("content, updated_at")
      .eq("slug", choice.slug).eq("locale", locale).maybeSingle();
    if (error) return reply({ error: "Lecture Supabase impossible." }, 500);
    return reply({
      choice,
      defaults: locale === "fr" ? frEditorialDefaults(choice.slug) : esEditorialDefaults(choice.slug, choice.name),
      saved: parseEditorial(data?.content),
      updatedAt: data?.updated_at || null,
    });
  } catch {
    return reply({ error: "Impossible de charger l’éditeur." }, 500);
  }
}

export async function PATCH(request: NextRequest) {
  if (!authenticated(request)) return reply({ error: "Session administrateur requise." }, 401);
  if (!sameOrigin(request)) return reply({ error: "Origine de la requête refusée." }, 403);
  if (!request.headers.get("content-type")?.includes("application/json")) return reply({ error: "Format JSON requis." }, 415);
  try {
    const raw = await request.text();
    if (raw.length > 200000) return reply({ error: "Contenu trop volumineux." }, 413);
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ error: "Contenu invalide." }, 400);
    const { slug, locale, content, expectedUpdatedAt } = body;
    if (!content || typeof content !== "object" || Array.isArray(content) ||
        (expectedUpdatedAt !== null && (typeof expectedUpdatedAt !== "string" || !Number.isFinite(Date.parse(expectedUpdatedAt))))) {
      return reply({ error: "Contenu ou version invalide." }, 400);
    }
    for (const key of Object.keys(content)) {
      const field = editorialFields.find(item => item[0] === key);
      if (!field || typeof content[key] !== "string" || content[key].length > field[2]) {
        return reply({ error: "Champ inconnu ou trop long : " + key }, 400);
      }
    }
    const db = adminClient();
    const choice = await resolve(db, locale, slug);
    if (!choice) return reply({ error: "Page appellation non reconnue." }, 404);
    const record = {
      slug: choice.slug, locale: locale as EditorialLocale,
      content: parseEditorial(content), updated_at: new Date().toISOString(),
    };
    const result = expectedUpdatedAt === null
      ? await db.from("appellation_editorial").insert(record).select("updated_at").single()
      : await db.from("appellation_editorial").update({ content: record.content, updated_at: record.updated_at })
        .eq("slug", record.slug).eq("locale", record.locale).eq("updated_at", expectedUpdatedAt).select("updated_at").maybeSingle();
    if (result.error?.code === "23505" || (!result.error && !result.data)) {
      return reply({ error: "Le contenu a changé depuis son chargement. Recharge la page avant de réessayer." }, 409);
    }
    if (result.error || !result.data) return reply({ error: "Écriture Supabase impossible." }, 500);
    try { revalidatePath((locale === "es" ? "/es" : "") + "/appellation/" + choice.slug); }
    catch { console.warn("Revalidation appellation différée."); }
    return reply({ success: true, updatedAt: result.data.updated_at });
  } catch {
    return reply({ error: "Enregistrement impossible." }, 500);
  }
}
