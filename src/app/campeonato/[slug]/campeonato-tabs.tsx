"use client";

import Link from "next/link";
import { useState } from "react";
import { EvolutionChart } from "@/components/evolution-chart";
import { FormGrid } from "@/components/form-grid";
import { Suit } from "@/components/suit";
import type { History } from "@/lib/domain/history";
import { allTied as isAllTied } from "@/lib/domain/summary";
import type { Standing } from "@/lib/domain/standings";
import { fmtDate, joinNames } from "@/lib/format";
import type { MatchView, PlayerView } from "@/lib/types";

type Tab = "ranking" | "partidas";

/**
 * Abas e filtro por jogador trocam na hora: os dados do ranking e das partidas já vieram com a página,
 * então não há ida ao servidor. A URL é atualizada com replaceState, para o link continuar compartilhável
 * e a página recarregar na mesma aba. Sem JavaScript, os links ainda funcionam como navegação normal.
 */
export function CampeonatoTabs({
  basePath,
  canEdit = false,
  players,
  finished,
  rows,
  history,
  initialTab,
  initialPlayer,
}: {
  /** Caminho da página (`/campeonato/x` ou `/publico/token`): abas e filtros mantêm a URL compartilhável. */
  basePath: string;
  /** Só o organizador vê o botão de registrar partida. */
  canEdit?: boolean;
  players: PlayerView[];
  finished: MatchView[];
  rows: Standing[];
  history: History;
  initialTab: Tab;
  initialPlayer?: string;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [player, setPlayer] = useState<string | undefined>(initialPlayer);

  const hrefFor = (t: Tab, p?: string) => {
    const q = new URLSearchParams();
    if (t === "partidas") q.set("aba", "partidas");
    if (t === "partidas" && p) q.set("jogador", p);
    const s = q.toString();
    return `${basePath}${s ? `?${s}` : ""}`;
  };

  const go = (t: Tab, p?: string) => (e: React.MouseEvent) => {
    // Deixa o navegador agir em ctrl/cmd+clique e clique do meio (abrir em outra aba).
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setTab(t);
    setPlayer(p);
    window.history.replaceState(null, "", hrefFor(t, p));
  };

  return (
    <>
      <nav aria-label="Seções do campeonato" className="flex gap-6 border-b border-line">
        <TabLink href={hrefFor("ranking")} onClick={go("ranking")} active={tab === "ranking"}>
          Ranking
        </TabLink>
        <TabLink href={hrefFor("partidas", player)} onClick={go("partidas", player)} active={tab === "partidas"}>
          Partidas
        </TabLink>
      </nav>

      {tab === "ranking" ? (
        <>
          <Ranking rows={rows} hrefFor={(id) => hrefFor("partidas", id)} onPick={(id) => go("partidas", id)} />
          {history.matches.length >= 2 && (
            <section aria-labelledby="evolucao" className="flex flex-col gap-2">
              <h2 id="evolucao" className="label-caps">
                Evolução do ranking
              </h2>
              <EvolutionChart history={history} />
            </section>
          )}
          {history.matches.length >= 1 && (
            <section aria-labelledby="fase" className="flex flex-col gap-2">
              <h2 id="fase" className="label-caps">
                Fase dos jogadores
              </h2>
              <FormGrid history={history} />
            </section>
          )}
        </>
      ) : (
        <Matches players={players} finished={finished} rows={rows} player={player} hrefFor={(id) => hrefFor("partidas", id)} onPick={(id) => go("partidas", id)} />
      )}

      <nav aria-label="Navegação" className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface px-2 pb-[max(env(safe-area-inset-bottom),12px)] pt-1.5 md:hidden">
        <BottomLink href={hrefFor("ranking")} onClick={go("ranking")} active={tab === "ranking"} suit="c">
          Ranking
        </BottomLink>
        {canEdit && (
          <Link href={`${basePath}/partidas/nova`} className="flex flex-1 flex-col items-center gap-1 text-xs font-semibold text-felt">
            <span className="-mt-5 flex size-11 items-center justify-center rounded-full bg-gold text-2xl leading-none text-gold-ink shadow-[0_8px_20px_rgb(201_154_46/0.35)]">+</span>
            Registrar
          </Link>
        )}
        <BottomLink href={hrefFor("partidas", player)} onClick={go("partidas", player)} active={tab === "partidas"} suit="d">
          Partidas
        </BottomLink>
      </nav>
    </>
  );
}

type Click = (e: React.MouseEvent) => void;

function TabLink({ href, onClick, active, children }: { href: string; onClick: Click; active: boolean; children: React.ReactNode }) {
  return (
    <a
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`-mb-px inline-flex min-h-12 items-start border-b-[3px] px-0.5 pt-3 text-base font-medium ${active ? "border-felt text-ink" : "border-transparent text-mute"}`}
    >
      {children}
    </a>
  );
}

