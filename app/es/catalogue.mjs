export function merge(rows,dict){
 const result=[], seen=new Set()
 for(const w of rows){
  const t=dict[w.id]
  if(!t?.es || w.hidden_from_site!==false && w.hidden_from_site!==null || !/^[a-z0-9-]+$/.test(w.slug||'') || t.pack!==w.packaging || t.size!==w.bottle_size)continue
  if(seen.has(w.slug))throw Error('Slug duplicado')
  seen.add(w.slug)
  result.push({...w,es:t.es})
 }
 return result
}
export function money(value){
 const raw=String(value??'').replace(/[€\s]/g,'')
 const n=Number(raw.includes(',')?raw.replaceAll('.','').replace(',','.'):raw)
 return Number.isFinite(n)&&n>0?n.toLocaleString('es-ES',{style:'currency',currency:'EUR'}):'Precio por confirmar'
}
export async function catalogue(dict,slug){
 const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
 if(!base||!key)throw Error('Supabase no configurado')
 const rows=[]
 for(let offset=0;offset<10000;){
  const url=new URL('/rest/v1/wines',base)
  url.search=new URLSearchParams({select:'id,slug,name,producer,appellation,vintage,packaging,bottle_size,stock,price,image,hidden_from_site,category,compare_at_price,rating,additional_images',or:'(hidden_from_site.eq.false,hidden_from_site.is.null)',order:'id.asc',limit:'500',offset:String(offset),...(slug?{slug:'eq.'+slug}:{})}).toString()
  const get=()=>fetch(url,{headers:{apikey:key,Authorization:'Bearer '+key},cache:'no-store'})
  let res=await get()
  if(res.status===400){
   const info=await res.clone().json().catch(()=>({}))
   if(info.code==='42703'||info.code==='PGRST204'){
    url.searchParams.set('select','id,slug,name,producer,appellation,vintage,packaging,bottle_size,stock,price,image,hidden_from_site,category,compare_at_price')
    res=await get()
   }
  }
  if(!res.ok)throw Error('Catálogo no disponible ('+res.status+')')
  const batch=await res.json()
  if(!batch.length)return merge(rows,dict)
  rows.push(...batch)
  if(slug)return merge(rows,dict)
  offset+=batch.length
 }
 throw Error('Revisar paginación')
}
