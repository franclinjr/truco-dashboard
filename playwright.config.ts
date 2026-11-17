import { defineConfig } from "@playwright/test";

const PORT = 3100;

// Os fluxos rodam em modo demonstração (sem Supabase): variáveis vazias vencem o .env e
// os dados vêm de src/lib/demo.ts. Assim o teste não toca no banco de ninguém.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Celular primeiro: 390 px de largura. Usa o Chrome instalado para não baixar navegador.
    viewport: { width: 390, height: 844 },
    channel: process.env.CI ? undefined : "chrome",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/entrar`,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      DATABASE_URL: "",
    },
  },
});
