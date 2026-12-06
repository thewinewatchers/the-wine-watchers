"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
type Client={id:string;email:string;firstName:string;lastName:string;createdAt:string;lastLogin:string|null;confirmed:boolean;count:number;paid:number;wish:number};
const date=(v:string|null)=>v?new Date(v).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"}):"—";
const money=(v:number)=>v.toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
export default function ClientsPage(){
 const [clients,setClients]=useState<Client[]>([]);
 const [search,setSearch]=useState("");
 const [filter,setFilter]=useState("all");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [page,setPage]=useState(1);
 async function load(){setLoading(true);setError("");try{const r=await fetch("/api/admin/clients",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Chargement impossible");setClients(d.clients);setPage(1);}catch(e){setClients([]);setError(e instanceof Error?e.message:"Chargement impossible");}finally{setLoading(false);}}
 useEffect(()=>{void load();},[]);
 const filtered=clients.filter(c=>`${c.firstName} ${c.lastName} ${c.email}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())&&(filter==="all"||(filter==="none"?c.count===0:filter==="orders"?c.count>0:!c.confirmed)));
 const pages=Math.max(1,Math.ceil(filtered.length/50));
 return <main className="min-h-screen bg-[#f8f3ea] px-4 py-10 text-[#1f1a17] md:px-8"><div className="mx-auto max-w-7xl">
 <Link href="/admin" className="text-sm font-semibold text-[#8a6a2f]">← Centre de pilotage</Link>
 <div className="mt-6 flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm uppercase tracking-[0.3em] text-[#8a6a2f]">The Wine Watchers</p><h1 className="mt-2 font-serif text-5xl">Clients</h1><p className="mt-3 text-neutral-600">Tous les comptes inscrits, y compris sans commande.</p></div><button onClick={load} disabled={loading} className="rounded-full border border-[#8a6a2f] px-5 py-3 text-[#8a6a2f] disabled:opacity-50">Actualiser</button></div>
 {error&&<p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
 {loading?<p className="mt-8">Chargement des comptes…</p>:!error&&<>
 <div className="mt-8 grid gap-4 sm:grid-cols-3">{[["Comptes inscrits",clients.length],["Avec commande",clients.filter(c=>c.count>0).length],["Sans commande",clients.filter(c=>c.count===0).length]].map(([label,value])=><div key={label} className="rounded-2xl border border-[#e6dcc8] bg-white p-5"><p className="text-sm text-neutral-600">{label}</p><p className="mt-2 font-serif text-3xl">{value}</p></div>)}</div>
 <div className="mt-8 flex flex-wrap gap-3"><input aria-label="Rechercher un client" placeholder="Nom, prénom ou e-mail" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} className="min-w-64 flex-1 rounded-xl border border-[#e6dcc8] bg-white p-3"/><select aria-label="Filtrer les comptes" value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}} className="rounded-xl border border-[#e6dcc8] bg-white p-3"><option value="all">Tous les comptes</option><option value="orders">Avec commande</option><option value="none">Sans commande</option><option value="unconfirmed">E-mail non confirmé</option></select></div>
 <p className="mt-4 text-sm text-neutral-600">{filtered.length} compte(s) — commandes rattachées au compte, hors annulations. Achats : commandes payées en EUR.</p>
 <div className="mt-4 overflow-x-auto rounded-2xl border border-[#e6dcc8] bg-white"><table className="w-full text-left text-sm"><thead className="bg-[#eee5d5]"><tr>{["Client","E-mail","Inscription","Dernière connexion","E-mail confirmé","Commandes","Achats payés","Wishlist (vins)"].map(h=><th key={h} className="whitespace-nowrap p-4">{h}</th>)}</tr></thead><tbody>{filtered.slice((page-1)*50,page*50).map(c=><tr key={c.id} className="border-t border-[#e6dcc8]"><td className="p-4 font-medium">{`${c.firstName} ${c.lastName}`.trim()||"—"}</td><td className="p-4">{c.email||"—"}</td><td className="whitespace-nowrap p-4">{date(c.createdAt)}</td><td className="whitespace-nowrap p-4">{date(c.lastLogin)}</td><td className="p-4">{c.confirmed?"Oui":"Non"}</td><td className="p-4">{c.count}</td><td className="whitespace-nowrap p-4">{money(c.paid)}</td><td className="p-4">{c.wish}</td></tr>)}</tbody></table>{!filtered.length&&<p className="p-6 text-neutral-600">Aucun compte trouvé.</p>}</div>
 <div className="mt-4 flex items-center justify-between"><button disabled={page<=1} onClick={()=>setPage(p=>p-1)} className="rounded-xl border p-3 disabled:opacity-40">Précédent</button><span>Page {page} / {pages}</span><button disabled={page>=pages} onClick={()=>setPage(p=>p+1)} className="rounded-xl border p-3 disabled:opacity-40">Suivant</button></div></>}
 </div></main>;
}
