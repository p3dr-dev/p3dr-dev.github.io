/* Testes do motor: node tests/engine.test.js */
"use strict";
const fs = require("fs");
const path = require("path");

globalThis.window = globalThis;
const dir = path.join(__dirname, "..");
eval(fs.readFileSync(path.join(dir, "data.js"), "utf8"));
eval(fs.readFileSync(path.join(dir, "engine.js"), "utf8"));
const D = window.DATA, E = window.Engine;
const byId = E.byId(D.parts);

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log("ok   " + name); }
  catch (e) { fail++; console.log("FAIL " + name + " - " + e.message); }
}
function eq(a, b, msg) {
  if (a !== b) throw new Error((msg || "") + ": esperado " + JSON.stringify(b) + ", veio " + JSON.stringify(a));
}
function ok(v, msg) { if (!v) throw new Error(msg || "esperava verdadeiro"); }

/* ---------- integridade dos dados ---------- */
t("dados: ids únicos", function () {
  const ids = D.parts.map(function (p) { return p.id; });
  eq(new Set(ids).size, ids.length, "id repetido");
});
t("dados: categoria existe", function () {
  const cats = new Set(D.categories.map(function (c) { return c.id; }));
  D.parts.forEach(function (p) { ok(cats.has(p.cat), p.id + " categoria " + p.cat); });
});
t("dados: campos obrigatórios", function () {
  const req = {
    cpu: ["socket", "cores", "threads", "base", "boost", "tdp", "mem", "l3"],
    mb: ["socket", "chipset", "form", "memType"], ram: ["type", "capacity", "modules", "speed", "cl"],
    gpu: ["vram", "vramType", "bus", "tdp", "length"], storage: ["kind", "capacity", "read", "write"],
    psu: ["watts", "efficiency"], case: ["forms", "maxGpu", "maxCooler"], cooler: ["kind", "height", "tdpRated"],
    monitor: ["size", "resolution", "refresh", "panel"], mouse: ["connection", "dpi"],
    keyboard: ["type", "layout", "connection"], headset: ["connection"], webcam: ["resolution", "fps", "connection"], mousepad: ["width", "height"], microphone: ["type", "polar", "connection"], speaker: ["type", "connection"], chair: ["tipo", "pesoMax"]
  };
  D.parts.forEach(function (p) {
    (req[p.cat] || []).forEach(function (k) {
      ok(k in p.specs, p.id + " sem " + k);
    });
  });
});
t("dados: preço positivo ou nulo", function () {
  D.parts.forEach(function (p) { ok(p.price == null || p.price > 0, p.id + " preço " + p.price); });
});
t("dados: cada categoria tem ao menos 3 opções", function () {
  D.categories.forEach(function (c) {
    ok(D.parts.filter(function (p) { return p.cat === c.id; }).length >= 3, c.id + " tem menos de 3 opções");
  });
});
t("dados: marca, nome e busca preenchidos", function () {
  D.parts.forEach(function (p) { ok(p.brand && p.name && p.search, p.id + " sem marca, nome ou busca"); });
});

