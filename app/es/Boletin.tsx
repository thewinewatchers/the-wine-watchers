"use client";

import { useState } from "react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes("@")) {
      setMessage("Introduce un correo electrónico válido.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: cleanEmail,
          source: "home",
        }),
      });

      await response.json();

      if (!response.ok) {
        setMessage("No hemos podido completar la suscripción. Inténtalo de nuevo.");
      } else {
        setEmail("");
        setMessage("Gracias por suscribirte. Tu inscripción se ha registrado correctamente.");
      }
    } catch {
      setMessage("No hemos podido completar la suscripción. Inténtalo de nuevo.");
    }

    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} style={{ marginTop: 28 }}>
      <div
        style={{
          display: "flex",
          gap: 12,
          justifyContent: "center",
          flexWrap: "wrap",
        }}
      >
        <input
          type="email"
          aria-label="Correo electrónico" required placeholder="Tu correo electrónico"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{
            minWidth: 280,
            padding: "16px 18px",
            borderRadius: 999,
            border: "1px solid rgba(214,179,106,0.7)",
            fontSize: 16,
          }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "16px 28px",
            borderRadius: 999,
            border: "none",
            background: "#d6b36a",
            color: "#1f1a17",
            fontWeight: "bold",
            fontSize: 16,
            cursor: "pointer",
          }}
        >
          {loading ? "Enviando…" : "Suscribirme"}
        </button>
      </div>

      {message && (
        <p style={{ marginTop: 16, color: "#fffaf3", fontSize: 15 }}>
          {message}
        </p>
      )}
    </form>
  );
}