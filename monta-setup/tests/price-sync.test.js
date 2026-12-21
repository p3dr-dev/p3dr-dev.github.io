/* Testes da sincronizacao de ofertas: node --test tests/price-sync.test.js */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const ps = require("../tools/price-sync.js");

function kabumHtml(products) {
  const data = { props: { pageProps: { data: { catalogServer: { data: products } } } } };
  return '<html><body><script id="__NEXT_DATA__" type="application/json">' + JSON.stringify(data) + '</script></body></html>';
}
const PRODS = [
  { code: 111, name: "Headset Wireless Hyperx Cloud Iii", friendlyName: "headset-wireless-hyperx-cloud-iii", price: 1699, priceWithDiscount: 1529.1, available: true, sellerName: "LOJA A", category: "Periféricos/Headset Gamer/Sem Fio" },
  { code: 222, name: "Headset Gamer Hyperx Cloud Stinger, 2 Core, 3.5mm, Preto", friendlyName: "headset-hyperx-cloud-stinger-2-core", price: 383.15, priceWithDiscount: 383.15, available: false, sellerName: "LOJA B", category: "Periféricos/Headset Gamer" },
];

test("kabum: parse da busca", function () {
  const list = ps.parseKabumSearch(kabumHtml(PRODS));
  assert.strictEqual(list.length, 2);
  assert.strictEqual(list[0].store, "KaBuM!");
  assert.strictEqual(list[0].url, "https://www.kabum.com.br/produto/111/headset-wireless-hyperx-cloud-iii");
  assert.strictEqual(list[0].price, 1529.1);
  assert.strictEqual(list[0].stock, true);
  assert.strictEqual(list[1].stock, false);
});

test("kabum: html sem dados vira lista vazia", function () {
  assert.deepStrictEqual(ps.parseKabumSearch("<html>nada</html>"), []);
  assert.deepStrictEqual(ps.parseKabumSearch(kabumHtml([null]).replace(/"data":\[null\]/, '"data":"x"')), []);
});

test("kabum: parse da pagina do produto", function () {
  const data = { props: { pageProps: { product: { code: 111, name: "Headset Wireless Hyperx Cloud Iii", price: 1699, priceWithDiscount: 1529.1, available: true } } } };
  const html = '<script id="__NEXT_DATA__" type="application/json">' + JSON.stringify(data) + '</script>';
  const p = ps.parseKabumProduct(html, "https://loja/111");
  assert.strictEqual(p.price, 1529.1);
  assert.strictEqual(p.url, "https://loja/111");
  assert.strictEqual(ps.parseKabumProduct("<html></html>", "x"), null);
});

test("casamento: marca, modelo e variantes", function () {
  const part = { brand: "HyperX", name: "Cloud Stinger", specs: {} };
  assert.ok(ps.matchPart(part, { title: "Headset Gamer HyperX Cloud Stinger, Conector 3.5mm - HX-HSCS-BK" }).ok);
  const v = ps.matchPart(part, { title: "Fone Headset Gamer Hyperx Cloud Stinger, 2 Core, 3.5mm" });
  assert.strictEqual(v.ok, false);
  assert.match(v.reason, /variante/);
  assert.strictEqual(ps.matchPart(part, { title: "Headset HyperX Cloud III" }).ok, false);
  assert.strictEqual(ps.matchPart(part, { title: "Headset Cloud Stinger Logitech" }).ok, false);
  const pad = { brand: "Corsair", name: "MM350 XL", specs: {} };
  assert.ok(ps.matchPart(pad, { title: "Mousepad Corsair MM350 XL Estendido" }).ok);
  const mid = ps.matchPart(pad, { title: "Mousepad Corsair MM350 Pro XL Estendido" });
  assert.strictEqual(mid.ok, false);
  assert.match(mid.reason, /variante/);
  const wired = { brand: "HyperX", name: "Pulsefire Haste", specs: {} };
  assert.ok(ps.matchPart(wired, { title: "Mouse Gamer HyperX Pulsefire Haste, RGB, Preto" }).ok);
  assert.strictEqual(ps.matchPart(wired, { title: "Mouse Gamer HyperX Pulsefire Haste, Wireless, Branco" }).ok, false);
});

