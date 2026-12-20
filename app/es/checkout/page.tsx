"use client";

import { shippingEs, problemEs } from "@/lib/twwLocale";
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
  category?: string;
};

type CustomerForm = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyName: string;
  vatNumber: string;
  address: string;
  postalCode: string;
  city: string;
  country: string;
  comment: string;
};

type PaymentMethod = "card" | "bank_transfer";
type DeliveryMethod = "pickup" | "delivery";

type ShippingCalculation = {
  available: boolean;
  requiresQuote: boolean;
  primeurOnly?: boolean;
  hasPrimeurItems?: boolean;
  shippableItemsCount?: number;
  primeurItemsCount?: number;
  primeur2025ItemsCount?: number;
  countryCode: string;
  countryName: string;
  totalWeightKg: number;
  shippingPriceExclVat: number;
  carrier: string | null;
  rateId: string | null;
  minWeightKg?: number | null;
  maxWeightKg?: number | null;
  message: string;
};

const CART_KEY = "cart";

const VAT_RATES: Record<string, number> = {
  AT: 20,
  BE: 21,
  BG: 20,
  CY: 19,
  CZ: 21,
  DE: 19,
  DK: 25,
  EE: 24,
  EL: 24,
  ES: 21,
  FI: 25.5,
  FR: 20,
  HR: 25,
  HU: 27,
  IE: 23,
  IT: 22,
  LT: 21,
  LU: 17,
  LV: 21,
  MT: 18,
  NL: 21,
  PL: 23,
  PT: 23,
  RO: 19,
  SE: 25,
  SI: 22,
  SK: 23,
  CH: 8.1,
};

const EU_COUNTRIES = [
  "AT",
  "BE",
  "BG",
  "CY",
  "CZ",
  "DE",
  "DK",
  "EE",
  "EL",
  "ES",
  "FI",
  "FR",
  "HR",
  "HU",
  "IE",
  "IT",
  "LT",
  "LU",
  "LV",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SE",
  "SI",
  "SK",
];

const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  France: "FR",
  Belgique: "BE",
  Luxembourg: "LU",
  Suisse: "CH",
  Espagne: "ES",
  Italie: "IT",
  Allemagne: "DE",
  Autre: "OTHER",
};