t("interface: nenhuma classe CSS morta", function () {
  const css = fs.readFileSync(path.join(dir, "styles.css"), "utf8");
  const src = fs.readFileSync(path.join(dir, "app.js"), "utf8") + fs.readFileSync(path.join(dir, "index.html"), "utf8") + fs.readFileSync(path.join(dir, "engine.js"), "utf8");
  const classes = new Set();
  css.replace(/\.([a-zA-Z][\w-]*)/g, function (_, c) { classes.add(c); return _; });
  const unused = [...classes].filter(function (c) { return src.indexOf(c) < 0; });
  eq(unused.join(", "), "", "classes sem uso");
});
t("assets: referências existem e nenhum woff2 órfão", function () {
  const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  const fontsCss = fs.readFileSync(path.join(dir, "fonts.css"), "utf8");
  const refs = [];
  html.replace(/(?:src|href)="([^"#]+)"/g, function (_, u) { if (!/^https?:/.test(u)) refs.push(u); return _; });
  fontsCss.replace(/url\("([^"]+)"\)/g, function (_, u) { refs.push(u); return _; });
  refs.forEach(function (ref) { ok(fs.existsSync(path.join(dir, ref)), "arquivo faltando: " + ref); });
  const used = new Set(refs.filter(function (u) { return /\.woff2$/.test(u); }).map(function (u) { return u.replace(/^fonts\//, ""); }));
  fs.readdirSync(path.join(dir, "fonts")).filter(function (f) { return /\.woff2$/.test(f); }).forEach(function (f) {
    ok(used.has(f), "woff2 órfão: " + f);
  });
});
t("motor: ORDER cobre exatamente as categorias dos dados", function () {
  eq(E.ORDER.length, D.categories.length);
  D.categories.forEach(function (c) { ok(E.ORDER.indexOf(c.id) >= 0, "ORDER sem " + c.id); });
});
t("interface: cada categoria tem ícone, cor, dica e rótulos", function () {
  const src = fs.readFileSync(path.join(dir, "app.js"), "utf8");
  function slice(marker, len) {
    const i = src.indexOf(marker);
    ok(i >= 0, "marcador ausente: " + marker);
    return src.slice(i, i + len);
  }
  const icons = slice("var ICONS = {", 9000);
  const colors = slice("var CAT_COLORS = {", 1500);
  const subs = slice("var SUBS = {", 3000);
  D.categories.forEach(function (c) {
    ok(icons.indexOf("\n    " + c.icon + ": '") >= 0, "ícone faltando: " + c.icon);
    ok(colors.indexOf(c.id + ': "#') >= 0, "cor faltando: " + c.id);
    ok(subs.indexOf("\n    " + c.id + ': "') >= 0, "dica faltando: " + c.id);
    ok(D.specLabels[c.id], "rótulos de spec faltando: " + c.id);
  });
});
t("dados: toda peça passa pela checagem sem quebrar", function () {
  D.parts.forEach(function (p) {
    const msgs = E.check({ [p.cat]: p });
    ok(Array.isArray(msgs), p.id);
  });
});

/* ---------- compatibilidade ---------- */
function B() { return Array.prototype.reduce.call(arguments, function (acc, id) { const p = byId[id]; acc[p.cat] = p; return acc; }, {}); }
function hasMsg(msgs, level, re) { return msgs.some(function (m) { return m.level === level && re.test(m.msg); }); }

const moderno = B("cpu-5600", "mb-b550m", "ram-ddr4-16-3200", "gpu-rx6600", "ssd-nv2", "psu-a650bn", "case-4000d", "cooler-ak400");
const xeon = B("cpu-xeon2680v3", "mb-x99-mr9ah", "ram-ecc-16-2400", "gpu-rx580", "ssd-nv2", "psu-a650bn", "case-kazan2", "cooler-ak400");

t("compat: build moderno completo", function () { ok(E.compatible(moderno), JSON.stringify(E.check(moderno))); });
t("compat: build Xeon/X99 completo", function () { ok(E.compatible(xeon), JSON.stringify(E.check(xeon))); });
t("compat: socket errado", function () {
  const b = B("cpu-4790k", "mb-h310m");
  ok(!E.compatible(b));
  ok(hasMsg(E.check(b), "error", /LGA1150.*LGA1151|LGA1151.*LGA1150/));
});
t("compat: memória errada", function () {
  ok(!E.compatible(B("mb-a320m", "ram-ddr3-8-1600")));
});
t("compat: ATX em gabinete mATX", function () {
  ok(!E.compatible(B("mb-b650e-strix", "case-goblinv2")));
});
t("compat: fonte fraca para GPU forte", function () {
  ok(!E.compatible(B("cpu-14600k", "gpu-rtx5070", "psu-cv550")));
});
t("compat: ECC REG em placa comum avisa", function () {
  ok(hasMsg(E.check(B("mb-b550m", "ram-ecc-16-2400")), "warn", /ECC REG/));
});
t("compat: Xeon v4 em X99 avisa BIOS", function () {
  ok(hasMsg(E.check(B("cpu-xeon2650v4", "mb-x99-mr9ah")), "warn", /BIOS/));
  ok(!hasMsg(E.check(B("cpu-xeon2670v3", "mb-x99-mr9ah")), "warn", /Xeon v4/));
});
t("compat: cooler avisa socket fora da lista", function () {
  ok(hasMsg(E.check(B("cpu-7600", "cooler-se224xt")), "warn", /socket AM5/));
  ok(!hasMsg(E.check(B("cpu-5600", "cooler-ak400")), "warn", /socket/));
});
t("compat: vídeo integrado da placa conta", function () {
  const semGpu = B("cpu-fx6300", "mb-78lmt");
  ok(!hasMsg(E.check(semGpu), "warn", /não dá imagem/));
  ok(hasMsg(E.check(B("cpu-5600", "mb-b550m")), "warn", /não dá imagem/));
});

/* ---------- direção das specs ---------- */
t("filtros: declarados nos dados e válidos", function () {
  Object.keys(D.facets.keys).forEach(function (cat) {
    const k = D.facets.keys[cat];
    ok(D.facets.meta[k], "sem rótulo para a faceta " + k);
    ok(D.parts.some(function (p) { return p.cat === cat && p.specs[k] != null; }), "categoria " + cat + " sem peça com " + k);
  });
});
t("upgrades: sugestões compatíveis, positivas e sem repetir categoria", function () {
  const b = { cpu: byId["cpu-5600"], mb: byId["mb-b550m"], ram: byId["ram-ddr4-16-3200"], gpu: byId["gpu-rx6600"], storage: byId["ssd-nv2"], psu: byId["psu-a650bn"], case: byId["case-4000d"], cooler: byId["cooler-ak400"] };
  const ups = E.suggestUpgrades(D.parts, b, {}, 3);
  ok(ups.length > 0, "esperava sugestões");
  ups.forEach(function (u) {
    ok(u.gain > 0 && u.delta > 0, "ganho ou custo inválido");
    const probe = Object.assign({}, b);
    probe[u.cat] = u.cand;
    ok(E.compatible(probe), "sugeriu peça incompatível");
  });
  const cats = ups.map(function (u) { return u.cat; });
  eq(new Set(cats).size, cats.length, "categoria repetida");
});
t("upgrades: sem build não sugere nada", function () {
  eq(E.suggestUpgrades(D.parts, {}, {}, 3).length, 0);
});
t("specs: som, cadeira e webcam usam a direção", function () {
  const spk = D.parts.filter(function (p) { return p.cat === "speaker"; });
  ok(E.specScore(byId["spk-r1280t"], spk) > E.specScore(byId["spk-z200"], spk), "R1280T (42 W) devia pontuar acima do Z200 (5 W)");
  const ch = D.parts.filter(function (p) { return p.cat === "chair"; });
  ok(E.specScore(byId["chair-hela"], ch) > E.specScore(byId["chair-harpy"], ch), "Hela (130 kg) devia pontuar acima da Harpy (90 kg)");
  eq(E.directionOf("weight"), -1);
  eq(E.directionOf("power"), 1);
  eq(E.directionOf("socket"), 0);
});
t("specs: direção mais-é-melhor e menos-é-melhor", function () {
  const mice = D.parts.filter(function (p) { return p.cat === "mouse"; });
  const g502 = byId["mouse-g502"], g203 = byId["mouse-g203"];
  ok(E.specScore(g502, mice) > E.specScore(g203, mice), "G502 devia pontuar acima do G203");
});

/* ---------- preço e estado no endereço ---------- */
t("preço: formatos pt-BR", function () {
  eq(E.parsePrice("1.234,56"), 1234.56);
  eq(E.parsePrice("R$ 1.039"), 1039);
  eq(E.parsePrice("1500"), 1500);
  eq(E.parsePrice("1.5"), 1.5);
  eq(E.parsePrice(""), null);
  eq(E.parsePrice("abc"), null);
});
t("estado: hash ida e volta", function () {
  const s = { sel: { cpu: "cpu-5600", gpu: "gpu-rx6600" }, prices: { "cpu-5600": 999.9 }, extras: ["ssd-a400-240"], owned: ["cpu-5600"] };
  const back = E.decodeState(E.encodeState(s), byId);
  eq(back.sel.cpu, "cpu-5600");
  eq(back.sel.gpu, "gpu-rx6600");
  eq(back.prices["cpu-5600"], 999.9);
  eq(back.extras[0], "ssd-a400-240");
  eq(back.owned[0], "cpu-5600");
});
t("estado: hash ignora lixo", function () {
  const back = E.decodeState("#s=cpu-5600,nao-existe&e=nao-existe&p=cpu-5600:-5", byId);
  eq(Object.keys(back.sel).length, 1);
  eq(back.extras.length, 0);
  ok(!("cpu-5600" in back.prices));
});

/* ---------- otimizador ---------- */
[4000, 6000, 9000].forEach(function (budget) {
  t("otimizador R$ " + budget, function () {
    const r = E.optimize({ parts: D.parts, priceMap: {}, budget: budget, includeMonitor: false });
    ok(!r.error, r.error);
    ok(r.total <= budget, "estourou o orçamento: " + r.total);
    ok(E.compatible(r.build), "build incompatível");
    ["cpu", "mb", "ram", "gpu", "storage", "psu", "case"].forEach(function (c) { ok(r.build[c], "faltou " + c); });
  });
});
t("otimizador: menor build compatível", function () {
  const r = E.optimize({ parts: D.parts, priceMap: {}, budget: Infinity, minimize: true, includeMonitor: false });
  ok(!r.error, r.error);
  ok(E.compatible(r.build), "build incompatível");
  ["cpu", "mb", "ram", "gpu", "storage", "psu", "case"].forEach(function (c) { ok(r.build[c], "faltou " + c); });
  ok(r.total < 5000, "esperava algo barato, veio " + r.total);
});
t("otimizador respeita categorias escolhidas", function () {
  const r = E.optimize({ parts: D.parts, priceMap: {}, budget: 3000, cats: ["gpu", "cpu"] });
  ok(!r.error, r.error);
  ok(r.build.gpu && r.build.cpu, "faltou cpu/gpu");
  ok(!r.build.mb && !r.build.psu, "montou fora das categorias escolhidas");
  ok(r.total <= 3000);
});
t("otimizador mantém peça travada", function () {
  const r = E.optimize({ parts: D.parts, priceMap: {}, budget: 5000, includeMonitor: false, locks: { cpu: "cpu-5600" } });
  ok(!r.error, r.error);
  eq(r.build.cpu.id, "cpu-5600");
  ok(r.total <= 5000);
});
t("otimizador avisa travas incompatíveis", function () {
  const r = E.optimize({ parts: D.parts, priceMap: {}, budget: 9000, locks: { cpu: "cpu-5600", mb: "mb-b650-tomahawk" } });
  ok(r.error && /travad/i.test(r.error), "esperava erro de trava");
});
t("otimizador respeita limite de preço", function () {
  const r = E.optimize({ parts: D.parts, priceMap: {}, budget: 6000, includeMonitor: false, caps: { gpu: 1500 } });
  ok(!r.error, r.error);
  ok(E.priceOf(r.build.gpu, {}) <= 1500, "GPU acima do limite: " + E.priceOf(r.build.gpu, {}));
});
t("otimizador avisa limite impossível", function () {
  const r = E.optimize({ parts: D.parts, priceMap: {}, budget: 6000, includeMonitor: false, caps: { gpu: 100 } });
  ok(r.error && /limite/i.test(r.error), "esperava erro de limite, veio: " + (r.error || "build"));
});
t("otimizador: orçamento insuficiente explica o mínimo", function () {
  const r = E.optimize({ parts: D.parts, priceMap: {}, budget: 800, includeMonitor: false });
  ok(r.error && /insuficiente/i.test(r.error), "esperava erro de orçamento");
});

console.log("\n" + pass + " passaram, " + fail + " falharam");
process.exit(fail ? 1 : 0);
