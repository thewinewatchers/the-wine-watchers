"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type DocumentRow = {
  key:string;
  type:"invoice"|"order";
  number:string;
  orderId:string;
  date:string;
  amount:number|string|null;
  customer:string;
  email:string;
  paymentMethod:string;
  paymentStatus:string;
  orderStatus:string;
  spanish:boolean;
  invoiceStatus:string;
  downloadUrl:string|null;
  unavailableReason:string;
};

const PAGE_SIZE=25;
const formatAmount=(value:DocumentRow["amount"])=>{
  if(value==null || !Number.isFinite(Number(value))) return "—";
  return Number(value).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
};
function formatDate(value:string) {
  if(!value)return "—";
  const date=new Date(value);
  return Number.isFinite(date.getTime())?date.toLocaleDateString("fr-FR",{dateStyle:"medium"}):"—";
}
function method(value:string) {
  return value==="bank_transfer"?"Virement":value==="card"?"Carte bancaire":"Non renseigné";
}
function status(row:DocumentRow) {
  if(row.orderStatus==="cancelled")return "Annulée";
  return row.paymentStatus==="paid"?"Payé":row.paymentStatus==="unpaid"?"Non payé":row.paymentStatus==="failed"?"Échec du paiement":"Non confirmé";
}
const fold=(s:string)=>s.toLocaleLowerCase("fr-FR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();

export default function AdminInvoicesPage() {
  const [documents,setDocuments]=useState<DocumentRow[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [downloadError,setDownloadError]=useState("");
  const [downloading,setDownloading]=useState<string|null>(null);
  const [query,setQuery]=useState("");
  const [kind,setKind]=useState("all");
  const [payment,setPayment]=useState("all");
  const [page,setPage]=useState(1);
  const [reload,setReload]=useState(0);

  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      setLoading(true);setError("");
      try {
        const response=await fetch("/api/admin/invoices",{cache:"no-store",signal:controller.signal});
        const data=await response.json();
        if(!response.ok)throw new Error(data.error||"Chargement impossible.");
        if(!Array.isArray(data.documents))throw new Error("Liste indisponible.");
        if(!controller.signal.aborted){setDocuments(data.documents);setPage(1);}
      }catch(e){
        if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Chargement impossible.");
      }finally {
        if(!controller.signal.aborted)setLoading(false);
      }
    }
    void load();
    return ()=>controller.abort();
  },[reload]);

  const filtered=useMemo(()=>{
    const q=fold(query);
    return documents.filter(row=>{
      if(kind!=="all"&&row.type!==kind)return false;
      if(payment!=="all"&&row.paymentStatus!==payment)return false;
      if(!q)return true;
      return fold([row.number,row.orderId,row.customer,row.email,formatDate(row.date),method(row.paymentMethod),status(row)].join(" ")).includes(q);
    });
  },[documents,query,kind,payment]);

  const invoiceCount=documents.filter(row=>row.type==="invoice").length;
  const orderCount=documents.length-invoiceCount;
  const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
  const visiblePage=Math.min(page,pages);
  const visible=filtered.slice((visiblePage-1)*PAGE_SIZE,visiblePage*PAGE_SIZE);

  async function download(row:DocumentRow) {
    if(!row.downloadUrl||downloading)return;
    setDownloading(row.key);setDownloadError("");
    try {
      const result=await fetch(row.downloadUrl,{cache:"no-store"});
      if(!result.ok) {
        const body=await result.json().catch(()=>({}));
        throw new Error(body.error||"Téléchargement impossible.");
      }
      if(!result.headers.get("content-type")?.includes("application/pdf"))throw new Error("Le document PDF n'est pas disponible.");
      const blob=await result.blob();
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a");
      const filename=result.headers.get("content-disposition")?.match(/filename="([^"]+)"/i)?.[1];
      a.href=url;
      a.download=filename||row.number.replace(/[^\w.-]/g,"_")+".pdf";
      document.body.appendChild(a);a.click();a.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),2000);
    }catch(e){
      setDownloadError(e instanceof Error?e.message:"Téléchargement impossible.");
    }finally{setDownloading(null);}
  }

  return (
    <main className="min-h-screen bg-[#f8f3ea] px-4 py-8 text-[#1f1a17] md:px-6 md:py-12">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link href="/admin" className="text-sm font-semibold text-[#591c24] hover:underline">← Centre de pilotage</Link>
            <h1 className="mt-4 font-serif text-4xl text-[#591c24] md:text-5xl">Factures</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-neutral-700">
              Téléchargez les factures déjà émises et les récapitulatifs de commande. Cette rubrique ne crée aucune nouvelle facture.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/orders" className="rounded-full border border-[#c6b28a] bg-white px-4 py-2.5 text-sm font-semibold text-[#591c24] hover:bg-[#f7f3ed]">Commandes</Link>
            <button type="button" onClick={()=>setReload(v=>v+1)} disabled={loading} className="rounded-full bg-[#591c24] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Actualiser</button>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={()=>{setKind("invoice");setPage(1);}} aria-pressed={kind==="invoice"} className={`rounded-2xl border bg-white p-5 text-left shadow-sm ${kind==="invoice"?"border-[#591c24] ring-1 ring-[#591c24]":"border-[#e6dcc8]"}`}>
            <p className="text-sm font-semibold text-neutral-600">Factures émises</p>
            <p className="mt-1 font-serif text-3xl text-[#591c24]">{loading?"—":invoiceCount}</p>
          </button>
          <button type="button" onClick={()=>{setKind("order");setPage(1);}} aria-pressed={kind==="order"} className={`rounded-2xl border bg-white p-5 text-left shadow-sm ${kind==="order"?"border-[#591c24] ring-1 ring-[#591c24]":"border-[#e6dcc8]"}`}>
            <p className="text-sm font-semibold text-neutral-600">PDF de commande</p>
            <p className="mt-1 font-serif text-3xl text-[#591c24]">{loading?"—":orderCount}</p>
          </button>
        </div>

        <section className="mt-6 rounded-2xl border border-[#e6dcc8] bg-white shadow-sm">
          <div className="grid gap-3 border-b border-[#e6dcc8] p-4 md:grid-cols-[minmax(0,2fr)_1fr_1fr] md:items-end">
            <label className="text-sm font-medium text-neutral-700">
              Rechercher
              <input type="search" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} placeholder="Client, e-mail, numéro, commande…" className="mt-1 block w-full rounded-lg border border-[#d8cbb5] px-3 py-2.5 text-sm text-neutral-900 focus:border-[#591c24] focus:outline-none"/>
            </label>
            <label className="text-sm font-medium text-neutral-700">
              Document
              <select value={kind} onChange={e=>{setKind(e.target.value);setPage(1);}} className="mt-1 block w-full rounded-lg border border-[#d8cbb5] bg-white px-3 py-2.5 text-sm">
                <option value="all">Tous les documents</option>
                <option value="invoice">Factures émises</option>
                <option value="order">PDF de commande</option>
              </select>
            </label>
            <label className="text-sm font-medium text-neutral-700">
              Paiement
              <select value={payment} onChange={e=>{setPayment(e.target.value);setPage(1);}} className="mt-1 block w-full rounded-lg border border-[#d8cbb5] bg-white px-3 py-2.5 text-sm">
                <option value="all">Tous les paiements</option>
                <option value="paid">Payé</option>
                <option value="unpaid">Non payé</option>
                <option value="failed">Échec du paiement</option>
              </select>
            </label>
          </div>
          {downloadError&&<p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{downloadError}</p>}
          {loading?<p role="status" className="p-8 text-center text-sm text-neutral-600">Chargement des documents…</p>
           :error?<p role="alert" className="p-8 text-center text-sm text-red-800">{error}</p>
           :!visible.length?<p className="p-8 text-center text-sm text-neutral-600">Aucun document correspondant à cette sélection.</p>
           :<div className="overflow-x-auto">
              <table className="w-full min-w-[790px] border-collapse text-sm">
                <thead className="bg-[#591c24] text-left text-white">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Référence / type</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Client</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Date</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Total TTC</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Paiement</th>
                    <th scope="col" className="px-4 py-3 font-semibold">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee2cf]">
                  {visible.map(row=>(
                    <tr key={row.key} className="align-top even:bg-[#fffaf3]">
                      <td className="max-w-[200px] px-4 py-4">
                        <p className="break-all font-semibold text-[#591c24]">{row.number||row.orderId||"—"}</p>
                        <p className="mt-1 text-xs text-neutral-600">{row.type==="invoice"?"Facture émise":"PDF de commande"} · {row.spanish?"ES":"FR"}</p>
                      </td>
                      <td className="max-w-[200px] px-4 py-4">
                        <p className="break-words font-medium">{row.customer||"—"}</p><p className="mt-1 break-all text-xs text-neutral-600">{row.email}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">{formatDate(row.date)}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-right font-semibold tabular-nums">{formatAmount(row.amount)}</td>
                      <td className="px-4 py-4">
                        <p className={row.paymentStatus==="paid"&&row.orderStatus!=="cancelled"?"font-semibold text-green-800":"font-semibold text-[#8a5c20]"}>{status(row)}</p>
                        <p className="mt-1 text-xs text-neutral-600">{method(row.paymentMethod)}</p>
                      </td>
                      <td className="px-4 py-4">
                        {row.downloadUrl?<button type="button" onClick={()=>void download(row)} disabled={downloading!==null} className="whitespace-nowrap rounded-lg bg-[#591c24] px-3 py-2 text-xs font-semibold text-white hover:bg-[#210e12] disabled:opacity-50">{downloading===row.key?"Téléchargement…":"Télécharger PDF"}</button>:<span className="text-xs text-neutral-600">{row.unavailableReason||"Indisponible"}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>}
          {!loading&&!error&&<div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e6dcc8] p-4 text-sm">
            <p className="text-neutral-600">{filtered.length} document(s) · Page {visiblePage} / {pages}</p>
            <div className="flex gap-2">
              <button type="button" disabled={visiblePage<=1} onClick={()=>setPage(visiblePage-1)} className="rounded-lg border border-[#c6b28a] px-3 py-2 text-[#591c24] disabled:opacity-40">Précédent</button>
              <button type="button" disabled={visiblePage>=pages} onClick={()=>setPage(visiblePage+1)} className="rounded-lg border border-[#c6b28a] px-3 py-2 text-[#591c24] disabled:opacity-40">Suivant</button>
            </div>
          </div>}
        </section>
      </div>
    </main>
  );
}
