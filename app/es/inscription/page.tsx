"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

function InscriptionContent() {
  
  const searchParams = useSearchParams();

  const redirect = useMemo(() => {
    return ["/checkout","/es/checkout"].includes(searchParams.get("redirect") || "") ? "/es/checkout" : searchParams.get("redirect")==="/es/mon-compte#wishlist" ? "/es/mon-compte#wishlist" : "/es/mon-compte";
  }, [searchParams]);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");

  const [companyName, setCompanyName] = useState("");
  const [vatNumber, setVatNumber] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSignup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setErrorMessage("");

    if (password.length < 6) {
      setLoading(false);
      setErrorMessage("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          phone,
          company_name: companyName || null,
          vat_number: vatNumber || null,
        },
      },
    });

    if (error) {
      setLoading(false);
      setErrorMessage(`Error de registro: ${error.message}`);
      return;
    }

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (loginError) {
      setMessage(
        "Revisa tu correo electrónico y confirma tu cuenta si has recibido un enlace. Después, inicia sesión."
      );
      return;
    }

    window.location.replace(redirect);
    
  }

  return (
    <main className="min-h-screen bg-[#f8f3ea] px-4 py-16 text-[#1f1a17]">
      <div className="mx-auto max-w-xl">
        <a
          href="/es"
          className="text-sm uppercase tracking-[0.25em] text-[#8a6a2f] hover:text-black"
        >
          ← Volver al inicio
        </a>

        <div className="mt-8 rounded-3xl border border-[#e6dcc8] bg-white p-8 shadow-sm md:p-10">
          <p className="text-sm uppercase tracking-[0.28em] text-[#8a6a2f]">
            Área de cliente
          </p>

          <h1 className="mt-4 text-3xl font-serif text-black md:text-5xl">
            Crear una cuenta
          </h1>

          <p className="mt-4 text-sm leading-6 text-neutral-700">
            Crea tu cuenta en The Wine Watchers para finalizar tu pedido.
          </p>

          <form onSubmit={handleSignup} className="mt-8 grid gap-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Nombre *
                </label>

                <input
                  required
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-[#8a6a2f]"
                  placeholder="Nombre"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Apellidos *
                </label>

                <input
                  required
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-[#8a6a2f]"
                  placeholder="Apellidos"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Teléfono
              </label>

              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-[#8a6a2f]"
                placeholder="+34..."
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Empresa</label>

              <input
                value={companyName}
                onChange={(event) => setCompanyName(event.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-[#8a6a2f]"
                placeholder="Razón social"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                NIF-IVA intracomunitario
              </label>

              <input
                value={vatNumber}
                onChange={(event) => setVatNumber(event.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-[#8a6a2f]"
                placeholder="ESB12345678"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Correo electrónico *</label>

              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-[#8a6a2f]"
                placeholder="correo@ejemplo.com"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Contraseña *
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-[#8a6a2f]"
                placeholder="Mínimo 6 caracteres"
              />
            </div>

            {errorMessage && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            {message && (
              <div className="rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 rounded-full bg-black px-6 py-4 text-sm font-semibold uppercase tracking-[0.25em] text-white transition hover:bg-[#8a6a2f] disabled:cursor-not-allowed disabled:bg-neutral-400"
            >
              {loading ? "Creando cuenta…" : "Crear mi cuenta"}
            </button>
          </form>

          <div className="mt-8 border-t border-neutral-200 pt-6 text-sm text-neutral-700">
            ¿Ya tienes cuenta?{" "}
            <a
              href={`/es/connexion?redirect=${encodeURIComponent(redirect)}`}
              className="font-semibold text-[#8a6a2f] hover:text-black"
            >
              Iniciar sesión
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function InscriptionPage() {
  return (
    <Suspense fallback={null}>
      <InscriptionContent />
    </Suspense>
  );
}