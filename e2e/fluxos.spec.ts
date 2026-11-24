import { expect, test } from "@playwright/test";

const SLUG = "truco-da-firma-2026";

test("entrar → meus campeonatos → ranking com zona de rebaixamento", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel(/e-mail/i).fill("organizador@empresa.com");
  await page.getByLabel(/senha/i).fill("senha-de-teste-123");
  await page.getByRole("button", { name: /entrar/i }).click();

  // A primeira Server Action pode demorar a responder: espera mais que o padrão de 5 s.
  await expect(page).toHaveURL(/\/campeonatos$/, { timeout: 20_000 });
  await page.getByRole("link", { name: /Truco da Firma 2026/ }).first().click();

  await expect(page).toHaveURL(new RegExp(`/campeonato/${SLUG}$`));
  await expect(page.getByRole("heading", { level: 1, name: "Truco da Firma 2026" })).toBeVisible();
  await expect(page.getByText("Zona de rebaixamento").first()).toBeVisible();
  await expect(page.getByText("Últimos colocados", { exact: true })).toBeVisible();
});

test("página do campeonato mostra jogadores, início e fim, sem as tags de regras", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}`);
  const hero = page.locator("section[data-cover]");
  await expect(hero.getByText("Jogadores", { exact: true })).toBeVisible();
  await expect(hero.getByText("Ana, Bruno, Caio, Duda, Edu e Fê")).toBeVisible();
  await expect(hero.getByText("Início", { exact: true })).toBeVisible();
  await expect(hero.getByText("03 fev 2026")).toBeVisible();
  await expect(hero.getByText("Fim", { exact: true })).toBeVisible();
  await expect(hero.getByText("17 dez 2026")).toBeVisible();
  // As tags antigas saíram.
  await expect(hero.getByText("3 contra 3")).toHaveCount(0);
  await expect(hero.getByText("Até 12 tentos")).toHaveCount(0);
  await expect(hero.getByText("Ter e Qui")).toHaveCount(0);
});

test("configurações do campeonato: botão visível e campos editáveis", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}`);
  await page.getByRole("link", { name: "Configurações" }).first().click();
  await expect(page).toHaveURL(/\/configuracoes$/,{ timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Configurações" })).toBeVisible();
  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Truco da Firma 2026");
  await expect(page.getByLabel("Quantidade de rebaixados")).toHaveValue("3");
  await expect(page.getByLabel("Início")).toBeVisible();
  await expect(page.getByLabel("Fim", { exact: true })).toBeVisible();
  // A página anterior pode continuar no DOM, escondida (cacheComponents); só conta o que está visível.
  await expect(page.getByText("Pagam o almoço", { exact: true }).filter({ visible: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Salvar regras" })).toBeVisible();
});

test("novo campeonato: campo se chama quantidade de rebaixados", async ({ page }) => {
  await page.goto("/campeonatos/novo");
  await expect(page.getByLabel("Quantidade de rebaixados")).toBeVisible();
  await expect(page.getByText("Pagam o almoço", { exact: true })).toHaveCount(0);
});

test("aba Partidas filtra o histórico por jogador", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}?aba=partidas`);
  const todos = await page.locator("ul li").count();

  const filtro = page.getByRole("group", { name: "Filtrar por jogador" });
  await filtro.getByRole("link").nth(1).click();
  await expect(page).toHaveURL(/jogador=/);
  await expect(page.getByText(/no ranking/)).toBeVisible();
  expect(await page.locator("ul li").count()).toBeLessThanOrEqual(todos);
});

test("trocar de aba e filtrar por jogador não faz requisição ao servidor", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}`);
  await expect(page.getByText("Zona de rebaixamento").first()).toBeVisible();

  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));

  await page.getByRole("navigation", { name: "Seções do campeonato" }).getByRole("link", { name: "Partidas" }).click();
  await expect(page).toHaveURL(/aba=partidas/);
  await expect(page.getByRole("group", { name: "Filtrar por jogador" })).toBeVisible();

  await page.getByRole("group", { name: "Filtrar por jogador" }).getByRole("link").nth(1).click();
  await expect(page).toHaveURL(/jogador=/);
  await expect(page.getByText(/no ranking/)).toBeVisible();

  await page.getByRole("navigation", { name: "Seções do campeonato" }).getByRole("link", { name: "Ranking" }).click();
  await expect(page.getByText("Zona de rebaixamento").first()).toBeVisible();
  await expect(page).not.toHaveURL(/aba=/);

  // Pré-carregar outros links (Registrar, placar ao vivo) é normal; a própria página não pode ser pedida de novo.
  expect(requests.filter((u) => new URL(u).pathname === `/campeonato/${SLUG}`)).toEqual([]);
});

