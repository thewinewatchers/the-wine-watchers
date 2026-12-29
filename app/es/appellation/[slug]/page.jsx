import { chablisAppellationSlug } from "@/lib/editorial/chablisAppellation";
import { permanentRedirect } from "next/navigation";
import { readAppellationEditorial } from "@/lib/editorial/editorialRead";
import { editorialTitle } from "@/lib/editorial/editorialFields";
import { esEditorialDefaults } from "@/lib/editorial/appellationDefaults";
import { infoEs } from "@/lib/seoTww";
import {Guia} from "../../Guia"
export const dynamic="force-dynamic"
export async function generateMetadata({params}){
 const rawId=(await params).slug
 const id=chablisAppellationSlug(rawId)||rawId
 const defaults=esEditorialDefaults(id)
 const editorial = await readAppellationEditorial(id, "es")
 return infoEs("/appellation/"+id,editorialTitle(editorial.seoTitle || defaults.seoTitle),editorial.seoDescription || defaults.seoDescription,false)
}
export default async function Page({params}){
 const rawId=(await params).slug
 const id=chablisAppellationSlug(rawId)||rawId
 if(id!==rawId)permanentRedirect("/es/appellation/"+id)
 return <Guia type="appellation" id={id}/>
}
