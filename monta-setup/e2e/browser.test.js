/* Testes end-to-end em navegador real: npm run e2e
   Requer (uma vez): npm i -D playwright && npx playwright install chromium
   Fica fora de tests/ de proposito: o gate de cobertura nao depende de navegador. */
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert");
const path = require("path");
const { chromium } = require("playwright");

let browser, page;
const errors = [];

before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  page.on("console", function (m) { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", function (e) { errors.push(String(e)); });
  const url = "file:///" + path.join(__dirname, "..", "index.html").replace(/\\/g, "/");
  await page.goto(url);
});

after(async () => { await browser.close(); });

test("e2e: monta um PC, roda o otimizador e aplica", async () => {
  await page.click('.rail-item[data-cat="cpu"]');
  await page.click('#cardGrid .card [data-act="select"]');
  await page.click('.rail-item[data-cat="ram"]');
  await page.click('#cardGrid .card [data-act="select"]');
  assert.strictEqual(await page.locator("#summary .msg.error").count(), 0, "sem erro de compatibilidade");
  await page.click("#openOptimizer");
  await page.fill("#optBudget", "6000");
  await page.click("#runOptimizer");
  const resultado = await page.textContent("#optResult");
  assert.match(resultado, /índice|Aplicar este build/i);
  await page.click("#applyOptimized");
  assert.ok((await page.locator('#summary [data-act="remove"]').count()) > 0, "build aplicado no resumo");
});

test("e2e: salva no endereco e recarrega o build", async () => {
  const hash = await page.evaluate(function () { return location.hash; });
  assert.match(hash, /#s=/, "estado no endereço");
  await page.reload();
  assert.ok((await page.locator('#summary [data-act="remove"]').count()) > 0, "build voltou após recarregar");
});

test("e2e: mesmo modelo de RAM entra como segundo modulo", async () => {
  const clear = page.locator("#clearBuild");
  if (await clear.count()) await clear.click();
  await page.click('.rail-item[data-cat="ram"]');
  const card = page.locator("#cardGrid .card").first();
  const id = await card.getAttribute("data-id");
  await card.locator('[data-act="select"]').click();
  const selected = page.locator('#cardGrid .card[data-id="' + id + '"]');
  await selected.locator('[data-act="extra"]').click();
  assert.match(await selected.locator(".chip-extra").textContent(), /RAM extra/);
  assert.match(await page.textContent("#summary"), /extras 1/);
});

test("e2e: service worker deixa o site offline pelo link online", async () => {
  const { spawn } = require("child_process");
  const srv = spawn(process.execPath, [path.join(__dirname, "..", "tools", "serve.js")], { env: Object.assign({}, process.env, { PORT: "8799" }), stdio: "ignore" });
  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) {
      try { const r = await fetch("http://127.0.0.1:8799/api/health"); up = r.ok; } catch (e) { await new Promise(function (res) { setTimeout(res, 100); }); }
    }
    assert.ok(up, "servidor local subiu");
    const p2 = await browser.newPage();
    await p2.goto("http://127.0.0.1:8799/");
    const active = await p2.evaluate(function () {
      return Promise.race([
        navigator.serviceWorker.ready.then(function (reg) { return !!reg.active; }),
        new Promise(function (res) { setTimeout(function () { res(false); }, 8000); })
      ]);
    });
    assert.ok(active, "service worker ativo");
    await p2.reload();
    assert.ok(await p2.evaluate(function () { return !!navigator.serviceWorker.controller; }), "pagina controlada pelo service worker");
    await p2.close();
  } finally { srv.kill(); }
});

test("e2e: todas as páginas do sitemap carregam sem erro", async () => {
  const { spawn } = require("child_process");
  const fs = require("fs");
  const srv = spawn(process.execPath, [path.join(__dirname, "..", "tools", "serve.js")], { env: Object.assign({}, process.env, { PORT: "8798" }), stdio: "ignore" });
  try {
    let up = false;
    for (let i = 0; i < 60 && !up; i++) {
      try { const r = await fetch("http://127.0.0.1:8798/api/health"); up = r.ok; } catch (e) { await new Promise(function (res) { setTimeout(res, 100); }); }
    }
    assert.ok(up, "servidor local subiu");
    const sitemap = fs.readFileSync(path.join(__dirname, "..", "sitemap.xml"), "utf8");
    const pages = Array.from(sitemap.matchAll(/<loc>https:\/\/[^/]+\/monta-setup\/([^<]*)<\/loc>/g)).map(function (m) { return m[1] || "index.html"; });
    assert.ok(pages.length > 40, "sitemap com páginas, achei " + pages.length);
    const p = await browser.newPage();
    const bad = [];
    for (const f of pages) {
      const errs = [];
      const onConsole = function (m) { if (m.type() === "error") errs.push(m.text()); };
      const onError = function (e) { errs.push(String(e)); };
      p.on("console", onConsole);
      p.on("pageerror", onError);
      const resp = await p.goto("http://127.0.0.1:8798/" + f, { waitUntil: "load" });
      await p.waitForTimeout(150);
      const h1 = await p.locator("h1").count();
      if (!resp.ok() || errs.length || !h1) bad.push({ f: f, status: resp.status(), errs: errs, h1: h1 });
      p.off("console", onConsole);
      p.off("pageerror", onError);
    }
    await p.close();
    assert.deepStrictEqual(bad, []);
  } finally { srv.kill(); }
});
test("e2e: sem erros de console", () => {
  assert.deepStrictEqual(errors, []);
});
