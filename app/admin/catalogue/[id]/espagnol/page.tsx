"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useParams} from "next/navigation";
import {arrayFields, textFields, requiredFields, normalizeSpanishText} from "@/lib/esTranslations";
import type {SpanishText,TextField,ArrayField} from "@/lib/esTranslations";

const labels:Record<TextField|ArrayField,string>={
 name:"Nom du vin",category:"Catégorie",color:"Couleur",country:"Pays",region:"Région",
 classification:"Classification",soil:"Sol",style:"Style",description:"Présentation du vin",
 nose:"Nez",palate:"Bouche",serving_temperature:"Température de service",pairing:"Accords mets et vins",
 aging_potential:"Potentiel de garde",meta_content:"L’Avis The Wine Watchers",story:"Histoire du domaine",
 seo_title:"Titre SEO",seo_description:"Meta description",grape_varieties:"Cépages",keywords:"Mots-clés",
 tasting_notes:"Notes de dégustation"
};
const ordered:TextField[]=["name","category","region","country","color","classification","soil","style","description","nose","palate","serving_temperature","pairing","aging_potential","meta_content","story","seo_title","seo_description"];
type Wine={id:string;slug:string;name:string;packaging:string|null;bottle_size:string|null};
const noteSep="\n\n---\n\n";
const fieldClass="w-full rounded-lg border border-[#dfd0bc] bg-white px-3 py-2 text-sm text-stone-900";
export default function SpanishWineAdmin(){
 const id=String(useParams().id||"");
 const [wine,setWine]=useState<Wine|null>(null);
 const [form,setForm]=useState<Record<string,string>>({});
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [success,setSuccess]=useState("");
 const [translated,setTranslated]=useState(false);
 const [pending,setPending]=useState(false);
 const [json,setJson]=useState("");
 const loadForm=(es:SpanishText)=>{
  const values:Record<string,string>={};
  for(const field of textFields)values[field]=es[field]||"";
  for(const field of arrayFields)values[field]=(es[field]||[]).join(field==="tasting_notes"?noteSep:"\n");
  setForm(values);
 };
 useEffect(()=>{
  let active=true;
  setLoading(true);setError("");setWine(null);
  fetch(`/api/admin/wines/${encodeURIComponent(id)}/espagnol`,{cache:"no-store"})
   .then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error||"Chargement impossible");return data;})
   .then(data=>{if(active){setWine(data.wine);loadForm(data.es||{});setTranslated(data.translated);setPending(data.pending===true);}})
   .catch(err=>{if(active)setError(err.message);})
   .finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[id]);
 function asSpanishText(){
  const es:SpanishText={};
  for(const field of textFields)es[field]=form[field]?.trim()||null;
  for(const field of arrayFields)es[field]=(form[field]||"").split(field==="tasting_notes"?noteSep:/\r?\n/).map(x=>x.trim()).filter(Boolean);
  return es;
 }
 function importJson(){
  setError("");setSuccess("");
  try{
   const raw=JSON.parse(json), es=normalizeSpanishText(raw?.es??raw);
   if(!es)throw Error("Format invalide");
   loadForm(es);
   setSuccess("Textes chargés dans le formulaire. Enregistre pour les publier.");
  }catch{setError("JSON invalide. Les textes actuels sont conservés.");}
 }
 async function synchronize(){
  if(!wine||saving||!window.confirm("Retraduire tous les textes français de ce vin ? Cette action utilise l’API OpenAI et remplace les textes espagnols actuels."))return;
  setSaving(true);setError("");setSuccess("");
  try{
   const url=`/api/admin/wines/${encodeURIComponent(id)}/espagnol`;
   const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"sync"})});
   const result=await r.json();if(!r.ok||!result.success)throw Error(result.error||"Synchronisation impossible.");
   const latest=await fetch(url,{cache:"no-store"});
   const data=await latest.json();if(!latest.ok)throw Error(data.error||"Recharge la fiche.");
   loadForm(data.es||{});setTranslated(data.translated);setPending(data.pending===true);
   setSuccess(result.translation?.message||"Synchronisation terminée.");
  }catch(err){setError(err instanceof Error?err.message:"Synchronisation impossible.");}
  finally{setSaving(false);}
 }
 async function save(){
  if(!wine||saving)return;
  setSaving(true);setError("");setSuccess("");
  try{
   const r=await fetch(`/api/admin/wines/${encodeURIComponent(id)}/espagnol`,{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({slug:wine.slug,packaging:wine.packaging,bottle_size:wine.bottle_size,es:asSpanishText()})
   });
   const result=await r.json();if(!r.ok)throw Error(result.error||"Enregistrement impossible.");
   setTranslated(true);setPending(false);setSuccess("Fiche espagnole enregistrée. Elle est disponible sans redéploiement.");
  }catch(err){setError(err instanceof Error?err.message:"Enregistrement impossible.");}
  finally{setSaving(false);}
 }
 return <main className="min-h-screen bg-[#f8f3ea] px-5 py-10 text-stone-900">
  <div className="mx-auto max-w-5xl">
   <Link href={`/admin/catalogue/${id}`} className="text-sm text-[#8a6a2f] hover:underline">← Retour à la fiche française</Link>
   <h1 className="mt-5 font-serif text-4xl text-[#591c24]">Fiche espagnole</h1>
   {loading&&<p className="mt-5">Chargement…</p>}
   {wine&&<>
    <h2 className="mt-4 font-serif text-2xl">{wine.name}</h2>
    <p className="mt-2 text-sm">{wine.packaging||"Conditionnement non renseigné"} · {wine.bottle_size||"Format non renseigné"} · <Link target="_blank" rel="noopener noreferrer" href={`/es/boutique/vin/${wine.slug}`} className="underline">Voir la fiche ES</Link></p>
    <p className="mt-3 text-sm font-medium">{translated?"Traduction disponible":"Traduction à compléter"}</p>
    <p className="mt-3 text-sm text-stone-600">Les données commerciales sont partagées. Les textes modifiés en français sont automatiquement traduits lors de leur enregistrement, avec l’API OpenAI. Tu peux conserver ou corriger les textes ici.</p>
    {pending&&<p role="status" className="mt-3 text-sm text-amber-800">Traduction en attente. Un nouvel enregistrement FR reprendra les champs restants.</p>}
    <button type="button" disabled={saving} onClick={()=>void synchronize()} className="mt-4 rounded-full border border-[#8a6a2f] px-5 py-2 text-sm text-[#8a6a2f] disabled:opacity-50">{saving?"Traitement…":"Synchroniser toute la fiche depuis le français"}</button>
    <details className="mt-6 rounded-xl border border-[#dfd0bc] bg-white p-4">
     <summary className="cursor-pointer font-medium">Importer une traduction complète (JSON)</summary>
     <p className="mt-2 text-sm text-stone-600">Colle le JSON produit par ton assistant, puis clique sur Charger. Vérifie les textes avant de les enregistrer.</p>
     <textarea className={fieldClass+" mt-3"} rows={5} value={json} onChange={e=>setJson(e.target.value)}/>
     <button type="button" className="mt-2 rounded-lg border border-[#8a6a2f] px-4 py-2 text-sm" onClick={importJson}>Charger les textes</button>
     <button type="button" className="ml-2 mt-2 rounded-lg border border-[#8a6a2f] px-4 py-2 text-sm" onClick={()=>setJson(JSON.stringify(asSpanishText(),null,2))}>Afficher le JSON actuel</button>
    </details>
    <form className="mt-6 space-y-4" onSubmit={e=>{e.preventDefault();void save();}}>
     <div className="grid gap-4 md:grid-cols-2">
      {ordered.slice(0,8).map(field=><label key={field} className="block text-sm font-medium">{labels[field]}{requiredFields.includes(field)?" *":""}
       <input className={fieldClass+" mt-1"} value={form[field]||""} required={requiredFields.includes(field)} onChange={e=>setForm(f=>({...f,[field]:e.target.value}))}/>
      </label>)}
     </div>
     {ordered.slice(8).map(field=><label key={field} className="block text-sm font-medium">{labels[field]}{requiredFields.includes(field)?" *":""}
      <textarea className={fieldClass+" mt-1"} rows={field.startsWith("seo_")?3:8} value={form[field]||""} required={requiredFields.includes(field)} onChange={e=>setForm(f=>({...f,[field]:e.target.value}))}/>
     </label>)}
     {arrayFields.map(field=><label key={field} className="block text-sm font-medium">{labels[field]}{field==="tasting_notes"?" (séparer les avis par une ligne ---)":" (un élément par ligne)"}
      <textarea className={fieldClass+" mt-1"} rows={field==="tasting_notes"?8:4} value={form[field]||""} onChange={e=>setForm(f=>({...f,[field]:e.target.value}))}/>
     </label>)}
     <div className="sticky bottom-0 rounded-xl border border-[#dfd0bc] bg-[#f8f3ea] p-4 shadow-sm">
      {error&&<p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
      {success&&<p role="status" className="mb-3 text-sm text-green-800">{success}</p>}
      <button disabled={saving} className="rounded-full bg-[#591c24] px-6 py-3 text-white disabled:opacity-50">{saving?"Enregistrement…":"Enregistrer la fiche espagnole"}</button>
     </div>
    </form>
   </>}
   {!wine&&error&&<p role="alert" className="mt-4 text-red-700">{error}</p>}
  </div>
 </main>;
}
