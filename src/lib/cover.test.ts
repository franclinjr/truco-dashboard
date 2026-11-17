import { describe, expect, it } from "vitest";
import { COLORS, coverFor, coverFromPref } from "./cover";

describe("coverFor", () => {
  it("é estável: o mesmo slug sempre dá a mesma capa", () => {
    expect(coverFor("truco-da-firma-2026")).toEqual(coverFor("truco-da-firma-2026"));
  });
  it("sem escolha, sorteia entre as três cores originais e usa mais de uma", () => {
    const slugs = ["a", "truco-dos-crias-2026", "copa-do-escritorio", "liga-das-duplas", "truco-da-firma-2026", "x-1", "x-2", "x-3"];
    const cores = new Set(slugs.map((s) => coverFor(s).colorKey));
    for (const c of cores) expect(["verde", "vinho", "grafite"]).toContain(c);
    expect(cores.size).toBeGreaterThan(1);
  });
  it("a cor escolhida pelo organizador vence o padrão do slug", () => {
    const c = coverFor("truco-da-firma-2026", { color: "cobre" });
    expect(c.colorKey).toBe("cobre");
    expect(c.color).toBe(COLORS.find((x) => x.key === "cobre")!.hex);
  });
  it("cor desconhecida ou nula cai no padrão", () => {
    expect(coverFor("a", { color: "rosa" })).toEqual(coverFor("a"));
    expect(coverFor("a", { color: null })).toEqual(coverFor("a"));
  });
  it("toda cor listada é aceita", () => {
    for (const c of COLORS) expect(coverFor("a", { color: c.key }).color).toBe(c.hex);
  });
});

describe("coverFromPref", () => {
  it("sem escolha usa o verde", () => {
    expect(coverFromPref()).toMatchObject({ colorKey: "verde" });
  });
  it("respeita a escolha", () => {
    expect(coverFromPref({ color: "vinho" })).toMatchObject({ colorKey: "vinho" });
  });
});
