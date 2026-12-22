/* Monta Setup - service worker: funciona offline quando aberto pelo link online.
   Navegacao: rede primeiro (conteudo novo), cache como reserva.
   Demais arquivos: cache primeiro, atualizando em segundo plano. */
const VERSION = "monta-setup-v58";
const SHELL = ["./", "index.html", "guias.html", "sobre.html", "contato.html", "perguntas-frequentes.html", "onde-comprar-pecas-de-pc.html", "como-vender-pc-usado.html", "water-cooler-ou-air-cooler.html", "pc-para-emulacao.html", "pc-para-fotografia-e-design.html", "pc-para-criancas-e-familia.html", "como-usar-o-monta-setup.html", "mapa-de-orcamento.html", "glossario-de-pecas.html", "pc-para-design-3d.html", "checklist-de-compra.html", "primeiro-pc-como-comecar.html", "pc-para-musica.html", "pc-para-trading.html", "pc-para-home-office.html", "pc-para-servidor-nas.html", "guia-montagem.html", "pc-gamer-barato.html", "upgrade-pc-antigo.html", "pc-para-estudo-e-trabalho.html", "pc-pronto-ou-montado.html", "melhores-pecas.html", "pc-para-programar.html", "quanto-custa-montar-pc.html", "memoria-ram-quanto-preciso.html", "fonte-para-pc-quantos-watts.html", "placa-de-video-vram-para-1080p-1440p.html", "placa-mae-como-escolher.html", "ssd-como-escolher.html", "processador-como-escolher.html", "gabinete-e-cooler-como-escolher.html", "monitor-como-escolher.html", "perifericos-como-escolher.html", "placa-de-video-como-escolher.html", "pc-para-edicao-de-video.html", "headset-como-escolher.html", "teclado-como-escolher.html", "mouse-como-escolher.html", "pc-para-streaming.html", "cadeira-como-escolher.html", "webcam-como-escolher.html", "microfone-como-escolher.html", "mousepad-como-escolher.html", "caixa-de-som-como-escolher.html", "montagem-de-pc-passo-a-passo.html", "pc-para-ia.html", "pc-lento-o-que-trocar.html", "compatibilidade-de-pecas.html", "notebook-ou-desktop.html", "pc-usado.html", "guia-de-compra-pc.html", "styles.css", "fonts.css", "app.js", "engine.js", "data.js", "affiliates.js", "ads.js", "checkout.js", "manifest.webmanifest", "favicon.svg", "icon-192.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  const req = e.request;
  if (req.method !== "GET" || !/^https?:/.test(req.url)) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(function (r) {
      const copy = r.clone();
      caches.open(VERSION).then(function (c) { c.put(req, copy); });
      return r;
    }).catch(function () {
      return caches.match(req).then(function (r) { return r || caches.match("index.html"); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    const live = fetch(req).then(function (res) {
      if (res.ok) caches.open(VERSION).then(function (c) { c.put(req, res.clone()); });
      return res;
    }).catch(function () { return null; });
    return hit || live;
  }));
});
