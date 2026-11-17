import * as Sentry from "@sentry/nextjs";

// No navegador o DSN precisa do prefixo NEXT_PUBLIC_. Sem ele, o Sentry fica desligado.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: 0.1,
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