test("casamento: acessorio antes do modelo e rejeitado", function () {
  const mic = { brand: "Fifine", name: "K658", specs: {} };
  const acc = ps.matchPart(mic, { title: "Fifine Microphone Boom Arm, Suporte Braco de Microfone com Adaptador, compativel com K658" });
  assert.strictEqual(acc.ok, false);
  assert.match(acc.reason, /acessorio/);
  assert.ok(ps.matchPart({ brand: "Fifine", name: "A6T", specs: {} }, { title: "Microfone Gamer Fifine Ampligame A6t, RGB, USB, Com Braco Articulado" }).ok);
});

test("casamento: conjunto (PC, kit) antes do modelo e rejeitado", function () {
  const cpu = { brand: "AMD", name: "Ryzen 5 5600G", specs: {} };
  const pc = ps.matchPart(cpu, { title: "PC Gamer Skill AMD Ryzen 5 5600G 8GB RAM DDR4 SSD 256GB Fonte 500W" });
  assert.strictEqual(pc.ok, false);
  assert.match(pc.reason, /conjunto/);
  assert.ok(ps.matchPart(cpu, { title: "Processador AMD Ryzen 5 5600G AM4" }).ok);
  const kit = ps.matchPart({ brand: "Razer", name: "Kraken X Lite", specs: {} }, { title: "Kit Gamer Razer Game on Mouse Deathadder Essential, Headset Kraken X Lite" });
  assert.strictEqual(kit.ok, false);
});

test("casamento: dimensoes, DDR e capacidade", function () {
  const pad = { brand: "HyperX", name: "Pulsefire Mat", specs: { width: 450, height: 400 } };
  assert.ok(ps.matchPart(pad, { title: "Mousepad HyperX Pulsefire Mat (450x400mm)" }).ok);
  const wrong = ps.matchPart(pad, { title: "Mousepad HyperX Pulsefire Mat (300x360mm)" });
  assert.strictEqual(wrong.ok, false);
  assert.match(wrong.reason, /tamanho/);
  const ram = { brand: "Husky", name: "Impulse 8GB", specs: { type: "DDR4", capacity: 8 } };
  assert.ok(ps.matchPart(ram, { title: "Memoria RAM Husky Impulse, 8GB, DDR4" }).ok);
  assert.strictEqual(ps.matchPart(ram, { title: "Memoria RAM Husky Impulse, 8GB, DDR5" }).ok, false);
  assert.strictEqual(ps.matchPart(ram, { title: "Memoria RAM Husky Impulse, 16GB, DDR4" }).ok, false);
});

test("applyOffers: troca preco, cria e substitui a linha de oferta", function () {
  const src = [
    '    { id: "a-1", cat: "x", brand: "A", name: "Um", search: "A Um", price: 10,',
    '      specs: { k: 1 } },',
    '    { id: "a-2", cat: "x", brand: "A", name: "Dois", search: "A Dois", price: 20,',
    '      offers: [{ store: "KaBuM!", url: "https://velho", price: 20, checked: "2026-01-01", stock: true }],',
    '      specs: { k: 2 } },',
    '    /* ---------------- Y ---------------- */',
    ''
  ].join("\n");
  const r = ps.applyOffers(src, [
    { id: "a-1", url: "https://novo/1", price: 11.5, checked: "2026-12-20", stock: true },
    { id: "a-2", url: "https://novo/2", price: 21.9, checked: "2026-12-20", stock: false },
    { id: "nao-existe", url: "x", price: 1, checked: "d", stock: true }
  ]);
  assert.deepStrictEqual(r.applied, ["a-1", "a-2"]);
  assert.match(r.source, /id: "a-1".*price: 11\.5,/);
  assert.match(r.source, /offers: \[{ store: "KaBuM!", url: "https:\/\/novo\/1", price: 11\.5, checked: "2026-12-20", stock: true }\]/);
  assert.match(r.source, /id: "a-2".*price: 21\.9,/);
  assert.match(r.source, /url: "https:\/\/novo\/2", price: 21\.9, checked: "2026-12-20", stock: false/);
  assert.ok(r.source.indexOf("https://velho") < 0, "oferta antiga substituida");
  assert.match(r.source, /Y ----------------/);
});

