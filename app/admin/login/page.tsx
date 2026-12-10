"use client";

import { useState, type FormEvent } from "react";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({ username, password }),
      });

      if (response.status === 429) {
        setError(
          "Trop de tentatives. Veuillez patienter avant de réessayer."
        );
        return;
      }

      if (!response.ok) {
        setError(
          "Identifiants incorrects ou connexion indisponible."
        );
        return;
      }

      const next = new URLSearchParams(
        window.location.search
      ).get("next");

      let destination = "/admin";

      if (next && next.startsWith("/admin/")) {
        try {
          const target = new URL(
            next,
            window.location.origin
          );

          if (
            target.origin === window.location.origin &&
            target.pathname.startsWith("/admin/") &&
            target.pathname !== "/admin/login"
          ) {
            destination = target.pathname + target.search;
          }
        } catch {
          destination = "/admin";
        }
      }

      window.location.replace(destination);
    } catch {
      setError(
        "Connexion impossible. Veuillez réessayer."
      );
    } finally {
      setPassword("");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#f7f4ed] px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-[#d8c8a8] bg-white p-8 shadow-lg sm:p-10">

        <div className="mb-8 text-center">
          <p className="text-sm uppercase tracking-[0.25em] text-[#9b7b42]">
            The Wine Watchers
          </p>

          <h1 className="mt-4 text-3xl font-semibold text-[#30271e]">
            Administration
          </h1>

          <p className="mt-3 text-sm text-gray-600">
            Accès sécurisé au Centre de pilotage
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label
              htmlFor="username"
              className="mb-2 block text-sm font-medium text-[#30271e]"
            >
              Identifiant administrateur
            </label>

            <input
              id="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={256}
              required
              disabled={loading}
              className="w-full rounded-lg border border-[#d8c8a8] bg-white px-4 py-3 text-gray-900 outline-none focus:border-[#9b7b42] focus:ring-1 focus:ring-[#9b7b42]"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-[#30271e]"
            >
              Mot de passe
            </label>

            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              maxLength={1024}
              required
              disabled={loading}
              className="w-full rounded-lg border border-[#d8c8a8] bg-white px-4 py-3 text-gray-900 outline-none focus:border-[#9b7b42] focus:ring-1 focus:ring-[#9b7b42]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#8b6b35] px-4 py-3 font-semibold text-white transition hover:bg-[#735728] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Connexion en cours..." : "Se connecter"}
          </button>

        </form>

        <div className="mt-8 border-t border-[#e8dfce] pt-5 text-center">
          <p className="text-xs text-gray-500">
            Espace réservé aux administrateurs autorisés.
          </p>
        </div>

      </div>
    </main>
  );
}