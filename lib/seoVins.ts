import dict from "@/app/es/textes.json"
type Entry={pack:unknown,size:unknown,es?:unknown}
export function translated(row:unknown){
 const w=row as Record<string,unknown>
 const t=(dict as unknown as Record<string,Entry>)[String(w.id)]
 return !!t?.es && t.pack===w.packaging && t.size===w.bottle_size && /^[a-z0-9-]+$/.test(String(w.slug||"")) && !w.hidden_from_site
}