test("applyChecks: atualiza so a oferta do URL e mantem as outras", function () {
  const src = [
    '    { id: "a-1", cat: "x", brand: "A", name: "Um", search: "A Um", price: 10,',
    '      offers: [{ store: "KaBuM!", url: "https://u1", price: 10, checked: "2026-01-01", stock: true }, { store: "Pichau", url: "https://u2", price: 12, checked: "2026-01-02", stock: true }],',
    '      specs: { k: 1 } },',
    '    { id: "a-2", cat: "x", brand: "A", name: "Dois", search: "A Dois", price: 20,',
    '      specs: { k: 2 } },',
    ''
  ].join("\\n");
  const r = ps.applyChecks(src, [
    { id: "a-1", url: "https://u2", price: 13.5, checked: "2026-12-21", stock: false },
    { id: "a-2", url: "https://nao-existe", price: 1, checked: "2026-12-21", stock: true }
  ]);
  assert.deepStrictEqual(r.applied, ["a-1"]);
  assert.match(r.source, /url: "https:\/\/u1", price: 10, checked: "2026-01-01", stock: true/);
  assert.match(r.source, /url: "https:\/\/u2", price: 13\.5, checked: "2026-12-21", stock: false/);
  assert.match(r.source, /id: "a-1".*price: 10,/);
  const r2 = ps.applyChecks(src, [{ id: "a-1", url: "https://u1", price: 11, checked: "2026-12-21", stock: true }]);
  assert.match(r2.source, /id: "a-1".*price: 11,/);
});
test("liveFor: escolhe o modelo exato e confirma a pagina", async function () {
  const orig = { search: ps.STORES.kabum.search, product: ps.STORES.kabum.product };
  try {
    ps.STORES.kabum.search = async function () {
      return [
        { store: "KaBuM!", title: "Microfone Fifine K658 Pro", url: "https://loja/pro", price: 100 },
        { store: "KaBuM!", title: "Microfone Fifine K658 Preto", url: "https://loja/k658", price: 450 }
      ];
    };
    ps.STORES.kabum.product = async function (url) { return { store: "KaBuM!", url: url, title: "x", price: 447.99, stock: true }; };
    const r = await ps.liveFor({ id: "mic-k658", brand: "Fifine", name: "K658", search: "Fifine K658", specs: {} });
    assert.strictEqual(r.url, "https://loja/k658");
    assert.strictEqual(r.price, 447.99);
    ps.STORES.kabum.search = async function () { return []; };
    assert.strictEqual(await ps.liveFor({ id: "x", brand: "Y", name: "Nada", search: "nada", specs: {} }), null);
  } finally {
    ps.STORES.kabum.search = orig.search;
    ps.STORES.kabum.product = orig.product;
  }
});

test("pruneMisses: miss de peca com oferta sai do arquivo", function () {
  const parts = [
    { id: "a", offers: [{ store: "KaBuM!" }] },
    { id: "b" },
    { id: "c", offers: [] }
  ];
  const r = ps.pruneMisses(parts, { a: "2026-12-20", b: "2026-12-20", c: "2026-01-01", z: "2026-01-01" });
  assert.strictEqual(r.removed, 1);
  assert.deepStrictEqual(Object.keys(r.misses).sort(), ["b", "c", "z"]);
});

test("slug da busca", function () {
  assert.strictEqual(ps.slug("HyperX Cloud III Wireless"), "hyperx-cloud-iii-wireless");
  assert.strictEqual(ps.slug("Memória RAM 8 GB (DDR4)"), "memoria-ram-8-gb-ddr4");
});
