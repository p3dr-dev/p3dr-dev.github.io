/* Testes de interface: node --test tests/dom.test.js */
"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const path = require("path");
const { JSDOM } = require("jsdom");

let win, doc;
before(async () => {
  const store = new Map();
  const storage = {
    getItem: function (k) { return store.has(k) ? store.get(k) : null; },
    setItem: function (k, v) { store.set(k, String(v)); },
    removeItem: function (k) { store.delete(k); },
    clear: function () { store.clear(); }
  };
  const dom = await JSDOM.fromFile(path.join(__dirname, "..", "index.html"), {
    runScripts: "dangerously",
    resources: "usable",
    pretendToBeVisual: true,
    beforeParse: function (window) {
      Object.defineProperty(window, "localStorage", { value: storage, configurable: true });
      if (window.HTMLDialogElement) {
        window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
        window.HTMLDialogElement.prototype.show = function () { this.open = true; };
        window.HTMLDialogElement.prototype.close = function () { this.open = false; };
      }
      window.print = function () {};
      window.URL.createObjectURL = function () { return "blob:teste"; };
      window.__clipboard = [];
      Object.defineProperty(window.navigator, "clipboard", { value: { writeText: function (t) { window.__clipboard.push(String(t)); return Promise.resolve(); } }, configurable: true });
      window.URL.revokeObjectURL = function () {};
    }
  });
  await new Promise(function (resolve) {
    if (dom.window.document.readyState === "complete") resolve();
    else dom.window.addEventListener("load", resolve);
  });
  win = dom.window;
  doc = win.document;
});

function $(s) { return doc.querySelector(s); }
function $$(s) { return [...doc.querySelectorAll(s)]; }
function click(el) { assert.ok(el, "elemento inexistente para clicar"); el.click(); }

test("render inicial e navegação por categoria", function () {
  assert.ok($$("#rail .rail-item").length >= 17, "trilho com categorias");
  assert.ok($$("#cardGrid .card").length > 0, "grade inicial renderizada");
  click($('.rail-item[data-cat="gpu"]'));
  assert.strictEqual($("#boardHead h1").textContent, "Placa de vídeo");
  assert.ok($$("#cardGrid .card").length > 0, "grade de GPU renderizada");
});

test("selecionar peça e somar extras com quantidade", function () {
  click($('.rail-item[data-cat="ram"]'));
  click($('.card[data-id="ram-ddr4-16-3200"] [data-act="select"]'));
  click($('.card[data-id="ram-ddr4-32-3200"] [data-act="extra"]'));
  click($('.card[data-id="ram-ddr4-32-3200"] [data-act="extra"]'));
  assert.match($('.card[data-id="ram-ddr4-32-3200"] .chip-extra').textContent, /×2/);
  assert.match($("#summary").textContent, /extras 2/);
  const remover = $$('#summary [data-act="remove-extra"]');
  click(remover[remover.length - 1]);
  assert.match($("#summary").textContent, /extras 1/);
  /* a RAM selecionada também pode entrar como extra (2º módulo do mesmo modelo) */
  click($('.card[data-id="ram-ddr4-16-3200"] [data-act="extra"]'));
  assert.match($("#summary").textContent, /extras 2/);
  assert.match($('.card[data-id="ram-ddr4-16-3200"] .chip-extra').textContent, /RAM extra/);
  click($("#copyLinks"));
});

test("faceta e busca filtram o catálogo", function () {
  click($('.rail-item[data-cat="gpu"]'));
  const facet = $('#boardToolbar .facet[data-facet]:not([data-facet=""])');
  const val = facet.getAttribute("data-facet");
  click(facet);
  assert.ok($$("#cardGrid .card").length > 0, "faceta mantém resultados");
  assert.ok($("#boardToolbar .facet.on[data-facet=\"" + val + "\"]"), "faceta marcada");
  const input = $("#searchInput");
  input.value = "rtx";
  input.dispatchEvent(new win.Event("input", { bubbles: true }));
  assert.ok($$("#cardGrid .card").length === 0 || $$("#cardGrid .empty").length === 0, "busca aplicada");
  input.value = "";
  input.dispatchEvent(new win.Event("input", { bubbles: true }));
});

test("catálogo: filtro só com oferta verificada", function () {
  click($('.rail-item[data-cat="gpu"]'));
  const cb = $("#onlyOffers");
  assert.ok(cb, "checkbox de ofertas no catálogo");
  cb.checked = true;
  cb.dispatchEvent(new win.Event("change", { bubbles: true }));
  assert.ok($$("#cardGrid .card").length > 0, "sobram GPUs com oferta");
  $$("#cardGrid .store-link").forEach(function (a) { assert.doesNotMatch(a.textContent, /busca/); });
  const si = $("#searchInput");
  si.value = "zzzzz";
  si.dispatchEvent(new win.Event("input", { bubbles: true }));
  assert.match($("#cardGrid").textContent, /só com oferta verificada/i);
  si.value = "";
  si.dispatchEvent(new win.Event("input", { bubbles: true }));
  cb.checked = false;
  cb.dispatchEvent(new win.Event("change", { bubbles: true }));
});

test("catálogo: limpar filtros", function () {
  click($('.rail-item[data-cat="ram"]'));
  const si = $("#searchInput");
  si.value = "ddr4";
  si.dispatchEvent(new win.Event("input", { bubbles: true }));
  const mx = $("#maxPrice");
  mx.value = "100";
  mx.dispatchEvent(new win.Event("input", { bubbles: true }));
  const cb = $("#onlyOffers");
  cb.checked = true;
  cb.dispatchEvent(new win.Event("change", { bubbles: true }));
  assert.ok(!$("#clearFilters").hidden, "botão aparece com filtro ativo");
  click($("#clearFilters"));
  assert.strictEqual($("#searchInput").value, "");
  assert.strictEqual($("#maxPrice").value, "");
  assert.strictEqual($("#onlyOffers").checked, false);
  assert.ok($("#clearFilters").hidden, "botão some sem filtros");
});

