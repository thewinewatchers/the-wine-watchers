import { chablisAppellationSlug } from "@/lib/editorial/chablisAppellation";
import { permanentRedirect } from "next/navigation";
import { readAppellationEditorial } from "@/lib/editorial/editorialRead";
import { editorialTitle } from "@/lib/editorial/editorialFields";
import { infoEs } from "@/lib/seoTww";
import {Guia} from "../../Guia"
export const dynamic="force-dynamic"
export async function generateMetadata({params}){
 const rawId=(await params).slug
 const id=chablisAppellationSlug(rawId)||rawId
 const name=id.replaceAll("-"," ").replace(/(^| )\w/g,c=>c.toUpperCase())
 const editorial = await readAppellationEditorial(id, "es")
 return infoEs("/appellation/"+id,editorialTitle(editorial.seoTitle || "Denominación · "+name),editorial.seoDescription || "Explora los vinos de "+name+" en The Wine Watchers. Consulta nuestra selección, las fichas de cata y los formatos disponibles.",false)
}
export default async function Page({params}){
 const rawId=(await params).slug
 const id=chablisAppellationSlug(rawId)||rawId
 if(id!==rawId)permanentRedirect("/es/appellation/"+id)
 return <Guia type="appellation" id={id}/>
}
