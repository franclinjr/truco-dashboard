"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { canAddPlayer, maxActivePlayers, PlayerName, UpdateChampionship, UpdateCover } from "@/lib/domain/championship";
import { isDemo } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/supabase/user";

export type SettingsState = { error?: string; ok?: string; fieldErrors?: Record<string, string> } | undefined;

const DEMO: SettingsState = { error: "Modo demonstração: configure o Supabase (.env.local) para salvar alterações." };

type Ctx = { supabase: Awaited<ReturnType<typeof createClient>>; id: string; slug: string; teamSize: number };

/** Carrega o campeonato pela sessão do usuário; a RLS já limita a quem é admin. */
async function load(slug: string): Promise<Ctx | null> {
  const supabase = await createClient();
  const user = await getSessionUser(supabase);
  if (!user) redirect("/entrar");
  const { data } = await supabase.from("championships").select("id, team_size").eq("slug", slug).maybeSingle();
  return data ? { supabase, id: data.id, slug, teamSize: data.team_size } : null;
}

async function activeCount(ctx: Ctx): Promise<number> {
  const { count } = await ctx.supabase
    .from("players")
    .select("id", { count: "exact", head: true })
    .eq("championship_id", ctx.id)
    .eq("active", true);
  return count ?? 0;
}

/** Mensagem amigável para erros de jogador vindos do banco (nome repetido, teto de vagas). */
function playerError(error: { code?: string; message: string }, fallback: string) {
  if (error.code === "23505") return "Já existe um jogador com esse nome.";
  if (error.message.includes("player_limit")) return "O campeonato já tem todas as vagas de jogadores preenchidas.";
  return fallback;
}

const done = (slug: string, ok: string): SettingsState => {
  revalidatePath(`/campeonato/${slug}`, "layout");
  revalidatePath("/campeonatos");
  return { ok };
};

export async function updateRules(slug: string, _: SettingsState, form: FormData): Promise<SettingsState> {
  const parsed = UpdateChampionship.safeParse({
    name: form.get("name"),
    teamSize: form.get("teamSize"),
    pointsPerWin: form.get("pointsPerWin"),
    relegationCount: form.get("relegationCount"),
    playDays: form.getAll("playDays"),
    startsOn: form.get("startsOn"),
    endsOn: form.get("endsOn"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0] ?? "form")] ??= i.message;
    return { error: "Corrija os campos indicados.", fieldErrors };
  }
  if (isDemo) return DEMO;
  const v = parsed.data;

  const ctx = await load(slug);
  if (!ctx) return { error: "Campeonato não encontrado." };

  if (v.teamSize !== ctx.teamSize) {
    const { count } = await ctx.supabase
      .from("matches")
      .select("id", { count: "exact", head: true })
      .eq("championship_id", ctx.id)
      .neq("status", "cancelada");
    if (count) return { error: "O tamanho do time não pode mudar depois que há partidas.", fieldErrors: { teamSize: "Bloqueado: já há partidas." } };
  }
  const active = await activeCount(ctx);
  const slots = maxActivePlayers(v.teamSize);
  if (v.teamSize !== ctx.teamSize && active !== slots) {
    return { error: `Com ${v.teamSize} contra ${v.teamSize} são exatamente ${slots} jogadores ativos (hoje são ${active}). Ajuste os jogadores antes.`, fieldErrors: { teamSize: "Número de jogadores não confere." } };
  }
  if (v.relegationCount > active) {
    return { error: "Há mais rebaixados do que jogadores ativos.", fieldErrors: { relegationCount: "Maior que o número de jogadores." } };
  }

  const { error } = await ctx.supabase
    .from("championships")
    .update({
      name: v.name,
      team_size: v.teamSize,
      points_per_win: v.pointsPerWin,
      relegation_count: v.relegationCount,
      play_days: v.playDays,
      starts_on: v.startsOn,
      ends_on: v.endsOn,
    })
    .eq("id", ctx.id);
  if (error) return { error: "Não foi possível salvar as regras. Tente novamente." };
  return done(slug, "Regras salvas.");
}

