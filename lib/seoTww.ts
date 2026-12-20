export const showEs = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_TWW_ES === "1"
export const publicEs = process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_TWW_ES === "1" && (!process.env.VERCEL_ENV || process.env.VERCEL_ENV==="production")
export const site = "https://www.thewinewatchers.com"
export function links(path:string,es=false,pair=true){
 const fr=site+path, spanish=site+"/es"+(path==="/"?"":path)
 const canonical=es?spanish:fr
 return pair && (publicEs||process.env.NODE_ENV==="development") ?
 {canonical,languages:{"fr":fr,"es":spanish,"x-default":fr}}:{canonical}
}
export function infoEs(path:string,title:string,description:string,pair=true){
 const alternates=links(path,true,pair)
 return {title,description,alternates,robots:{index:publicEs,follow:publicEs},
 openGraph:{title,description,locale:"es_ES",url:alternates.canonical,siteName:"The Wine Watchers"}}
}