test("placar ao vivo: 12 pontos encerram a partida", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}`);
  await page.getByRole("link", { name: /ao vivo/ }).click();
  await expect(page).toHaveURL(/\/partidas\//, { timeout: 20_000 });

  const maisUm = page.getByRole("button", { name: /Mais um ponto para Zap/ }).first();
  // Toques antes da hidratação não contam; por isso toca até aparecer o fim da partida (no máximo 40 vezes).
  const fim = page.getByText("Fim de partida");
  for (let i = 0; i < 40 && !(await fim.isVisible()); i++) {
    await maisUm.click();
  }
  await expect(fim).toBeVisible();
  await expect(page.getByText("Modo demonstração: nada foi salvo.")).toBeVisible();
});

test("placar ao vivo: pontos ficam no aparelho e sobrevivem a recarregar, sem ida ao servidor", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}`);
  await page.getByRole("link", { name: /ao vivo/ }).click();
  await expect(page).toHaveURL(/\/partidas\//, { timeout: 20_000 });

  const posts: string[] = [];
  page.on("request", (r) => r.method() === "POST" && posts.push(r.url()));

  const nos = page.getByRole("button", { name: /Mais um ponto para Zap/ });
  const eles = page.getByRole("button", { name: /Mais um ponto para Copas/ });
  for (let i = 0; i < 3; i++) await nos.click();
  await eles.click();
  expect(posts).toEqual([]); // nenhum toque chama o servidor

  await page.reload();
  const placar = page.locator("span[aria-live=polite]");
  await expect(placar.nth(0)).toHaveText("3");
  await expect(placar.nth(1)).toHaveText("1");
});

test("cancelar partida: pede confirmação e volta ao campeonato", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}`);
  await page.getByRole("link", { name: /ao vivo/ }).click();
  await expect(page).toHaveURL(/\/partidas\//, { timeout: 20_000 });

  await page.getByRole("button", { name: "Cancelar partida" }).click();
  const dialogo = page.getByRole("alertdialog", { name: "Cancelar partida" });
  await expect(dialogo).toBeVisible();

  // Voltar fecha sem cancelar.
  await dialogo.getByRole("button", { name: "Voltar" }).click();
  await expect(dialogo).toBeHidden();
  await expect(page).toHaveURL(/\/partidas\//);

  await page.getByRole("button", { name: "Cancelar partida" }).click();
  await dialogo.getByRole("button", { name: "Sim, cancelar" }).click();
  await expect(page).toHaveURL(new RegExp(`/campeonato/${SLUG}$`), { timeout: 20_000 });
});

test("registrar partida: só habilita com os dois times completos", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}/partidas/nova`);
  const enviar = page.getByRole("button", { name: /Começar partida/ });
  await expect(enviar).toBeDisabled();

  const nos = page.getByRole("button", { name: /no time Zap/ });
  const eles = page.getByRole("button", { name: /no time Copas/ });
  for (let i = 0; i < 3; i++) await nos.nth(i).click();
  for (let i = 3; i < 6; i++) await eles.nth(i).click();
  await expect(enviar).toBeEnabled();

  // Time cheio: o quarto jogador não entra em nenhum dos dois lados.
  await expect(nos.nth(3)).toBeDisabled();
  await expect(nos.nth(4)).toBeDisabled();
  await expect(eles.nth(0)).toBeDisabled();
  await expect(page.getByText("Zap 3/3 · Copas 3/3")).toBeVisible();

  await page.getByRole("button", { name: /Já jogada/ }).click();
  await expect(page.getByLabel("Data da partida")).toBeVisible();
});

