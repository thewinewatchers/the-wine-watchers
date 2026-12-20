"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type CartItem = {
  id?: string | number;
  slug?: string;
  name?: string;
  producer?: string;
  appellation?: string;
  vintage?: string | number;
  price?: number | string;
  quantity?: number;
  image?: string;
  bottle_size?: string;
  packaging?: string;
  reservation_expires_at?: string;
};

const CART_KEY = "cart";


function parsePrice(value?: string | number) {
  if (value === undefined || value === null) return 0;
  if (typeof value === "number") return value;

  const raw = value.replace(/[€\s]/g, "")
  const parsed = Number(raw.includes(",") ? raw.replace(/\./g,"").replace(",",".") : raw);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatPrice(value?: string | number) {
  const price = parsePrice(value);

  return price.toLocaleString("es-ES", {
    style: "currency",
    currency: "EUR",
  });
}

function formatReservationTime(value?: string) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PanierClient() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [cartMessage, setCartMessage] = useState("");
  const [updatingIndex, setUpdatingIndex] = useState<number | null>(null);
  const [clearingCart, setClearingCart] = useState(false);

  useEffect(() => {
    async function loadPanier() {
      const { data } = await supabase.auth.getUser();
      setIsLoggedIn(Boolean(data.user));

      const stored = localStorage.getItem(CART_KEY);
      let foundCart: CartItem[] = [];

      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) foundCart = parsed;
        } catch (error) {
          console.error("Erreur lecture panier :", error);
        }
      }

      setCart(foundCart);
      setIsLoaded(true);
    }

    loadPanier();
  }, []);

  useEffect(() => {
    async function syncCart() {
      if (!isLoaded) return;
      if (!cart.length) { try { const prev = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); if (!Array.isArray(prev) || !prev.length) return } catch { return } }

      localStorage.setItem(CART_KEY, JSON.stringify(cart));

      const { data } = await supabase.auth.getUser();
      if (!data.user) return;

      const totalAmount = cart.reduce((sum, item) => {
        const price = parsePrice(item.price);
        const quantity = Number(item.quantity || 1);
        return sum + price * quantity;
      }, 0);

      if (cart.length === 0) {
        await supabase
          .from("abandoned_carts")
          .delete()
          .eq("user_id", data.user.id)
          .eq("status", "open");

        return;
      }

      await supabase.from("abandoned_carts").upsert(
        {
          user_id: data.user.id,
          customer_email: data.user.email,
          cart,
          total_amount: totalAmount,
          status: "open",
          last_activity_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
    }

    syncCart();
  }, [cart, isLoaded]);

  const total = useMemo(() => {
    return cart.reduce((sum, item) => {
      const price = parsePrice(item.price);
      const quantity = Number(item.quantity || 1);
      return sum + price * quantity;
    }, 0);
  }, [cart]);

  const totalItems = useMemo(() => {
    return cart.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
  }, [cart]);

  async function reserveQuantity(item: CartItem, quantity: number) {


    const response = await fetch("/api/stock-reservations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        wineId: item.id,
        quantity,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result?.availableStock !== undefined
          ? `Stock insuficiente. Disponibilidad: ${result.availableStock}.`
          : "No se ha podido reservar el vino."
      );
    }

    return result;
  }

  async function releaseReservation(item?: CartItem) {
    if (item && !item.id) throw new Error("Falta el identificador");


    const response = await fetch("/api/stock-reservations", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        wineId: item?.id,
      }),
    });
    if (!response.ok) throw new Error("No se ha podido cancelar la reserva");
  }

  const updateQuantity = async (index: number, newQuantity: number) => {
    if (newQuantity < 1) return;

    const item = cart[index];
    if (!item) return;

    setUpdatingIndex(index);
    setCartMessage("");

    try {
      const result = await reserveQuantity(item, newQuantity);

      setCart((previousCart) =>
        previousCart.map((cartItem, itemIndex) =>
          itemIndex === index
            ? {
                ...cartItem,
                quantity: newQuantity,
                reservation_expires_at: result.expiresAt,
              }
            : cartItem
        )
      );
    } catch (error) {
      setCartMessage(
        error instanceof Error
          ? error.message
          : "No se ha podido cambiar la cantidad."
      );
    } finally {
      setUpdatingIndex(null);
    }
  };

  const removeItem = async (index: number) => {
    const item = cart[index];
    if (!item) return;

    setUpdatingIndex(index);
    setCartMessage("");

    try {
      await releaseReservation(item);

      setCart((previousCart) =>
        previousCart.filter((_, itemIndex) => itemIndex !== index)
      );
    } catch (error) {
      setCartMessage("No se ha podido eliminar el artículo.");
    } finally {
      setUpdatingIndex(null);
    }
  };

  const clearCart = async () => {
    setClearingCart(true);
    setCartMessage("");

    try {
      await releaseReservation();
      setCart([]);
      localStorage.setItem(CART_KEY, JSON.stringify([]));
    } catch (error) {
      setCartMessage("No se ha podido vaciar la cesta.");
    } finally {
      setClearingCart(false);
    }
  };

  const checkoutHref = isLoggedIn
    ? "/es/checkout"
    : "/es/inscription?redirect=/checkout";

  return (
    <main className="min-h-screen bg-[#f8f3ea] px-4 py-10 text-[#1f1a17]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <a
            href="/es/boutique"
            className="inline-flex items-center justify-center rounded-full border border-[#8a6a2f] bg-[#fffaf3] px-6 py-3 text-sm font-semibold text-[#8a6a2f] transition hover:bg-[#8a6a2f] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a6a2f]"
          >
            ← Seguir comprando
          </a>

          <h1 className="mt-4 text-3xl font-serif text-black md:text-5xl">
            Tu cesta
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-700 md:text-base">
            Revisa los vinos que has elegido antes de finalizar
            tu pedido.
          </p>

          {cartMessage && (
            <p className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800">
              {cartMessage}
            </p>
          )}
        </div>

        {!isLoaded ? (
          <div className="rounded-3xl border border-[#e6dcc8] bg-white p-8 shadow-sm">
            Cargando la cesta…
          </div>
        ) : cart.length === 0 ? (
          <div className="rounded-3xl border border-[#e6dcc8] bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-serif text-black">
              Tu cesta está vacía
            </h2>

            <p className="mt-3 text-neutral-700">
              Elige un vino en la tienda para empezar tu selección.
            </p>

            <a
              href="/es/boutique"
              className="mt-6 inline-flex rounded-full bg-black px-6 py-3 text-sm font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#8a6a2f]"
            >
              Volver a la tienda
            </a>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.5fr_0.8fr]">
            <section className="space-y-5">
              {cart.map((item, index) => {
                const price = parsePrice(item.price);
                const quantity = Number(item.quantity || 1);
                const lineTotal = price * quantity;
                const isUpdating = updatingIndex === index;
                const reservationTime = formatReservationTime(
                  item.reservation_expires_at
                );

                return (
                  <article
                    key={`${item.id || item.slug || item.name}-${index}`}
                    className="rounded-3xl border border-[#e6dcc8] bg-white p-5 shadow-sm md:p-6"
                  >
                    <div className="flex flex-col gap-5 md:flex-row">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name || "Vino"}
                          className="h-56 w-full rounded-2xl object-cover md:h-40 md:w-32"
                        />
                      ) : (
                        <div className="h-56 w-full rounded-2xl bg-[#efe4d2] md:h-40 md:w-32" />
                      )}

                      <div className="flex-1">
                        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                          <div>
                            <h2 className="font-serif text-2xl text-black">
                              {item.name || "Vino seleccionado"}
                            </h2>

                            <div className="mt-2 space-y-1 text-sm text-neutral-600">
                              {item.producer && <p>{item.producer}</p>}
                              {item.appellation && <p>{item.appellation}</p>}
                              {item.vintage && (
                                <p>Añada: {item.vintage}</p>
                              )}
                              {item.bottle_size && (
                                <p>Formato: {item.bottle_size}</p>
                              )}
                              {item.packaging && (
                                <p>Presentación: {item.packaging}</p>
                              )}
                            </div>

                            <div className="mt-4 rounded-2xl border border-[#e6dcc8] bg-[#fffaf3] px-4 py-3 text-sm text-neutral-700">
                              <p className="font-medium text-[#8a6a2f]">
                                Reserva temporal
                              </p>
                              <p className="mt-1">
                                Duración de la reserva: 30 minutos
                                {reservationTime
                                  ? `. Hora de vencimiento: ${reservationTime}.`
                                  : "."}
                              </p>
                            </div>
                          </div>

                          <div className="text-left md:text-right">
                            <p className="text-lg font-semibold text-black">
                              {formatPrice(item.price)}
                            </p>
                            <p className="mt-1 text-xs text-neutral-500">
                              Precio unitario sin IVA
                            </p>
                          </div>
                        </div>

                        <div className="mt-6 flex flex-col gap-4 border-t border-neutral-200 pt-5 md:flex-row md:items-center md:justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-sm text-neutral-600">
                              Cantidad
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(index, quantity - 1)
                              }
                              disabled={quantity <= 1 || isUpdating}
                              className="h-9 w-9 rounded-full border border-neutral-300 text-lg hover:border-black disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              −
                            </button>

                            <span className="min-w-8 text-center font-medium">
                              {quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(index, quantity + 1)
                              }
                              disabled={isUpdating}
                              className="h-9 w-9 rounded-full border border-neutral-300 text-lg hover:border-black disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              +
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-5 md:justify-end">
                            <div>
                              <p className="text-sm text-neutral-500">
                                Subtotal sin IVA
                              </p>

                              <p className="font-semibold text-black">
                                {formatPrice(lineTotal)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(index)}
                              disabled={isUpdating}
                              className="text-sm text-red-700 hover:text-red-900 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {isUpdating ? "Actualizando…" : "Eliminar"}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="h-fit rounded-3xl border border-[#e6dcc8] bg-white p-6 shadow-sm md:p-8">
              <h2 className="text-2xl font-serif text-black">
                Resumen de la cesta
              </h2>

              <div className="mt-6 space-y-4 border-b border-neutral-200 pb-5">
                <div className="flex justify-between text-sm">
                  <span>Número de artículos</span>
                  <span>{totalItems}</span>
                </div>

                <div className="flex justify-between text-sm">
                  <span>Subtotal sin IVA</span>
                  <span>{formatPrice(total)}</span>
                </div>

                <p className="text-xs leading-5 text-neutral-500">
                  Los vinos se reservan durante 30 minutos al añadirlos a la cesta.
                  Los gastos de envío se calcularán en función del destino,
                  el peso y las condiciones de transporte.
                </p>

                <p className="text-xs leading-5 text-neutral-500">
                  Para los vinos en primeur de 2025, la entrega está prevista para el primer
                  semestre de 2027. Los gastos de envío se facturarán
                  en el momento de la entrega. Seguro de transporte incluido.
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between text-xl font-semibold">
                <span>Total sin IVA</span>
                <span>{formatPrice(total)}</span>
              </div>

              <p className="mt-4 text-sm">Podrás elegir entre transferencia bancaria y tarjeta.</p>
              {!isLoggedIn && (
                <div className="mt-6 rounded-2xl border border-[#e6dcc8] bg-[#fffaf3] p-4 text-sm leading-6 text-neutral-700">
                  Para finalizar el pedido, crea una cuenta.
                  Podrás consultar tus pedidos en tu área
                  de cliente.
                </div>
              )}

              <a
                href={checkoutHref}
                className="mt-8 flex w-full items-center justify-center rounded-full bg-black px-6 py-4 text-sm font-semibold uppercase tracking-[0.25em] text-white transition hover:bg-[#8a6a2f]"
              >
                {isLoggedIn ? "Ir al pago" : "Crear una cuenta"}
              </a>

              {!isLoggedIn && (
                <a
                  href="/es/connexion?redirect=/checkout"
                  className="mt-4 flex w-full items-center justify-center rounded-full border border-black px-6 py-4 text-sm font-semibold uppercase tracking-[0.2em] text-black transition hover:border-[#8a6a2f] hover:text-[#8a6a2f]"
                >
                  Ya tengo una cuenta
                </a>
              )}

              <a
                href="/es/boutique"
                className="mt-4 flex w-full items-center justify-center rounded-full border border-black px-6 py-4 text-sm font-semibold uppercase tracking-[0.2em] text-black transition hover:border-[#8a6a2f] hover:text-[#8a6a2f]"
              >
                Seguir comprando
              </a>

              <button
                type="button"
                onClick={clearCart}
                disabled={clearingCart}
                className="mt-4 w-full text-sm text-neutral-500 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {clearingCart ? "Vaciando la cesta…" : "Vaciar la cesta"}
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}