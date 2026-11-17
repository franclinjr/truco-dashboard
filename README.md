# Dashboard Truco

Placar ao vivo Zap × Copas, ranking com zona de rebaixamento e histórico do campeonato de truco. Web mobile first, Next.js 16 + Supabase, deploy na Vercel.

## Rodar agora (modo demonstração)

Requer Node 20.9+ (recomendado 22).

```bash
npm install
npm run dev
```

Abra http://localhost:3000. Sem `.env.local` o app usa os dados de exemplo do protótipo: ranking, partidas e o placar da partida #18 (nada é salvo).

## Ligar o Supabase

1. Crie um projeto em https://supabase.com (região São Paulo).
2. Copie `.env.example` para `.env.local` e preencha URL, anon key e `DATABASE_URL` (Project Settings → API e → Database).
3. Aplique a migração: cole `supabase/migrations/20261116000000_init.sql` no SQL Editor do Supabase e rode. (Ou `npx supabase link` + `npx supabase db push`.)
4. Em Authentication → Providers, deixe Email ativo.
5. `npm run dev`, crie sua conta em `/criar-conta`.

Até a fase 2 (tela de criar campeonato), crie o primeiro campeonato pelo SQL Editor:

```sql
insert into championships (owner_id, name, slug)
select id, 'Truco da Firma 2026', 'truco-da-firma-2026' from profiles limit 1;

insert into players (championship_id, name)
select c.id, n from championships c, unnest(array['Ana','Bruno','Caio','Duda','Edu','Fê']) n
where c.slug = 'truco-da-firma-2026';
```

## Deploy na Vercel

1. Suba o repositório no GitHub e importe na Vercel.
2. Configure as variáveis do `.env.example` (inclua `CRON_SECRET`).
3. O `vercel.json` agenda `/api/cron/keepalive` às segundas e quintas para o Supabase Free não pausar.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm test` | Regras do placar e ranking (Vitest) |
| `npm run test:db` | Migração + regras num Postgres embutido (PGlite) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run db:studio` | Drizzle Studio para ver os dados |

## Estrutura

```
src/
  app/
    (auth)/entrar, criar-conta     login e cadastro do organizador
    campeonatos/                   meus campeonatos
    campeonato/[slug]/                      campeonato: ranking e partidas
    campeonato/[slug]/partidas/[id]/        placar ao vivo (manilha +1, editar placar)
    campeonato/[slug]/partidas/nova/        registrar partida (fase 4)
    publico/[token]/                    link público (fase 5)
    api/cron/keepalive/            mantém o Supabase acordado
  components/                      Suit, cabeçalho, esqueletos
  lib/domain/                      regras do placar e do ranking (+ testes)
  lib/db/                          schema Drizzle
  lib/supabase/                    cliente com sessão
  lib/data.ts                      leitura (Supabase ou demonstração)
  proxy.ts                         sessão e proteção de rotas
supabase/migrations/               SQL: tabelas, funções, view, RLS
scripts/test-db.mjs                teste das regras no Postgres
```

Plano: https://claude.ai/artifact/L3pKRfK34aLa444Ty8brHe · Protótipo: https://claude.ai/artifact/9vbKKDtzisY5CCgioojkL9