test("link público: só leitura, sem rolagem lateral e token errado dá 404", async ({ page }) => {
  await page.goto("/publico/demo");
  await expect(page.getByText("Somente leitura")).toBeVisible();
  // Mesmas informações da página do organizador: capa, resumo, ranking e partidas.
  await expect(page.getByRole("heading", { level: 1, name: "Truco da Firma 2026" })).toBeVisible();
  await expect(page.locator("section[data-cover]").getByText("Ana, Bruno, Caio, Duda, Edu e Fê")).toBeVisible();
  await expect(page.locator("section[data-cover]").getByText("03 fev 2026")).toBeVisible();
  await expect(page.getByRole("region", { name: "Resumo" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ranking" }).first()).toBeVisible();
  await page.getByRole("link", { name: "Partidas" }).first().click();
  await expect(page.getByRole("group", { name: "Filtrar por jogador" })).toBeVisible();
  // ...mas sem nada que edite.
  await expect(page.getByRole("link", { name: /Registrar/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Configurações/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Mais um ponto/ })).toHaveCount(0);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);

  // A página responde em streaming (200) e troca o conteúdo por "não encontrada", então confere o texto.
  await page.goto("/publico/token-que-nao-existe");
  await expect(page.getByText(/404|could not be found|não encontrad/i).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ranking" })).toHaveCount(0);
});

test("campeonato sem rolagem lateral em 390 px", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});

test("novo campeonato: um campo por vaga e nenhum a mais", async ({ page }) => {
  await page.goto("/campeonatos/novo");
  const campos = page.getByRole("textbox", { name: /^Jogador \d+$/ });
  await expect(campos).toHaveCount(6); // 3 × 3

  // O teto é o número de vagas: não há como adicionar nem remover campos.
  await expect(page.getByRole("button", { name: /Adicionar jogador/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Remover jogador/ })).toHaveCount(0);

  await page.getByText("2 × 2", { exact: true }).click();
  await expect(campos).toHaveCount(4);
  await expect(page.getByText("0 de 4")).toBeVisible();

  // Quem foi digitado fica ao trocar de tamanho.
  await campos.nth(0).fill("Ana");
  await page.getByText("1 × 1", { exact: true }).click();
  await expect(campos).toHaveCount(2);
  await expect(campos.nth(0)).toHaveValue("Ana");
  await page.getByText("3 × 3", { exact: true }).click();
  await expect(campos).toHaveCount(6);
  await expect(campos.nth(0)).toHaveValue("Ana");
});

test("capa do campeonato tem a mesma cor na lista e no detalhe", async ({ page }) => {
  await page.goto("/campeonatos");
  const capaLista = page.locator("li a [data-cover]").first();
  await expect(capaLista).toBeVisible();
  const corLista = await capaLista.evaluate((el) => getComputedStyle(el).backgroundColor);

  await page.getByRole("link", { name: /Truco da Firma 2026/ }).first().click();
  await expect(page).toHaveURL(new RegExp(`/campeonato/${SLUG}$`), { timeout: 20_000 });
  const corDetalhe = await page.locator("section[data-cover]").first().evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(corDetalhe).toBe(corLista);
});

test("registrar partida: botão no topo só no desktop, menu inferior no celular; compartilhar copia o link completo", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(`/campeonato/${SLUG}`);

  // Celular (390 px): o registro fica só no menu inferior, sem botão repetido no topo.
  const compartilhar = page.getByRole("button", { name: "Compartilhar" });
  const config = page.getByRole("link", { name: "Configurações" }).first();
  await expect(compartilhar).toBeVisible();
  await expect(config).toBeVisible();
  await expect(page.getByRole("link", { name: "Registrar partida" })).toBeHidden();
  const menuInferior = page.getByRole("navigation", { name: "Navegação", exact: true });
  const registrarMenu = menuInferior.getByRole("link", { name: "Registrar" });
  await expect(registrarMenu).toBeVisible();
  await expect(registrarMenu).toHaveAttribute("href", `/campeonato/${SLUG}/partidas/nova`);

  // Compartilhar e Configurações seguem lado a lado, nessa ordem.
  const [c1, c2] = await Promise.all([compartilhar.boundingBox(), config.boundingBox()]);
  expect(Math.abs(c1!.y + c1!.height / 2 - (c2!.y + c2!.height / 2))).toBeLessThan(6);
  expect(c1!.x).toBeLessThan(c2!.x);

  await compartilhar.click();
  await expect(page.getByText("Link copiado!")).toBeVisible();
  const copiado = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiado).toBe(`${baseURL}/publico/demo`);
});

test("configurações usam a largura do desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`/campeonato/${SLUG}/configuracoes`);
  const main = page.getByRole("main");
  await expect(page.getByRole("heading", { level: 1, name: "Configurações" })).toBeVisible();
  const largura = (await main.boundingBox())!.width;
  expect(largura).toBeGreaterThan(900); // antes parava em ~576 px
  // Regras e jogadores ficam lado a lado.
  const regras = await page.getByRole("heading", { name: "Regras" }).boundingBox();
  const jogadores = await page.getByRole("heading", { name: "Jogadores", exact: true }).boundingBox();
  expect(jogadores!.x).toBeGreaterThan(regras!.x + 300);
});

