"use client";
import { showEs } from "@/lib/seoTww";

import {usePathname} from "next/navigation";
import LanguesTWW from "./LanguesTWW";
import Link from "next/link";

export default function Footer(){
 const path = usePathname() || "/"
 if(showEs && (path==="/es"||path.startsWith("/es/")))return <><Pie/><LanguesTWW/></>
 return <><FooterFR/><LanguesTWW/></>
}
function FooterFR() {
  return (
    <footer className="bg-[#170606] text-white">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="grid gap-8 lg:grid-cols-4">
          {/* BRAND */}
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-[#d8b56d]">
              The Wine Watchers
            </p>

            <h2 className="mt-3 font-serif text-2xl text-white">
              Grands vins, allocations et bouteilles de collection.
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-6 text-white/65">
              Sélection de grands crus, domaines prestigieux, primeurs et vins
              recherchés pour amateurs, collectionneurs et professionnels.
            </p>

            <Link
              href="/contact"
              className="mt-5 inline-block rounded-full bg-[#8a1f1f] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#641313]"
            >
              Formulaire de contact
            </Link>
          </div>

          {/* NAVIGATION */}
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#d8b56d]">
              Navigation
            </p>

            <nav className="mt-4 grid gap-2 text-sm text-white/70">
              <Link href="/" className="transition hover:text-[#d8b56d]">
                Accueil
              </Link>

              <Link href="/boutique" className="transition hover:text-[#d8b56d]">
                Boutique
              </Link>

              <Link href="/offres" className="transition hover:text-[#d8b56d]">
                Offres du moment
              </Link>

              <Link
                href="/boutique/primeurs-2025"
                className="transition hover:text-[#d8b56d]"
              >
                Primeurs 2025
              </Link>

              <Link href="/blog" className="transition hover:text-[#d8b56d]">
                Blog &amp; actualités
              </Link>

              <Link href="/a-propos" className="transition hover:text-[#d8b56d]">
                À propos
              </Link>

              <Link href="/contact" className="transition hover:text-[#d8b56d]">
                Contact
              </Link>
            </nav>
          </div>

          {/* INFORMATIONS LÉGALES */}
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#d8b56d]">
              Informations légales
            </p>

            <nav className="mt-4 grid gap-2 text-sm text-white/70">
              <Link
                href="/mentions-legales"
                className="transition hover:text-[#d8b56d]"
              >
                Mentions légales
              </Link>

              <Link
                href="/conditions-generales-de-vente"
                className="transition hover:text-[#d8b56d]"
              >
                Conditions générales de vente
              </Link>

              <Link
                href="/politique-de-confidentialite"
                className="transition hover:text-[#d8b56d]"
              >
                Politique de confidentialité
              </Link>

              <Link
                href="/politique-cookies"
                className="transition hover:text-[#d8b56d]"
              >
                Politique de cookies
              </Link>

              <Link
                href="/livraison"
                className="transition hover:text-[#d8b56d]"
              >
                Livraison & retours
              </Link>
            </nav>
          </div>

          {/* INFORMATIONS SOCIÉTÉ */}
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#d8b56d]">
              Informations société
            </p>

            <div className="mt-4 grid gap-2 text-sm leading-6 text-white/70">
              <p>
                <span className="text-white/70">Société : </span>
                <span className="text-white">The Wine Watchers SL</span>
              </p>

              <p>
                <span className="text-white/70">Adresse : </span>
                Riera Ginjolers,99 17480 Roses
              </p>

              <p>
                <span className="text-white/70">Email : </span>
                <a
                  href="mailto:contact@thewinewatchers.com"
                  className="transition hover:text-[#d8b56d]"
                >
                  contact@thewinewatchers.com
                </a>
              </p>

              <p>
                <span className="text-white/70">Téléphone : </span>
                <a
                  href="tel:+34972150878"
                  className="transition hover:text-[#d8b56d]"
                >
                  +34 972 15 08 78
                </a>
              </p>

              <p>
                <span className="text-white/70">Pays : </span>
                Espagne
              </p>
            </div>
          </div>
        </div>

        {/* MODES DE PAIEMENT */}
        <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs uppercase tracking-[0.25em] text-[#d8b56d]">
            Modes de paiement acceptés
          </p>

          <div className="mt-4 grid gap-4 text-sm text-white/70 md:grid-cols-2">
            <div>
              <p className="font-semibold text-white">
                Virement bancaire par CaixaBank
              </p>
              <p className="mt-1 leading-6">
                Paiement par virement bancaire sécurisé après validation de la
                commande.
              </p>
            </div>

            <div>
              <p className="font-semibold text-white">
                Paiements sécurisés SSL via Stripe
              </p>
              <p className="mt-1 leading-6">
                Cartes bancaires acceptées via Stripe, prestataire de paiement
                sécurisé.
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-md border border-white/20 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#170606]">
                  Visa
                </span>
                <span className="rounded-md border border-white/20 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#170606]">
                  Mastercard
                </span>
                <span className="rounded-md border border-white/20 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#170606]">
                  Amex
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-5">
          <div className="flex flex-col gap-3 text-sm text-white/70 md:flex-row md:items-center md:justify-between">
            <p>© 2026 The Wine Watchers SL. Tous droits réservés.</p>

            <Link href="/contact" className="transition hover:text-[#d8b56d]">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
function Pie(){
  return (
    <footer lang="es" className="bg-[#170606] text-white">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="grid gap-8 lg:grid-cols-4">
          {/* BRAND */}
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-[#d8b56d]">
              The Wine Watchers
            </p>

            <h2 className="mt-3 font-serif text-2xl text-white">
              Grandes vinos, cupos y botellas de colección.
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-6 text-white/65">
              Selección de grandes crus, bodegas de prestigio, vinos en primeur
              y referencias exclusivas para aficionados, coleccionistas y profesionales.
            </p>

            <Link
              href="/es/contact"
              className="mt-5 inline-block rounded-full bg-[#8a1f1f] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#641313]"
            >
              Formulario de contacto
            </Link>
          </div>

          {/* NAVIGATION */}
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#d8b56d]">
              Navegación
            </p>

            <nav className="mt-4 grid gap-2 text-sm text-white/70">
              <Link href="/es" className="transition hover:text-[#d8b56d]">Inicio</Link><Link href="/es/panier" className="transition hover:text-[#d8b56d]">
                Cesta
              </Link>

              <Link href="/es/boutique" className="transition hover:text-[#d8b56d]">
                Tienda
              </Link>

              <Link href="/es/boutique?seccion=ofertas" className="transition hover:text-[#d8b56d]">
                Ofertas
              </Link>

              <Link
                href="/es/boutique?seccion=primeurs"
                className="transition hover:text-[#d8b56d]"
              >
                En primeur 2025
              </Link>

              <Link href="/es/blog" className="transition hover:text-[#d8b56d]">
                Blog y noticias
              </Link>

              <Link href="/es/a-propos" className="transition hover:text-[#d8b56d]">
                Quiénes somos
              </Link>

              <Link href="/es/contact" className="transition hover:text-[#d8b56d]">
                Contacto
              </Link>
            </nav>
          </div>

          {/* INFORMATIONS LÉGALES */}
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#d8b56d]">
              Información legal
            </p>

            <nav className="mt-4 grid gap-2 text-sm text-white/70">
              <Link
                href="/es/mentions-legales"
                className="transition hover:text-[#d8b56d]"
              >
                Aviso legal
              </Link>

              <Link
                href="/es/conditions-generales-de-vente"
                className="transition hover:text-[#d8b56d]"
              >
                Condiciones generales de venta
              </Link>

              <Link
                href="/es/politique-de-confidentialite"
                className="transition hover:text-[#d8b56d]"
              >
                Política de privacidad
              </Link>

              <Link
                href="/es/politique-cookies"
                className="transition hover:text-[#d8b56d]"
              >
                Política de cookies
              </Link>

              <Link
                href="/es/livraison"
                className="transition hover:text-[#d8b56d]"
              >
                Envíos y devoluciones
              </Link>
            </nav>
          </div>

          {/* INFORMATIONS SOCIÉTÉ */}
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#d8b56d]">
              Datos de la empresa
            </p>

            <div className="mt-4 grid gap-2 text-sm leading-6 text-white/70">
              <p>
                <span className="text-white/70">Empresa: </span>
                <span className="text-white">The Wine Watchers SL</span>
              </p>

              <p>
                <span className="text-white/70">Dirección: </span>
                Riera Ginjolers,99 17480 Roses
              </p>

              <p>
                <span className="text-white/70">Correo: </span>
                <a
                  href="mailto:contact@thewinewatchers.com"
                  className="transition hover:text-[#d8b56d]"
                >
                  contact@thewinewatchers.com
                </a>
              </p>

              <p>
                <span className="text-white/70">Teléfono: </span>
                <a
                  href="tel:+34972150878"
                  className="transition hover:text-[#d8b56d]"
                >
                  +34 972 15 08 78
                </a>
              </p>

              <p>
                <span className="text-white/70">País: </span>
                España
              </p>
            </div>
          </div>
        </div>

        {/* MODES DE PAIEMENT */}
        <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-xs uppercase tracking-[0.25em] text-[#d8b56d]">
            Métodos de pago aceptados
          </p>

          <div className="mt-4 grid gap-4 text-sm text-white/70 md:grid-cols-2">
            <div>
              <p className="font-semibold text-white">
                Transferencia bancaria a través de CaixaBank
              </p>
              <p className="mt-1 leading-6">
                Pago seguro mediante transferencia bancaria tras la confirmación
                del pedido.
              </p>
            </div>

            <div>
              <p className="font-semibold text-white">
                Pagos seguros con Stripe (SSL)
              </p>
              <p className="mt-1 leading-6">
                Aceptamos tarjetas bancarias a través de Stripe,
                proveedor de pagos seguros.
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-md border border-white/20 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#170606]">
                  Visa
                </span>
                <span className="rounded-md border border-white/20 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#170606]">
                  Mastercard
                </span>
                <span className="rounded-md border border-white/20 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#170606]">
                  Amex
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-5">
          <div className="flex flex-col gap-3 text-sm text-white/70 md:flex-row md:items-center md:justify-between">
            <p>© 2026 The Wine Watchers SL. Todos los derechos reservados.</p>

            <Link href="/es/contact" className="transition hover:text-[#d8b56d]">
              Contacto
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}