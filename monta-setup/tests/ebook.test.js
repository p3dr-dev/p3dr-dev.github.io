/* E-book: valida o HTML gerado (sem rodar o gerador).
   Se o gerador mudar e quebrar, este teste pega antes de vender o PDF. */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "livro", "guia-de-compra.html"), "utf8");
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "data.js"), "utf8"), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "engine.js"), "utf8"), sandbox);
const E = sandbox.window.Engine;
const byId = {};
sandbox.window.DATA.parts.forEach(function (p) { byId[p.id] = p; });

test("e-book: sem artefato de template", function () {
  ["\u0024{", "undefined", "NaN", "[object Object]"].forEach(function (bad) {
    assert.ok(html.indexOf(bad) < 0, "e-book contém " + bad);
  });
  assert.match(html, /<title>[^<]{10,}<\/title>/);
});

test("e-book: links de preset abrem builds compatíveis", function () {
  const hashes = [];
  const re = /href="https:\/\/p3dr-dev\.github\.io\/monta-setup\/index\.html#([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) hashes.push(m[1].replace(/&amp;/g, "&"));
  assert.ok(hashes.length >= 3, "esperava presets no e-book, achei " + hashes.length);
  hashes.forEach(function (h) {
    const st = E.decodeState("#" + h, byId);
    assert.ok(st, "hash inválido: " + h.slice(0, 40));
    const b = {};
    Object.keys(st.sel).forEach(function (c) { b[c] = byId[st.sel[c]]; });
    assert.ok(b.cpu && b.mb && b.ram, "preset sem peça básica: " + h.slice(0, 40));
    assert.ok(E.compatible(b), "preset incompatível: " + h.slice(0, 40));
  });
});

test("e-book: sumário numera as mesmas seções do texto", function () {
  const toc = (html.match(/<ul class="toc">([\s\S]*?)<\/ul>/) || [])[1] || "";
  const nums = Array.from(toc.matchAll(/<li>(\d+)\./g)).map(function (m) { return m[1]; });
  assert.ok(nums.length >= 15, "sumário curto: " + nums.length);
  nums.forEach(function (n) {
    assert.ok(html.indexOf("<h2>" + n + ". ") >= 0, "seção " + n + " do sumário não existe no texto");
  });
});