"use strict";
/* SEO estático: sitemap, canonical/OG das páginas, JSON-LD, links internos e robots. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SITE = "https://p3dr-dev.github.io/monta-setup/";
const PAGES = ["index.html", "guias.html", "mapa-de-orcamento.html", "glossario-de-pecas.html", "pc-para-design-3d.html", "checklist-de-compra.html", "primeiro-pc-como-comecar.html", "pc-para-musica.html", "pc-para-trading.html", "pc-para-home-office.html", "pc-para-servidor-nas.html", "sobre.html", "contato.html", "perguntas-frequentes.html", "onde-comprar-pecas-de-pc.html", "como-vender-pc-usado.html", "water-cooler-ou-air-cooler.html", "pc-para-emulacao.html", "pc-para-fotografia-e-design.html", "pc-para-criancas-e-familia.html", "como-usar-o-monta-setup.html", "pc-para-cad-e-engenharia.html", "pc-para-tv-4k-e-sala.html", "guia-montagem.html", "pc-gamer-barato.html", "upgrade-pc-antigo.html", "pc-para-estudo-e-trabalho.html", "pc-pronto-ou-montado.html", "melhores-pecas.html", "pc-para-programar.html", "quanto-custa-montar-pc.html", "memoria-ram-quanto-preciso.html", "fonte-para-pc-quantos-watts.html", "placa-de-video-vram-para-1080p-1440p.html", "placa-mae-como-escolher.html", "ssd-como-escolher.html", "processador-como-escolher.html", "gabinete-e-cooler-como-escolher.html", "monitor-como-escolher.html", "perifericos-como-escolher.html", "placa-de-video-como-escolher.html", "pc-para-edicao-de-video.html", "headset-como-escolher.html", "teclado-como-escolher.html", "mouse-como-escolher.html", "pc-para-streaming.html", "cadeira-como-escolher.html", "webcam-como-escolher.html", "microfone-como-escolher.html", "mousepad-como-escolher.html", "caixa-de-som-como-escolher.html", "montagem-de-pc-passo-a-passo.html", "pc-para-ia.html", "pc-lento-o-que-trocar.html", "compatibilidade-de-pecas.html", "notebook-ou-desktop.html", "guia-de-compra-pc.html", "pc-usado.html"];
const read = function (f) { return fs.readFileSync(path.join(ROOT, f), "utf8"); };
const pageUrl = function (f) { return f === "index.html" ? SITE : SITE + f; };
function locs() {
  return Array.from(read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)).map(function (m) { return m[1]; });
}
function hrefs(html) {
  return Array.from(html.matchAll(/href="([^"]+)"/g)).map(function (m) { return m[1]; });
}

test("sitemap: lista exatamente as páginas indexáveis", function () {
  assert.deepStrictEqual(locs().slice().sort(), PAGES.map(pageUrl).sort());
});

test("sitemap: cada URL aponta para um arquivo local", function () {
  locs().forEach(function (u) {
    assert.ok(u.indexOf(SITE) === 0, u);
    const file = u.slice(SITE.length) || "index.html";
    assert.ok(fs.existsSync(path.join(ROOT, file)), file);
  });
});

test("páginas: título, descrição, canonical e OG", function () {
  PAGES.forEach(function (file) {
    const html = read(file);
    assert.match(html, /<title>[^<]{15,}<\/title>/, file + " title");
    assert.match(html, /<meta name="description" content="[^"]{40,}"/, file + " description");
    assert.ok(html.indexOf('<link rel="canonical" href="' + pageUrl(file) + '">') >= 0, file + " canonical");
    assert.ok(html.indexOf('property="og:title"') >= 0, file + " og:title");
    assert.ok(html.indexOf('property="og:url" content="' + pageUrl(file) + '"') >= 0, file + " og:url");
    assert.ok(html.indexOf('property="og:image"') >= 0, file + " og:image");
  });
});

test("JSON-LD: todo bloco é JSON válido", function () {
  PAGES.forEach(function (file) {
    const blocks = Array.from(read(file).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g));
    blocks.forEach(function (b) {
      const data = JSON.parse(b[1]);
      assert.ok(data["@context"], file);
      assert.ok(data["@type"], file);
    });
  });
});

test("links internos resolvem e todas as páginas são alcançáveis a partir da inicial", function () {
  const seen = new Set(["index.html"]);
  const queue = ["index.html"];
  while (queue.length) {
    const file = queue.shift();
    hrefs(read(file)).forEach(function (h) {
      if (/^(https?:|mailto:|#)/.test(h) || h.slice(-5) !== ".html") return;
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), h));
      assert.ok(fs.existsSync(path.join(ROOT, target)), file + " -> " + h);
      if (!seen.has(target)) { seen.add(target); queue.push(target); }
    });
  }
  PAGES.forEach(function (p) { assert.ok(seen.has(p), "alcançável: " + p); });
});

test("robots.txt aponta o sitemap e privacidade continua noindex", function () {
  assert.match(read("robots.txt"), /Sitemap: https:\/\/p3dr-dev\.github\.io\/monta-setup\/sitemap\.xml/);
  assert.match(read("privacidade.html"), /<meta name="robots" content="noindex">/);
});
