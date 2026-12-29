import { chablisAppellationSlug } from "@/lib/editorial/chablisAppellation";
import { readAppellationEditorial } from "@/lib/editorial/editorialRead";
import AppellationEditorialSections from "@/app/components/AppellationEditorialSections";
import Link from "next/link"
import {notFound, redirect} from "next/navigation"
import {catalogue} from "./catalogue.mjs"
import {category} from "./seleccion.mjs"
import textos from "./textes.json"
import zonas from "./zonas.json"
import anadas from "./anadas.json"
import {WineCard} from "./Catalogo"
import {bodega,zona,origen,productor,anada} from "./rutas"
import {regionalAppellations} from "./regiones"
import {groupWinesByAppellation,groupWinesByProducerAndAppellation} from "@/lib/catalogueSort"

const link="text-[#8a1f1f] hover:underline underline-offset-4"
const heading="font-serif text-3xl text-[#591c24] md:text-5xl"
const valid=y=>/^\d{4}$/.test(String(y??"").trim())
const counts=rows=>{
 const result=new Map()
 for(const w of rows)if(valid(w.vintage)){
  const y=String(w.vintage).trim()
  result.set(y,(result.get(y)||0)+1)
 }
 return [...result].sort(([a],[b])=>Number(b)-Number(a))
}
function selected(rows,type,id){
 if(type==="millesime")return rows.filter(w=>String(w.vintage).trim()===id)
 if(type==="producteur")return rows.filter(w=>bodega(w.producer)===id||
  (id==="dominio-de-pingus"&&/(?:^|-)psi(?:-|$)|pingus/.test(bodega([w.producer,w.name,w.slug].join(" ")))))
 const chablis=chablisAppellationSlug(id)
 if(chablis)return rows.filter(w=>chablisAppellationSlug(w.appellation)===chablis)
 const members=Object.hasOwn(regionalAppellations,id)?regionalAppellations[id]:[]
 return rows.filter(w=>{
  const k=zona(w.appellation)
  return k===zona(id)||members.includes(k)||members.includes(k.replace(/-grand-cru$/,""))||
   (members.includes("chablis")&&chablisAppellationSlug(k)!==null)||
   (members.length>0&&zona(w.region)===id)
 })
}
function Nav(){
 return <nav aria-label="Navegación del catálogo" className="mb-9 flex flex-wrap gap-5 border-b border-stone-200 pb-4 text-sm">
 <Link className={link} href="/es">Inicio</Link><Link className={link} href="/es/boutique">Tienda</Link>
 <Link className={link} href="/es/millesimes">Añadas</Link>
 <Link className={link} href="/es/millesimes#bodegas">Bodegas</Link>
 <Link className={link} href="/es/millesimes#zonas">Denominaciones</Link>
 </nav>
}
function Years({items}){
 return <div className="mt-4 flex flex-wrap gap-3">{items.map(([year,n])=>
 <Link key={year} href={anada(year)} prefetch={false} className="rounded-lg border border-[#dfd0bc] bg-[#fffaf3] px-5 py-3 hover:border-[#8a1f1f]">
 <span className="block font-serif text-xl text-[#591c24]">{year}{year==="2025"?" · En primeur":""}</span>
 <span className="text-sm text-stone-600">{n} {n===1?"referencia":"referencias"}</span></Link>)}</div>
}
function List({id,title,items}){
 return <section id={id} className="mt-12 scroll-mt-32 border-t pt-8"><h2 className="font-serif text-3xl">{title}</h2>
 <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[...items].sort((a,b)=>a[1].localeCompare(b[1],"es")).map(([url,name])=>
 <li key={url}><Link className={link} href={url} prefetch={false}>{name}</Link></li>)}</ul></section>
}
export async function Indice(){
 const rows=await catalogue(textos)
 const years=counts(rows)
 const decades=[...new Set(years.map(([y])=>y.slice(0,3)))]
 const producers=new Map(),areas=new Map()
 for(const w of rows){
  if(w.producer)producers.set(productor(w.producer),w.producer)
  if(w.appellation)areas.set(origen(w.appellation),w.appellation)
 }
 for(const [k,[name]] of Object.entries(zonas)){
  if(k!=="clos-de-vougeot"&&k!=="castille-et-leon"&&k!=="california")areas.set("/es/appellation/"+k,name)
 }
 return <div style={{background:"#fff",color:"#292524",colorScheme:"light",minHeight:"100vh"}}><main className="mx-auto max-w-7xl px-5 py-10 text-stone-800"><Nav/>
 <h1 className={heading}>Grandes vinos por añada</h1>
 <p className="mt-5 max-w-3xl leading-7">Explora nuestra selección por año de cosecha y compara bodegas, denominaciones y estilos de las grandes regiones vitícolas del mundo.</p>
 {decades.length===0&&<p>No hay añadas disponibles en este momento.</p>}
 {decades.map(d=><section key={d} className="mt-9"><h2 className="font-serif text-2xl">Década de {d}0</h2><Years items={years.filter(([y])=>y.startsWith(d))}/></section>)}
 <section className="mt-10 rounded-xl bg-[#f7f1e8] p-7"><h2 className="font-serif text-2xl">Cada añada revela una expresión distinta del terruño</h2>
 <p className="mt-3 max-w-4xl leading-7">La añada refleja el clima del año, las decisiones de la bodega, el terruño y la madurez de la uva. Recorrer los vinos por año de cosecha permite comparar estilos, regiones, productores y potencial de guarda.</p></section>
 <List id="bodegas" title="Bodegas y productores" items={producers}/><List id="zonas" title="Denominaciones y regiones" items={areas}/>
 </main></div>
}
export async function Guia({type,id}){
 if(!/^[a-z0-9-]+$/.test(id)||(type==="millesime"&&!valid(id)))notFound()
 const year=type==="millesime",estate=type==="producteur"
 const area=!year&&!estate&&Object.hasOwn(zonas,id)?zonas[id]:null
 if(estate&&bodega(id)!==id)redirect(productor(id))
 if(!year&&!estate&&(id==="clos-de-vougeot"||!area&&zona(id)!==id))redirect(origen(id))
 const rows=selected(await catalogue(textos),type,id)
 if(!area&&!rows.length)notFound()
 const editorial = !year&&!estate ? await readAppellationEditorial(id,"es") : {}
 const petrus=estate&&id==="petrus"; const title=petrus?"P\u00e9trus":year?"Añada "+id:estate?rows.find(w=>bodega(w.producer)===id)?.producer||"Dominio de Pingus":area?.[0]||rows[0].appellation
 const detail=year?(anadas[id]||["Los grandes vinos de "+id,"Cada bodega interpreta a su manera las condiciones de la añada "+id+". El clima, la madurez de la uva, la vinificación y la crianza han dado lugar a estilos diversos, tanto para disfrutar ahora como para guardar."]):null
 const story=estate?[...rows].filter(w=>w.es.story?.trim()).sort((a,b)=>Number(b.vintage)-Number(a.vintage))[0]:null
 const lines=(story?.es.story||"").split(/\r?\n/).map(x=>x.trim().replace(/^#{1,6}\s+/,"").replace(/\*\*/g,"")).filter(Boolean)
 if(petrus&&/^El icono de Pomerol\.?$/i.test(lines[0]||""))lines.shift()
 const groups=estate?[{title,wineGroups:groupWinesByAppellation(rows)}]:groupWinesByProducerAndAppellation(rows)
 return <div style={{background:"#fff",color:"#292524",colorScheme:"light",minHeight:"100vh"}}><main className="mx-auto max-w-7xl px-5 py-10 text-stone-800"><Nav/>
 <header className="mb-8 border-b border-stone-200 pb-8">
 <p className="mb-3 text-xs uppercase tracking-widest text-[#8a1f1f]">{petrus?<Link href="/es/appellation/pomerol">Pomerol &middot; Burdeos</Link>:estate?"Bodega":year?"Grandes vinos":"Denominaciones y regiones"}</p>
 <h1 className={heading}>{editorial.h1 || title}</h1>
 {detail&&<h2 className="mt-6 font-serif text-2xl">{detail[0]}</h2>}
 {(detail||area||editorial.intro)&&<p className="mt-4 max-w-4xl text-lg leading-8">{editorial.intro||detail?.[1]||area?.[1]}</p>}
 {!year&&!estate&&<AppellationEditorialSections locale="es" content={{terroir:area?.[2],opinion:area?.[3],...editorial}}/>}
 {area?.[2]&&area?.[4]&&<section className="mt-7 max-w-4xl space-y-4 leading-8"><a href={area[4]} className={link} target="_blank" rel="noopener noreferrer">Consultar la fuente original ↗</a></section>}
 
 {petrus&&<h2 className="mt-4 font-serif text-3xl italic text-[#591c24]">El icono de Pomerol</h2>}
 {petrus&&<p className="mt-5 max-w-4xl border-l-2 border-[#b99458] pl-5 text-lg leading-8">{lines[0]}</p>}
 {lines.length>(petrus?1:0)&&<details className="mt-6 max-w-4xl rounded-xl bg-[#fffaf3] p-5">
 <summary className="cursor-pointer font-serif text-xl">{petrus?"Historia de P\u00e9trus":"Historia de la bodega y del vino"}</summary>
 {lines.slice(petrus?1:0).map((x,i)=><p key={i} className="mt-4 leading-8">{x}</p>)}
 </details>}
 {!year&&<Years items={counts(rows)}/>}
 </header>
 <p className="text-sm text-stone-600">{rows.length} {rows.length===1?"referencia":"referencias"}. Precios sin IVA. El IVA se calcula al finalizar la compra.</p>
 {!rows.length&&<p className="my-6">Actualmente no hay vinos de esta zona en el catálogo. <Link href="/es/contact" className={link}>Solicitar una búsqueda personalizada</Link></p>}
 {groups.map((g,i)=><section key={i} className="mt-9">
 {!estate&&<h2 className="font-serif text-3xl"><Link href={productor(g.wineGroups[0].wines[0].producer)} className={link}>{g.wineGroups[0].wines[0].producer||"Otros productores"}</Link></h2>}
 {g.wineGroups.map((sub,j)=><div key={j} className="mt-4">
 <h3 className="mb-4 text-base font-medium"><Link href={origen(sub.wines[0].appellation)} className={link}>{sub.wines[0].appellation||"Otros vinos"}</Link></h3>
 <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
 {sub.wines.map(w=><WineCard key={w.id} wine={{...w,name:w.es.name,region:w.es.region,classification:w.es.classification,color:w.es.color}} categoryTitle={title} categorySlug={category(w)}/>)}
 </div></div>)}</section>)}
 <div className="mt-12"><Nav/></div></main></div>
}