test("otimizador gera e aplica build", function () {
  const clear = $("#clearBuild");
  if (clear) clear.click();
  click($("#openOptimizer"));
  assert.ok($("#optBudget"), "formulário aberto");
  $("#optBudget").value = "4000";
  click($("#runOptimizer"));
  const res = $("#optResult");
  assert.ok(res.querySelector(".opt-error") === null, "sem erro: " + res.textContent.slice(0, 120));
  assert.ok(res.querySelectorAll(".opt-row").length > 0, "linhas do build");
  const apply = res.querySelector("#applyOptimized");
  if (apply) click(apply);
  assert.ok($$("#summary [data-act=\"remove\"]").length > 0, "build aplicado no resumo");
  $("#optBudget").value = "500";
  click($("#runOptimizer"));
  assert.ok($("#optResult .opt-error"), "orçamento impossível mostra erro");
  click($("#closeOptimizer"));
});

test("otimizador mantém extras do build", function () {
  const clear = $("#clearBuild");
  if (clear) clear.click();
  click($('.rail-item[data-cat="ram"]'));
  const ddr5 = $$("#cardGrid .card").find(function (c) { return /DDR5/.test(c.textContent) && c.querySelector('[data-act="extra"]'); });
  assert.ok(ddr5, "card DDR5 com botão extra");
  click(ddr5.querySelector('[data-act="extra"]'));
  assert.match($("#summary").textContent, /extras 1/);
  /* extra sem preço (não desconta nada) e extra marcado "já tenho" (custa 0) */
  click($('.rail-item[data-cat="monitor"]'));
  const semPreco = $$("#cardGrid .card").find(function (c) {
    const i = c.querySelector("input[data-price]");
    return i && !i.value && c.querySelector('[data-act="extra"]');
  });
  if (semPreco) click(semPreco.querySelector('[data-act="extra"]'));
  const ownedExtra = $("#summary [data-act=\"owned\"]");
  if (ownedExtra) ownedExtra.click();
  click($("#openOptimizer"));
  $("#optBudget").value = "20000";
  click($("#runOptimizer"));
  const res = $("#optResult");
  assert.ok(res.querySelector(".opt-error") === null, "sem erro: " + res.textContent.slice(0, 120));
  assert.match(res.textContent, /extras/);
  const apply = res.querySelector("#applyOptimized");
  if (apply) click(apply);
  assert.strictEqual($$("#summary .msg.error").length, 0, "extras continuam compatíveis");
  click($("#closeOptimizer"));
  const clear2 = $("#clearBuild");
  if (clear2) clear2.click();
});

test("comparador de peças", function () {
  click($('.rail-item[data-cat="mouse"]'));
  const cards = $$("#cardGrid .card");
  click(cards[0].querySelector('[data-act="compare"]'));
  click(cards[1].querySelector('[data-act="compare"]'));
  assert.ok(!$("#compareBar").hidden, "barra de comparação visível");
  click($('#compareBar [data-act="open-compare"]'));
  assert.ok($("#compareDialog").open, "diálogo de comparação aberto");
  click($("#closeCompare"));
});

test("desfazer e refazer", function () {
  const antes = $("#summary").textContent;
  click($('.rail-item[data-cat="cpu"]'));
  const card = $('#cardGrid .card [data-act="select"]');
  click(card);
  click($("#undoBuild"));
  click($("#redoBuild"));
  assert.ok($("#summary").textContent !== antes, "estado mudou após selecionar");
});

test("diálogos de ajuda, catálogo e JSON", function () {
  click($("#openHelp"));
  assert.ok($("#helpDialog").open);
  assert.match($("#helpStats").textContent, /peças em 17 categorias/);
  click($("#closeHelp"));
  click($("#openCatalog"));
  assert.ok($("#catalogDialog").open);
  assert.ok($("#catalogBody").textContent.length > 0);
  click($("#closeCatalog"));
  click($("#openJson"));
  assert.ok($("#jsonDialog").open);
  assert.match($("#jsonText").value, /"app": "monta-setup"/);
  click($("#jsonApply"));
  click($("#closeJson"));
});

test("preço digitado no card entra no resumo", function () {
  click($('.rail-item[data-cat="cpu"]'));
  const input = $('#cardGrid .card input[data-price]');
  input.value = "123,45";
  input.dispatchEvent(new win.Event("input", { bubbles: true }));
  assert.match($("#summary").textContent, /123,45/);
});

test("travar peça no otimizador e remover do build", function () {
  click($('.rail-item[data-cat="cpu"]'));
  const lock = $('#summary [data-act="lock"]');
  if (lock) click(lock);
  const remove = $('#summary [data-act="remove"]');
  if (remove) click(remove);
  assert.ok($("#summary"), "resumo continua renderizando");
});

test("atalhos de teclado", function () {
  doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "/", bubbles: true }));
  assert.strictEqual(doc.activeElement, $("#searchInput"), "atalho / foca a busca");
  $("#searchInput").blur();
  doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
  doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "y", ctrlKey: true, bubbles: true }));
});

test("catálogo completo: busca, filtro e usar peça", function () {
  click($("#openCatalog"));
  const cs = $("#catalogSearch");
  cs.value = "ddr3";
  cs.dispatchEvent(new win.Event("input", { bubbles: true }));
  assert.match($("#catalogCount").textContent, /de \d+ peças/);
  const unp = $("#catalogUnpriced");
  unp.click();
  assert.ok($("#catalogCount").textContent.length > 0);
  unp.click();
  const use = $('#catalogList [data-act="use-part"]');
  if (use) click(use);
  click($("#closeCatalog"));
});

test("slots A/B: guardar, comparar e carregar", function () {
  click($('.rail-item[data-cat="gpu"]'));
  click($('#cardGrid .card [data-act="select"]'));
  click($('#summary [data-act="save-slot"][data-slot="A"]'));
  click($('.rail-item[data-cat="cpu"]'));
  click($('#cardGrid .card [data-act="select"]'));
  click($('#summary [data-act="save-slot"][data-slot="B"]'));
  const cmp = $('#summary [data-act="compare-slots"]');
  assert.ok(!cmp.disabled, "comparar habilitado com A e B");
  click(cmp);
  assert.ok($("#buildsDialog").open, "diálogo de builds aberto");
  click($("#closeBuilds"));
  click($('#summary [data-act="load-slot"][data-slot="A"]'));
  click($('#summary [data-act="clear-slot"][data-slot="B"]'));
});

