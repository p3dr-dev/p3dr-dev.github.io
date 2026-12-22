/* Monta Setup - service worker: funciona offline quando aberto pelo link online.
   Navegacao: rede primeiro (conteudo novo), cache como reserva.
   Demais arquivos: cache primeiro, atualizando em segundo plano. */
const VERSION = "monta-setup-v66";
const SHELL = ["index.html", "guia-montagem.html", "pc-para-trading.html", "pc-gamer-barato.html", "upgrade-pc-antigo.html", "notebook-ou-desktop.html", "compatibilidade-de-pecas.html", "pc-lento-o-que-trocar.html", "pc-para-ia.html", "montagem-de-pc-passo-a-passo.html", "caixa-de-som-como-escolher.html", "mousepad-como-escolher.html", "microfone-como-escolher.html", "webcam-como-escolher.html", "cadeira-como-escolher.html", "pc-para-streaming.html", "mouse-como-escolher.html", "teclado-como-escolher.html", "headset-como-escolher.html", "pc-para-edicao-de-video.html", "placa-de-video-como-escolher.html", "perifericos-como-escolher.html", "monitor-como-escolher.html", "gabinete-e-cooler-como-escolher.html", "processador-como-escolher.html", "ssd-como-escolher.html", "placa-mae-como-escolher.html", "placa-de-video-vram-para-1080p-1440p.html", "fonte-para-pc-quantos-watts.html", "memoria-ram-quanto-preciso.html", "quanto-custa-montar-pc.html", "pc-para-programar.html", "melhores-pecas.html", "pc-pronto-ou-montado.html", "pc-para-estudo-e-trabalho.html", "guia-de-compra-pc.html", "pc-usado.html", "mapa-de-orcamento.html", "pc-para-design-3d.html", "glossario-de-pecas.html", "checklist-de-compra.html", "primeiro-pc-como-comecar.html", "pc-para-musica.html", "pc-para-home-office.html", "pc-para-servidor-nas.html", "sobre.html", "contato.html", "perguntas-frequentes.html", "onde-comprar-pecas-de-pc.html", "como-vender-pc-usado.html", "water-cooler-ou-air-cooler.html", "pc-para-emulacao.html", "pc-para-fotografia-e-design.html", "pc-para-criancas-e-familia.html", "como-usar-o-monta-setup.html", "pc-para-tv-4k-e-sala.html", "pc-para-cad-e-engenharia.html", "guias.html", "./", "styles.css", "fonts.css", "app.js", "engine.js", "data.js", "affiliates.js", "ads.js", "checkout.js", "manifest.webmanifest", "favicon.svg", "icon-192.png"];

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
