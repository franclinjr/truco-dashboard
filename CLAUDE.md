# Dashboard Truco

Web app mobile first para o campeonato anual de truco da firma: placar ao vivo Zap × Copas, ranking com zona de rebaixamento (quem paga o almoço) e histórico por jogador. Sem app instalável: é um site aberto no navegador do celular.

- Protótipo (fonte da verdade visual): https://claude.ai/artifact/9vbKKDtzisY5CCgioojkL9
- Plano de desenvolvimento: https://claude.ai/artifact/L3pKRfK34aLa444Ty8brHe

## Stack

- Next.js 16 (App Router) + React + TypeScript strict, deploy na Vercel
- Backend em Node dentro do Next.js: Server Actions (escrita) e Route Handlers (link público, cron). Sem servidor separado.
- Supabase: Postgres + Auth (só o organizador tem conta). Sem Realtime: o link público mostra o estado de quando a página é aberta
- Drizzle ORM (schema tipado em `src/lib/db/schema.ts`) + migrações SQL em `supabase/migrations`
- Zod + React Hook Form; Tailwind CSS v4; shadcn/ui sobre Radix (Dialog, Tabs, Sheet)
- Vitest (regras) + Playwright (fluxos); ESLint + Prettier; Sentry + Vercel Analytics

## Rotas

| Rota | Tela |
| --- | --- |
| `/entrar`, `/criar-conta` | Login e cadastro do organizador |
| `/campeonatos` | Meus campeonatos (início após login) |
| `/campeonatos/novo` | Criar campeonato e adicionar jogadores pelo nome |
| `/campeonato/[slug]` | Campeonato: ranking e partidas |
| `/campeonato/[slug]/partidas/nova` | Registrar partida: ao vivo ou já jogada |
| `/campeonato/[slug]/partidas/[id]` | Placar ao vivo Zap × Copas |
| `/publico/[token]` | Link público só leitura |
| `/api/cron/keepalive` | Consulta semanal para o Supabase Free não pausar |

## Modelo de dados

`profiles`, `championships` (team_size, target_points=12, points_per_win=1, relegation_count=3, play_days, share_token, status ativo|encerrado|excluido, cover_color), `championship_admins`, `players` (sem conta, `active`), `matches` (mode ao_vivo|ja_jogada, status em_andamento|encerrada|cancelada, score_us, score_them, winner us|them), `match_players` (side us|them), `score_events` (auditoria de cada +1 e edição), view `standings`. RLS em tudo; link público lê por função `security definer` com o `share_token`.

## Regras de negócio (garantidas no banco)

1. `add_point(match_id, side, tap_id)`: trava a linha, soma 1, grava evento, encerra em 12. Idempotente por `tap_id`. (O app grava só ao fechar, via `set_score`; ver Estado atual.)
2. Partida encerrada não aceita pontos.
3. `set_score(match_id, us, them)`: 0 até `least(30, alvo+12)` por lado (a mão passa do alvo: 11 + truco de 3 = 14, e todos os pontos contam); recusa os dois lados com 12 ou mais; com 12 ou mais encerra; sem ninguém lá reabre e sai do ranking (migração `20261124000000_score_over_target.sql`).
4. Partida já jogada entra encerrada e exige exatamente um lado com 12 ou mais (ex.: 14 × 9).
5. Zap e Copas (`us` e `them` no banco) com `team_size` jogadores cada, sem repetir, todos ativos.
5a. Teto de jogadores: no máximo `2 × team_size` ativos (trigger `enforce_player_cap`, migração `20261117000300_player_cap.sql`), igual ao mínimo para formar os dois times. Para trocar alguém, desativa-se um jogador e adiciona-se outro.
6. Ranking: vitórias × points_per_win; depois aproveitamento. Não há outro critério de desempate: quem empata nos dois divide a posição (o nome só define a ordem de exibição). A view `standings` do banco ainda usa `row_number` com nome; o app calcula o ranking em `computeStandings`.
7. Zona de rebaixamento: os `relegation_count` últimos; empate na fronteira entra na zona, mas o líder nunca é rebaixado e, sem nenhuma partida encerrada, ninguém é.
8. Só admins escrevem; link público é só leitura.

## Design (seguir o protótipo à risca)

