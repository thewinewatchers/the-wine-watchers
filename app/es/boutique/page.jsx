import { showEs, infoEs } from "@/lib/seoTww";
import {section,heading,selectRows} from '../seleccion.mjs'
import {notFound} from 'next/navigation'
import {Suspense} from 'react'
import {catalogue} from '../catalogue.mjs'
import textes from '../textes.json'
import Catalogo from '../Catalogo'
export const dynamic='force-dynamic'
export const metadata=infoEs("/boutique","Tienda de grandes vinos | The Wine Watchers","Busca vinos por bodega, denominación y añada. Consulta precios, formatos y disponibilidad de nuestra selección de grandes vinos.")
export default async function Page({searchParams}){
 if(!showEs)notFound()
 const {seccion}=await searchParams
 const mode=section(seccion)
 const title=heading(mode)
 const items=selectRows(await catalogue(textes),mode)
 const wines=items.map(({es,additional_images,...data})=>({...data,name:es.name,region:es.region,classification:es.classification,color:es.color,categorie:es.category}))
 return <main className="bg-white text-stone-800">
  <div className="mx-auto max-w-7xl px-5 py-8 md:px-6">
   {mode!=="all" && <a className="text-sm text-[#8a1f1f]" href="/es/boutique">← Todos los vinos</a>}
   <h1 className="font-serif text-4xl text-[#591c24]">{title}</h1>
   <p className="mt-3 text-sm text-stone-600">Precios sin IVA. El IVA se calcula al finalizar la compra.</p>
  </div>
  <Suspense fallback={<p>Cargando…</p>}><Catalogo wines={wines} key={mode} slug={mode==="primeurs"?"primeurs":"all"} categoryTitle={title}/></Suspense>
 </main>
}
