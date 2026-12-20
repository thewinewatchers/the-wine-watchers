export const metadata = {
  title: "Pago cancelado – The Wine Watchers",
  robots: {
    index: false,
    follow: false,
  },
};

export default function PaiementAnnulePage() {
  return (
    <main className="min-h-screen bg-[#f8f3ea] px-4 py-16 text-[#1f1a17]">
      <div className="mx-auto max-w-3xl rounded-3xl border border-[#e6dcc8] bg-white p-8 shadow-sm">
        <p className="text-sm uppercase tracking-[0.25em] text-[#8a6a2f]">
          Pago seguro
        </p>

        <h1 className="mt-4 text-3xl font-serif text-black md:text-5xl">
          Pago cancelado
        </h1>

        <p className="mt-6 text-neutral-700">
          No se ha completado el pago.
        </p>

        <p className="mt-4 text-neutral-700">
          Consulta el estado de tu pedido en Mi cuenta antes de volver a intentarlo.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a
            href="/es/mon-compte"
            className="rounded-full bg-black px-6 py-3 text-center text-sm uppercase tracking-[0.2em] text-white hover:bg-[#8a6a2f]"
          >
            Ver mis pedidos
          </a>

          <a
            href="/es/panier"
            className="rounded-full border border-black px-6 py-3 text-center text-sm uppercase tracking-[0.2em] text-black hover:bg-black hover:text-white"
          >
            Volver a la cesta
          </a>
        </div>
      </div>
    </main>
  );
}