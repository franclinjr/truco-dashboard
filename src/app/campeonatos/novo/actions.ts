"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { NewChampionship, slugify } from "@/lib/domain/championship";
import { isDemo } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/supabase/user";

export type NewChampionshipState = { error?: string; ok?: string; redirectTo?: string; fieldErrors?: Record<string, string> } | undefined;

export async function createChampionship(_: NewChampionshipState, form: FormData): Promise<NewChampionshipState> {
  const parsed = NewChampionship.safeParse({
    name: form.get("name"),
    teamSize: form.get("teamSize"),
    pointsPerWin: form.get("pointsPerWin"),
    relegationCount: form.get("relegationCount"),
    playDays: form.getAll("playDays"),
    startsOn: form.get("startsOn"),
    endsOn: form.get("endsOn"),
    players: form.getAll("players").map(String),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
    return { error: parsed.error.issues[0].message, fieldErrors };
  }
  const v = parsed.data;

  if (isDemo) {
    return { error: "Modo demonstração: os dados são válidos, mas só são salvos depois de configurar o Supabase (.env.local)." };
  }

  const supabase = await createClient();
  const user = await getSessionUser(supabase);
  if (!user) redirect("/entrar");

  // slug é único no banco: em colisão (23505) tenta de novo com sufixo aleatório.
  const base = slugify(v.name) || "campeonato";
  let slug = base;
  let created: { id: string; slug: string } | null = null;
  for (let attempt = 0; attempt < 4 && !created; attempt++) {
    const { data, error } = await supabase
      .from("championships")
      .insert({
        owner_id: user.id,
        name: v.name,
        slug,
        team_size: v.teamSize,
        points_per_win: v.pointsPerWin,
        relegation_count: v.relegationCount,
        play_days: v.playDays,
        starts_on: v.startsOn,
        ends_on: v.endsOn,
      })
      .select("id, slug")
      .single();
    if (!error) {
      created = data;
    } else if (error.code === "23505") {
      slug = `${base.slice(0, 70)}-${randomBytes(2).toString("hex")}`;
    } else {
      console.error("[createChampionship] insert falhou:", error.code, error.message, error.details);
      return { error: "Não foi possível criar o campeonato. Tente novamente." };
    }
  }
  if (!created) return { error: "Não foi possível gerar um endereço único. Tente outro nome." };

  const { error: playersError } = await supabase
    .from("players")
    .insert(v.players.map((name) => ({ championship_id: created.id, name })));
  if (playersError) {
    // Não deixa um campeonato sem jogadores para trás (owner pode apagar pela RLS).
    await supabase.from("championships").delete().eq("id", created.id);
    return { error: "Não foi possível salvar os jogadores. Nada foi criado, tente novamente." };
  }

  return { ok: "Campeonato criado.", redirectTo: `/campeonato/${created.slug}` };
}
