import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";
import { compareCatalogueWines } from "@/lib/catalogueSort";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: object, status = 200) => NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req: NextRequest) {
 if (!verifyAdminSession(req.cookies.get(ADMIN_COOKIE_NAME)?.value || "")) return reply({error:"Authentification requise"},401);
 if (req.headers.get("origin") !== new URL(req.url).origin) return reply({error:"Origine interdite"},403);
 try {
 const {action,args=[],payload} = await req.json();
 const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
 switch(action) {
 case "session": return reply({data:true});
 case "q0": {
 const query = db.from("appellations").select("id, name, region, category, active, created_at");
 query.order("name",{ascending:true});
 const {data,error} = await query;
 if(error) throw error; return reply({data}); }
 case "q1": {
 const query = db.from("wines").select("appellation");
 const {data,error} = await query;
 if(error) throw error; return reply({data}); }
 case "q2": {
 const pageSize = 500;
 const allWines = [];
 for (let offset = 0; ; offset += pageSize) {
   const {data,error} = await db.from("wines")
     .select("id, slug, name, producer, region, appellation, category, vintage, price, compare_at_price, image, bottle_size, packaging, weight_kg, hidden_from_site, created_at")
     .order("id",{ascending:true})
     .range(offset,offset+pageSize-1);
   if(error) throw error;
   const batch = data ?? [];
   allWines.push(...batch);
   if(batch.length < pageSize) break;
 }
 return reply({data:allWines.sort(compareCatalogueWines)}); }
 case "q3": {
 const query = db.from("producers").select("name");
 query.eq("active",true);
 query.order("name",{ascending:true});
 const {data,error} = await query;
 if(error) throw error; return reply({data}); }
 case "q4": {
 const query = db.from("appellations").select("name");
 query.eq("active",true);
 query.order("name",{ascending:true});
 const {data,error} = await query;
 if(error) throw error; return reply({data}); }
 case "q5": {
 const query = db.from("wines").select("*");
 query.order("id",{ascending:true});
 const offset = args[0], size = args[1]; if (!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(size)||size<1||size>1000) return reply({error:"Pagination invalide"},400); const {data,error} = await query.range(offset,offset+size-1);
 if(error) throw error; return reply({data}); }
 case "q6": {
 const query = db.from("wines").select("*");
 query.eq("id",args[0]);
 const {data,error} = await query.maybeSingle();
 if(error) throw error; return reply({data}); }
 case "q7": {
 const query = db.from("producers").select("name");
 query.eq("active",true);
 query.order("name",{ascending:true});
 const {data,error} = await query;
 if(error) throw error; return reply({data}); }
 case "q8": {
 const query = db.from("appellations").select("name");
 query.eq("active",true);
 query.order("name",{ascending:true});
 const {data,error} = await query;
 if(error) throw error; return reply({data}); }
 case "q9": {
 const field = args[0]; if (!["description","story","nose","palate","serving_temperature","aging_potential","tasting_notes","pairing","meta_content","seo_title","seo_description"].includes(field)) return reply({error:"Champ invalide"},400);
 const query = db.from("wines").select(field);
 query.eq("id",args[1]);
 const {data,error} = await query.maybeSingle();
 if(error) throw error; return reply({data}); }
 case "q10": {
 const query = db.from("shipping_rates").select("*");
 query.order("country_code",{ascending:true});
 query.order("min_weight_kg",{ascending:true});
 const {data,error} = await query;
 if(error) throw error; return reply({data}); }
 case "q11": {
 const query = db.from("site_pages").select("id, slug, name, page_title, is_active, updated_at");
 query.order("name",{ascending:true});
 const {data,error} = await query;
 if(error) throw error; return reply({data}); }
 case "q12": {
 const query = db.from("producers").select("id, name, region, category, active, created_at");
 query.order("name",{ascending:true});
 const {data,error} = await query;
 if(error) throw error; return reply({data}); }
 case "q13": {
 const query = db.from("wines").select("producer");
 const {data,error} = await query;
 if(error) throw error; return reply({data}); }
 case "q14": {
 const query = db.from("wines").select("id, slug, name, producer, region, appellation, country, image, price, stock, seo_title, seo_description, description, story, tasting_notes, hidden_from_site");
 query.order("name",{ascending:true});
 const {data,error} = await query;
 if(error) throw error; return reply({data}); }
 case "image": { if(typeof payload?.slug !== "string" || typeof payload?.image !== "string") return reply({error:"Image invalide"},400); const {error}=await db.from("wines").update({image:payload.image}).eq("slug",payload.slug); if(error) throw error; return reply({data:null}); }
 case "import": { const allowed = [
  "slug",
  "name",
  "region",
  "vintage",
  "price",
  "bottle_size",
  "packaging",
  "image",
  "category",
  "rating",
  "seo_title",
  "seo_description",
  "keywords",
  "producer",
  "appellation",
  "country",
  "color",
  "grape_varieties",
  "classification",
  "soil",
  "style",
  "description",
  "story",
  "tasting_notes",
  "nose",
  "palate",
  "pairing",
  "serving_temperature",
  "aging_potential",
  "meta_content",
]; if(!Array.isArray(payload)||!payload.length||payload.some(r=>!r||typeof r.slug!=="string"||!r.slug||typeof r.name!=="string"||!r.name||Object.keys(r).some(k=>!allowed.includes(k)))) return reply({error:"Import invalide"},400); const {error}=await db.from("wines").upsert(payload,{onConflict:"slug"}); if(error) throw error; return reply({data:null}); }
 default: return reply({error:"Action inconnue"},400);
 }
 } catch(e) { console.error("Admin catalogue",e); return reply({error:"Opération catalogue impossible"},500); }
}
