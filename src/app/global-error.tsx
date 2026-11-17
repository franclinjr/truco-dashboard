"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

// Último recurso: erro que derrubou o layout inteiro. Reporta ao Sentry (se ligado) e oferece recarregar.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#FAFAF8", color: "#111", margin: 0 }}>
        <main style={{ maxWidth: 480, margin: "0 auto", padding: "64px 16px", display: "flex", flexDirection: "column", gap: 16 }}>
          <h1 style={{ fontSize: 28, fontWeight: 400, margin: 0 }}>Algo deu errado</h1>
          <p style={{ color: "#6B6B66", margin: 0 }}>O placar não foi perdido: tudo que você marcou já está salvo. Recarregue para continuar.</p>
          <button
            onClick={reset}
            style={{ minHeight: 52, borderRadius: 10, border: 0, background: "#F3C969", color: "#3a2a00", fontSize: 15, cursor: "pointer" }}
          >
            Tentar de novo
          </button>
        </main>
      </body>
    </html>
  );
}
