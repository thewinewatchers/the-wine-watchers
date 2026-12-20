import { infoEs } from "@/lib/seoTww";
import {Guia} from "../../Guia"
export const dynamic="force-dynamic"
export async function generateMetadata({params}){
 const id=(await params).slug
 const name=id.replaceAll("-"," ").replace(/(^| )\w/g,c=>c.toUpperCase())
 return infoEs("/appellation/"+id,"Denominación · "+name+" | The Wine Watchers","Explora los vinos de "+name+" en The Wine Watchers. Consulta nuestra selección, las fichas de cata y los formatos disponibles.",false)
}
export default async function Page({params}){
 return <Guia type="appellation" id={(await params).slug}/>
}
