const regions={bordeaux:'Burdeos',bourgogne:'Borgoña',champagne:'Champagne',rhone:'Ródano',espagne:'España',italie:'Italia',usa:'Estados Unidos',primeurs:'Burdeos en primeur 2025',ofertas:'Ofertas'}
export function section(value){
 return typeof value==='string' && Object.hasOwn(regions,value)?value:'all'
}
export function heading(mode){return regions[section(mode)]||'Todos los vinos'}
function amount(v){
 const s=String(v??'').replace(/[€\s]/g,'')
 return Number(s.includes(',')?s.replaceAll('.','').replace(',','.'):s)
}
function discount(w){
 const price=amount(w.price),base=amount(w.compare_at_price)
 return price>0&&base>price?(base-price)/base:0
}
export function offers(rows){
 return rows.filter(w=>discount(w)>0).sort((a,b)=>discount(b)-discount(a)).slice(0,3)
 .map(({id,slug,vintage,price,compare_at_price,image,es})=>({id,slug,vintage,price,compare_at_price,image,name:es.name}))
}
export function category(w){
 const c=String(w.category||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()
 if(/^primeurs[- ]2025$/.test(c))return 'primeurs'
 if(c.includes('italie'))return 'italie'
 return c
}
export function selectRows(rows,mode){
 if(mode==='ofertas')return rows.filter(w=>discount(w)>0)
 return mode==='all'?rows:rows.filter(w=>category(w)===mode)
}