function BottomLink({ href, onClick, active, suit, children }: { href: string; onClick: Click; active: boolean; suit: "c" | "d"; children: React.ReactNode }) {
  return (
    <a
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs ${active ? "font-semibold text-felt" : "text-mute"}`}
    >
      <Suit suit={suit} size={20} color="currentColor" />
      {children}
    </a>
  );
}

function Crown() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="#f3c969" stroke="#b8891f" strokeWidth="1.2" strokeLinejoin="round" aria-label="Líder">
      <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />
    </svg>
  );
}

function Ranking({ rows, hrefFor, onPick }: { rows: Standing[]; hrefFor: (id: string) => string; onPick: (id: string) => Click }) {
  const firstRelegated = rows.findIndex((r) => r.relegated);
  const allTied = isAllTied(rows); // todos iguais: ninguém fica para trás, então nada de vermelho
  return (
    <section className="flex flex-col gap-2">
      <ol className="overflow-hidden rounded-2xl border border-line bg-surface">
        {rows.map((r, i) => (
          <li key={r.playerId}>
            {i === firstRelegated && (
              <div className="flex items-center gap-3 px-4 pb-1.5 pt-3">
                <span className="flex-1 border-t border-dashed border-[#e0a39c]" />
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-copas-dark">Zona de rebaixamento</span>
                <span className="flex-1 border-t border-dashed border-[#e0a39c]" />
              </div>
            )}
            <a
              href={hrefFor(r.playerId)}
              onClick={onPick(r.playerId)}
              className={`grid grid-cols-[30px_minmax(0,1fr)_auto_40px] items-center gap-3 border-t border-[#f0f0ec] px-4 py-2.5 md:grid-cols-[30px_minmax(0,1fr)_90px_minmax(120px,1fr)_auto_56px] md:px-6 ${r.relegated ? "bg-copas-tint" : r.leader ? "bg-gold-tint" : allTied ? "bg-paper" : ""}`}
            >
              <span
                className={`inline-flex h-10 w-[30px] items-center justify-center rounded-md border text-sm font-semibold ${r.leader ? "border-[#e0b44a] bg-gold text-gold-ink" : r.relegated ? "border-[#ebc2bd] bg-surface text-copas-dark" : "border-line-strong bg-surface"}`}
              >
                {r.position}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="inline-flex items-center gap-1.5 text-base font-medium">
                  {r.name}
                  {r.leader && <Crown />}
                </span>
                <span className="text-xs text-mute md:hidden">
                  {r.wins}–{r.losses} · {r.winPct}%
                </span>
              </span>
              <span className="hidden text-sm text-mute tabular-nums md:block">{r.wins}–{r.losses}</span>
              <span className="hidden items-center gap-2 md:flex">
                <span className="h-1 flex-1 rounded-full bg-[#ededea]">
                  <span className={`block h-1 rounded-full ${r.relegated ? "bg-copas" : "bg-felt"}`} style={{ width: `${r.winPct}%` }} />
                </span>
                <span className="w-10 text-right text-sm tabular-nums">{r.winPct}%</span>
              </span>
              <span className="flex gap-1" role="img" aria-label={`Últimas ${r.last5.length}: ${r.last5.join(" ")}`}>
                {r.last5.map((f, j) => (
                  <span key={j} className={`size-2 rounded-full ${f === "V" ? "bg-felt" : "border-[1.5px] border-copas"}`} />
                ))}
              </span>
              <span className="text-right text-3xl font-normal tabular-nums">{r.points}</span>
            </a>
          </li>
        ))}
      </ol>
      {allTied && (
        <p className="rounded-xl bg-paper px-3.5 py-2.5 text-[13px] text-mute">
          Todos os jogadores estão empatados (mesmos pontos e aproveitamento), então ninguém lidera nem entra na zona de rebaixamento.
        </p>
      )}
    </section>
  );
}