test("configurações: escolher a cor muda a prévia da capa", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}/configuracoes`);
  const previa = page.getByTestId("cover-preview");
  const salvar = page.getByRole("button", { name: "Salvar capa" });
  await expect(salvar).toBeDisabled(); // nada mudou ainda
  await expect(page.getByText("Textura")).toHaveCount(0); // só cores

  await page.getByText("Cobre", { exact: true }).click();
  await expect(previa).toHaveCSS("background-color", "rgb(138, 75, 31)");
  await expect(salvar).toBeEnabled();

  // Em modo demonstração nada é gravado e o app avisa.
  await salvar.click();
  await expect(page.getByText("Modo demonstração: configure o Supabase")).toBeVisible(); // toast
});

test("ranking mostra evolução e fase dos jogadores, sem rolagem lateral em 390 px", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}`);
  await expect(page.getByRole("heading", { name: "Evolução do ranking" })).toBeVisible();
  const grafico = page.getByRole("img", { name: /Evolução de posição de 6 jogadores ao longo de 17 partidas/ });
  await expect(grafico).toBeVisible();

  // Alternar para pontos e destacar um jogador não quebra nada.
  await page.getByRole("button", { name: "Pontos", exact: true }).click();
  await expect(page.getByRole("img", { name: /Evolução de pontos/ })).toBeVisible();
  const bruno = page.getByRole("group", { name: "Destacar jogador" }).getByRole("button", { name: "Bruno" });
  await bruno.click();
  await expect(bruno).toHaveAttribute("aria-pressed", "true");

  // Fase dos jogadores: uma faixa por jogador, 5 resultados no celular (até 10 em tela larga).
  await expect(page.getByRole("heading", { name: "Fase dos jogadores" })).toBeVisible();
  const fase = page.getByRole("list", { name: /Resultado de cada jogador/ });
  await expect(fase.getByRole("listitem")).toHaveCount(6);
  await expect(fase.locator("[data-result]:visible")).toHaveCount(30);
  await expect(fase.getByRole("listitem").first()).toHaveAccessibleName(/Bruno: .*(vitória|derrota)/);
  const celula = await fase.locator("[data-result]:visible").first().boundingBox();
  expect(celula!.width).toBeGreaterThanOrEqual(30);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
  const largura = await page.getByRole("img", { name: /Evolução de pontos/ }).evaluate((el) => el.getBoundingClientRect().width);
  expect(largura).toBeLessThanOrEqual(390);
});

test("desktop: botão Registrar partida no topo, antes de Compartilhar e Configurações, e sem menu inferior", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`/campeonato/${SLUG}`);
  const registrar = page.getByRole("link", { name: "Registrar partida" });
  const compartilhar = page.getByRole("button", { name: "Compartilhar" });
  const config = page.getByRole("link", { name: "Configurações" }).first();
  await expect(registrar).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Navegação", exact: true })).toBeHidden();
  const [a, b, c] = await Promise.all([registrar.boundingBox(), compartilhar.boundingBox(), config.boundingBox()]);
  const centro = (box: { y: number; height: number }) => box.y + box.height / 2;
  for (const box of [b!, c!]) expect(Math.abs(centro(box) - centro(a!))).toBeLessThan(6);
  expect(a!.x).toBeLessThan(b!.x);
  expect(b!.x).toBeLessThan(c!.x);
});

