// Single source of translation eligibility for the Spanish catalogue, SEO and feed.
export const textFields = [
 "name","category","color","country","region","classification","soil","style",
 "description","nose","palate","serving_temperature","pairing","aging_potential",
 "meta_content","story","seo_title","seo_description"
] as const;
export const arrayFields = ["grape_varieties","keywords","tasting_notes"] as const;
export type TextField = typeof textFields[number];
export type ArrayField = typeof arrayFields[number];
export type SpanishText = Partial<Record<TextField,string|null> & Record<ArrayField,string[]>>;
export type Translation = {size:string|null;pack:string|null;es:SpanishText};
type Row = {id:string|number;slug?:string|null;packaging?:string|null;bottle_size?:string|null;es_translation?:unknown;hidden_from_site?:boolean|null;name?:string|null;category?:string|null;region?:string|null;country?:string|null;color?:string|null};
export const requiredFields: TextField[] = ["name","description","nose","palate","serving_temperature","pairing","aging_potential","meta_content","seo_title","seo_description"];
export function eligible(w:Row){
 return w.hidden_from_site!==true && /^[a-z0-9-]+$/.test(w.slug||"");
}
export function normalizeSpanishText(raw:unknown):SpanishText|null {
 if (!raw || typeof raw!=="object" || Array.isArray(raw)) return null;
 const input=raw as Record<string,unknown>, es:SpanishText={};
 for (const k of textFields) {
  const x=input[k];
  if(x==null || x===""){es[k]=null;continue;}
  if(typeof x!=="string" || x.length>50000) return null;
  es[k]=x.trim()||null;
 }
 for (const k of arrayFields) {
  const x=input[k];
  if(x==null){es[k]=[];continue;}
  if (!Array.isArray(x)||x.length>200||x.some(v=>typeof v!=="string"||v.length>50000))return null;
  es[k]=x.map(v=>v.trim()).filter(Boolean);
 }
 return es;
}
export function completeSpanishText(es:SpanishText){
 return requiredFields.every(k=>typeof es[k]==="string" && !!es[k]?.trim());
}
function matching(w:Row,raw:unknown,requireComplete:boolean):SpanishText|null {
 if(!raw || typeof raw!=="object" || Array.isArray(raw))return null;
 const t=raw as Partial<Translation> & {legacyApproved?:boolean};
 if(t.pack!==(w.packaging??null)||t.size!==(w.bottle_size??null)||!t.es)return null;
 // Legacy translations retain their original publication eligibility.
 if(!requireComplete)return t.es;
 const es=normalizeSpanishText(t.es);
 return es&&(completeSpanishText(es)||(t.legacyApproved===true&&!!es.name))?es:null;
}
export function resolveSpanishText(w:Row,dict:Record<string,unknown>):SpanishText|null{
 const dynamic=matching(w,w.es_translation,true);
 if(dynamic)return dynamic;
 const stored=w.es_translation as (Partial<Translation>&{sync?:unknown})|null|undefined;
 // An intentionally incomplete automatically synchronized fiche must not
 // silently fall back to obsolete French-derived copy from the old static file.
 if(stored?.sync && stored.pack===(w.packaging??null) && stored.size===(w.bottle_size??null))return null;
 return matching(w,dict[String(w.id)],false);
}
export function hasSpanishTranslation(w:Row,dict:Record<string,unknown>){
 return eligible(w)&&!!resolveSpanishText(w,dict);
}
const labels:Record<string,string> = {
 Bordeaux:"Burdeos",Bourgogne:"Borgoña",Champagne:"Champagne",Rhône:"Ródano",Rhone:"Ródano",
 France:"Francia",Espagne:"España",Italie:"Italia",USA:"Estados Unidos","États-Unis":"Estados Unidos",
 Allemagne:"Alemania",Portugal:"Portugal",Suisse:"Suiza",Californie:"California",Toscane:"Toscana",
 Rouge:"Tinto",Blanc:"Blanco",Rosé:"Rosado","Primeurs 2025":"Vinos en primeur 2025","Primeurs-2025":"Vinos en primeur 2025"
};
function label(v?:string|null){return v&&Object.hasOwn(labels,v)?labels[v]:v||null;}
export function basicSpanishText(w:Row):SpanishText {
 return {name:w.name||"Vino",category:label(w.category),region:label(w.region),
 country:label(w.country),color:label(w.color)};
}
