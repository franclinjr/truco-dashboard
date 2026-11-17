import { describe, expect, it } from "vitest";
import { canAddPlayer, cleanPlayerNames, NewChampionship, PlayerName, slugify, UpdateChampionship, UpdateCover } from "./championship";

const base = {
  name: "Truco da Firma 2027",
  teamSize: "3",
  pointsPerWin: "1",
  relegationCount: "3",
  playDays: ["2", "4"],
  players: ["Ana", "Bruno", "Caio", "Duda", "Edu", "Fê"],
};

describe("slugify", () => {
  it("remove acentos e símbolos", () => {
    expect(slugify("  Truco da Firma — 2027! ")).toBe("truco-da-firma-2027");
    expect(slugify("Cópas & Zap")).toBe("copas-zap");
  });
});

describe("cleanPlayerNames", () => {
  it("apara, descarta vazios e duplicados sem diferenciar maiúsculas", () => {
    expect(cleanPlayerNames([" Ana ", "", "ana", "Bruno  Silva", "BRUNO SILVA"])).toEqual(["Ana", "Bruno Silva"]);
  });
});

describe("NewChampionship", () => {
  it("aceita um campeonato válido e converte números", () => {
    const r = NewChampionship.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.teamSize).toBe(3);
  });

  it("exige exatamente as vagas dos dois times", () => {
    expect(NewChampionship.safeParse({ ...base, players: ["Ana", "Bruno", "Caio"] }).success).toBe(false);
    // 2 × 2 comporta 4 jogadores: 5 ou 6 passam do teto.
    const doisPorDois = { ...base, teamSize: "2", relegationCount: "1" };
    expect(NewChampionship.safeParse({ ...doisPorDois, players: ["Ana", "Bruno", "Caio", "Duda"] }).success).toBe(true);
    const cheio = NewChampionship.safeParse({ ...doisPorDois, players: ["Ana", "Bruno", "Caio", "Duda", "Edu"] });
    expect(cheio.success).toBe(false);
    if (!cheio.success) expect(cheio.error.issues[0].message).toMatch(/exatamente 4/);
  });

  it("conta só jogadores únicos", () => {
    const r = NewChampionship.safeParse({ ...base, teamSize: "1", relegationCount: "0", players: ["Ana", "ana", ""] });
    expect(r.success).toBe(false);
  });

  it("recusa mais rebaixados que jogadores", () => {
    const r = NewChampionship.safeParse({ ...base, teamSize: "1", relegationCount: "5", players: ["Ana", "Bruno"] });
    expect(r.success).toBe(false);
  });

  it("recusa time de 4 e nenhum dia de jogo", () => {
    expect(NewChampionship.safeParse({ ...base, teamSize: "4" }).success).toBe(false);
    expect(NewChampionship.safeParse({ ...base, playDays: [] }).success).toBe(false);
  });
});

describe("UpdateChampionship", () => {
  const rules = { ...base, players: undefined };
  it("aceita regras válidas e recusa dias vazios", () => {
    expect(UpdateChampionship.safeParse(rules).success).toBe(true);
    expect(UpdateChampionship.safeParse({ ...rules, playDays: [] }).success).toBe(false);
  });
});

describe("PlayerName", () => {
  it("normaliza espaços e recusa vazio ou longo demais", () => {
    expect(PlayerName.parse("  Ana   Maria ")).toBe("Ana Maria");
    expect(PlayerName.safeParse("   ").success).toBe(false);
    expect(PlayerName.safeParse("x".repeat(41)).success).toBe(false);
  });
});

describe("canAddPlayer", () => {
  it("só adiciona enquanto houver vaga nos dois times", () => {
    expect(canAddPlayer(5, 3)).toBe(true);
    expect(canAddPlayer(6, 3)).toBe(false);
    expect(canAddPlayer(3, 2)).toBe(true);
    expect(canAddPlayer(4, 2)).toBe(false);
  });
});

describe("datas de início e fim", () => {
  const regras = { name: "Truco", teamSize: "3", pointsPerWin: "1", relegationCount: "3", playDays: ["2"] };

  it("são opcionais: vazio ou ausente vira null", () => {
    const r = UpdateChampionship.safeParse({ ...regras, startsOn: "", endsOn: null });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toMatchObject({ startsOn: null, endsOn: null });
    expect(UpdateChampionship.safeParse(regras).success).toBe(true);
  });
  it("aceita início e fim em ordem", () => {
    const r = UpdateChampionship.safeParse({ ...regras, startsOn: "2026-02-03", endsOn: "2026-12-17" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toMatchObject({ startsOn: "2026-02-03", endsOn: "2026-12-17" });
  });
  it("recusa fim antes do início e data inválida", () => {
    const ordem = UpdateChampionship.safeParse({ ...regras, startsOn: "2026-12-17", endsOn: "2026-02-03" });
    expect(ordem.success).toBe(false);
    if (!ordem.success) expect(ordem.error.issues[0].path).toEqual(["endsOn"]);
    expect(UpdateChampionship.safeParse({ ...regras, startsOn: "03/02/2026" }).success).toBe(false);
    expect(UpdateChampionship.safeParse({ ...regras, startsOn: "2026-13-40" }).success).toBe(false);
  });
});

describe("UpdateCover", () => {
  it("aceita cor da paleta", () => {
    expect(UpdateCover.safeParse({ color: "cobre" }).success).toBe(true);
  });
  it("recusa valor fora da paleta ou ausente", () => {
    expect(UpdateCover.safeParse({ color: "rosa" }).success).toBe(false);
    expect(UpdateCover.safeParse({}).success).toBe(false);
  });
});
