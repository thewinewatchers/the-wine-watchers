"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";


type PaymentNotification = {
  invoiceNumber: string | null;
  customer: "accepted" | "pending" | "review";
  admin: "accepted" | "pending" | "review";
  state: "sent" | "pending" | "review" | "in_progress";
  canRetry: boolean;
  lastError: string | null;
};
const notificationLabel = (state: PaymentNotification["customer"]) =>
  state === "accepted" ? "Accepté par Resend" : state === "review" ? "À vérifier dans Resend" : "En attente";

type Order = {
  payment_notification?: PaymentNotification | null;
  id: string;
  customer_first_name: string;
  customer_last_name: string;
  customer_email: string;
  customer_phone: string;
  customer_address?: string | null;
  customer_postal_code?: string | null;
  customer_city?: string | null;
  customer_country?: string | null;
  customer_comment?: string | null;
  total_amount: number | string;
  currency: string;
  status: string;
  payment_status: string;
  payment_method?: string | null;
  bank_transfer_reference?: string | null;
  bank_transfer_instructions?: string | null;
  stripe_session_id?: string | null;
  created_at: string;
};

type OrderItem = {
  id: string;
  order_id: string;
  wine_id?: string | null;
  wine_slug?: string | null;
  wine_name: string;
  producer?: string | null;
  appellation?: string | null;
  vintage?: string | null;
  bottle_size?: string | null;
  packaging?: string | null;
  image?: string | null;
  quantity: number;
  unit_price: number | string;
  total_price: number | string;
};

function formatPrice(value?: number | string | null) {
  const numberValue = Number(value || 0);

  return numberValue.toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
  });
}

