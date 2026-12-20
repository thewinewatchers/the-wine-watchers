import {jsPDF} from "jspdf"
import {bankEs,countryEs,euros,shippingEs,vatEs} from "./twwLocale"

type Fields=Record<string,unknown>
const str=(v:unknown)=>String(v??"").replace(/[\u202f\u00a0]/g," ").replace(/[–—]/g,"-").replace(/[’‘]/g,"'").replace(/œ/g,"oe").replace(/€/g,"EUR")
export function documentEs(order:Fields,items:Fields[],invoice?:Fields){
 const doc=new jsPDF({unit:"mm",format:"a4"})
 const number=str(invoice?.invoice_number)
 const when=new Date(str(invoice?.invoice_date||order.created_at))
 const price=(v:unknown)=>str(euros(v))
 let y=20
 function space(h:number){if(y+h>270){doc.addPage();y=20}}
 function font(size:number,bold:boolean){
 doc.setFont("helvetica",bold?"bold":"normal");doc.setFontSize(size)
 doc.setTextColor(bold?89:45,bold?28:40,bold?36:37)
 }
 function line(value:unknown,bold=false,size=10){
 if(!str(value).trim())return
 font(size,bold)
 for(const t of doc.splitTextToSize(str(value),178)){
 space(size*.48);doc.text(String(t),16,y);y+=size*.48
 }
 }
 function total(label:string,value:unknown,bold=false){
 space(7);font(10,bold);doc.text(label,80,y);doc.text(str(value),194,y,{align:"right"});y+=6
 }
 line("The Wine Watchers SL",true,16)
 line("Riera Ginjolers, 99 · 17480 Roses · España · NIF B55053219")
 line("contact@thewinewatchers.com · www.thewinewatchers.com")
 y+=5
 line(invoice?"Factura n.º "+number:"Resumen de pedido",true,16)
 if(!invoice)line("Este documento no es una factura ni acredita el pago.")
 line("Pedido "+str(order.id))
 if(Number.isFinite(when.getTime()))line("Fecha: "+when.toLocaleDateString("es-ES"))
 y+=4
 line("Cliente",true,12)
 line(order.customer_company_name)
 if(order.customer_vat_number)line("NIF-IVA: "+str(order.customer_vat_number))
 line([order.customer_first_name,order.customer_last_name].filter(Boolean).join(" "))
 line(order.customer_address)
 line([order.customer_postal_code,order.customer_city,countryEs(str(order.customer_country))].filter(Boolean).join(" · "))
 line(order.customer_email);line(order.customer_phone)
 y+=6
 line("Detalle de los vinos",true,12)
 for(const item of items){
 space(25)
 line(item.wine_name,true)
 line([item.producer,item.appellation,item.vintage,item.bottle_size,item.packaging].filter(Boolean).join(" · "),false,9)
 line("Cantidad: "+str(item.quantity)+"    Precio unitario sin IVA: "+price(item.unit_price)+"    Total sin IVA: "+price(item.total_price),false,9)
 y+=3
 }
 const amounts=invoice||order
 const note=str(order.shipping_note)
 space(43);y+=5
 total("Vinos sin IVA",price(items.reduce((sum,w)=>sum+Number(w.total_price||0),0)))
 total("Envío sin IVA",Number(order.shipping_price_excl_vat)>0?price(order.shipping_price_excl_vat):/retrait gratuit/i.test(note)?"Gratis":/facturés au moment/i.test(note)?"Aplazado":price(0))
 total("Base imponible",price(amounts.total_excl_vat))
 total("IVA"+(order.vat_rate!=null?" ("+str(order.vat_rate)+" %)":""),price(amounts.vat_amount))
 total("Total con IVA",price(amounts.total_incl_vat??order.total_amount),true)
 y+=5;line(vatEs(String(order.vat_note||"")))
 line(shippingEs(String(order.shipping_note||"")))
 const transfer=order.payment_method==="bank_transfer"
 line(transfer?"Pago por transferencia bancaria":"Pago con tarjeta",true)
 if(!invoice&&transfer&&order.payment_status==="unpaid"&&order.status!=="cancelled")line(bankEs(String(order.bank_transfer_instructions||"")))
 const count=doc.getNumberOfPages()
 for(let p=1;p<=count;p++){
 doc.setPage(p);font(8,false);doc.text("The Wine Watchers SL",16,282)
 doc.text("Página "+p+" de "+count,194,282,{align:"right"})
 }
 const filename=invoice?"factura-"+number:"pedido-"+str(order.id)
 return new Response(doc.output("arraybuffer"),{headers:{"Content-Type":"application/pdf","Cache-Control":"private, no-store","Content-Disposition":'attachment; filename="'+filename.replace(/[^A-Za-z0-9_-]/g,"-")+'.pdf"'}})
}