function parsePrice(value?: string | number) {
  if (value === undefined || value === null) return 0;
  if (typeof value === "number") return value;

  const cleaned = value
    .toString()
    .replace(/[€\s]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");

  const parsed = Number(cleaned);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatPrice(value?: string | number) {
  const price = parsePrice(value);

  return price.toLocaleString("es-ES", {
    style: "currency",
    currency: "EUR",
  });
}

function getCountryCode(country?: string) {
  if (!country) return "ES";

  const trimmed = country.trim();

  if (trimmed.length === 2) return trimmed.toUpperCase();

  return COUNTRY_NAME_TO_CODE[trimmed] || "OTHER";
}

function isPrimeurItem(item: CartItem) {
  const text = [
    item.category,
    item.slug,
    item.name,
    item.producer,
    item.appellation,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return (
    text.includes("primeur") ||
    text.includes("primeurs") ||
    text.includes("primeurs-2025")
  );
}

function calculateVat({
  totalExclVat,
  countryCode,
  companyName,
  vatNumber,
}: {
  totalExclVat: number;
  countryCode: string;
  companyName?: string;
  vatNumber?: string;
}) {
  const vatRate = VAT_RATES[countryCode] ?? VAT_RATES["ES"];

  const isProfessional =
    Boolean(companyName?.trim()) && Boolean(vatNumber?.trim());

  const reverseCharge =
    isProfessional &&
    countryCode !== "ES" &&
    EU_COUNTRIES.includes(countryCode);

  if (reverseCharge) {
    return {
      vatRate: 0,
      vatAmount: 0,
      totalExclVat: roundMoney(totalExclVat),
      totalInclVat: roundMoney(totalExclVat),
      reverseCharge: true,
      vatNote:
        "IVA intracomunitario no repercutido. El cliente profesional deberá autorrepercutirse el impuesto.",
    };
  }

  const vatAmount = roundMoney(totalExclVat * (vatRate / 100));
  const totalInclVat = roundMoney(totalExclVat + vatAmount);

  return {
    vatRate,
    vatAmount,
    totalExclVat: roundMoney(totalExclVat),
    totalInclVat,
    reverseCharge: false,
    vatNote: `IVA ${vatRate}% aplicado al precio sin IVA.`,
  };
}

const countryLabels: Record<string,string> = {"Espagne": "España", "France": "Francia", "Belgique": "Bélgica", "Luxembourg": "Luxemburgo", "Suisse": "Suiza", "Italie": "Italia", "Allemagne": "Alemania", "Autre": "Otro"}
const bankLabels: Record<string,string> = {"Référence à indiquer": "Concepto de la transferencia", "Titulaire du compte": "Titular de la cuenta", "Banque": "Banco", "Adresse banque": "Dirección del banco", "Pays": "País"}
function BankInstructionsBlock({
  instructions,
}: {
  instructions: string | null;
}) {
  if (!instructions) return null;

  return (
    <div className="mt-4 rounded-xl bg-white p-4 text-sm leading-7 text-neutral-700">
      {instructions.split("\n").map((line, index) => {
        const [label, ...rest] = line.split(":");
        const value = rest.join(":").trim();

        const shouldBold =
          line.startsWith("Référence à indiquer") ||
          line.startsWith("Titulaire du compte") ||
          line.startsWith("Banque") ||
          line.startsWith("IBAN") ||
          line.startsWith("SWIFT/BIC") ||
          line.startsWith("Adresse banque") ||
          line.startsWith("Pays");

        if (!line.trim()) return <br key={index} />;

        if (shouldBold) {
          return (
            <p key={index}>
              <strong>{bankLabels[label.trim()] ?? label}:</strong> {value}
            </p>
          );
        }

        return <p key={index}>{line}</p>;
      })}
    </div>
  );
}
export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showCustomerForm, setShowCustomerForm] = useState(false);

  const [successOrderId, setSuccessOrderId] = useState<string | null>(null);
  const [successPaymentMethod, setSuccessPaymentMethod] =
    useState<PaymentMethod | null>(null);

  const [bankInstructions, setBankInstructions] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("bank_transfer");

  const [deliveryMethod, setDeliveryMethod] =
    useState<DeliveryMethod>("pickup");

  const [shippingCalculation, setShippingCalculation] =
    useState<ShippingCalculation | null>(null);
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);
  const [shippingError, setShippingError] = useState("");

  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isAdult, setIsAdult] = useState(false);

  const [form, setForm] = useState<CustomerForm>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    companyName: "",
    vatNumber: "",
    address: "",
    postalCode: "",
    city: "",
    country: "Espagne",
    comment: "",
  });

  useEffect(() => {
    async function loadCheckout() {
      try {
        const { data } = await supabase.auth.getUser();

        if (!data.user) {
          setIsLoggedIn(false);
          setIsLoaded(true);
          return;
        }

        setIsLoggedIn(true);

        const metadata = data.user.user_metadata || {};
        const storedCart = localStorage.getItem(CART_KEY);

        if (storedCart) {
          const parsedCart = JSON.parse(storedCart);

          if (Array.isArray(parsedCart)) {
            setCart(parsedCart);
          }
        }

        const { data: profileData } = await supabase
          .from("profiles")
          .select(
            "first_name,last_name,phone,company_name,vat_number,billing_address,billing_postal_code,billing_city,billing_country"
          )
          .eq("user_id", data.user.id)
          .single();

        setForm((previous) => ({
          ...previous,
          email: data.user?.email || "",
          companyName:
            profileData?.company_name || metadata.company_name || "",
          vatNumber: profileData?.vat_number || metadata.vat_number || "",
          firstName:
            profileData?.first_name ||
            metadata.first_name ||
            previous.firstName,
          lastName:
            profileData?.last_name ||
            metadata.last_name ||
            previous.lastName,
          phone: profileData?.phone || metadata.phone || previous.phone,
          address:
            profileData?.billing_address ||
            metadata.address ||
            previous.address,
          postalCode:
            profileData?.billing_postal_code ||
            metadata.postal_code ||
            previous.postalCode,
          city:
            profileData?.billing_city || metadata.city || previous.city,
          country:
            profileData?.billing_country ||
            metadata.country ||
            previous.country,
        }));
      } catch (error) {
        console.error("Erreur lecture checkout :", error);
      } finally {
        setIsLoaded(true);
      }
    }

    loadCheckout();
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    }
  }, [cart, isLoaded]);

  const hasPrimeurItems = useMemo(() => {
    return cart.some((item) => isPrimeurItem(item));
  }, [cart]);

  useEffect(() => {
    async function calculateShipping() {
      setShippingError("");
      setShippingCalculation(null);

      if (!isLoaded || deliveryMethod !== "delivery" || cart.length === 0) {
        return;
      }

      setIsCalculatingShipping(true);

      try {
        const response = await fetch("/api/shipping/calculate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            cart,
            country: form.country,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          setShippingError(
            problemEs(result?.error,response.status,"shipping")
          );
          return;
        }

        setShippingCalculation({...result,message:shippingEs(String(result.message||""))});
      } catch (error) {
        console.error("Erreur calcul livraison :", error);
        setShippingError("Error del servidor al calcular el envío.");
      } finally {
        setIsCalculatingShipping(false);
      }
    }

    calculateShipping();
  }, [cart, deliveryMethod, form.country, isLoaded]);

  const total = useMemo(() => {
    return cart.reduce((sum, item) => {
      const price = parsePrice(item.price);
      const quantity = Number(item.quantity || 1);

      return sum + price * quantity;
    }, 0);
  }, [cart]);

  const totalItems = useMemo(() => {
    return cart.reduce((sum, item) => {
      return sum + Number(item.quantity || 1);
    }, 0);
  }, [cart]);

  const isPrimeurOnly =
    deliveryMethod === "delivery" && Boolean(shippingCalculation?.primeurOnly);

  const hasMixedPrimeurCart =
    deliveryMethod === "delivery" &&
    Boolean(shippingCalculation?.hasPrimeurItems) &&
    !shippingCalculation?.primeurOnly;

  const deliveryFee =
    deliveryMethod === "delivery" && shippingCalculation?.available
      ? Number(shippingCalculation.shippingPriceExclVat || 0)
      : 0;

  const deliveryLabel =
    deliveryMethod === "pickup"
      ? "Recogida en almacén"
      : isPrimeurOnly
      ? "Envío de vinos en primeur — se abonará más adelante"
      : "Envío sin IVA — seguro de transporte incluido";

  const deliveryNote =
    deliveryMethod === "pickup"
      ? "Recogida gratuita en nuestro almacén."
      : shippingError
      ? shippingError
      : isCalculatingShipping
      ? "Calculando los gastos de envío…"
      : shippingCalculation?.message ||
        "Los gastos de envío se calculan según el destino y el peso del pedido.";

  const vatCalculation = useMemo(() => {
    return calculateVat({
      totalExclVat: total + deliveryFee,
      countryCode: getCountryCode(form.country),
      companyName: form.companyName,
      vatNumber: form.vatNumber,
    });
  }, [total, deliveryFee, form.country, form.companyName, form.vatNumber]);

  const totalToPay = vatCalculation.totalInclVat;

  const hasCompleteProfile =
    Boolean(form.firstName?.trim()) &&
    Boolean(form.lastName?.trim()) &&
    Boolean(form.email?.trim()) &&
    Boolean(form.phone?.trim()) &&
    Boolean(form.address?.trim()) &&
    Boolean(form.postalCode?.trim()) &&
    Boolean(form.city?.trim()) &&
    Boolean(form.country?.trim());

  const shouldShowCustomerForm = !hasCompleteProfile || showCustomerForm;

  const cannotSubmitDelivery =
    deliveryMethod === "delivery" &&
    (isCalculatingShipping ||
      Boolean(shippingError) ||
      !shippingCalculation ||
      !shippingCalculation.available);

  const removeItem = (index: number) => {
    setCart((previousCart) =>
      previousCart.filter((_, itemIndex) => itemIndex !== index)
    );
  };

  const clearCart = () => {
    setCart([]);
    localStorage.setItem(CART_KEY, JSON.stringify([]));
  };

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = event.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setErrorMessage("");
    setSuccessOrderId(null);
    setSuccessPaymentMethod(null);
    setBankInstructions(null);

    const { data: userData } = await supabase.auth.getUser();
    const { data: sessionData } = await supabase.auth.getSession();

    if (!userData.user || !sessionData.session?.access_token) {
      setErrorMessage(
        "Para confirmar el pedido, crea una cuenta o inicia sesión."
      );

      setIsLoggedIn(false);
      return;
    }

    if (cart.length === 0) {
      setErrorMessage("Tu cesta está vacía.");
      return;
    }

    if (
      !form.firstName ||
      !form.lastName ||
      !form.email ||
      !form.phone ||
      !form.address ||
      !form.postalCode ||
      !form.city ||
      !form.country
    ) {
      setErrorMessage("Completa todos los campos obligatorios.");
      setShowCustomerForm(true);
      return;
    }

    if (cannotSubmitDelivery) {
      setErrorMessage(
        "Es necesario calcular los gastos de envío antes de confirmar el pedido."
      );
      return;
    }

    if (!acceptedTerms || !isAdult) {
      setErrorMessage(
        "Acepta las condiciones y confirma que eres mayor de edad."
      );

      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },

        body: JSON.stringify({
          locale: "es",
          customer: form,
          cart,
          paymentMethod,
          deliveryMethod,
          sessionId: localStorage.getItem("wine_watchers_session_id"),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(
          problemEs(result?.error,response.status,"order")
        );

        return;
      }

      if (!result?.orderId) {
        setErrorMessage("Pedido registrado. No se ha podido recuperar el número de pedido.");
        return;
      }

      if (paymentMethod === "card") {
        const stripeResponse = await fetch(
          "/api/stripe/create-checkout-session",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${sessionData.session.access_token}`,
            },
            body: JSON.stringify({ orderId: result.orderId }),
          }
        );

        const stripeResult = await stripeResponse.json();

        if (!stripeResponse.ok || !stripeResult?.url) {
          setErrorMessage(
            problemEs(stripeResult?.error,stripeResponse.status,"card")
          );

          return;
        }

        localStorage.setItem(CART_KEY, JSON.stringify([]));
        setCart([]);

        window.location.href = stripeResult.url;
        return;
      }

      setSuccessOrderId(result.orderId);
      setSuccessPaymentMethod(paymentMethod);

      if (paymentMethod === "bank_transfer") {
        setBankInstructions(result.bankTransferInstructions || null);
      }

      localStorage.setItem(CART_KEY, JSON.stringify([]));
      setCart([]);
    } catch (error) {
      console.error("Erreur création commande :", error);

      setErrorMessage("No se ha podido completar el proceso. Consulta Mi cuenta antes de volver a intentarlo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isLoaded) {
    return (
      <main className="min-h-screen bg-[#f8f3ea] px-4 py-10">
        <div className="mx-auto max-w-6xl">
          <p>Cargando los datos del pedido…</p>
        </div>
      </main>
    );
  }

  if (!isLoggedIn) {
    return (
      <main className="min-h-screen bg-[#f8f3ea] px-4 py-10">
        <div className="mx-auto max-w-3xl rounded-3xl border border-[#e6dcc8] bg-white p-8 shadow-sm">
          <h1 className="text-3xl font-serif text-black">
            Acceso a tu cuenta
          </h1>

          <p className="mt-4 text-neutral-700">
            Para realizar tu pedido, crea una cuenta o inicia sesión.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href="/es/connexion?redirect=/checkout"
              className="rounded-full bg-black px-6 py-3 text-center text-sm uppercase tracking-[0.2em] text-white hover:bg-[#8a6a2f]"
            >
              Iniciar sesión
            </a>

            <a
              href="/es/inscription?redirect=/checkout"
              className="rounded-full border border-black px-6 py-3 text-center text-sm uppercase tracking-[0.2em] text-black hover:bg-black hover:text-white"
            >
              Crear una cuenta
            </a>
          </div>
        </div>
      </main>
    );
  }
  return (
    <main className="min-h-screen bg-[#f8f3ea] px-4 py-10 text-[#1f1a17]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <a
            href="/es/panier"
            className="text-sm uppercase tracking-[0.25em] text-[#8a6a2f] hover:text-black"
          >
            ← Volver a la cesta
          </a>

          <h1 className="mt-4 text-3xl font-serif text-black md:text-5xl">
            Finalizar pedido
          </h1>
        </div>

        {successOrderId && (
          <div className="mb-8 rounded-3xl border border-green-200 bg-green-50 p-6 text-green-900">
            <h2 className="text-2xl font-serif">Pedido registrado</h2>

            <p className="mt-3">
              Referencia del pedido: <strong>{successOrderId}</strong>
            </p>

            {successPaymentMethod === "bank_transfer" && (
              <BankInstructionsBlock instructions={bankInstructions} />
            )}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.9fr]">
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-[#e6dcc8] bg-white p-6 shadow-sm md:p-8"
          >
            <h2 className="mb-6 text-2xl font-serif">Datos del cliente</h2>

            {errorMessage && (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                {errorMessage}
              </div>
            )}

            {!shouldShowCustomerForm && (
              <div className="rounded-3xl border border-[#e6dcc8] bg-[#fffaf3] p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="text-sm uppercase tracking-[0.22em] text-[#8a6a2f]">
                      Datos guardados
                    </p>

                    <h3 className="mt-3 text-2xl font-serif text-black">
                      {form.firstName} {form.lastName}
                    </h3>

                    <div className="mt-4 space-y-1 text-sm leading-6 text-neutral-700">
                      <p>{form.email}</p>
                      <p>{form.phone}</p>

                      {form.companyName && (
                        <p>
                          {form.companyName}
                          {form.vatNumber ? ` — ${form.vatNumber}` : ""}
                        </p>
                      )}

                      <p>{form.address}</p>
                      <p>
                        {form.postalCode} {form.city}
                      </p>
                      <p>{countryLabels[form.country] ?? form.country}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCustomerForm(true)}
                    className="rounded-full border border-black px-5 py-3 text-sm uppercase tracking-[0.18em] text-black hover:bg-black hover:text-white"
                  >
                    Modificar
                  </button>
                </div>

                <p className="mt-5 rounded-2xl bg-white p-4 text-xs leading-6 text-neutral-600">
                  Utilizaremos estos datos para tramitar tu pedido y emitir la factura. Puedes modificarlos antes de confirmar el pedido.
                </p>

                <textarea
                  name="comment"
                  value={form.comment}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Comentario opcional"
                  className="mt-5 w-full rounded-xl border border-neutral-300 px-4 py-3"
                />
              </div>
            )}

            {shouldShowCustomerForm && (
              <>
                {!hasCompleteProfile && (
                  <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    Faltan algunos datos. Complétalos para finalizar tu pedido.
                  </div>
                )}

                <div className="grid gap-5 md:grid-cols-2">
                  <input
                    name="firstName"
                    value={form.firstName}
                    onChange={handleChange}
                    placeholder="Nombre *"
                    className="rounded-xl border border-neutral-300 px-4 py-3"
                  />

                  <input
                    name="lastName"
                    value={form.lastName}
                    onChange={handleChange}
                    placeholder="Apellidos *"
                    className="rounded-xl border border-neutral-300 px-4 py-3"
                  />

                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Correo electrónico *"
                    className="rounded-xl border border-neutral-300 px-4 py-3"
                  />

                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Teléfono *"
                    className="rounded-xl border border-neutral-300 px-4 py-3"
                  />

                  <input
                    name="companyName"
                    value={form.companyName}
                    onChange={handleChange}
                    placeholder="Empresa"
                    className="rounded-xl border border-neutral-300 px-4 py-3"
                  />

                  <input
                    name="vatNumber"
                    value={form.vatNumber}
                    onChange={handleChange}
                    placeholder="NIF-IVA"
                    className="rounded-xl border border-neutral-300 px-4 py-3"
                  />

                  <input
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Dirección *"
                    className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2"
                  />

                  <input
                    name="postalCode"
                    value={form.postalCode}
                    onChange={handleChange}
                    placeholder="Código postal *"
                    className="rounded-xl border border-neutral-300 px-4 py-3"
                  />

                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Ciudad *"
                    className="rounded-xl border border-neutral-300 px-4 py-3"
                  />

                  <select
                    name="country"
                    value={form.country}
                    onChange={handleChange}
                    className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2"
                  >
                    <option value="Espagne">España</option>
                    <option value="France">Francia</option>
                    <option value="Belgique">Bélgica</option>
                    <option value="Luxembourg">Luxemburgo</option>
                    <option value="Suisse">Suiza</option>
                    <option value="Italie">Italia</option>
                    <option value="Allemagne">Alemania</option>
                    <option value="Autre">Otro</option>
                  </select>

                  <textarea
                    name="comment"
                    value={form.comment}
                    onChange={handleChange}
                    rows={4}
                    placeholder="Comentario"
                    className="rounded-xl border border-neutral-300 px-4 py-3 md:col-span-2"
                  />
                </div>
              </>
            )}

            <div className="mt-8 rounded-3xl border border-[#e6dcc8] bg-[#fffaf3] p-6">
              <h2 className="text-2xl font-serif">Recogida o envío</h2>

              <div className="mt-5 space-y-4">
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-neutral-200 bg-white p-4 hover:border-[#8a6a2f]">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value="pickup"
                    checked={deliveryMethod === "pickup"}
                    onChange={() => setDeliveryMethod("pickup")}
                    className="mt-1"
                  />

                  <span>
                    <span className="block font-medium">
                      Sin envío — recogida gratuita en almacén
                    </span>
                    <span className="mt-1 block text-sm text-neutral-600">
                      No se añadirán gastos de envío. Los vinos en primeur 2025 podrán recogerse cuando estén disponibles, previsiblemente en el primer semestre de 2027.
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-neutral-200 bg-white p-4 hover:border-[#8a6a2f]">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value="delivery"
                    checked={deliveryMethod === "delivery"}
                    onChange={() => setDeliveryMethod("delivery")}
                    className="mt-1"
                  />

                  <span>
                    <span className="block font-medium">Envío</span>
                    <span className="mt-1 block text-sm text-neutral-600">
                      El coste se calcula según el país de facturación y el peso de los vinos disponibles para envío inmediato. Incluye el seguro de transporte.
                    </span>
                  </span>
                </label>
              </div>

              {deliveryMethod === "delivery" && (
                <div className="mt-5 rounded-2xl bg-white p-4 text-sm leading-6 text-neutral-700">
                  {isCalculatingShipping && (
                    <p>Calculando los gastos de envío…</p>
                  )}

                  {!isCalculatingShipping && shippingError && (
                    <p className="text-red-700">{shippingError}</p>
                  )}

                  {!isCalculatingShipping &&
                    shippingCalculation?.available && (
                      <>
                        {isPrimeurOnly ? (
                          <>
                            <p>
                              <strong>
                                Envío cuando los vinos estén disponibles.
                              </strong>
                            </p>
                            <p className="text-neutral-600">
                              {shippingCalculation.message}
                            </p>
                          </>
                        ) : (
                          <>
                            <p>
                              País:{" "}
                              <strong>
                                {countryLabels[shippingCalculation.countryName ?? ''] ?? shippingCalculation.countryName}
                              </strong>
                            </p>
                            <p>
                              Peso del envío inmediato:{" "}
                              <strong>
                                {shippingCalculation.totalWeightKg} kg
                              </strong>
                            </p>
                            <p>
                              Envío sin IVA, con seguro de transporte incluido:{" "}
                              <strong>
                                {formatPrice(
                                  shippingCalculation.shippingPriceExclVat
                                )}
                              </strong>
                            </p>
                            {shippingCalculation.minWeightKg !== null &&
                              shippingCalculation.minWeightKg !== undefined &&
                              shippingCalculation.maxWeightKg !== null &&
                              shippingCalculation.maxWeightKg !== undefined && (
                                <p className="text-xs text-neutral-500">
                                  Tramo:{" "}
                                  {shippingCalculation.minWeightKg} kg a{" "}
                                  {shippingCalculation.maxWeightKg} kg.
                                </p>
                              )}

                            {hasMixedPrimeurCart && (
                              <p className="mt-3 rounded-xl bg-[#fffaf3] p-3 text-xs text-neutral-600">
                                {shippingCalculation.message}
                              </p>
                            )}
                          </>
                        )}
                      </>
                    )}

                  {!isCalculatingShipping &&
                    shippingCalculation?.requiresQuote && (
                      <p className="text-amber-800">
                        {shippingCalculation.message}
                      </p>
                    )}
                </div>
              )}
            </div>

            <div className="mt-8 rounded-3xl border border-[#e6dcc8] bg-[#fffaf3] p-6">
              <h2 className="text-2xl font-serif">IVA y facturación</h2>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span>Total de vinos sin IVA</span>
                  <strong>{formatPrice(total)}</strong>
                </div>

                <div className="flex justify-between">
                  <span>{deliveryLabel}</span>
                  <strong>
                    {deliveryMethod === "pickup"
                      ? "Gratis"
                      : isCalculatingShipping
                      ? "Calcul..."
                      : isPrimeurOnly
                      ? Number(shippingCalculation?.primeur2025ItemsCount || 0) > 0
                         ? "Facturación aplazada"
                         : "No se factura ahora"
                      : shippingCalculation?.available
                      ? formatPrice(deliveryFee)
                      : "Consúltanos"}
                  </strong>
                </div>

                <div className="flex justify-between">
                  <span>
                    IVA
                    {vatCalculation.vatRate > 0
                      ? ` (${vatCalculation.vatRate}%)`
                      : ""}
                  </span>
                  <strong>{formatPrice(vatCalculation.vatAmount)}</strong>
                </div>

                <div className="flex justify-between border-t border-[#e6dcc8] pt-3 text-base">
                  <span>Total a pagar ahora, IVA incluido</span>
                  <strong>{formatPrice(totalToPay)}</strong>
                </div>

                <div className="rounded-2xl bg-white p-4 text-xs leading-6 text-neutral-600">
                  {vatCalculation.vatNote}
                  <br />
                  {deliveryNote}
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-3xl border border-[#e6dcc8] bg-white p-6">
              <h2 className="text-2xl font-serif">Forma de pago</h2>

              <div className="mt-5 space-y-4">
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-neutral-200 p-4 hover:border-[#8a6a2f]">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="bank_transfer"
                    checked={paymentMethod === "bank_transfer"}
                    onChange={() => setPaymentMethod("bank_transfer")}
                    className="mt-1"
                  />

                  <span>
                    <span className="block font-medium">Transferencia bancaria</span>
                    <span className="mt-1 block text-sm text-neutral-600">
                      Confirmaremos tu pedido una vez recibido el pago.
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-neutral-200 p-4 hover:border-[#8a6a2f]">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="card"
                    checked={paymentMethod === "card"}
                    onChange={() => setPaymentMethod("card")}
                    className="mt-1"
                  />

                  <span>
                    <span className="block font-medium">
                      Tarjeta bancaria con Stripe
                    </span>
                    <span className="mt-1 block text-sm text-neutral-600">
                      Pago seguro con tarjeta a través de Stripe.
                    </span>
                  </span>
                </label>
              </div>
            </div>

            <div className="mt-8 space-y-4 text-sm">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(event) => setAcceptedTerms(event.target.checked)}
                />
                <span>Acepto las <a className="underline" href="/es/conditions-generales-de-vente" target="_blank" rel="noopener noreferrer">condiciones generales de venta</a>.</span>
              </label>

              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={isAdult}
                  onChange={(event) => setIsAdult(event.target.checked)}
                />
                <span>Confirmo que soy mayor de 18 años.</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={
                isSubmitting || cart.length === 0 || cannotSubmitDelivery
              }
              className="mt-8 w-full rounded-full bg-black px-6 py-4 text-sm uppercase tracking-[0.25em] text-white hover:bg-[#8a6a2f] disabled:cursor-not-allowed disabled:bg-neutral-400"
            >
              {isSubmitting
                ? "Procesando el pedido…"
                : paymentMethod === "card"
                ? "Pagar con tarjeta"
                : "Confirmar pedido"}
            </button>
          </form>

          <aside className="h-fit rounded-3xl border border-[#e6dcc8] bg-white p-6 shadow-sm md:p-8">
            <h2 className="mb-6 text-2xl font-serif">Resumen del pedido</h2>

            <div className="space-y-5">
              {cart.length === 0 && (
                <div className="rounded-2xl bg-[#f8f3ea] p-4 text-sm">
                  Tu cesta está vacía.
                </div>
              )}

              {cart.map((item, index) => {
                const price = parsePrice(item.price);
                const quantity = Number(item.quantity || 1);
                const lineTotal = price * quantity;

                return (
                  <div
                    key={`${item.id}-${index}`}
                    className="border-b border-neutral-200 pb-5"
                  >
                    <div className="flex gap-4">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name || "Vino"}
                          className="h-24 w-20 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="h-24 w-20 rounded-xl bg-[#f0e7d8]" />
                      )}

                      <div className="flex-1">
                        <h3 className="font-serif text-lg text-black">
                          {item.name}
                        </h3>

                        <div className="mt-1 text-xs text-neutral-600">
                          {item.vintage && <span>{item.vintage}</span>}
                          {item.bottle_size && (
                            <span> · {item.bottle_size}</span>
                          )}
                          {item.packaging && <span> · {item.packaging}</span>}
                          {isPrimeurItem(item) && (
                            <span> · En primeur</span>
                          )}
                        </div>

                        <div className="mt-3 flex items-center justify-between text-sm">
                          <span>
                            {quantity} × {formatPrice(item.price)} sin IVA
                          </span>

                          <strong>{formatPrice(lineTotal)} sin IVA</strong>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="mt-3 text-sm text-red-700 hover:text-red-900"
                        >
                          Eliminar este vino
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="border-t border-neutral-300 pt-5">
                <div className="flex justify-between text-sm">
                  <span>Número de artículos</span>
                  <span>{totalItems}</span>
                </div>

                <div className="mt-4 flex justify-between text-sm">
                  <span>Total de vinos sin IVA</span>
                  <strong>{formatPrice(total)}</strong>
                </div>

                <div className="mt-3 flex justify-between text-sm">
                  <span>{deliveryLabel}</span>
                  <strong>
                    {deliveryMethod === "pickup"
                      ? "Gratis"
                      : isCalculatingShipping
                      ? "Calcul..."
                      : isPrimeurOnly
                      ? Number(shippingCalculation?.primeur2025ItemsCount || 0) > 0
                         ? "Facturación aplazada"
                         : "No se factura ahora"
                      : shippingCalculation?.available
                      ? formatPrice(deliveryFee)
                      : "Consúltanos"}
                  </strong>
                </div>

                <div className="mt-3 flex justify-between text-sm">
                  <span>
                    IVA
                    {vatCalculation.vatRate > 0
                      ? ` (${vatCalculation.vatRate}%)`
                      : ""}
                  </span>
                  <strong>{formatPrice(vatCalculation.vatAmount)}</strong>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-neutral-300 pt-4 text-lg font-semibold">
                  <span>Total a pagar ahora, IVA incluido</span>
                  <span>{formatPrice(totalToPay)}</span>
                </div>

                <div className="mt-4 rounded-2xl bg-[#f8f3ea] p-4 text-xs leading-6 text-neutral-600">
                  {deliveryNote}
                </div>

                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="mt-5 w-full rounded-full border border-red-300 px-5 py-3 text-sm text-red-700 hover:bg-red-50"
                  >
                    Vaciar la cesta
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}