import { expect, test } from "@playwright/test";

/**
 * Regras de usabilidade no celular (390 px, o viewport padrão dos testes):
 * sem rolagem lateral, alvos de toque de 44 px, campos com 16 px (o iOS dá zoom em menos) e texto de 12 px ou mais.
 */
const SLUG = "truco-da-firma-2026";
const ROTAS = [
  "/entrar",
  "/criar-conta",
  "/campeonatos",
  "/campeonatos/novo",
  `/campeonato/${SLUG}`,
  `/campeonato/${SLUG}?aba=partidas`,
  `/campeonato/${SLUG}/configuracoes`,
  `/campeonato/${SLUG}/partidas/nova`,
  `/campeonato/${SLUG}/partidas/demo-18`,
  `/campeonato/${SLUG}/partidas/demo-1`,
  "/publico/demo",
];

for (const rota of ROTAS) {
  test(`usabilidade no celular: ${rota}`, async ({ page }) => {
    await page.goto(rota);
    await page.waitForLoadState("networkidle");

    const problemas = await page.evaluate(() => {
      const visivel = (el: Element) => el.checkVisibility({ checkVisibilityCSS: true, contentVisibilityAuto: true }) && el.getBoundingClientRect().width > 0;
      const nome = (el: Element) => (el.getAttribute("aria-label") || (el as HTMLElement).innerText || el.getAttribute("name") || el.tagName).trim().slice(0, 30);
      const out = { alvoPequeno: [] as string[], campoPequeno: [] as string[], textoPequeno: [] as string[], rolagemLateral: false };

      const controles = 'a[href], button, input:not([type=hidden]), select, textarea, summary, label:has(input[type=radio]), label:has(input[type=checkbox])';
      for (const el of document.querySelectorAll(controles)) {
        if (!visivel(el) || el.closest(".sr-only") || el.classList.contains("sr-only")) continue;
        if (el.matches("input[type=radio], input[type=checkbox]")) continue; // o toque é no rótulo
        const b = el.getBoundingClientRect();
        const noTexto = !!el.closest("p, dd, li > span"); // links no meio de um texto corrido ficam de fora
        if ((b.width < 44 || b.height < 44) && !noTexto) out.alvoPequeno.push(`${el.tagName.toLowerCase()} "${nome(el)}" ${Math.round(b.width)}x${Math.round(b.height)}`);
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && parseFloat(getComputedStyle(el).fontSize) < 16) out.campoPequeno.push(nome(el));
      }
      for (const el of document.querySelectorAll("body *")) {
        if (el.children.length || !visivel(el) || el.closest("svg") || el.closest(".sr-only")) continue;
        if (!(el.textContent || "").trim()) continue;
        if (parseFloat(getComputedStyle(el).fontSize) < 12) out.textoPequeno.push((el.textContent || "").trim().slice(0, 24));
      }
      out.rolagemLateral = document.documentElement.scrollWidth > document.documentElement.clientWidth;
      return out;
    });

    expect(problemas.rolagemLateral, "rolagem lateral").toBe(false);
    expect(problemas.alvoPequeno, "alvos de toque menores que 44 px").toEqual([]);
    expect(problemas.campoPequeno, "campos com fonte menor que 16 px").toEqual([]);
    expect(problemas.textoPequeno, "texto menor que 12 px").toEqual([]);
  });
}

test("atalho 'Pular para o conteúdo' leva ao conteúdo principal", async ({ page }) => {
  await page.goto("/campeonatos");
  await page.keyboard.press("Tab");
  const atalho = page.getByRole("link", { name: "Pular para o conteúdo" });
  await expect(atalho).toBeFocused();
  await expect(atalho).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#conteudo")).toBeFocused();
});

test("diálogo do placar: foca dentro, prende o Tab, fecha com Esc e devolve o foco", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}/partidas/demo-18`);
  const abrir = page.getByRole("button", { name: "Editar placar" });
  await abrir.click();
  const dialogo = page.getByRole("dialog", { name: "Editar placar" });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.locator(":focus")).toHaveCount(1); // o foco foi para dentro do diálogo
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden"); // a página atrás não rola

  // Tab nunca sai do diálogo.
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press("Tab");
    await expect(dialogo.locator(":focus")).toHaveCount(1);
  }

  await page.keyboard.press("Escape");
  await expect(dialogo).toHaveCount(0);
  await expect(abrir).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
});

test("diálogo de cancelar partida abre no botão seguro e fecha com Esc", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}/partidas/demo-18`);
  await page.getByRole("button", { name: "Cancelar partida" }).click();
  const dialogo = page.getByRole("alertdialog", { name: "Cancelar partida" });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.getByRole("button", { name: "Voltar" })).toBeFocused(); // nunca o botão destrutivo
  await page.keyboard.press("Escape");
  await expect(dialogo).toHaveCount(0);
});

test("breadcrumb ocupa a largura toda no celular e nunca estoura, mesmo com nome enorme", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}/partidas/nova`);
  const trilha = page.getByRole("navigation", { name: "Trilha de navegação" });
  const principal = page.locator("main#conteudo");
  const [t0, m] = await Promise.all([trilha.boundingBox(), principal.boundingBox()]);
  expect(Math.round(t0!.width)).toBe(Math.round(m!.width - 32)); // largura útil da página (px-4 de cada lado)

  // Nome gigante no meio da trilha: trunca com reticências em vez de empurrar a página para o lado.
  await trilha.getByRole("link").nth(1).evaluate((el) => {
    el.querySelector("span")!.textContent = "Campeonato Anual de Truco da Firma Edição Especial de Fim de Ano 2026";
  });
  const t1 = await trilha.boundingBox();
  expect(t1!.x + t1!.width).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  const truncado = await trilha.getByRole("link").nth(1).locator("span").evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(truncado).toBe(true);
});
