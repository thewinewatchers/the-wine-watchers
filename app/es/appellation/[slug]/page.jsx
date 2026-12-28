import { readAppellationEditorial } from "@/lib/editorial/editorialRead";
import { editorialTitle } from "@/lib/editorial/editorialFields";
import { infoEs } from "@/lib/seoTww";
import {Guia} from "../../Guia"
export const dynamic="force-dynamic"
export async function generateMetadata({params}){
 const id=(await params).slug
 const name=id.replaceAll("-"," ").replace(/(^| )\w/g,c=>c.toUpperCase())
 const editorial = await readAppellationEditorial(id, "es")
 return infoEs("/appellation/"+id,editorialTitle(editorial.seoTitle || "Denominación · "+name),editorial.seoDescription || "Explora los vinos de "+name+" en The Wine Watchers. Consulta nuestra selección, las fichas de cata y los formatos disponibles.",false)
}
export default async function Page({params}){
 return <Guia type="appellation" id={(await params).slug}/>
}
