import { chablisAppellationSlug } from "@/lib/editorial/chablisAppellation";
const appellationRedirects: Record<string, string> = {
  toscane: "toscana",
  "clos-de-vougeot": "clos-de-vougeot-grand-cru",
  "super-toscans": "toscana-igt",
  "corton-grand-cru": "corton",
  "clos-de-tart-grand-cru-monopole": "clos-de-tart",
  "corton-charlemagne-grand-cru": "corton-charlemagne",
  "romanee-conti-grand-cru": "romanee-conti",
  "ruchottes-chambertin-grand-cru": "ruchottes-chambertin",
  "chapelle-chambertin-grand-cru": "chapelle-chambertin",
  "charmes-chambertin-grand-cru": "charmes-chambertin",
  "echezeaux-grand-cru": "echezeaux",
  "chambertin-grand-cru": "chambertin",
  "clos-des-lambrays-grand-cru": "clos-des-lambrays",
  "bonnes-mares-grand-cru": "bonnes-mares",
  "chambertin-clos-de-beze-grand-cru": "chambertin-clos-de-beze",
  "clos-de-la-roche-grand-cru": "clos-de-la-roche",
  "grands-echezeaux-grand-cru": "grands-echezeaux",
  "la-romanee-grand-cru": "la-romanee",
  "la-tache-grand-cru": "la-tache",
  "mazis-chambertin-grand-cru": "mazis-chambertin",
  "montrachet-grand-cru": "montrachet",
  "richebourg-grand-cru": "richebourg",
  "romanee-st-vivant-grand-cru": "romanee-saint-vivant",
};
function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getComparableAppellationSlug(value?: string | null) {
  const chablis = chablisAppellationSlug(value);
  if (chablis) return chablis;
  const normalized = slugify(String(value || ""));
  if (["toscana-igt", "toscana-igp", "toscana-indicazione-geografica-tipica"].includes(normalized)) {
    return "toscana-igt";
  }
  return normalized
    .replace(/^aoc-/, "")
    .replace(/-st-vivant(?=-|$)/, "-saint-vivant")
    .replace(/-monopole$/, "")
    .replace(/-grand-cru$/, "")
    .replace(/-premier-cru$/, "")
    .replace(/-1er-cru$/, "")
    .replace(/-aoc$/, "")
    .replace(/-docg$/, "")
    .replace(/-doc$/, "")
    .replace(/-igt$/, "")
    .replace(/-doca$/, "")
    .replace(/-do$/, "")
    .replace(/-vt$/, "")
    .replace(/-ava$/, "")
    .replace(/-american-viticultural-area$/, "")
    .replace(/-vino-de-la-tierra$/, "")
    .replace(/-denominacion-de-origen-calificada$/, "")
    .replace(/-denominacion-de-origen$/, "")
    .replace(/-denominazione-di-origine-controllata-e-garantita$/, "")
    .replace(/-denominazione-di-origine-controllata$/, "")
    .replace(/-indicazione-geografica-tipica$/, "")
    .replace(/-appellation-d-origine-controlee$/, "");
}

const alias:Record<string,string>={"opus-one-winery":"opus-one","domaine-opus-one":"opus-one","louis-jadot":"maison-louis-jadot","armand-rousseau":"domaine-armand-rousseau","faiveley":"domaine-faiveley","les-forts-de-latour":"chateau-latour","alter-ego-de-palmer":"chateau-palmer","le-petit-de-mouton-rothschild":"chateau-mouton-rothschild"}
export function bodega(v?:string|null){
 const k=slugify(String(v||""))
 return Object.prototype.hasOwnProperty.call(alias,k)?alias[k]:k
}
export function zona(v?:string|null){
 const k=getComparableAppellationSlug(v).replace(/^st-/,"saint-").replace(/^ribera-de-lduero$/,"ribera-del-duero")
 return Object.prototype.hasOwnProperty.call(appellationRedirects,k)?appellationRedirects[k]:k
}
export function productor(v?:string|null){return bodega(v)?"/es/producteur/"+bodega(v):"/es/boutique"}
export function origen(v?:string|null){return zona(v)?"/es/appellation/"+zona(v):"/es/boutique"}
export function anada(v:unknown){const y=String(v??"").trim();return /^\d{4}$/.test(y)?"/es/millesime/"+y:"/es/millesimes"}
