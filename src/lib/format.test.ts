import { describe, expect, it } from "vitest";
import { fmtDay } from "./format";

describe("fmtDay", () => {
  it("formata a data sem mudar o dia por causa do fuso", () => {
    expect(fmtDay("2026-02-03")).toBe("03 fev 2026");
    expect(fmtDay("2026-12-31")).toBe("31 dez 2026");
  });
  it("devolve null sem data", () => {
    expect(fmtDay(null)).toBeNull();
    expect(fmtDay("")).toBeNull();
  });
});
