"use client";
import { showEs } from "@/lib/seoTww";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

export function destinations(path:string, section:string|null){
 const es=path==="/es"||path.startsWith("/es/")
 const bare=es?path.slice(3):path
 const product=/^\/boutique\/vin\/[a-zA-Z0-9_-]+$/.test(bare)
 const shared=bare==="/millesimes"||/^\/(?:millesime\/\d{4}|(?:producteur|appellation)\/[a-z0-9-]+)$/.test(bare)||bare==="/blog"||["/blog/vendanges-2026-bordeaux", "/blog/primeurs-bordeaux-2025", "/blog/comment-constituer-une-cave-de-grands-vins", "/blog/grands-millesimes-pauillac", "/blog/chateau-lafite-rothschild-histoire-et-terroir", "/blog/romanee-conti-un-domaine-legendaire"].includes(bare)||product||bare==="/panier"||["/conditions-generales-de-vente", "/livraison", "/mentions-legales", "/politique-cookies", "/politique-de-confidentialite","/a-propos","/contact","/checkout","/paiement/succes","/paiement/annule","/connexion","/inscription","/mon-compte"].includes(bare)
 const home=path==="/"||path==="/es"
 const regions=["bordeaux","bourgogne","rhone","champagne","italie","espagne","usa"]
 const region=bare.split("/")[2]
 const frRegion=bare.startsWith("/boutique/")&&regions.includes(region)
 const esMode=es&&bare==="/boutique"?section:null
 const offers=bare==="/offres"||esMode==="ofertas"
 const primeur=bare==="/boutique/primeurs-2025"||esMode==="primeurs"
 const frHref=home?"/":shared?bare:offers?"/offres":primeur?"/boutique/primeurs-2025":esMode&&regions.includes(esMode)?"/boutique/"+esMode:"/boutique"
 const esHref=home?"/es":shared?"/es"+bare:offers?"/es/boutique?seccion=ofertas":primeur?"/es/boutique?seccion=primeurs":frRegion?"/es/boutique?seccion="+region:"/es/boutique"
 return {es,frHref,esHref,fallback:!home&&!frRegion&&!es&&!shared&&!offers&&!primeur&&bare!=="/boutique"}
}
function Options(){
 const path=usePathname()||"/"
 const params=useSearchParams()
 const suffix=["/checkout","/es/checkout"].includes(params.get("redirect") || "") && /\/(connexion|inscription)$/.test(path) ? "?redirect=/checkout":""
 const {es,frHref,esHref,fallback}=destinations(path.replace(/\/$/,"")||"/",params.get("seccion"))
 useEffect(()=>{document.documentElement.lang=es?"es":"fr"},[es])
 if(path.startsWith("/admin"))return null
 const active="rounded-full bg-white px-3 py-1 font-semibold text-[#68172a]"
 const link="rounded-full border border-white/60 px-3 py-1 text-white hover:underline focus-visible:outline"
 return <nav aria-label={es?"Idioma":"Langue"} className="flex flex-wrap items-center justify-center gap-2 bg-[#591c24] px-3 py-2 text-sm text-white sm:justify-end sm:px-8">
  <span>{es?"Idioma":"Langue"}</span>
  {es?<a href={frHref+suffix} lang="fr" className={link}>Français</a>:<span aria-current="true" className={active}>Français</span>}
  {es?<span aria-current="true" className={active}>Español</span>:<a href={esHref+suffix} lang="es" className={link}>{fallback?"Español · Tienda":"Español"}</a>}
 </nav>
}
export default function LanguesTWW(){return showEs?<Suspense fallback={null}><Options/></Suspense>:null}
