// The server appends this after the delivery summary, never inside the customer's text.
export const esMarker="Langue de commande : ES"
export function spanishOrder(comment:unknown){
 return typeof comment==="string" && comment.trimEnd().endsWith("\n"+esMarker)
}
export const euros=(n:unknown)=>Number(n??0).toLocaleString("es-ES",{style:"currency",currency:"EUR"})
const countries:Record<string,string>={Espagne:"España",France:"Francia",Belgique:"Bélgica",Luxembourg:"Luxemburgo",Suisse:"Suiza",Italie:"Italia",Allemagne:"Alemania","Pays-Bas":"Países Bajos",Autre:"Otro"}
export function countryEs(s:string){return Object.prototype.hasOwnProperty.call(countries,s)?countries[s]:s}
export function vatEs(value:string){
 return value.startsWith("TVA intracommunautaire")?"IVA intracomunitario no repercutido. El cliente profesional deberá autorrepercutirse el impuesto.":value.replace(/^TVA (.+)% ajoutée au prix HT\.$/,"IVA del $1 % sobre la base imponible.")
}
export function shippingEs(s:string){
 return s.replace("Retrait gratuit à l’entrepôt","Recogida gratuita en almacén")
 .replace("Pas de livraison — retrait gratuit à l’entrepôt.","Sin envío. Recogida gratuita en almacén.")
 .replace("Livraison Primeurs — facturation différée","Envío de vinos en primeur con facturación aplazada")
 .replace(/Livraison (.+) — assurance transport comprise/,(_,country:string)=>"Envío a "+countryEs(country)+" con seguro de transporte incluido")
 .replace("Poids livrable maintenant :","Peso del envío inmediato:")
 .replace("Tranche tarifaire :","Tramo de peso:").replace(" kg à "," kg a ")
 .replace("Frais de livraison HT calculés automatiquement :","Gastos de envío calculados automáticamente, sin IVA:")
 .replace("Frais de livraison HT :","Gastos de envío sin IVA:")
 .replaceAll("Assurance transport comprise.","Seguro de transporte incluido.")
 .replace("Ces frais concernent uniquement les vins livrables maintenant.","Estos gastos solo corresponden a los vinos disponibles para envío inmediato.")
 .replace("Primeurs 2025 : livraison estimée au premier semestre 2027. Les frais de livraison seront facturés au moment de la livraison.","Vinos en primeur 2025. Entrega prevista para el primer semestre de 2027. Los gastos de envío se facturarán en el momento de la entrega.")
 .replace("Les autres vins en primeur seront livrés à leur libération. Aucun frais de livraison n’est facturé maintenant pour ces vins.","Los demás vinos en primeur se entregarán cuando estén disponibles. No se cobran ahora gastos de envío por estos vinos.")
 .replace("Pour cette destination, merci de nous contacter afin d’établir un devis de transport.","Contacta con nosotros para solicitar un presupuesto de transporte a este destino.")
 .replace("Aucun tarif automatique ne correspond à cette destination ou à ce poids. Merci de nous contacter pour un devis de transport.","No hay tarifa automática para este destino o peso. Solicita un presupuesto de transporte.")
}
const bank:Record<string,string>={
 "Référence à indiquer":"Concepto de la transferencia","Coordonnées bancaires":"Datos bancarios","Titulaire du compte":"Titular de la cuenta","Banque":"Banco","Adresse banque":"Dirección del banco","Pays":"País","IBAN":"IBAN","SWIFT/BIC":"SWIFT/BIC"
}
export function bankEs(value:string){
 return value.split("\n").map(line=>{
 const cut=line.indexOf(" :")
 if(cut>=0){
 const field=line.slice(0,cut),data=line.slice(cut+2).trim()
 if(Object.prototype.hasOwnProperty.call(bank,field))return bank[field]+": "+(field==="Pays"?countryEs(data):data.replace("Banque à confirmer","Banco pendiente de confirmar").replace(" à confirmer"," pendiente de confirmar"))
 }
 return line.replace("Merci d’effectuer votre virement bancaire en indiquant impérativement le numéro de commande en communication.","Indica siempre el número de pedido en el concepto de la transferencia.")
 .replace("Votre commande sera confirmée après réception du paiement.","Confirmaremos tu pedido cuando recibamos el pago.")
 .replace("The Wine Watchers SL vous contactera si des informations complémentaires sont nécessaires.","The Wine Watchers SL se pondrá en contacto contigo si necesita información adicional.")
 }).join("\n")
}
export function problemEs(raw:unknown,status:number,step:"shipping"|"order"|"card"){
 const msg=String(raw||"")
 if(msg==="Stripe en modo de prueba no configurado.")return msg
 if(status===401)return "Tu sesión ha caducado. Vuelve a iniciar sesión."
 if(step==="card")return "Pedido registrado. No se ha podido abrir el pago. Consulta Mi cuenta antes de volver a intentarlo o escríbenos a contact@thewinewatchers.com."
 if(/réservations/.test(msg))return "Revisa la cesta y renueva las reservas de los vinos antes de continuar."
 if(/indisponible/.test(msg))return "Alguno de los vinos ya no está disponible. Revisa la cesta."
 if(/poids|tarif|devis/.test(msg))return "No hay una tarifa disponible para este envío. Contacta con nosotros para solicitar un presupuesto."
 if(/obligatoires|client manquantes/.test(msg))return "Completa los datos de contacto obligatorios."
 if(/panier/i.test(msg))return "Revisa los vinos y las cantidades de la cesta."
 return step==="shipping"?"No se han podido calcular los gastos de envío.":"No se ha podido completar el proceso. Consulta tus pedidos en Mi cuenta antes de volver a intentarlo."
}
