import * as Sentry from "@sentry/nextjs";

// Sentry só liga com SENTRY_DSN definido (Vercel → Environment Variables). Sem DSN, não faz nada.
export async function register() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: 0.1,
  });
}

export const onRequestError = Sentry.captureRequestError;
