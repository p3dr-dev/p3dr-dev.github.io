/* Qualidade das páginas publicadas: metadados, artefatos de template e hub.
   Roda sobre o HTML final - pega regressão do gerador sem depender dele. */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const files = fs.readdirSync(ROOT).filter(function (f) { return /\.html$/.test(f); });
const read = function (f) { return fs.readFileSync(path.join(ROOT, f), "utf8"); };

test("páginas: uma h1, lang e canonical", function () {
  files.forEach(function (f) {
    const html = read(f);
    assert.strictEqual((html.match(/<h1[\s>]/g) || []).length, 1, f + " precisa de exatamente uma h1");
    assert.match(html, /<html lang="pt-BR">/, f + " sem lang pt-BR");
    if (f !== "privacidade.html") {
      assert.match(html, /<link rel="canonical" href="https:\/\/p3dr-dev\.github\.io\/monta-setup\//, f + " sem canonical");
    }
  });
});

test("páginas: título e descrição na medida, sem repetição", function () {
  const titles = {};
  files.forEach(function (f) {
    const html = read(f);
    const t = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
    const d = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
    assert.ok(t.length >= 15 && t.length <= 60, f + " título com " + t.length + " caracteres");
    assert.ok(d.length >= 40 && d.length <= 160, f + " descrição com " + d.length + " caracteres");
    assert.ok(!titles[t], "título repetido: " + t + " (" + titles[t] + " e " + f + ")");
    titles[t] = f;
  });
});

test("páginas: sem artefato de template ou valor inválido", function () {
  const bad = ["\u0024{", "undefined", "NaN", "[object Object]"];
  files.forEach(function (f) {
    const html = read(f);
    bad.forEach(function (b) {
      assert.ok(html.indexOf(b) < 0, f + " contém \"" + b + "\"");
    });
  });
});

test("páginas: o hub guias.html linka todas as páginas indexáveis", function () {
  const hub = read("guias.html");
  files.filter(function (f) { return ["index.html", "privacidade.html", "guias.html"].indexOf(f) < 0; }).forEach(function (f) {
    assert.ok(hub.indexOf('href="' + f + '"') >= 0, "fora do hub: " + f);
  });
});