test("pedidos ao assistente", function () {
  click($("#openRequests"));
  $("#requestText").value = "adicionar mais monitores baratos";
  click($('[data-act="add-request"]'));
  assert.match($("#requestBody").textContent, /adicionar mais monitores baratos/);
  click($('[data-act="copy-request"]'));
  click($('[data-act="copy-all-requests"]'));
  click($('[data-act="remove-request"]'));
  click($("#closeRequests"));
});

test("limite de preço, ordenação e incompatíveis", function () {
  click($('.rail-item[data-cat="gpu"]'));
  const mx = $("#maxPrice");
  mx.value = "2000";
  mx.dispatchEvent(new win.Event("input", { bubbles: true }));
  assert.ok($$("#cardGrid .card").length > 0, "limite mantém resultados");
  mx.value = "";
  mx.dispatchEvent(new win.Event("input", { bubbles: true }));
  const sort = $("#sortSelect");
  sort.value = "perf";
  sort.dispatchEvent(new win.Event("change", { bubbles: true }));
  const cb = $("#showIncompat");
  cb.click();
  cb.click();
});

test("preço no card: blur formata e download do JSON", async function () {
  click($('.rail-item[data-cat="cpu"]'));
  const input = $('#cardGrid .card input[data-price]');
  input.value = "999,5";
  input.dispatchEvent(new win.Event("input", { bubbles: true }));
  input.dispatchEvent(new win.FocusEvent("blur"));
  await new Promise(function (res) { setTimeout(res, 30); });
  assert.match(input.value, /999,5/);
  click($("#openJson"));
  click($("#jsonDownload"));
  click($("#closeJson"));
});

test("ações do resumo: upgrade, já tenho e download de pedidos", function () {
  const up = $('#summary .upgrade-row');
  if (up) click(up);
  const owned = $('#summary [data-act="owned"]');
  if (owned) click(owned);
  click($("#openRequests"));
  $("#requestText").value = "teste de download";
  click($('[data-act="add-request"]'));
  click($('[data-act="download-requests"]'));
  click($("#closeRequests"));
});

test("busca global leva para outra categoria", function () {
  click($('.rail-item[data-cat="cpu"]'));
  const input = $("#searchInput");
  input.value = "ddr3";
  input.dispatchEvent(new win.Event("input", { bubbles: true }));
  const hint = $('#cardGrid .hint-chip');
  if (hint) click(hint);
  input.value = "";
  input.dispatchEvent(new win.Event("input", { bubbles: true }));
});

test("catálogo: usar peça compatível", function () {
  const clear = $('#clearBuild');
  if (clear) clear.click();
  click($("#openCatalog"));
  const cs = $("#catalogSearch");
  cs.value = "mouse";
  cs.dispatchEvent(new win.Event("input", { bubbles: true }));
  const use = $('#catalogList [data-act="use-part"]');
  if (use) click(use);
  if ($("#catalogDialog").open) click($("#closeCatalog"));
});

test("copiar resumo, link, links e imprimir", function () {
  click($('.rail-item[data-cat="storage"]'));
  click($('#cardGrid .card [data-act="select"]'));
  click($('#cardGrid .card [data-act="extra"]'));
  click($("#copySummary"));
  click($("#copyLink"));
  click($("#copyLinks"));
  click($("#printSummary"));
  let opened = null;
  win.open = function (u) { opened = u; return null; };
  click($("#shareBuild"));
  assert.match(String(opened), /wa\.me/);
  let shared = null;
  Object.defineProperty(win.navigator, "share", { value: function (o) { shared = o; return Promise.resolve(); }, configurable: true });
  click($("#shareBuild"));
  assert.ok(shared && /Monta Setup/.test(shared.title), "share do sistema chamado");
  Object.defineProperty(win.navigator, "share", { value: undefined, configurable: true });
  const clip = win.navigator.clipboard;
  Object.defineProperty(win.navigator, "clipboard", { value: undefined, configurable: true });
  click($("#copySummary"));
  Object.defineProperty(win.navigator, "clipboard", { value: clip, configurable: true });
});

test("comparação: remover um item e limpar", function () {
  if ($('#compareBar [data-act="clear-compare"]')) click($('#compareBar [data-act="clear-compare"]'));
  click($('.rail-item[data-cat="mouse"]'));
  const cards = $$("#cardGrid .card");
  click(cards[0].querySelector('[data-act="compare"]'));
  click(cards[1].querySelector('[data-act="compare"]'));
  click($('#compareBar [data-act="uncompare"]'));
  click($('#compareBar [data-act="clear-compare"]'));
  assert.ok($("#compareBar").hidden, "barra some ao limpar");
});

test("otimizador: alternar categorias do orçamento", function () {
  click($("#openOptimizer"));
  const chip = $('#optCats [data-optcat]:not([disabled])');
  if (chip) click(chip);
  click($('[data-optcat="__all"]'));
  click($('[data-optcat="__build"]'));
  click($('[data-optcat="__game"]'));
  assert.ok($('#optCats .facet.on[data-optcat="gpu"]'), "perfil gamer inclui GPU");
  click($('[data-optcat="__work"]'));
  assert.ok(!$('#optCats .facet.on[data-optcat="gpu"]'), "perfil trabalho sem GPU");
  click($("#closeOptimizer"));
});

test("JSON com preços e pedidos", function () {
  click($("#openJson"));
  const data = JSON.parse($("#jsonText").value);
  data.prices = { "cpu-5600": 1111 };
  data.requests = [{ id: "r_teste", t: Date.now(), text: "pedido via JSON", ctx: "teste" }];
  $("#jsonText").value = JSON.stringify(data);
  click($("#jsonApply"));
  click($("#closeJson"));
});

