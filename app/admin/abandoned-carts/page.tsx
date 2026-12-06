"use client";
import { useEffect, useState } from "react";

type AbandonedCart = { id: string; customer_email: string; cart: any[]; total_amount: number; status: string; last_activity_at: string; created_at: string };
function formatPrice(value: number) { return Number(value || 0).toLocaleString("fr-FR", { style: "currency", currency: "EUR" }); }
function formatDate(value: string) { return new Date(value).toLocaleString("fr-FR"); }
async function api(method: string, cartId?: string) {
  const response = await fetch("/api/admin/abandoned-carts", { method, credentials: "same-origin", cache: "no-store", ...(cartId ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cartId }) } : {}) });
  if (response.status === 401) { window.location.href = "/admin/login"; throw new Error("Session administrateur expirée."); }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Opération impossible.");
  return data;
}
export default function AbandonedCartsPage() {
  const [carts, setCarts] = useState<AbandonedCart[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    api("GET").then(data => { if (active) setCarts(data.carts || []); }).catch(error => { if (active) setErrorMessage(error.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function sendReminder(cart: AbandonedCart) {
    if (!window.confirm(`Envoyer une relance à ${cart.customer_email} ?`)) return;
    setErrorMessage(""); setSuccessMessage(""); setSendingId(cart.id);
    try { await api("POST", cart.id); setSuccessMessage(`Email envoyé à ${cart.customer_email}`); }
    catch (error) { setErrorMessage(error instanceof Error ? error.message : "L’email n’a pas pu être envoyé."); }
    finally { setSendingId(null); }
  }
  async function deleteCart(cartId: string) {
    if (!window.confirm("Supprimer ce panier abandonné ?")) return;
    setErrorMessage(""); setSuccessMessage(""); setDeletingId(cartId);
    try { await api("DELETE", cartId); setCarts(current => current.filter(cart => cart.id !== cartId)); setSuccessMessage("Panier supprimé."); }
    catch (error) { setErrorMessage(error instanceof Error ? error.message : "Suppression impossible."); }
    finally { setDeletingId(null); }
  }
  return (
    <main className="min-h-screen bg-[#f8f3ea] px-6 py-10 text-[#1f1a17]">
      <div className="mx-auto max-w-7xl">
        <a href="/admin" className="text-sm uppercase tracking-[0.25em] text-[#8a6a2f] hover:text-black">← Retour admin</a>
        <h1 className="mt-6 font-serif text-4xl text-black md:text-5xl">Paniers abandonnés</h1>
        <p className="mt-4 max-w-3xl text-neutral-700">Liste des clients connectés ayant laissé un panier ouvert sans finaliser leur commande.</p>
        {successMessage && <div className="mt-8 rounded-3xl border border-green-200 bg-green-50 p-5 text-green-700">{successMessage}</div>}
        {errorMessage && <div className="mt-8 rounded-3xl border border-red-200 bg-red-50 p-8 text-red-700">{errorMessage}</div>}
        {loading ? <div className="mt-8 rounded-3xl bg-white p-8 shadow-sm">Chargement des paniers...</div> : carts.length === 0 ? (!errorMessage && <div className="mt-8 rounded-3xl bg-white p-8 shadow-sm">Aucun panier abandonné pour le moment.</div>) : (
          <div className="mt-8 space-y-6">
            {carts.map(cart => (
              <article key={cart.id} className="rounded-3xl border border-[#e6dcc8] bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div><h2 className="text-2xl font-serif text-black">{cart.customer_email || "Client sans email"}</h2><p className="mt-2 text-sm text-neutral-600">Dernière activité : {formatDate(cart.last_activity_at)}</p><p className="mt-1 text-sm text-neutral-600">Créé le : {formatDate(cart.created_at)}</p></div>
                  <div className="rounded-2xl bg-[#f8f3ea] px-5 py-4 text-right"><p className="text-xs uppercase tracking-[0.2em] text-[#8a6a2f]">Total panier</p><p className="mt-2 text-xl font-semibold text-black">{formatPrice(cart.total_amount)}</p></div>
                </div>
                <div className="mt-6 space-y-4 border-t border-neutral-200 pt-5">
                  {Array.isArray(cart.cart) && cart.cart.map((item, index) => (
                    <div key={`${item.id || item.slug || item.name}-${index}`} className="flex gap-4 rounded-2xl bg-[#fffaf3] p-4">
                      {item.image ? <img src={item.image} alt={item.name || "Vin"} className="h-24 w-20 rounded-xl object-cover" /> : <div className="h-24 w-20 rounded-xl bg-[#efe4d2]" />}
                      <div className="flex-1"><h3 className="font-serif text-lg text-black">{item.name || "Vin sélectionné"}</h3><div className="mt-1 text-sm leading-6 text-neutral-600">{item.producer && <p>{item.producer}</p>}{item.appellation && <p>{item.appellation}</p>}{item.vintage && <p>Millésime : {item.vintage}</p>}{item.bottle_size && <p>Flaconnage : {item.bottle_size}</p>}{item.packaging && <p>Caissage : {item.packaging}</p>}<p>Quantité : {Number(item.quantity || 1)}</p></div></div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="button" onClick={() => sendReminder(cart)} disabled={!!sendingId || !!deletingId || !cart.customer_email} className="rounded-full bg-black px-6 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-[#8a6a2f] disabled:opacity-60">{sendingId === cart.id ? "Envoi..." : "Relancer par email"}</button>
                  <button type="button" onClick={() => deleteCart(cart.id)} disabled={!!sendingId || !!deletingId} className="rounded-full bg-red-700 px-6 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-red-900 disabled:opacity-60">{deletingId === cart.id ? "Suppression..." : "Supprimer"}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
