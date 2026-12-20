import { infoEs } from "@/lib/seoTww";
import {Guia} from "../../Guia"
export const dynamic="force-dynamic"
export async function generateMetadata({params}){
 const id=(await params).annee
 const name=id.replaceAll("-"," ").replace(/(^| )\w/g,c=>c.toUpperCase())
 return infoEs("/millesime/"+id,"Añada · "+name+" | The Wine Watchers","Descubre los vinos de la añada "+name+" en The Wine Watchers. Consulta nuestra selección, las fichas de cata y los formatos disponibles.",false)
}
export default async function Page({params}){
 return <Guia type="millesime" id={(await params).annee}/>
}