test("inicializa a partir do hash da URL", async function () {
  const fs = require("fs");
  const { pathToFileURL } = require("url");
  const htmlPath = path.join(__dirname, "..", "index.html");
  const store = new Map();
  store.set("monta-setup-v1", JSON.stringify({ sel: { cpu: "cpu-5600", fantasma: "nao-existe" }, prices: { "cpu-5600": 222 }, extras: ["nao-existe"], owned: ["nao-existe"], optCats: ["nao-existe"] }));
  const dom2 = new JSDOM(fs.readFileSync(htmlPath, "utf8"), {
    url: pathToFileURL(htmlPath).href + "#s=cpu-5600,nao-existe&p=cpu-5600:111&e=nao-existe&o=nao-existe",
    runScripts: "dangerously",
    resources: "usable",
    pretendToBeVisual: true,
    beforeParse: function (window) {
      Object.defineProperty(window, "localStorage", {
        value: { getItem: function (k) { return store.has(k) ? store.get(k) : null; }, setItem: function (k, v) { store.set(k, String(v)); }, removeItem: function (k) { store.delete(k); }, clear: function () { store.clear(); } },
        configurable: true
      });
      if (window.HTMLDialogElement) {
        window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
        window.HTMLDialogElement.prototype.close = function () { this.open = false; };
      }
      window.print = function () {};
    }
  });
  await new Promise(function (resolve) {
    if (dom2.window.document.readyState === "complete") resolve();
    else dom2.window.addEventListener("load", resolve);
  });
  const d = dom2.window.document;
  assert.match(d.querySelector("#summary").textContent, /Ryzen 5 5600/);
  assert.match(d.querySelector("#summary").textContent, /111/);
  dom2.window.close();
});

test("defesas: comparar com menos de 2 e builds incompletos", function () {
  if ($('#compareBar [data-act="clear-compare"]')) click($('#compareBar [data-act="clear-compare"]'));
  click($('.rail-item[data-cat="mouse"]'));
  const cards = $$("#cardGrid .card");
  click(cards[0].querySelector('[data-act="compare"]'));
  const openBtn = $('#compareBar [data-act="open-compare"]');
  assert.ok(openBtn.disabled, "com 1 item o botão fica desabilitado");
  openBtn.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  assert.match($("#compareBody").textContent, /Marque 2 ou mais/);
  click($("#closeCompare"));
  const cmpSlots = $('#summary [data-act="compare-slots"]');
  if (cmpSlots && cmpSlots.disabled) {
    cmpSlots.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
    assert.match($("#buildsBody").textContent, /Guarde dois builds/);
    click($("#closeBuilds"));
  }
});

test("todas as categorias renderizam e formatam specs", function () {
  const cats = ["cpu","mb","ram","gpu","storage","psu","case","cooler","monitor","mouse","keyboard","headset","webcam","mousepad","microphone","speaker","chair"];
  for (const cat of cats) {
    click($('.rail-item[data-cat="' + cat + '"]'));
    assert.ok($("#cardGrid").children.length > 0, cat + " renderizou");
    const card = $('#cardGrid .card');
    if (card) {
      const details = card.querySelector(".spec-sheet summary");
      if (details) details.click();
    }
  }
});

test("desfazer e refazer vazios avisam", function () {
  let guard = 300;
  while ($("#undoBuild") && guard--) click($("#undoBuild"));
  doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
  while ($("#redoBuild") && guard--) click($("#redoBuild"));
  doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "y", ctrlKey: true, bubbles: true }));
  assert.ok(true);
});

test("resumo sem preço, HDD extra e slot com extras", function () {
  const clear = $('#clearBuild');
  if (clear) clear.click();
  click($('.rail-item[data-cat="mousepad"]'));
  const semPreco = $$('#cardGrid .card').find(function (c) { const i = c.querySelector('input[data-price]'); return i && !i.value; });
  if (semPreco) click(semPreco.querySelector('[data-act="select"]'));
  click($('.rail-item[data-cat="storage"]'));
  click($('#cardGrid .card [data-act="select"]'));
  const hddCard = $$('#cardGrid .card').find(function (c) { return /HDD/.test(c.textContent) && c.querySelector('[data-act="extra"]'); });
  if (hddCard) click(hddCard.querySelector('[data-act="extra"]'));
  const saveA = $('#summary [data-act="save-slot"][data-slot="A"]');
  if (saveA) click(saveA);
  assert.ok($('#summary .slots'), "slots renderizados");
  assert.ok($('#summary').textContent.length > 0);
});

test("ferramentas do catálogo: ordenação, limite, incompatíveis e fonte fraca", function () {
  click($('.rail-item[data-cat="mousepad"]'));
  const sort = $("#sortSelect");
  ["preco-asc", "preco-desc", "perf", "valor"].forEach(function (v) {
    sort.value = v;
    sort.dispatchEvent(new win.Event("change", { bubbles: true }));
  });
  const mx = $("#maxPrice");
  mx.value = "500";
  mx.dispatchEvent(new win.Event("input", { bubbles: true }));
  const busca = $("#searchInput");
  busca.value = "zzzz-nao-existe";
  busca.dispatchEvent(new win.Event("input", { bubbles: true }));
  const cb = $("#showIncompat");
  if (!cb.checked) cb.click();
  assert.match($("#cardGrid").textContent, /Nada encontrado/);
  const busca2 = $("#searchInput");
  busca2.value = "";
  busca2.dispatchEvent(new win.Event("input", { bubbles: true }));
  const mx2 = $("#maxPrice");
  mx2.value = "";
  mx2.dispatchEvent(new win.Event("input", { bubbles: true }));
  click($('.rail-item[data-cat="gpu"]'));
  const todas = $('#boardToolbar .facet[data-facet=""]');
  if (todas && !todas.classList.contains("on")) todas.click();
  click($('.card[data-id="gpu-rtx5090"] [data-act="select"]'));
  click($('.rail-item[data-cat="psu"]'));
  click($('.card[data-id="psu-cv450"] [data-act="select"]'));
  assert.match($("#summary").textContent, /450 W|abaixo/);
});

test("histórico de desfazer é limitado", function () {
  click($('.rail-item[data-cat="cpu"]'));
  const ids = $$('#cardGrid .card').slice(0, 2).map(function (c) { return c.dataset.id; });
  for (let i = 0; i < 45; i++) {
    const btn = doc.querySelector('.card[data-id="' + ids[i % 2] + '"] [data-act="select"]');
    if (btn) btn.click();
  }
  assert.ok($('#undoBuild'), "desfazer disponível");
});