test("placar ao vivo: botão de menos tira um ponto e para no zero", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}/partidas/demo-18`);
  const mais = page.getByRole("button", { name: "Mais um ponto para Zap" });
  const menos = page.getByRole("button", { name: "Menos um ponto para Zap" });
  const placarZap = page.locator("span[aria-live=polite]").first();
  await expect(mais).toBeVisible();
  await expect(menos).toBeDisabled(); // começa em 0

  // Toques antes da hidratação não contam: toca até o placar sair do zero.
  for (let i = 0; i < 20 && (await placarZap.innerText()) === "0"; i++) await mais.click();
  await mais.click();
  const antes = Number(await placarZap.innerText());
  expect(antes).toBeGreaterThanOrEqual(2);

  await menos.click();
  await expect(placarZap).toHaveText(String(antes - 1));
  // O outro time não é afetado.
  await expect(page.locator("span[aria-live=polite]").nth(1)).toHaveText("0");

  // Volta até zero e o botão desliga de novo.
  for (let i = 0; i < antes; i++) {
    if (await menos.isEnabled()) await menos.click();
  }
  await expect(placarZap).toHaveText("0");
  await expect(menos).toBeDisabled();
});

test("mão de onze aparece no topo e não desalinha os dois lados do placar", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}/partidas/demo-18`);
  const mais = page.getByRole("button", { name: "Mais um ponto para Zap" });
  const copas = page.getByRole("button", { name: "Mais um ponto para Copas" });
  const placarZap = page.locator("span[aria-live=polite]").first();
  await expect(mais).toBeVisible();

  // Posição na página (e não na janela): clicar rola a tela e mudaria a medida da janela.
  const naPagina = async (el: typeof mais) => (await el.boundingBox())!.y + (await page.evaluate(() => window.scrollY));
  const antes = [await naPagina(mais), await naPagina(copas)];
  expect(Math.abs(antes[0] - antes[1])).toBeLessThan(1);

  // Toques antes da hidratação não contam: toca até o placar sair do zero e segue até 11.
  for (let i = 0; i < 20 && (await placarZap.innerText()) === "0"; i++) await mais.click();
  while (Number(await placarZap.innerText()) < 11) await mais.click();

  const aviso = page.getByRole("status").filter({ hasText: "Onze · Zap" });
  await expect(aviso).toBeVisible();

  // Tira o mouse de cima do botão: o hover aumenta o botão em 4% e mudaria a medida.
  await page.mouse.move(0, 0);
  await page.waitForTimeout(400);

  // Os dois botões continuam na mesma altura e nenhum se moveu por causa do aviso.
  const depois = [await naPagina(mais), await naPagina(copas)];
  expect(Math.abs(depois[0] - depois[1])).toBeLessThan(1);
  expect(Math.abs(depois[0] - antes[0])).toBeLessThan(1);
});

test("fim de partida abre um diálogo no padrão do site, com Fechar e Ver ranking", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}/partidas/demo-18`);
  const mais = page.getByRole("button", { name: "Mais um ponto para Zap" });
  const placarZap = page.locator("span[aria-live=polite]").first();
  await expect(mais).toBeVisible();
  for (let i = 0; i < 20 && (await placarZap.innerText()) === "0"; i++) await mais.click();
  while (!(await page.getByRole("dialog", { name: /venceu/ }).isVisible())) await mais.click();

  const dialogo = page.getByRole("dialog", { name: /Zap venceu/ });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.getByText("Fim de partida")).toBeVisible();
  await expect(dialogo.getByText("12 × 0")).toBeVisible();
  await expect(dialogo.getByRole("link", { name: "Ver ranking" })).toHaveAttribute("href", `/campeonato/${SLUG}`);

  // Fechar volta ao placar e deixa só a faixa verde lisa (sem textura) com o resultado.
  await dialogo.getByRole("button", { name: "Fechar" }).click();
  await expect(dialogo).toHaveCount(0);
  const faixa = page.getByRole("status").filter({ hasText: "Zap venceu 12 × 0" });
  await expect(faixa).toBeVisible();
  expect(await faixa.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe("none");
});

test("truco: pede 3, 6, 9 e 12; o toque vale o que está em disputa e depois volta a 1", async ({ page }) => {
  await page.goto(`/campeonato/${SLUG}/partidas/demo-18`);
  const placarZap = page.locator("span[aria-live=polite]").first();
  const truco = page.getByRole("button", { name: /Truco! · 3 pontos/ });
  await expect(truco).toBeVisible();
  for (let i = 0; i < 20 && !(await page.getByRole("button", { name: /Seis! · 6 pontos/ }).isVisible()); i++) await truco.click();
  await page.getByRole("button", { name: /Seis! · 6 pontos/ }).click();
  await page.getByRole("button", { name: /Nove! · 9 pontos/ }).click();
  await expect(page.getByRole("button", { name: /Doze! · 12 pontos/ })).toBeVisible();
  await page.getByRole("button", { name: /Correr · 6 pontos/ }).click(); // volta ao valor anterior (6)
  await expect(page.getByRole("button", { name: /Nove! · 9 pontos/ })).toBeEnabled(); // dá para pedir truco de novo
  await page.getByRole("button", { name: "Mais 6 pontos para Zap" }).click();
  await expect(placarZap).toHaveText("6");
  await expect(page.getByRole("button", { name: "Mais um ponto para Zap" })).toBeVisible(); // mão volta a valer 1
  await page.getByRole("button", { name: "Menos um ponto para Zap" }).click();
  await expect(placarZap).toHaveText("5");
});
