import { infoEs, showEs } from "@/lib/seoTww";
import {cache} from 'react'
import {notFound} from 'next/navigation'
import {catalogue} from '../../../catalogue.mjs'
import textes from '../../../textes.json'
import Ficha from '../../../Ficha'
import { productAndBreadcrumbEs, jsonLdEs } from '@/lib/productJsonLdEs.mjs'
export const dynamic='force-dynamic'
const getRow=cache(async slug=>{
 if(!showEs||!/^[a-z0-9-]+$/.test(slug))notFound()
 const [row]=await catalogue(textes,slug)
 if(!row||row.slug!==slug)notFound()
 return row
})
export async function generateMetadata({params}){
 const row=await getRow((await params).slug)
 const wine=row.es
 const name=wine.name||row.name
 const text=String(wine.seo_description||wine.description||"").replace(/<[^>]*>|[#*]/g," ").replace(/\s+/g," ").trim()
 const desc=text.length>165?text.slice(0,162).replace(/\s+\S*$/,"")+"…":text
 const metadata=infoEs("/boutique/vin/"+row.slug,wine.seo_title||name+" | The Wine Watchers",desc||("Descubre "+name+". Consulta su origen, formato y disponibilidad en The Wine Watchers."),row.esTranslated)
 return row.esTranslated?metadata:{...metadata,robots:{index:false,follow:true}}
}
export default async function Page({params}){
 if(!showEs)notFound()
 const row=await getRow((await params).slug)
 const {es,esTranslated,...live}=row
 const wine={...es,...live,name:es.name}
 const structured=esTranslated?productAndBreadcrumbEs(wine):[]
 return <>
 {structured.map((entry)=><script key={entry['@type']} type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLdEs(entry)}}/>)}
 {!esTranslated&&<aside className="mx-auto max-w-7xl px-6 pt-5 text-sm text-stone-600">La ficha detallada en español está en preparación. <a className="underline" href={"/boutique/vin/"+live.slug}>Consultar la ficha completa en francés.</a></aside>}
 <Ficha key={live.id} initialWine={wine}/>
 </>
}