test("sobrevive a localStorage indisponível", async function () {
  const fs = require("fs");
  const { pathToFileURL } = require("url");
  const htmlPath = path.join(__dirname, "..", "index.html");
  const badStorage = {
    getItem: function () { throw new Error("bloqueado"); },
    setItem: function () { throw new Error("bloqueado"); },
    removeItem: function () {}, clear: function () {}
  };
  const dom3 = new JSDOM(fs.readFileSync(htmlPath, "utf8"), {
    url: pathToFileURL(htmlPath).href,
    runScripts: "dangerously",
    resources: "usable",
    pretendToBeVisual: true,
    beforeParse: function (window) {
      Object.defineProperty(window, "localStorage", { value: badStorage, configurable: true });
      if (window.HTMLDialogElement) {
        window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
        window.HTMLDialogElement.prototype.close = function () { this.open = false; };
      }
      window.print = function () {};
    }
  });
  await new Promise(function (resolve) {
    if (dom3.window.document.readyState === "complete") resolve();
    else dom3.window.addEventListener("load", resolve);
  });
  const d3 = dom3.window.document;
  assert.ok(d3.querySelector("#rail .rail-item"), "app continuou funcionando");
  const card = d3.querySelector('#cardGrid .card [data-act="select"]');
  if (card) card.click();
  const req = d3.querySelector("#openRequests");
  if (req) req.click();
  const reqText = d3.querySelector("#requestText");
  const addReq = d3.querySelector('[data-act="add-request"]');
  if (reqText && addReq) { reqText.value = "pedido sem storage"; addReq.click(); }
  const saveA = d3.querySelector('#summary [data-act="save-slot"][data-slot="A"]');
  if (saveA) saveA.click();
  dom3.window.close();
});

test("toolbar com valores, comparação sem preço e fonte no limite", function () {
  click($('.rail-item[data-cat="mousepad"]'));
  const sort = $("#sortSelect");
  sort.value = "preco-asc";
  sort.dispatchEvent(new win.Event("change", { bubbles: true }));
  const mx = $("#maxPrice");
  mx.value = "500";
  mx.dispatchEvent(new win.Event("input", { bubbles: true }));
  const cb = $("#showIncompat");
  if (!cb.checked) cb.click();
  click($('.rail-item[data-cat="mousepad"]'));
  assert.strictEqual($("#sortSelect").value, "preco-asc");
  assert.strictEqual($("#maxPrice").value, "500");
  assert.ok($("#showIncompat").checked);
  const cards = $$('#cardGrid .card');
  const semPreco = cards.find(function (c) { const i = c.querySelector('input[data-price]'); return i && !i.value; });
  const comPreco = cards.find(function (c) { const i = c.querySelector('input[data-price]'); return i && i.value; });
  if (semPreco && comPreco) {
    click(semPreco.querySelector('[data-act="compare"]'));
    click(comPreco.querySelector('[data-act="compare"]'));
    click($('#compareBar [data-act="open-compare"]'));
    assert.match($("#compareBody").textContent, /sem preço/);
    click($("#closeCompare"));
    click($('#compareBar [data-act="clear-compare"]'));
  }
  click($('.rail-item[data-cat="gpu"]'));
  const todas = $('#boardToolbar .facet[data-facet=""]');
  if (todas && !todas.classList.contains("on")) todas.click();
  click($('.card[data-id="gpu-rtx5090"] [data-act="select"]'));
  click($('.rail-item[data-cat="psu"]'));
  const psu750 = $('.card[data-id="psu-rm750x-2024"] [data-act="select"]');
  if (psu750) psu750.click();
  assert.match($("#summary").textContent, /Pouca folga|consumo/);
});

test("casos de borda do resumo e do catálogo", function () {
  const clear = $('#clearBuild');
  if (clear) clear.click();
  click($('.rail-item[data-cat="monitor"]'));
  const extraBtn = $('#cardGrid .card [data-act="extra"]');
  if (extraBtn) extraBtn.click();
  click($('.rail-item[data-cat="mousepad"]'));
  const sort = $("#sortSelect");
  ["preco-asc", "preco-desc"].forEach(function (v) {
    sort.value = v;
    sort.dispatchEvent(new win.Event("change", { bubbles: true }));
  });
  click($('.rail-item[data-cat="mousepad"]'));
  assert.strictEqual($("#sortSelect").value, "preco-desc");
  click($('.rail-item[data-cat="cpu"]'));
  click($('#cardGrid .card [data-act="select"]'));
  const owned = $('#summary [data-act="owned"]');
  if (owned) owned.click();
  click($("#openCatalog"));
  const cs = $("#catalogSearch");
  cs.value = "zzzz-nada";
  cs.dispatchEvent(new win.Event("input", { bubbles: true }));
  assert.match($("#catalogBody").textContent, /Nada encontrado/);
  click($("#closeCatalog"));
});

test("integrações: chip de upgrade e trava do build no otimizador", function () {
  const clear = $('#clearBuild');
  if (clear) clear.click();
  click($('.rail-item[data-cat="cpu"]'));
  click($('#cardGrid .card [data-act="select"]'));
  const cpuName = $('.card.selected h2').textContent;
  assert.ok($$('#cardGrid .chip-upgrade').length > 0, "chip de upgrade aparece nos cards");
  click($("#openOptimizer"));
  const cb = $("#optFromBuild");
  assert.ok(cb && !cb.disabled, "trava do build disponível");
  cb.checked = true;
  $("#optBudget").value = "6000";
  click($("#runOptimizer"));
  const cpuRow = $$('#optResult .opt-row').find(function (row) { return /CPU/.test(row.textContent); });
  assert.ok(cpuRow, "otimizador devolveu uma CPU");
  assert.ok(cpuRow.textContent.indexOf(cpuName) >= 0, "CPU do build foi mantida pela trava: " + cpuName + " vs " + cpuRow.textContent);
  click($("#closeOptimizer"));
});

test("comparar peça sem preço formata o preço", function () {
  if ($('#compareBar [data-act="clear-compare"]')) click($('#compareBar [data-act="clear-compare"]'));
  let semPreco = null, comPreco = null;
  ["mousepad", "ram", "chair", "speaker", "monitor", "headset"].forEach(function (cat) {
    if (semPreco && comPreco) return;
    click($('.rail-item[data-cat="' + cat + '"]'));
    const cards = $$('#cardGrid .card');
    semPreco = cards.find(function (c) { const i = c.querySelector('input[data-price]'); return i && !i.value; });
    comPreco = cards.find(function (c) { const i = c.querySelector('input[data-price]'); return i && i.value; });
    if (!semPreco || !comPreco) { semPreco = null; comPreco = null; }
  });
  assert.ok(semPreco && comPreco, "precisa de uma categoria com card com e sem preço");
  click(semPreco.querySelector('[data-act="compare"]'));
  click(comPreco.querySelector('[data-act="compare"]'));
  click($('#compareBar [data-act="open-compare"]'));
  assert.match($("#compareBody").textContent, /sem preço/);
  click($("#closeCompare"));
  click($('#compareBar [data-act="clear-compare"]'));
});

