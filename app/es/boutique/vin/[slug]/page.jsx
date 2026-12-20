import { infoEs, showEs } from "@/lib/seoTww";
import {cache} from 'react'
import {notFound} from 'next/navigation'
import {catalogue} from '../../../catalogue.mjs'
import textes from '../../../textes.json'
import Ficha from '../../../Ficha'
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
 return infoEs("/boutique/vin/"+row.slug,wine.seo_title||name+" | The Wine Watchers",desc||("Descubre "+name+". Consulta su origen, formato y disponibilidad en The Wine Watchers."))
}
export default async function Page({params}){
 if(!showEs)notFound()
 const row=await getRow((await params).slug)
 const {es,...live}=row
 return <Ficha key={live.id} initialWine={{...es,...live,name:es.name}}/>
}