- Fundo #FAFAF8, superfície #FFFFFF, bordas #E7E7E3, texto #111111, texto secundário #6B6B66
- Verde mesa #1F5C46 (primário, textura de costas de carta), dourado #F3C969 (líder, CTA), vermelho copas #C8372D (time Copas, rebaixamento)
- Fonte Open Sans (variável, pesos 300–800; texto corrido em 400, rótulos em 500, destaques em 600; nada abaixo de 400), servida pelo próprio app via `@fontsource-variable/open-sans`
- Voz do app: a conta é de um **organizador**, não de um jogador. Os times se chamam Zap e Copas em toda a interface ("Nós" e "Eles" não aparecem).
- Placar: Zap = ♣ (4, zap) preto; Copas = ♥ (7, copas) vermelho; a manilha é o botão de + (mostra +3/+6/+9/+12 quando há truco); botão Truco sobe a mão 1→3→6→9→12, Correr volta ao valor anterior, "− 1" por time corrige o placar (não há mais sheet de edição); vibração e som a cada toque
- Capa do campeonato: a cor vem do slug (`coverFor` em `src/lib/cover.ts`) e vale igual na lista e na página do campeonato.
- Mobile first a partir de 390 px; abas sempre visíveis, sem menu hambúrguer
- Animações discretas e `prefers-reduced-motion` respeitado

## Fases

1. Fundação (1–2 dias) · 2. Conta e campeonatos (2–3) · 3. Ranking e partidas (3) · 4. Registrar partida e placar ao vivo (4) · 5. Link público (2) · 6. Testes e lançamento (2–3)

## Estado atual

Fase 1 concluída: projeto, tema, schema, migração SQL com `add_point` / `set_score` / `register_match` / view `standings` / RLS, regras em `src/lib/domain` com testes, telas de entrar, criar conta, meus campeonatos, campeonato (ranking e partidas) e placar ao vivo. Sem `.env.local` o app roda em modo demonstração com os dados de `src/lib/demo.ts`.

Fase 2 implementada no código: login e cadastro com Supabase Auth, `/campeonatos/novo` (campeonato + jogadores), configurações do campeonato (regras e jogadores). Falta validar no Supabase real: aplicar `20261117000000_championship_owner_select.sql` (política de leitura do dono) e criar um campeonato de ponta a ponta.

Fase 3 concluída: ranking e lista de partidas leem do Supabase (`getChampionship` em `src/lib/data.ts`), ranking calculado por `computeStandings`, datas no fuso de Brasília, filtro por jogador. Ainda não há como criar partidas pela tela, então o ranking real só enche na fase 4.

Fase 4 implementada: `/campeonato/[slug]/partidas/nova` registra partida ao vivo ou já jogada (Server Action `registerMatch` → `register_match`; regras de times e placar em `src/lib/domain/match.ts` com testes) e o placar ao vivo usa `add_point` / `set_score`. Falta testar à mão no Supabase real (registrar ao vivo, marcar até 12, editar placar, registrar já jogada) e conferir o ranking.

Fase 5 implementada: `/publico/[token]` (só leitura, `noindex`, renderizado no servidor, sem tempo real) lê por `public_championship(token)` com cliente anônimo (`src/lib/supabase/anon.ts`). Quem abre o link vê o estado do momento; para atualizar, recarrega a página. Configurações tem "Link público" (copiar e gerar novo link, que revoga o anterior). A migração `20261117000200_remove_realtime.sql` remove o gatilho de broadcast e tira `matches` do Realtime. O placar ao vivo conta os pontos só na tela e grava **uma vez**, quando alguém chega a 12 (`set_score`); até lá o placar fica num rascunho no `localStorage` do aparelho e sobrevive a recarregar. Editar uma partida já encerrada grava na hora. `add_point` continua no banco (com testes), mas o app não o usa por toque.

Fase 6 implementada no código: Vercel Analytics (`<Analytics />` no layout), Sentry ligado só com `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` (`src/instrumentation*.ts`, `global-error.tsx`), Playwright em `e2e/` (modo demonstração, porta 3100, build em `.next-e2e`), GitHub Actions em `.github/workflows` (CI e backup semanal com pg_dump). Passos que dependem de contas (GitHub, Vercel, DNS, Sentry, secret do backup) estão em `LANCAMENTO.md`.

Próximo: seguir o checklist de `LANCAMENTO.md` e fazer o teste final no celular.

## Comandos

- `npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck`
- `npm test` — regras em TS (Vitest)
- `npm run test:e2e` — fluxos no navegador (Playwright, modo demonstração, usa o Chrome instalado)
- `npm run test:db` — roda a migração num Postgres embutido (PGlite) e confere as regras no banco

## Convenções

- Next.js 16 com `cacheComponents`: páginas que leem `params`, `searchParams` ou cookies ficam atrás de `loading.tsx` (Suspense). Leia `node_modules/next/dist/docs/` antes de usar APIs novas (ver AGENTS.md).
- Middleware agora é `src/proxy.ts`.
- Escritas sempre por Server Action + função do banco com a sessão do usuário (RLS). Drizzle (`src/lib/db`) só para leitura administrativa e cron.
- Mudou regra do placar? Atualize `supabase/migrations/*.sql` **e** `src/lib/domain/score.ts`, e rode `npm test && npm run test:db`.