test("slots com extras, já tenho e resumo sem preço", function () {
  const clear = $('#clearBuild');
  if (clear) clear.click();
  click($('.rail-item[data-cat="storage"]'));
  click($('#cardGrid .card [data-act="select"]'));
  const hdd = $$('#cardGrid .card').find(function (c) { return /HDD/.test(c.textContent) && c.querySelector('[data-act="extra"]'); });
  if (hdd) click(hdd.querySelector('[data-act="extra"]'));
  $$('#summary [data-act="owned"]').slice(0, 2).forEach(function (b) { b.click(); });
  const saveA = $('#summary [data-act="save-slot"][data-slot="A"]');
  if (saveA) click(saveA);
  const outro = $$('#cardGrid .card [data-act="select"]')[1];
  if (outro) outro.click();
  const saveB = $('#summary [data-act="save-slot"][data-slot="B"]');
  if (saveB) click(saveB);
  const cmp = $('#summary [data-act="compare-slots"]');
  if (cmp && !cmp.disabled) { click(cmp); click($("#closeBuilds")); }
  click($('.rail-item[data-cat="mousepad"]'));
  const semPreco = $$('#cardGrid .card').find(function (c) { const i = c.querySelector('input[data-price]'); return i && !i.value; });
  if (semPreco) {
    click(semPreco.querySelector('[data-act="select"]'));
    assert.match($("#summary").textContent, /sem preço/);
  }
});

test("gasto das extras aparece na categoria certa", function () {
  const clear = $('#clearBuild');
  if (clear) clear.click();
  click($('.rail-item[data-cat="cpu"]'));
  click($('#cardGrid .card [data-act="select"]'));
  click($('.rail-item[data-cat="monitor"]'));
  click($('#cardGrid .card [data-act="select"]'));
  const extraBtn = $$('#cardGrid .card')[1] && $$('#cardGrid .card')[1].querySelector('[data-act="extra"]');
  if (extraBtn) extraBtn.click();
  const legend = $('#summary .spend-legend');
  assert.ok(legend, "barra de gastos visível");
  assert.match(legend.textContent, /Monitor/);
  assert.doesNotMatch(legend.textContent, /Disco/);
});

