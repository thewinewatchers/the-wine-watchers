import Link from "next/link"
import {catalogue} from "../catalogue.mjs"
import textos from "../textes.json"

function related(rows,slug){
 const groups={
  "vendanges-2026-bordeaux":[/montrose/,/troplong/,/saint-estephe|pomerol|pauillac/],
  "primeurs-bordeaux-2025":[/2025.*pauillac/,/2025.*pomerol/,/2025.*(saint-emilion|margaux)/],
  "comment-constituer-une-cave-de-grands-vins":[/pauillac|pomerol/,/chambertin|chablis/,/vega-sicilia|cote-rotie|masseto/],
  "grands-millesimes-pauillac":[/lafite-rothschild/,/mouton-rothschild/,/chateau-latour|lynch-bages|pichon-baron/],
  "chateau-lafite-rothschild-histoire-et-terroir":[/lafite-rothschild/],
  "romanee-conti-un-domaine-legendaire":[/romanee-conti-[12][0-9]{3}/,/la-tache/,/richebourg|echezeaux/]
 }
 const tests=groups[slug]||[]
 const items=rows.filter(w=>w.es?.name && Number(w.stock)>0).sort((a,b)=>Number(b.vintage)-Number(a.vintage))
 const chosen=[]
 for(const test of tests.length===1?[...tests,...tests,...tests]:tests){
  const found=items.find(w=>{
   const key=[w.vintage,w.slug,w.appellation,w.producer].join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-")
   if(slug.startsWith("romanee-")&&!/(romanee-conti|drc)/.test(key))return false
   if(slug==="primeurs-bordeaux-2025" && String(w.vintage)!=="2025")return false
   return test.test(key)&&!chosen.some(c=>c.slug===w.slug||c.es.name===w.es.name)
  })
  if(found)chosen.push(found)
 }
 return chosen
}
export default async function Vinos({slug}){
 let wines
 try { wines=related(await catalogue(textos),slug) }
 catch { return null }
 if(!wines.length)return null
 return <section className="border-t border-stone-200 py-6">
  <h2 className="font-serif text-2xl">Vinos relacionados</h2>
  <ul className="mt-4 grid gap-3 sm:grid-cols-3">{wines.map(w=><li key={w.slug}>
   <Link href={"/es/boutique/vin/"+w.slug} prefetch={false} className="block h-full rounded-lg border border-stone-200 p-4 text-[#8a1f1f] hover:border-current">
    <span className="font-serif text-lg">{w.es.name}</span>
    <span className="mt-2 block text-sm">Ver ficha →</span>
   </Link>
  </li>)}</ul>
 </section>
}
