import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { Toaster } from "sonner";
import "./globals.css";

// Open Sans servida pelo próprio app (sem depender do Google Fonts no build). Variável: pesos de 300 a 800.
const openSans = localFont({
  src: [
    { path: "../../node_modules/@fontsource-variable/open-sans/files/open-sans-latin-wght-normal.woff2", weight: "300 800" },
    { path: "../../node_modules/@fontsource-variable/open-sans/files/open-sans-latin-ext-wght-normal.woff2", weight: "300 800" },
  ],
  variable: "--font-open-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Dashboard Truco", template: "%s · Dashboard Truco" },
  description: "Organize o campeonato de truco: placar, ranking e histórico.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // libera env(safe-area-inset-*) para o notch e a barra inferior do iPhone
  themeColor: "#1f5c46",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={openSans.variable}>
      <body className="min-h-dvh">
        <a
          href="#conteudo"
          className="sr-only z-50 rounded-lg bg-surface px-4 py-3 text-sm font-medium text-ink shadow-lg focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          Pular para o conteúdo
        </a>
        {children}
        <Toaster
          position="bottom-right"
          richColors
          visibleToasts={3}
          duration={3500}
          offset={16}
          // no celular o toast ocupa a largura toda e sobe acima do menu inferior do campeonato
          mobileOffset={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 84px)", left: 12, right: 12 }}
        />
        <Analytics />
      </body>
    </html>
  );
}
