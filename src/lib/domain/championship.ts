import { z } from "zod";
import { COLOR_KEYS } from "../cover";

/** Limites espelham os checks da tabela `championships` (supabase/migrations). */
export const TEAM_SIZES = [1, 2, 3] as const;

export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

/** Nomes limpos (sem vazios), únicos sem diferenciar maiúsculas — como o índice `players_unique_name`. */
export function cleanPlayerNames(names: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of names) {
    const n = raw.trim().replace(/\s+/g, " ");
    if (!n || seen.has(n.toLowerCase())) continue;
    seen.add(n.toLowerCase());
    out.push(n);
  }
  return out;
}

/** Data opcional `AAAA-MM-DD` (campo type=date). Vazio vira null. */
const optionalDate = z
  .string()
  .nullish()
  .transform((v) => (v ?? "").trim() || null)
  .refine((v) => v === null || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), "Data inválida.");

/** O fim não pode ser antes do início (o banco guarda as duas datas como opcionais). */
function checkDates(v: { startsOn: string | null; endsOn: string | null }, ctx: z.RefinementCtx) {
  if (v.startsOn && v.endsOn && v.endsOn < v.startsOn) {
    ctx.addIssue({ code: "custom", path: ["endsOn"], message: "O fim não pode ser antes do início." });
  }
}

const rules = {
    name: z.string().trim().min(2, "Dê um nome ao campeonato (mínimo 2 letras).").max(80, "Nome muito longo (máximo 80)."),
    teamSize: z.coerce.number().int().min(1).max(3),
    pointsPerWin: z.coerce.number().int("Pontos por vitória deve ser inteiro.").min(1, "Mínimo 1 ponto por vitória.").max(10, "Máximo 10 pontos por vitória."),
    relegationCount: z.coerce.number().int("Rebaixados deve ser inteiro.").min(0, "Não pode ser negativo.").max(10, "Máximo 10 rebaixados."),
    playDays: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Escolha pelo menos um dia de jogo."),
    startsOn: optionalDate,
    endsOn: optionalDate,
};

export const NewChampionship = z
  .object({ ...rules, players: z.array(z.string()).transform(cleanPlayerNames) })
  .superRefine((v, ctx) => {
    checkDates(v, ctx);
    if (v.players.some((p) => p.length > 40)) {
      ctx.addIssue({ code: "custom", path: ["players"], message: "Nome de jogador muito longo (máximo 40)." });
    }
    // O teto é o número de vagas: 2 times de teamSize jogadores. Nem a mais, nem a menos.
    const slots = maxActivePlayers(v.teamSize);
    if (v.players.length !== slots) {
      ctx.addIssue({
        code: "custom",
        path: ["players"],
        message: `Com ${v.teamSize} contra ${v.teamSize} são exatamente ${slots} jogadores (${v.players.length} informados).`,
      });
    }
    if (v.relegationCount > v.players.length) {
      ctx.addIssue({ code: "custom", path: ["relegationCount"], message: "Há mais rebaixados do que jogadores." });
    }
  });

export type NewChampionshipInput = z.infer<typeof NewChampionship>;

/** Edição das regras. `teamSize` só muda enquanto não há partidas (checado na action). */
export const UpdateChampionship = z.object(rules).superRefine(checkDates);
export type UpdateChampionshipInput = z.infer<typeof UpdateChampionship>;

export const PlayerName = z
  .string()
  .transform((s) => s.trim().replace(/\s+/g, " "))
  .pipe(z.string().min(1, "Digite o nome do jogador.").max(40, "Nome muito longo (máximo 40)."));

/**
 * Vagas do campeonato: dois times de `teamSize` jogadores. É ao mesmo tempo o mínimo (para formar os times)
 * e o teto de jogadores ativos. Para trocar alguém: desative um e adicione outro.
 * O banco repete o teto (trigger `enforce_player_cap`).
 */
export const maxActivePlayers = (teamSize: number) => teamSize * 2;
export const minActivePlayers = maxActivePlayers;

export function canAddPlayer(activeCount: number, teamSize: number): boolean {
  return activeCount < maxActivePlayers(teamSize);
}

/** Capa escolhida pelo organizador. As chaves espelham o check de `cover_color` no banco. */
export const UpdateCover = z.object({
  color: z.enum(COLOR_KEYS, { message: "Escolha uma cor." }),
});