function Matches({
  players,
  finished,
  rows,
  player,
  hrefFor,
  onPick,
}: {
  players: PlayerView[];
  finished: MatchView[];
  rows: Standing[];
  player?: string;
  hrefFor: (id?: string) => string;
  onPick: (id?: string) => Click;
}) {
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? "?";
  const sel = players.find((p) => p.id === player);
  const list = sel ? finished.filter((m) => m.us.includes(sel.id) || m.them.includes(sel.id)) : finished;
  const st = sel ? rows.find((r) => r.playerId === sel.id) : undefined;

  return (
    <section className="flex flex-col gap-4">
      <div role="group" aria-label="Filtrar por jogador" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {[{ id: "", name: "Todos" }, ...players].map((p) => {
          const on = (p.id || undefined) === sel?.id;
          return (
            <a
              key={p.id || "todos"}
              href={hrefFor(p.id || undefined)}
              onClick={onPick(p.id || undefined)}
              aria-current={on ? "true" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium ${on ? "border-felt bg-felt text-white" : "border-line-strong bg-surface"}`}
            >
              {p.name}
            </a>
          );
        })}
      </div>

      {sel && st && (
        <div className="grid grid-cols-3 gap-2">
          <MiniStat label={`${st.position}º no ranking`} value={sel.name} />
          <MiniStat label="Pontos" value={String(st.points)} />
          <MiniStat label="Aproveit." value={`${st.winPct}%`} />
        </div>
      )}

      <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
        {list.map((m) => {
          const d = fmtDate(m.playedAt);
          const inUs = sel ? m.us.includes(sel.id) : true;
          const won = sel ? (m.winner === "us") === inUs : null;
          return (
            <li key={m.id} className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 border-t border-[#f0f0ec] px-4 py-3 first:border-t-0 md:px-6">
              <span className="flex flex-col">
                <span className="text-sm font-medium">{d.day}</span>
                <span className="text-xs text-mute">
                  #{m.number} · {d.wd}
                </span>
              </span>
              <span className="flex min-w-0 flex-col gap-0.5 text-[13px]">
                <span className={m.winner === "us" ? "font-medium" : "text-mute"}>
                  <Suit suit="c" size={11} className="mr-1 inline align-[-1px]" />
                  Zap · {joinNames(m.us.map(name))}
                </span>
                <span className={m.winner === "them" ? "font-medium" : "text-mute"}>
                  <Suit suit="h" size={11} className="mr-1 inline align-[-1px]" />
                  Copas · {joinNames(m.them.map(name))}
                </span>
              </span>
              <span className="flex items-center gap-2">
                {won !== null && (
                  <span
                    aria-label={won ? "Vitória" : "Derrota"}
                    className={`inline-flex h-8 w-6 items-center justify-center rounded-[5px] text-xs font-semibold ${won ? "bg-felt text-white" : "border border-copas text-copas-dark"}`}
                  >
                    {won ? "V" : "D"}
                  </span>
                )}
                <span className="text-lg font-normal tabular-nums">
                  {m.scoreUs} × {m.scoreThem}
                </span>
              </span>
            </li>
          );
        })}
        {list.length === 0 && <li className="px-4 py-6 text-sm text-mute">Nenhuma partida encerrada ainda.</li>}
      </ul>
    </section>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-line bg-surface p-3">
      <span className="truncate text-xs text-mute">{label}</span>
      <span className="truncate text-2xl font-normal">{value}</span>
    </div>
  );
}
