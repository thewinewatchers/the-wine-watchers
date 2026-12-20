import { showEs, infoEs } from "@/lib/seoTww";
import {notFound, redirect} from 'next/navigation'
import {catalogue} from './catalogue.mjs'
import textes from './textes.json'
import Inicio from './Inicio'
import {offers} from './seleccion.mjs'
export const dynamic='force-dynamic'
export const metadata=infoEs("/","Grandes vinos y botellas de colección | The Wine Watchers","Descubre grandes vinos de Burdeos, Borgoña, Champagne y España, añadas de colección y la selección en primeur de The Wine Watchers.")
export default async function Page({searchParams}){
 if(!showEs)notFound()
 const query=await searchParams
 const old=new URLSearchParams()
 for(const k of ['seccion','appellation','search','q']){
  if(typeof query[k]==='string' && query[k])old.set(k==='q'?'search':k,query[k])
 }
 if(old.size)redirect('/es/boutique?'+old.toString())
 const items=await catalogue(textes)
 return <Inicio offerWines={offers(items)}/>
}
