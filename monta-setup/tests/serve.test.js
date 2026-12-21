/* Testes do servidor local: node --test tests/serve.test.js */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const { createServer } = require("../tools/serve.js");

function listen(server) {
  return new Promise(function (res) { server.listen(0, "127.0.0.1", function () { res(server.address().port); }); });
}

test("servidor local: site, health, precos e erros", async function () {
  const calls = [];
  const server = createServer({
    priceFor: async function (id) {
      calls.push(id);
      return id === "cpu-5600" ? { id: id, url: "https://loja/x", price: 999, stock: true } : null;
    }
  });
  const port = await listen(server);
  const base = "http://127.0.0.1:" + port;
  try {
    const health = await (await fetch(base + "/api/health")).json();
    assert.strictEqual(health.ok, true);

    const page = await (await fetch(base + "/")).text();
    assert.match(page, /Monta Setup/);

    const css = await fetch(base + "/styles.css");
    assert.match(css.headers.get("content-type"), /text\/css/);

    const prices = await (await fetch(base + "/api/prices?ids=cpu-5600,x-nao-existe")).json();
    assert.deepStrictEqual(calls, ["cpu-5600", "x-nao-existe"]);
    assert.strictEqual(prices.prices.length, 1);
    assert.strictEqual(prices.prices[0].price, 999);

    const missing = await fetch(base + "/nao-existe.html");
    assert.strictEqual(missing.status, 404);

    const traversal = await fetch(base + "/..%2f..%2fWindows/win.ini");
    assert.ok(traversal.status === 403 || traversal.status === 404, "sem sair do projeto: " + traversal.status);
  } finally {
    await new Promise(function (res) { server.close(res); });
  }
});
