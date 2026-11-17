import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// As migrações oficiais ficam em supabase/migrations (SQL escrito à mão: funções, RLS, view).
// Use `npm run db:studio` para navegar nos dados e `npx drizzle-kit pull` para conferir
// se o schema.ts continua igual ao banco depois de uma migração.
export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
  schemaFilter: ["public"],
});
