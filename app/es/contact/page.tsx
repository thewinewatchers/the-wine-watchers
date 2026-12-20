"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";

const CONTACT_EMAIL = "contact@thewinewatchers.com";
const CONTACT_PHONE = "+34 972 15 08 78";
const CONTACT_ADDRESS = "Riera Ginjolers, 99, 17480 Roses";

const inputClass =
  "w-full min-w-0 rounded border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#8a1f1f] focus:outline-none focus:ring-2 focus:ring-[#8a1f1f]/10";

export default function ContactPage() {
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [vinRecherche, setVinRecherche] = useState("");
  const [quantite, setQuantite] = useState("");
  const [message, setMessage] = useState("");

  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function envoyerDemande(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (sending) return;

    setSending(true);
    setFeedback("");
    setErrorMessage("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nom,
          email,
          telephone,
          vinRecherche,
          quantite,
          message,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(
          result?.error ||
            "Se ha producido un error al enviar tu solicitud."
        );
        return;
      }

      setFeedback(
        "Hemos recibido tu solicitud. Nos pondremos en contacto contigo en breve."
      );

      setNom("");
      setEmail("");
      setTelephone("");
      setVinRecherche("");
      setQuantite("");
      setMessage("");
    } catch {
      setErrorMessage(
        "No se ha podido enviar la solicitud. Inténtalo de nuevo."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="min-h-screen bg-white text-stone-800">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
        <nav
          aria-label="Ruta de navegación"
          className="flex flex-wrap items-center gap-2 text-sm text-stone-500"
        >
          <Link href="/es" className="hover:text-[#8a1f1f]">
            Inicio
          </Link>

          <span aria-hidden="true">/</span>
          <span aria-current="page">Contacto</span>
        </nav>

        <header className="mt-6 border-b border-stone-200 pb-6">
          <h1 className="font-serif text-3xl md:text-4xl">
            Contacto y búsqueda personalizada
          </h1>

          <p className="mt-3 max-w-3xl text-sm leading-7 text-stone-600">
            ¿Buscas un château, una bodega, una añada o un cupo específico? Rellena el formulario y envíanos tu solicitud.


          </p>
        </header>

        <div className="grid items-start gap-8 py-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
          <section aria-labelledby="contact-details-title">
            <h2
              id="contact-details-title"
              className="font-serif text-2xl"
            >
              ¿Buscas algo en particular?
            </h2>

            <p className="mt-3 text-sm leading-7 text-stone-600">
              Indícanos el vino que buscas, la añada, el formato, la cantidad y cualquier otro dato útil. Te informaremos de las opciones disponibles.


            </p>

            <dl className="mt-5 space-y-5 border-t border-stone-200 pt-5">
              <div>
                <dt className="text-xs font-medium text-stone-500">
                  Correo electrónico
                </dt>

                <dd className="mt-1 text-sm">
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="break-words text-[#8a1f1f] underline-offset-4 hover:underline"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-stone-500">
                  Teléfono
                </dt>

                <dd className="mt-1 text-sm">
                  <a
                    href="tel:+34972150878"
                    className="text-[#8a1f1f] underline-offset-4 hover:underline"
                  >
                    {CONTACT_PHONE}
                  </a>
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-stone-500">
                  Dirección
                </dt>

                <dd className="mt-1 text-sm leading-6 text-stone-600">
                  {CONTACT_ADDRESS}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-stone-500">
                  Especialidades
                </dt>

                <dd className="mt-1 text-sm leading-6 text-stone-600">
                  Burdeos, Borgoña, valle del Ródano, Italia, España, Estados Unidos y vinos en primeur.

                </dd>
              </div>
            </dl>

            <Link
              href="/es/boutique"
              className="mt-6 inline-block text-sm font-medium text-[#8a1f1f] hover:underline"
            >
              Descubrir nuestros vinos →
            </Link>
          </section>

          <section
            aria-labelledby="contact-form-title"
            className="min-w-0 rounded-lg border border-stone-200 p-5 md:p-6"
          >
            <h2
              id="contact-form-title"
              className="font-serif text-2xl"
            >
              Tu solicitud
            </h2>

            <p className="mt-2 text-xs text-stone-500">
              Los campos marcados con un asterisco son obligatorios.
            </p>

            <form
              onSubmit={envoyerDemande}
              aria-labelledby="contact-form-title"
              aria-busy={sending}
              className="mt-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid min-w-0 gap-2">
                  <span className="text-sm font-medium">Nombre *</span>
                  <input
                    name="nom"
                    value={nom}
                    onChange={(event) => setNom(event.target.value)}
                    type="text"
                    autoComplete="name"
                    required
                    className={inputClass}
                    placeholder="Tu nombre"
                  />
                </label>

                <label className="grid min-w-0 gap-2">
                  <span className="text-sm font-medium">Correo electrónico *</span>
                  <input
                    name="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    type="email"
                    autoComplete="email"
                    required
                    className={inputClass}
                    placeholder="nombre@ejemplo.com"
                  />
                </label>

                <label className="grid min-w-0 gap-2 sm:col-span-2">
                  <span className="text-sm font-medium">Teléfono</span>
                  <input
                    name="telephone"
                    value={telephone}
                    onChange={(event) => setTelephone(event.target.value)}
                    type="tel"
                    autoComplete="tel"
                    className={inputClass}
                    placeholder="Tu número de teléfono"
                  />
                </label>

                <label className="grid min-w-0 gap-2">
                  <span className="text-sm font-medium">Vino que buscas</span>
                  <input
                    name="vinRecherche"
                    value={vinRecherche}
                    onChange={(event) =>
                      setVinRecherche(event.target.value)
                    }
                    type="text"
                    className={inputClass}
                    placeholder="Ejemplo de vino, Château Lafite Rothschild 2018"
                  />
                </label>

                <label className="grid min-w-0 gap-2">
                  <span className="text-sm font-medium">
                    Cantidad deseada
                  </span>
                  <input
                    name="quantite"
                    value={quantite}
                    onChange={(event) => setQuantite(event.target.value)}
                    type="text"
                    className={inputClass}
                    placeholder="Una botella, caja de 6…"
                  />
                </label>

                <label className="grid min-w-0 gap-2 sm:col-span-2">
                  <span className="text-sm font-medium">Mensaje *</span>
                  <textarea
                    name="message"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    rows={5}
                    required
                    className={`${inputClass} resize-y`}
                    placeholder="Indica la añada, el formato, la cantidad, el plazo deseado o cualquier otro dato útil."
                  />
                </label>
              </div>

              {feedback && (
                <div
                  role="status"
                  className="mt-4 rounded border border-green-200 bg-green-50 p-3 text-sm leading-6 text-green-800"
                >
                  {feedback}
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-800"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={sending}
                className="mt-5 rounded bg-[#8a1f1f] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#641313] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sending ? "Enviando…" : "Enviar solicitud"}
              </button>

              <p className="mt-3 text-xs leading-6 text-stone-500">
                Tu solicitud se enviará directamente a The Wine Watchers.
              </p>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}