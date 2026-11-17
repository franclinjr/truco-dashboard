# Lançamento — truco.francs.com.br

Passos que dependem de contas suas (o código já está pronto). Marque conforme for fazendo.

## 1. Repositório
- [ ] `git init`, primeiro commit e push para um repositório **privado** no GitHub (o backup guarda dados do campeonato).
- [ ] Conferir que o Actions rodou o workflow **CI** (lint, tipos, testes, banco e fluxos).

## 2. Supabase (produção)
- [ ] Aplicar as migrações de `supabase/migrations` na ordem (`init`, `championship_owner_select`, `remove_realtime`, `player_cap`).
- [ ] Authentication → URL Configuration: Site URL `https://truco.francs.com.br`; Redirect URLs `https://truco.francs.com.br/**` e `http://localhost:3000/**`.
- [ ] Authentication → Sign In / Providers → Email: **ligar** "Confirm email" em produção.
- [ ] Conferir em Database → Tables que o RLS está ativo em todas as tabelas.

## 3. Vercel
- [ ] Importar o repositório e cadastrar as variáveis (Production e Preview): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `DATABASE_URL` (Transaction pooler, 6543), `CRON_SECRET`.
- [ ] Settings → Domains: adicionar `truco.francs.com.br`; no DNS de `francs.com.br`, CNAME `truco` → valor mostrado pela Vercel.
- [ ] Analytics: ativar em Project → Analytics (o código já envia os dados).
- [ ] Cron: o `vercel.json` já agenda `/api/cron/keepalive` (segunda e quinta, 12h UTC). Depois do primeiro deploy, abrir Settings → Cron Jobs e rodar uma vez para conferir que responde `ok: true`.

## 4. Sentry (opcional, recomendado)
- [ ] Criar projeto Next.js no Sentry e copiar o DSN.
- [ ] Cadastrar `SENTRY_DSN` e `NEXT_PUBLIC_SENTRY_DSN` na Vercel (mesmo valor). Sem eles o Sentry fica desligado.

## 5. Backup semanal
- [ ] Supabase → Connect → **Session pooler** (porta 5432): copiar a string.
- [ ] GitHub → Settings → Secrets → Actions: criar `BACKUP_DATABASE_URL` com essa string.
- [ ] Actions → "Backup do banco" → Run workflow, e conferir que gerou o artefato `backup-truco`.

## 6. Teste final no celular
- [ ] Criar campeonato, registrar partida ao vivo, marcar até 12, editar placar.
- [ ] Abrir o link público em outro aparelho e conferir o ranking (para ver pontos novos, recarregar a página).
- [ ] "Gerar novo link" e confirmar que o link antigo para de funcionar.
- [ ] Combinar com o pessoal: 3 contra 3, quantos pagam o almoço e o empate na fronteira.