/** Cor da capa. Vale na lista, na página do campeonato e no link público. */
export async function updateCover(slug: string, _: SettingsState, form: FormData): Promise<SettingsState> {
  const parsed = UpdateCover.safeParse({ color: form.get("color") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (isDemo) return DEMO;
  const ctx = await load(slug);
  if (!ctx) return { error: "Campeonato não encontrado." };
  const { error } = await ctx.supabase
    .from("championships")
    .update({ cover_color: parsed.data.color })
    .eq("id", ctx.id);
  if (error) return { error: "Não foi possível salvar a capa. Tente novamente." };
  revalidatePath("/publico", "layout");
  return done(slug, "Capa salva.");
}

export async function addPlayer(slug: string, _: SettingsState, form: FormData): Promise<SettingsState> {
  const name = PlayerName.safeParse(form.get("name"));
  if (!name.success) return { error: name.error.issues[0].message };
  if (isDemo) return DEMO;
  const ctx = await load(slug);
  if (!ctx) return { error: "Campeonato não encontrado." };
  if (!canAddPlayer(await activeCount(ctx), ctx.teamSize)) {
    return { error: `O campeonato já tem os ${maxActivePlayers(ctx.teamSize)} jogadores. Desative um para trocar.` };
  }
  const { error } = await ctx.supabase.from("players").insert({ championship_id: ctx.id, name: name.data });
  if (error) return { error: playerError(error, "Não foi possível adicionar o jogador.") };
  return done(slug, `${name.data} adicionado.`);
}

export async function renamePlayer(slug: string, playerId: string, _: SettingsState, form: FormData): Promise<SettingsState> {
  const name = PlayerName.safeParse(form.get("name"));
  if (!name.success) return { error: name.error.issues[0].message };
  if (isDemo) return DEMO;
  const ctx = await load(slug);
  if (!ctx) return { error: "Campeonato não encontrado." };
  const { error } = await ctx.supabase.from("players").update({ name: name.data }).eq("id", playerId).eq("championship_id", ctx.id);
  if (error) return { error: error.code === "23505" ? "Já existe um jogador com esse nome." : "Não foi possível renomear." };
  return done(slug, "Nome atualizado.");
}

/** Jogador com histórico não é apagado: vira inativo e some dos novos times, mas mantém as partidas. */
export async function setPlayerActive(slug: string, playerId: string, active: boolean): Promise<SettingsState> {
  if (isDemo) return DEMO;
  const ctx = await load(slug);
  if (!ctx) return { error: "Campeonato não encontrado." };
  // Desativar é sempre permitido (é como se troca um jogador); reativar respeita o teto.
  if (active && !canAddPlayer(await activeCount(ctx), ctx.teamSize)) {
    return { error: `O campeonato já tem os ${maxActivePlayers(ctx.teamSize)} jogadores. Desative um antes de reativar este.` };
  }
  const { error } = await ctx.supabase.from("players").update({ active }).eq("id", playerId).eq("championship_id", ctx.id);
  if (error) return { error: playerError(error, "Não foi possível alterar o jogador.") };
  return done(slug, active ? "Jogador reativado." : "Jogador desativado.");
}

/**
 * Finaliza (ou reabre) o campeonato. Finalizado continua aparecendo para todo mundo, com status "Encerrado",
 * mas deixa de aceitar novas partidas. Reabrir devolve o status "ativo".
 */
export async function setChampionshipStatus(slug: string, status: "ativo" | "encerrado"): Promise<{ error?: string; ok?: string }> {
  if (isDemo) return { error: DEMO!.error };
  const ctx = await load(slug);
  if (!ctx) return { error: "Campeonato não encontrado." };
  const { data, error } = await ctx.supabase.from("championships").update({ status }).eq("id", ctx.id).select("id");
  if (error) {
    console.error("[setChampionshipStatus] falhou:", error.code, error.message);
    return { error: "Não foi possível alterar o status do campeonato. Tente novamente." };
  }
  if (!data?.length) return { error: "Só o organizador pode alterar o status do campeonato." };
  revalidatePath("/campeonatos");
  revalidatePath(`/campeonato/${slug}`, "layout");
  revalidatePath("/publico", "layout");
  return { ok: status === "encerrado" ? "Campeonato finalizado." : "Campeonato reaberto." };
}

/**
 * Exclui o campeonato: só troca o status para 'excluido'. Os dados continuam no banco, mas ele some da lista,
 * a página fica 404 e o link público deixa de funcionar.
 */
export async function deleteChampionship(slug: string): Promise<{ error?: string; ok?: string; redirectTo?: string }> {
  if (isDemo) return { error: DEMO!.error };
  const ctx = await load(slug);
  if (!ctx) return { error: "Campeonato não encontrado." };
  const { data, error } = await ctx.supabase.from("championships").update({ status: "excluido" }).eq("id", ctx.id).select("id");
  if (error) {
    console.error("[deleteChampionship] falhou:", error.code, error.message);
    return { error: "Não foi possível excluir o campeonato. Tente novamente." };
  }
  if (!data?.length) return { error: "Só o organizador pode excluir o campeonato." };
  revalidatePath("/campeonatos");
  revalidatePath(`/campeonato/${slug}`, "layout");
  revalidatePath("/publico", "layout");
  return { ok: "Campeonato excluído.", redirectTo: "/campeonatos" };
}

/** Gera um novo token: o link antigo deixa de funcionar. */
export async function regenerateShareLink(slug: string): Promise<NonNullable<SettingsState> & { token?: string }> {
  if (isDemo) return { error: DEMO!.error };
  const ctx = await load(slug);
  if (!ctx) return { error: "Campeonato não encontrado." };
  const token = randomBytes(18).toString("base64url");
  const { error } = await ctx.supabase.from("championships").update({ share_token: token }).eq("id", ctx.id);
  if (error) return { error: "Não foi possível gerar um novo link." };
  revalidatePath(`/campeonato/${slug}/configuracoes`);
  return { ok: "Novo link gerado. O anterior parou de funcionar.", token };
}