function formatDate(value?: string) {
  if (!value) return "";

  return new Date(value).toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function statusLabel(status?: string) {
  switch (status) {
    case "pending":
      return "Commande créée";
    case "payment_pending":
      return "Paiement en attente";
    case "bank_transfer_pending":
      return "En attente de virement";
    case "paid":
      return "Payée";
    case "cancelled":
      return "Annulée";
    default:
      return status || "Non défini";
  }
}

function paymentStatusLabel(status?: string) {
  switch (status) {
    case "unpaid":
      return "Non payé";
    case "paid":
      return "Payé";
    case "failed":
      return "Échec paiement";
    default:
      return status || "Non défini";
  }
}

function paymentMethodLabel(method?: string | null) {
  switch (method) {
    case "card":
      return "Carte bancaire";
    case "bank_transfer":
      return "Virement bancaire";
    default:
      return "Non défini";
  }
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [sendingReminderOrderId, setSendingReminderOrderId] = useState<string | null>(null);
  const [trackingAvailable, setTrackingAvailable] = useState(true);
  const [retryingOrderId, setRetryingOrderId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    async function loadOrders() {
      setLoading(true);
      setErrorMessage("");

      try {
        const response = await fetch("/api/admin/orders", { cache: "no-store" });
        if (!response.ok) throw new Error("Chargement impossible");
        const result = await response.json();
        setOrders(result.orders);
        setItems(result.items);
        setTrackingAvailable(result.paymentNotificationTrackingAvailable !== false);
      } catch (error) {
        console.error("Erreur chargement commandes :", error);
        setErrorMessage(
          "Impossible de charger les commandes. Vérifiez votre connexion administrateur."
        );
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, []);

  async function updateOrderPaymentStatus(
    orderId: string,
    nextStatus: "bank_transfer_pending" | "paid"
  ) {
    setUpdatingOrderId(orderId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      if (!window.confirm(nextStatus === "paid"
        ? "Confirmer la réception du montant total ? La facture acquittée et la confirmation de paiement seront préparées et envoyées."
        : "Remettre cette commande en attente de virement ? Une facture déjà émise et des e-mails déjà envoyés ne seront pas annulés.")) return;
      const response = await fetch("/api/admin/orders", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, nextStatus })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Modification impossible");
      setOrders(previous => previous.map(order => order.id === orderId ? { ...order, status: data.status, payment_status: data.payment_status, payment_notification: data.paymentNotification ?? order.payment_notification } : order));
      if (nextStatus === "paid") {
        setSuccessMessage("Paiement enregistré.");
        if (data.paymentNotificationState === "sent") setSuccessMessage(data.paymentNotificationMessage);
        else setErrorMessage(data.paymentNotificationMessage || "Paiement enregistré. Actualisez la page pour consulter le suivi des envois.");
      } else setSuccessMessage("Statut de paiement mis à jour.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Modification impossible");
    } finally { setUpdatingOrderId(null); }
  }

  async function retryPaymentConfirmation(orderId: string) {
    if (!window.confirm("Réessayer uniquement les envois non confirmés ?")) return;
    setRetryingOrderId(orderId);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await fetch("/api/admin/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, action: "retry_payment_confirmation" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Envoi impossible.");
      setOrders(previous => previous.map(order => order.id === orderId ? { ...order, payment_notification: data.paymentNotification ?? order.payment_notification } : order));
      if (data.paymentNotificationState === "sent") setSuccessMessage(data.paymentNotificationMessage);
      else setErrorMessage(data.paymentNotificationMessage || "Envoi en attente.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Envoi impossible.");
    } finally { setRetryingOrderId(null); }
  }

  async function sendPaymentReminder(orderId: string) {
    setSendingReminderOrderId(orderId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      if (!window.confirm("Envoyer un rappel de paiement au client ?")) return;
      const response = await fetch("/api/admin/orders/payment-reminder", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ orderId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.error || "Impossible d’envoyer le rappel de paiement."
        );
      }

      setSuccessMessage(
        result?.message || "Rappel de paiement envoyé avec succès."
      );
    } catch (error) {
      console.error("Erreur envoi rappel paiement :", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Impossible d’envoyer le rappel de paiement."
      );
    } finally {
      setSendingReminderOrderId(null);
    }
  }

  const itemsByOrderId = useMemo(() => {
    return items.reduce<Record<string, OrderItem[]>>((acc, item) => {
      if (!acc[item.order_id]) {
        acc[item.order_id] = [];
      }

      acc[item.order_id].push(item);
      return acc;
    }, {});
  }, [items]);

  return (
    <main className="min-h-screen bg-[#f8f3ea] px-4 py-10 text-[#1f1a17]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <Link
              href="/admin"
              className="text-sm uppercase tracking-[0.25em] text-[#8a6a2f] hover:text-black"
            >
              ← Retour admin
            </Link>

            <h1 className="mt-4 text-3xl font-serif text-black md:text-5xl">
              Commandes
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-700 md:text-base">
              Retrouvez ici les commandes enregistrées depuis la page checkout,
              avec le mode de paiement choisi par le client.
            </p>
          </div>

          <div className="rounded-2xl border border-[#e6dcc8] bg-white px-5 py-4 shadow-sm">
            <p className="text-xs uppercase tracking-[0.2em] text-[#8a6a2f]">
              Total commandes
            </p>
            <p className="mt-1 text-2xl font-semibold text-black">
              {orders.length}
            </p>
          </div>
        </div>

        {successMessage && (
          <div className="mb-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800">
            {successMessage}
          </div>
        )}

        {errorMessage && <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800">{errorMessage}</div>}
        {!trackingAvailable && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Suivi des confirmations indisponible. Vérifiez la migration Supabase avant de confirmer de nouveaux paiements.</div>
        )}
        {loading ? (
          <div className="rounded-3xl border border-[#e6dcc8] bg-white p-8 shadow-sm">
            Chargement des commandes...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl border border-[#e6dcc8] bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-serif text-black">
              Aucune commande pour le moment
            </h2>
            <p className="mt-3 text-neutral-700">
              Les prochaines commandes apparaîtront ici après validation du
              checkout.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const orderItems = itemsByOrderId[order.id] || [];
              const isBankTransfer = order.payment_method === "bank_transfer";
              const isPaid = order.payment_status === "paid";

              return (
                <section
                  key={order.id}
                  className="overflow-hidden rounded-3xl border border-[#e6dcc8] bg-white shadow-sm"
                >
                  <div className="border-b border-[#eee2cf] bg-[#fffaf3] p-6">
                    <div className="grid gap-5 lg:grid-cols-[1.2fr_0.9fr_0.8fr]">
                      <div>
                        <p className="text-xs uppercase tracking-[0.22em] text-[#8a6a2f]">
                          Commande
                        </p>

                        <p className="mt-2 break-all font-mono text-sm text-black">
                          {order.id}
                        </p>

                        <h2 className="mt-4 text-2xl font-serif text-black">
                          {order.customer_first_name}{" "}
                          {order.customer_last_name}
                        </h2>

                        <div className="mt-2 space-y-1 text-sm text-neutral-700">
                          <p>{order.customer_email}</p>
                          <p>{order.customer_phone}</p>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs uppercase tracking-[0.22em] text-[#8a6a2f]">
                          Paiement
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <span className="rounded-full bg-black px-3 py-1 text-xs font-medium text-white">
                            {paymentMethodLabel(order.payment_method)}
                          </span>

                          <span className="rounded-full border border-[#8a6a2f] px-3 py-1 text-xs font-medium text-[#8a6a2f]">
                            {statusLabel(order.status)}
                          </span>

                          <span className="rounded-full border border-neutral-300 px-3 py-1 text-xs font-medium text-neutral-700">
                            {paymentStatusLabel(order.payment_status)}
                          </span>
                        </div>

                        <p className="mt-4 text-sm text-neutral-600">
                          {formatDate(order.created_at)}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateOrderPaymentStatus(
                                order.id,
                                "bank_transfer_pending"
                              )
                            }
                            disabled={
                              !isBankTransfer || order.status === "cancelled" || updatingOrderId === order.id ||
                              (order.status === "bank_transfer_pending" &&
                                order.payment_status === "unpaid")
                            }
                            className="rounded-full border border-[#8a6a2f] bg-white px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#8a6a2f] transition hover:bg-[#fff3df] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            En attente de virement
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateOrderPaymentStatus(order.id, "paid")
                            }
                            disabled={
                              !isBankTransfer || order.status === "cancelled" || updatingOrderId === order.id ||
                              order.payment_status === "paid"
                            }
                            className="rounded-full bg-[#8a1f1f] px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-[#641313] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {updatingOrderId === order.id
                              ? "Mise à jour..."
                              : "Marquer comme payé"}
                          </button>

                          {isBankTransfer && !isPaid && order.status !== "cancelled" && (
                            <button
                              type="button"
                              onClick={() => sendPaymentReminder(order.id)}
                              disabled={sendingReminderOrderId === order.id}
                              className="rounded-full bg-black px-4 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-[#8a6a2f] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {sendingReminderOrderId === order.id
                                ? "Envoi..."
                                : "Envoyer un rappel"}
                            </button>
                          )}
                        </div>
                        {isPaid && order.status !== "cancelled" && trackingAvailable && (
                          <div className="mt-4 rounded-xl border border-[#e6dcc8] bg-white p-3 text-xs leading-5 text-neutral-700">
                            <p className="font-semibold text-[#591c24]">Confirmation de paiement et facture acquittée</p>
                            {order.payment_notification ? (
                              <>
                                {order.payment_notification.invoiceNumber && <p>Facture : <strong>{order.payment_notification.invoiceNumber}</strong></p>}
                                <p>Client : {notificationLabel(order.payment_notification.customer)}</p>
                                <p>Copie interne : {notificationLabel(order.payment_notification.admin)}</p>
                                {order.payment_notification.lastError && <p className="mt-1 text-amber-800">{order.payment_notification.lastError}</p>}
                                {order.payment_notification.state === "in_progress" && <p>Traitement en cours. Actualisez la page après deux minutes.</p>}
                                {(order.payment_notification.canRetry || order.payment_notification.state === "in_progress") && (
                                  <button type="button" disabled={retryingOrderId === order.id || updatingOrderId === order.id} onClick={() => retryPaymentConfirmation(order.id)} className="mt-2 rounded-lg border border-[#8a6a2f] px-3 py-2 font-semibold text-[#8a6a2f] hover:bg-[#fff3df] disabled:opacity-50">
                                    {retryingOrderId === order.id ? "Envoi..." : "Réessayer les envois en attente"}
                                  </button>
                                )}
                              </>
                            ) : <p>Aucun suivi automatique pour cette commande (antérieure à l’activation ou suivi indisponible).</p>}
                          </div>
                        )}
                      </div>

                      <div className="lg:text-right">
                        <p className="text-xs uppercase tracking-[0.22em] text-[#8a6a2f]">
                          Montant
                        </p>

                        <p className="mt-2 text-2xl font-semibold text-black">
                          {formatPrice(order.total_amount)}
                        </p>

                        <p className="mt-1 text-sm text-neutral-500">
                          {orderItems.length} ligne(s)
                        </p>

                        <a
                          href={`/api/orders/${order.id}/${isPaid ? "invoice" : "pdf"}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-block rounded-full bg-black px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white hover:bg-[#8a6a2f]"
                        >
                          {isPaid ? "Télécharger facture acquittée" : "Télécharger récapitulatif PDF"}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-6 p-6 lg:grid-cols-[1fr_1.2fr]">
                    <div className="space-y-5">
                      <div className="rounded-2xl bg-[#f8f3ea] p-5">
                        <h3 className="font-serif text-xl text-black">
                          Coordonnées livraison
                        </h3>

                        <div className="mt-4 space-y-2 text-sm text-neutral-700">
                          {order.customer_address && (
                            <p>{order.customer_address}</p>
                          )}

                          {(order.customer_postal_code ||
                            order.customer_city) && (
                            <p>
                              {order.customer_postal_code}{" "}
                              {order.customer_city}
                            </p>
                          )}

                          {order.customer_country && (
                            <p>{order.customer_country}</p>
                          )}

                          {order.customer_comment && (
                            <div className="mt-4 rounded-xl bg-white p-4">
                              <p className="text-xs uppercase tracking-[0.18em] text-[#8a6a2f]">
                                Commentaire
                              </p>

                              <p className="mt-2 whitespace-pre-wrap">
                                {order.customer_comment}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {isBankTransfer && (
                        <div className="rounded-2xl border border-[#e6dcc8] bg-[#fffaf3] p-5">
                          <h3 className="font-serif text-xl text-black">
                            Virement bancaire
                          </h3>

                          <div className="mt-4 space-y-3 text-sm leading-6 text-neutral-700">
                            <p>
                              Le client a choisi le paiement par virement
                              bancaire.
                            </p>

                            <p>
                              Référence à indiquer :{" "}
                              <strong>
                                {order.bank_transfer_reference || order.id}
                              </strong>
                            </p>

                            {order.bank_transfer_instructions && (
                              <pre className="whitespace-pre-wrap rounded-xl bg-white p-4 text-xs leading-6 text-neutral-700">
                                {order.bank_transfer_instructions}
                              </pre>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="font-serif text-xl text-black">
                        Vins commandés
                      </h3>

                      <div className="mt-4 space-y-4">
                        {orderItems.length === 0 ? (
                          <p className="text-sm text-neutral-600">
                            Aucune ligne de commande trouvée.
                          </p>
                        ) : (
                          orderItems.map((item) => (
                            <div
                              key={item.id}
                              className="flex gap-4 rounded-2xl border border-[#eee2cf] p-4"
                            >
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.wine_name}
                                  className="h-24 w-20 rounded-xl object-cover"
                                />
                              ) : (
                                <div className="h-24 w-20 rounded-xl bg-[#f0e7d8]" />
                              )}

                              <div className="flex-1">
                                <h4 className="font-serif text-lg text-black">
                                  {item.wine_name}
                                </h4>

                                <div className="mt-1 space-y-1 text-sm text-neutral-600">
                                  {item.producer && <p>{item.producer}</p>}
                                  {item.appellation && <p>{item.appellation}</p>}
                                  {item.vintage && (
                                    <p>Millésime : {item.vintage}</p>
                                  )}
                                  {item.bottle_size && (
                                    <p>Flaconnage : {item.bottle_size}</p>
                                  )}
                                  {item.packaging && (
                                    <p>Caissage : {item.packaging}</p>
                                  )}
                                </div>

                                <div className="mt-3 flex flex-wrap justify-between gap-3 text-sm">
                                  <span>Qté : {item.quantity}</span>

                                  <span>
                                    Prix unitaire :{" "}
                                    {formatPrice(item.unit_price)}
                                  </span>

                                  <span className="font-semibold text-black">
                                    Total : {formatPrice(item.total_price)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