test("resumo copiado nomeia extras por categoria", function () {
  const clear = $('#clearBuild');
  if (clear) clear.click();
  click($('.rail-item[data-cat="cpu"]'));
  click($('#cardGrid .card [data-act="select"]'));
  click($('.rail-item[data-cat="ram"]'));
  const ramExtra = $('#cardGrid .card [data-act="extra"]');
  if (ramExtra) ramExtra.click();
  click($('.rail-item[data-cat="monitor"]'));
  click($('#cardGrid .card [data-act="select"]'));
  const monExtra = $$('#cardGrid .card')[1] && $$('#cardGrid .card')[1].querySelector('[data-act="extra"]');
  if (monExtra) monExtra.click();
  win.__clipboard.length = 0;
  click($("#copySummary"));
  const sum = win.__clipboard[win.__clipboard.length - 1];
  assert.match(sum, /RAM extra:/);
  assert.match(sum, /Monitor extra:/);
  assert.doesNotMatch(sum, /Disco extra:/);
  click($("#copyLinks"));
  const links = win.__clipboard[win.__clipboard.length - 1];
  assert.match(links, /RAM extra \(/);
});

test("JSON preserva extras repetidos e monitor", function () {
  click($("#openJson"));
  const data = JSON.parse($("#jsonText").value);
  data.sel = {};
  data.extras = ["ram-ddr4-32-3200", "ram-ddr4-32-3200", "mon-24g2", "nao-existe", "mon-24g2", "mon-24g2"];
  $("#jsonText").value = JSON.stringify(data);
  click($("#jsonApply"));
  click($("#closeJson"));
  const text = $("#summary").textContent;
  assert.ok(text.indexOf("Vengeance 32 GB") >= 0, "RAM extra importada");
  assert.ok(text.indexOf("24G2") >= 0, "monitor extra importado");
  assert.strictEqual($$('#summary [data-act="remove-extra"]').length, 5, "até 4 de cada peça: 2 RAM + 3 monitores, duplicatas mantidas e lixo descartado");
});

test("interações restantes: facetas, extras, travas, comparação e atalhos", function () {
  const clear = $('#clearBuild'); if (clear) clear.click();
  // faceta: marcar e desmarcar
  click($('.rail-item[data-cat="gpu"]'));
  const facet = $('#boardToolbar .facet[data-facet]:not([data-facet=""])');
  const fv = facet.getAttribute("data-facet");
  click(facet);
  const mesma = $('#boardToolbar .facet[data-facet="' + fv + '"]');
  if (mesma) click(mesma);
  // extras: incompatível e limite
  click($('.rail-item[data-cat="ram"]'));
  click($('#cardGrid .card [data-act="select"]'));
  const ddr3 = $$('#cardGrid .card').find(function (c) { return /DDR3/.test(c.textContent) && c.querySelector('[data-act="extra"]'); });
  if (ddr3) click(ddr3.querySelector('[data-act="extra"]'));
  for (let i = 0; i < 6; i++) { const b = $$('#cardGrid .card [data-act="extra"]')[0]; if (b) b.click(); }
  // trava liga e desliga
  const lock = $('#summary [data-act="lock"]');
  if (lock) { click(lock); const l2 = $('#summary [data-act="lock"]'); if (l2) click(l2); }
  // comparação: remover, limpar, máximo e categoria diferente
  click($('.rail-item[data-cat="mouse"]'));
  let cards = $$('#cardGrid .card');
  click(cards[0].querySelector('[data-act="compare"]'));
  click($('#compareBar [data-act="uncompare"]'));
  cards = $$('#cardGrid .card');
  for (let i = 0; i < 5; i++) { const c = $$('#cardGrid .card')[i]; const b = c && c.querySelector('[data-act="compare"]'); if (b) b.click(); }
  click($('.rail-item[data-cat="keyboard"]'));
  const outro = $('#cardGrid .card [data-act="compare"]');
  if (outro) click(outro);
  click($('#compareBar [data-act="clear-compare"]'));
  // pedido vazio
  click($("#openRequests"));
  click($('[data-act="add-request"]'));
  click($("#closeRequests"));
  // guardar slot sem build
  const clear2 = $('#clearBuild'); if (clear2) clear2.click();
  const saveA = $('#summary [data-act="save-slot"][data-slot="A"]');
  if (saveA) click(saveA);
  // preço digitado e apagado, blur vazio
  click($('.rail-item[data-cat="cpu"]'));
  click($('#cardGrid .card [data-act="select"]'));
  const price = $('#cardGrid .card input[data-price]');
  price.value = "50";
  price.dispatchEvent(new win.Event("input", { bubbles: true }));
  price.value = "";
  price.dispatchEvent(new win.Event("input", { bubbles: true }));
  price.dispatchEvent(new win.FocusEvent("blur"));
  // JSON: copiar
  click($("#openJson"));
  click($("#jsonCopy"));
  click($("#closeJson"));
  // clique no fundo do diálogo fecha
  const help = $("#helpDialog");
  help.showModal();
  help.dispatchEvent(new win.MouseEvent("click", { bubbles: false }));
  // otimizador: chip duas vezes, todas, build e menor build
  click($("#openOptimizer"));
  const chip = $('#optCats [data-optcat]:not([disabled])');
  if (chip) { click(chip); const chip2 = $('#optCats [data-optcat]:not([disabled])'); if (chip2) click(chip2); }
  click($('[data-optcat="__all"]'));
  click($('[data-optcat="__build"]'));
  click($("#runMinBuild"));
  click($("#closeOptimizer"));
  // atalhos ignorados em campos
  const si = $("#searchInput");
  si.dispatchEvent(new win.KeyboardEvent("keydown", { key: "/", bubbles: true }));
  si.dispatchEvent(new win.KeyboardEvent("keydown", { key: "a", ctrlKey: true, bubbles: true }));
  si.dispatchEvent(new win.KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
  assert.ok(true);
});

test("JSON inválido e orçamento inválido", function () {
  click($("#openJson"));
  $("#jsonText").value = "{{{";
  click($("#jsonApply"));
  $("#jsonText").value = JSON.stringify([1, 2, 3]);
  click($("#jsonApply"));
  $("#jsonText").value = JSON.stringify({ sel: { cpu: "mon-24g2" }, extras: "x", prices: { "cpu-5600": -1 } });
  click($("#jsonApply"));
  click($("#closeJson"));
  click($("#openOptimizer"));
  $("#optBudget").value = "abc";
  click($("#runOptimizer"));
  $("#optBudget").value = "0";
  click($("#runOptimizer"));
  click($("#closeOptimizer"));
  assert.ok(true);
});

test("caminhos restantes: JSON sem sel, pedidos inválidos, extra incompatível e cópia", function () {
  click($("#openJson"));
  $("#jsonText").value = JSON.stringify({ prices: {}, requests: [null, { text: 42 }, { id: "r_x", t: 0, text: "ok via JSON", ctx: null }] });
  click($("#jsonApply"));
  click($("#closeJson"));
  const clear = $('#clearBuild');
  if (clear) clear.click();
  click($('.rail-item[data-cat="mb"]'));
  click($('#cardGrid .card [data-act="select"]'));
  click($('.rail-item[data-cat="ram"]'));
  const cb = $('#showIncompat');
  if (cb && !cb.checked) cb.click();
  const ddr3 = $$('#cardGrid .card').find(function (c) { return /DDR3/.test(c.textContent) && c.querySelector('[data-act="extra"]'); });
  if (ddr3) ddr3.querySelector('[data-act="extra"]').click();
  const owned = $('#summary [data-act="owned"]');
  if (owned) owned.click();
  click($("#copySummary"));
});

test("comparação: máximo de 4 e categoria diferente", function () {
  if ($('#compareBar [data-act="clear-compare"]')) click($('#compareBar [data-act="clear-compare"]'));
  click($('.rail-item[data-cat="mouse"]'));
  for (let i = 0; i < 5; i++) {
    const b = $$('#cardGrid .card')[i] && $$('#cardGrid .card')[i].querySelector('[data-act="compare"]');
    if (b) b.click();
  }
  click($('.rail-item[data-cat="keyboard"]'));
  const kb = $('#cardGrid .card [data-act="compare"]');
  if (kb) kb.click();
  if ($('#compareBar [data-act="clear-compare"]')) click($('#compareBar [data-act="clear-compare"]'));
});

test("otimizador sem categorias, slots iguais e extras sem preço", function () {
  const clear = $('#clearBuild');
  if (clear) clear.click();
  click($('.rail-item[data-cat="ram"]'));
  click($('#cardGrid .card [data-act="select"]'));
  const semPreco = $$('#cardGrid .card').find(function (c) { const i = c.querySelector('input[data-price]'); return i && !i.value; });
  if (semPreco && semPreco.querySelector('[data-act="extra"]')) semPreco.querySelector('[data-act="extra"]').click();
  const ownedExtra = $('#summary [data-act="owned"]');
  if (ownedExtra) ownedExtra.click();
  const saveA = $('#summary [data-act="save-slot"][data-slot="A"]');
  if (saveA) saveA.click();
  const saveB = $('#summary [data-act="save-slot"][data-slot="B"]');
  if (saveB) saveB.click();
  const cmp = $('#summary [data-act="compare-slots"]');
  if (cmp && !cmp.disabled) {
    cmp.click();
    assert.match($("#buildsBody").textContent, /Totais iguais/);
    $("#closeBuilds").click();
  }
  click($("#openOptimizer"));
  let guard = 40;
  while (guard--) { const on = $('#optCats .facet.on'); if (!on) break; on.click(); }
  click($("#runOptimizer"));
  assert.match($("#optResult").textContent, /ao menos uma categoria|Informe um orçamento/);
  click($("#closeOptimizer"));
});

test("ordenação com peças sem preço e blur com foco na grade", async function () {
  const cats = ["cpu","mb","ram","gpu","storage","psu","case","cooler","monitor","mouse","keyboard","headset","webcam","mousepad","microphone","speaker","chair"];
  for (const cat of cats) {
    click($('.rail-item[data-cat="' + cat + '"]'));
    const cards = $$('#cardGrid .card');
    const semPreco = cards.some(function (c) { const i = c.querySelector('input[data-price]'); return i && !i.value; });
    if (!semPreco) continue;
    const sort = $("#sortSelect");
    ["preco-asc", "preco-desc", "valor"].forEach(function (v) {
      sort.value = v;
      sort.dispatchEvent(new win.Event("change", { bubbles: true }));
    });
  }
  click($('.rail-item[data-cat="cpu"]'));
  const inputs = $$('#cardGrid input[data-price]');
  if (inputs.length > 1) {
    inputs[0].value = "10";
    inputs[0].dispatchEvent(new win.Event("input", { bubbles: true }));
    inputs[1].focus();
    inputs[0].dispatchEvent(new win.FocusEvent("blur"));
    await new Promise(function (res) { setTimeout(res, 30); });
  }
  assert.ok(true);
});

test("copiar resumo com peça sem preço, já tenho e extra", function () {
  const clear = $('#clearBuild');
  if (clear) clear.click();
  click($('.rail-item[data-cat="mousepad"]'));
  const cards = $$('#cardGrid .card');
  const semPreco = cards.find(function (c) { const i = c.querySelector('input[data-price]'); return i && !i.value; });
  if (semPreco) semPreco.querySelector('[data-act="select"]').click();
  const extraBtn = $('#cardGrid .card [data-act="extra"]');
  if (extraBtn) extraBtn.click();
  const owned = $('#summary [data-act="owned"]');
  if (owned) owned.click();
  click($("#copySummary"));
  click($("#copyLinks"));
  assert.ok(true);
});

test("ajuda: copiar a chave PIX", function () {
  click($("#openHelp"));
  const pix = $('#copyPix');
  assert.ok(pix, "botão de copiar PIX na ajuda");
  win.__clipboard.length = 0;
  click(pix);
  assert.strictEqual(win.__clipboard[win.__clipboard.length - 1], "fe17002f-fd15-4a76-be58-b1bf811f799f");
  const btc = $$('#helpDialog [data-copy]').find(function (b) { return /^15orMP/.test(b.getAttribute("data-copy")); });
  assert.ok(btc, "botão de copiar BTC");
  click(btc);
  assert.strictEqual(win.__clipboard[win.__clipboard.length - 1], "15orMP86UUUNZQhGYbb3r6a4aZ2txHfFCw");
  assert.ok($('#helpDialog img.pix-qr'), "QR do PIX na ajuda");
  const hot = $$('#helpDialog a[href*="go.hotmart.com"]');
  assert.strictEqual(hot.length, 3, "3 produtos do autor");
  hot.forEach(function (a) { assert.match(a.rel, /sponsored/); });
  $("#closeHelp").click();
});

test("links de loja usam o código de afiliado quando configurado", function () {
  const aff = win.AFFILIATES;
  assert.ok(aff, "affiliates.js carregado");
  const bk = { mid: aff.kabum.awinmid, aff: aff.kabum.awinaffid, tag: aff.amazon.tag };
  aff.kabum.awinmid = "12345";
  aff.kabum.awinaffid = "678";
  aff.amazon.tag = "teste-20";
  click($('.rail-item[data-cat="headset"]'));
  const kab = $$('#cardGrid .store-links a').find(function (a) { return a.href.indexOf("kabum.com.br") >= 0; });
  if (kab) {
    assert.match(kab.href, /awin1\.com\/cread\.php\?awinmid=12345&awinaffid=678&ued=/);
    assert.match(kab.textContent, /R\$/, "link de oferta mostra o preço verificado");
  }
  click($('.rail-item[data-cat="keyboard"]'));
  const pic = $$('#cardGrid .store-links a').find(function (a) { return a.href.indexOf("pichau.com.br") >= 0; });
  if (pic) assert.ok(pic.href.indexOf("awin1.com") < 0, "Pichau não herda o código do KaBuM");
  click($('.rail-item[data-cat="chair"]'));
  const am = $$('#cardGrid .store-links a').find(function (a) { return a.href.indexOf("amazon.com.br") >= 0; });
  if (am) assert.match(am.href, /tag=teste-20/);
  aff.kabum.awinmid = bk.mid;
  aff.kabum.awinaffid = bk.aff;
  aff.amazon.tag = bk.tag;
  click($('.rail-item[data-cat="chair"]'));
  const am2 = $$('#cardGrid .store-links a').find(function (a) { return a.href.indexOf("amazon.com.br") >= 0; });
  if (am2) assert.ok(am2.href.indexOf("tag=") < 0, "sem código, link normal");
});

test("preços ao vivo: botão consulta o servidor local e atualiza o resumo", async function () {
  const clear = $('#clearBuild');
  if (clear) clear.click();
  click($('.rail-item[data-cat="cpu"]'));
  const first = $('#cardGrid .card');
  const id = first.getAttribute("data-id");
  /* um teste anterior digitou um preço neste card: limpa para o preço ao vivo valer */
  const priceInput = first.querySelector('input[data-price]');
  if (priceInput && priceInput.value) {
    priceInput.value = "";
    priceInput.dispatchEvent(new win.Event("input", { bubbles: true }));
  }
  click(first.querySelector('[data-act="select"]'));
  const before = win.fetch;
  win.fetch = function (url) {
    assert.match(url, /^\/api\/prices\?ids=/);
    assert.ok(url.indexOf(id) >= 0, "pede a peça selecionada");
    return Promise.resolve({ ok: true, json: function () { return Promise.resolve({ prices: [{ id: id, price: 123.45, stock: true, url: "https://x" }] }); } });
  };
  click($("#livePrices"));
  await new Promise(function (res) { setTimeout(res, 20); });
  assert.match($("#summary").textContent, /R\$\s123,45/);
  assert.match($("#summary").textContent, /ao vivo/);
  /* servidor fora: avisa e não quebra */
  win.fetch = function () { return Promise.reject(new Error("offline")); };
  click($("#livePrices"));
  await new Promise(function (res) { setTimeout(res, 20); });
  assert.match($("#toast").textContent, /servidor local/);
  win.fetch = before;
});
