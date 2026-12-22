import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "@/lib/adminAuth";
import { basicSpanishText, completeSpanishText, normalizeSpanishText, resolveSpanishText } from "@/lib/esTranslations";
import textes from "@/app/es/textes.json";
import { planTranslation, executeTranslation } from "@/lib/esTranslationAuto";

export const maxDuration=180;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
type Context = { params:Promise<{id:string}> };
const authorized = (req:NextRequest)=>verifyAdminSession(req.cookies.get(ADMIN_COOKIE_NAME)?.value||"");
const validId = (id:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
function database(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)throw Error("Configuration indisponible");
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
const columns="id,slug,name,producer,vintage,packaging,bottle_size,region,category,color,country,es_translation";

export async function GET(req:NextRequest,{params}:Context){
 if(!authorized(req))return reply({error:"Authentification requise."},401);
 const {id}=await params;
 if(!validId(id))return reply({error:"Identifiant invalide."},400);
 try{
  const {data:row,error}=await database().from("wines").select(columns).eq("id",id).maybeSingle();
  if(error)throw error;
  if(!row)return reply({error:"Vin introuvable."},404);
  const {es_translation,...wine}=row;
  const actual=resolveSpanishText(row,textes);
  const stored=normalizeSpanishText(es_translation?.es);
  return reply({wine,es:stored??actual??basicSpanishText(row),translated:!!actual,stored:!!stored,pending:es_translation?.sync?.pending===true});
 }catch(error){console.error("Lecture traduction ES",error);return reply({error:"Impossible de charger la fiche espagnole."},500);}
}
export async function POST(req:NextRequest,{params}:Context){
 if(!authorized(req))return reply({error:"Authentification requise."},401);
 if(req.headers.get("origin")!==new URL(req.url).origin)return reply({error:"Origine interdite."},403);
 const {id}=await params;
 if(!validId(id))return reply({error:"Identifiant invalide."},400);
 try{
  const raw=await req.text();
  if(raw.length>500000)return reply({error:"Texte trop volumineux."},413);
  let body;
  try {body=JSON.parse(raw);} catch {return reply({error:"JSON invalide."},400);}
  if(!body||typeof body!=="object")return reply({error:"Requête invalide."},400);
  if(body.action==="sync"){
   const db=database();
   const {data:current,error}=await db.from("wines").select("*").eq("id",id).maybeSingle();
   if(error)throw error;
   if(!current)return reply({error:"Vin introuvable."},404);
   const job=planTranslation(current,current,true);
   if(!job)return reply({success:true,translation:{status:"unchanged",message:"Aucun texte à traduire."}});
   const {error:prepareError}=await db.from("wines").update({es_translation:job.pending}).eq("id",id);
   if(prepareError)throw prepareError;
   const translation=await executeTranslation(db,id,job);
   return reply({success:true,translation});
  }
  const es=normalizeSpanishText(body.es);
  if(!es||!completeSpanishText(es))return reply({error:"Complète les champs obligatoires de la fiche espagnole."},400);
  const db=database();
  const {data:row,error}=await db.from("wines").select(columns).eq("id",id).maybeSingle();
  if(error)throw error;
  if(!row)return reply({error:"Vin introuvable."},404);
  if(body.slug!==row.slug||body.packaging!==row.packaging||body.bottle_size!==row.bottle_size)
   return reply({error:"La fiche française a changé. Recharge la page avant de valider."},409);
  const translation={size:row.bottle_size,pack:row.packaging,es};
  let update=db.from("wines").update({es_translation:translation}).eq("id",id).eq("slug",row.slug);
  update=row.packaging==null?update.is("packaging",null):update.eq("packaging",row.packaging);
  update=row.bottle_size==null?update.is("bottle_size",null):update.eq("bottle_size",row.bottle_size);
  const {data:updated,error:updateError}=await update.select("id").maybeSingle();
  if(updateError)throw updateError;
  if(!updated)return reply({error:"La fiche a été modifiée. Recharge la page."},409);
  return reply({success:true});
 }catch(error){console.error("Enregistrement traduction ES",error);return reply({error:"Impossible d’enregistrer la traduction."},500);}
}
