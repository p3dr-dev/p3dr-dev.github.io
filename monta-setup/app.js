(function () {
  "use strict";
  var D = window.DATA, E = window.Engine;
  var CATS = D.categories, PARTS = D.parts, ORDER = E.ORDER;
  var CAT = {}, PART = {};
  CATS.forEach(function (c) { CAT[c.id] = c; });
  PARTS.forEach(function (p) { PART[p.id] = p; });

  var brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: 2 });
  var nf = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  /* ---------- icones ---------- */
  var ICONS = {
    cpu: '<rect x="7" y="7" width="10" height="10" rx="1.6"/><rect x="10" y="10" width="4" height="4" rx="1"/><path d="M9 7V4M12 7V4M15 7V4M9 17v3M12 17v3M15 17v3M7 9H4M7 12H4M7 15H4M17 9h3M17 12h3M17 15h3"/>',
    mb: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="7" y="8" width="5" height="5" rx="1"/><path d="M15 8h3M15 11h3M15 14h3M7 16h8"/>',
    ram: '<rect x="3" y="7" width="18" height="10" rx="1.6"/><path d="M7 7v10M11 7v10M15 7v10M19 7v10"/><path d="M5 17v2M9 17v2M13 17v2M17 17v2"/>',
    gpu: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="9" cy="12" r="3"/><path d="M9 9v6M6 12h6"/><path d="M15 10h4M15 14h4M4 18v2M4 6V4"/>',
    storage: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1"/><circle cx="9" cy="15" r="1"/><path d="M13 9h4M13 15h4"/>',
    psu: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="8" cy="12" r="2.2"/><path d="M14 10h4M14 14h4M8 18v2"/>',
    case: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9 7h6M9 10h6"/><circle cx="12" cy="15" r="2"/>',
    cooler: '<circle cx="12" cy="12" r="4"/><path d="M12 8c2-3 6-3 7-1s-1 5-4 5M12 16c-2 3-6 3-7 1s1-5 4-5M8 12c-3-2-3-6-1-7s5 1 5 4M16 12c3 2 3 6 1 7s-5-1-5-4"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>',
    mouse: '<rect x="8" y="2.5" width="8" height="19" rx="4"/><path d="M12 2.5v6M8 8.5h8"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6"/>',
    headset: '<path d="M4 14v-1a8 8 0 0 1 16 0v1"/><rect x="2.5" y="13.5" width="4.5" height="7" rx="2"/><rect x="17" y="13.5" width="4.5" height="7" rx="2"/><path d="M19 20.5a4 4 0 0 1-4 1.5h-2"/>',
    webcam: '<rect x="2" y="6" width="20" height="13" rx="3"/><circle cx="12" cy="12.5" r="3.6"/><circle cx="12" cy="12.5" r="1.2"/><path d="M7 6l1.5-2h7L17 6"/>',
    mousepad: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M3 12h18"/><circle cx="17" cy="15" r="1.2"/>',
    microphone: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3.5M8 21.5h8"/>',
    speaker: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><circle cx="12" cy="14.5" r="3.2"/><circle cx="12" cy="7.5" r="1.2"/>',
    chair: '<path d="M7 3h10v7H7z"/><path d="M5 10h14v6H5z"/><path d="M7 16v5M17 16v5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v5M12 17h.01"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    scale: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7h6L5 7ZM19 7l-3 7h6l-3-7Z"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/>',
    json: '<path d="M8 3H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1M16 3h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 17h12v4H6z"/>',
    box: '<path d="M3 7h18v4H3zM5 11v9h14v-9"/><path d="M10 15h4"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z"/><path d="M8 10h8M8 14h5"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || "") + '</svg>';
  }

  /* ---------- estado ---------- */
  var CAT_COLORS = { cpu: "#f2b45e", mb: "#9db4d8", ram: "#8fd0a8", gpu: "#e08a7d", storage: "#b9a6e8", psu: "#e8d18f", case: "#8fb8b0", cooler: "#c9a7d8", monitor: "#a8b88f", mouse: "#d8a79d", keyboard: "#a7c8d8", headset: "#c8b8a7", webcam: "#b8c8d8", mousepad: "#b8d8c8", microphone: "#d8c8b8", speaker: "#c8d8b8", chair: "#d8b8c8" };
  var LS_KEY = "monta-setup-v1";
  var state = {
    sel: {}, prices: {}, extras: [], owned: [], locked: {}, optCats: null, sort: {}, facet: {}, maxPrice: {},
    active: "cpu", query: "", showIncompatible: false, onlyOffers: false, compare: [], live: {}
  };
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      Object.keys(saved).forEach(function (k) { if (k in state) state[k] = saved[k]; });
    }
  } catch (e) {}
  /* limite de 4 unidades extras POR PEÇA (não no total do build) */
  function capExtras(list) {
    var seen = {};
    return list.filter(function (id) {
      seen[id] = (seen[id] || 0) + 1;
      return seen[id] <= 4;
    });
  }
  Object.keys(state.sel).forEach(function (k) { if (!PART[state.sel[k]]) delete state.sel[k]; });
  if (state.optCats) state.optCats = state.optCats.filter(function (id) { return !!CAT[id]; });
  state.extras = capExtras((state.extras || []).filter(function (id) { var p = PART[id]; return p && (p.cat === "storage" || p.cat === "ram" || p.cat === "monitor") && (p.cat !== "storage" || state.sel[p.cat] !== id); }));
  state.owned = (state.owned || []).filter(function (id) { return !!PART[id]; });

  /* O build também vive no endereço (#s=...&p=...): recarregar ou compartilhar a URL mantém tudo. */
  function encodeHash() { return E.encodeState(state); }
  function decodeHash() { return E.decodeState(location.hash, PART); }
  var fromHash = decodeHash();
  if (fromHash) {
    state.sel = fromHash.sel;
    Object.keys(fromHash.prices).forEach(function (id) { state.prices[id] = fromHash.prices[id]; });
    state.extras = capExtras(fromHash.extras.filter(function (id) { var p = PART[id]; return p && (p.cat === "storage" || p.cat === "ram" || p.cat === "monitor") && (p.cat !== "storage" || state.sel[p.cat] !== id); }));
    state.owned = fromHash.owned.filter(function (id) { return !!PART[id]; });
  }
  var undoStack = [], redoStack = [];
  var prevSnap = JSON.stringify({ sel: state.sel, extras: state.extras, owned: state.owned });
  function persist() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ sel: state.sel, prices: state.prices, extras: state.extras, owned: state.owned, optCats: state.optCats, sort: state.sort }));
    } catch (e) {}
    try {
      var h = encodeHash();
      history.replaceState(null, "", h || location.pathname + location.search);
    } catch (e2) {}
  }
  function save() {
    var now = JSON.stringify({ sel: state.sel, extras: state.extras, owned: state.owned });
    if (now !== prevSnap) {
      undoStack.push(prevSnap);
      if (undoStack.length > 40) undoStack.shift();
      prevSnap = now;
      redoStack = [];
    }
    persist();
  }
  function applySnap(s) {
    state.sel = s.sel;
    state.extras = s.extras;
    state.owned = s.owned || [];
    prevSnap = JSON.stringify({ sel: state.sel, extras: state.extras, owned: state.owned });
    persist();
    renderAll();
  }
  function undo() {
    if (!undoStack.length) { toast("Nada para desfazer."); return; }
    redoStack.push(prevSnap);
    applySnap(JSON.parse(undoStack.pop()));
    toast("Desfeito.");
  }
  function redo() {
    if (!redoStack.length) { toast("Nada para refazer."); return; }
    undoStack.push(prevSnap);
    applySnap(JSON.parse(redoStack.pop()));
    toast("Refeito.");
  }

  /* Builds guardados A/B: persistem onde o navegador deixa, sempre duram a sessão. */
  var SLOTS_KEY = "monta-setup-slots-v1";
  var REQ_KEY = "monta-setup-requests-v1";
  var requests = (function () {
    try { return JSON.parse(localStorage.getItem(REQ_KEY)) || []; } catch (e) { return []; }
  })();
  function saveRequests() {
    try { localStorage.setItem(REQ_KEY, JSON.stringify(requests)); } catch (e) {}
  }
  var slots = (function () {
    try { return JSON.parse(localStorage.getItem(SLOTS_KEY)) || {}; } catch (e) { return {}; }
  })();
  function saveSlots() {
    try { localStorage.setItem(SLOTS_KEY, JSON.stringify(slots)); } catch (e) {}
  }

  function build() {
    var b = {};
    ORDER.forEach(function (cat) { var id = state.sel[cat]; if (id && PART[id]) b[cat] = PART[id]; });
    return b;
  }
  function hasAny() { return Object.keys(build()).length > 0 || state.extras.length > 0; }
  function extraParts() { return state.extras.map(function (id) { return PART[id]; }).filter(Boolean); }
  /* nome da peça extra na interface: disco, RAM ou monitor */
  function extraLabel(p) { return p.cat === "storage" ? "Disco extra" : p.cat === "ram" ? "RAM extra" : p.cat === "monitor" ? "Monitor extra" : "Extra"; }
  function extrasPower() { return extraParts().reduce(function (a, p) { return a + (p.cat === "ram" ? 3 : p.specs.kind === "HDD" ? 10 : 7); }, 0); }
  function totalWithExtras() {
    var tot = E.buildTotal(build(), priceMap());
    extraParts().forEach(function (p) {
      var pr = E.priceOf(p, priceMap());
      if (pr == null) tot.missing++; else tot.total += pr;
    });
    return tot;
  }
  function ownedOn(id) { return state.owned.indexOf(id) >= 0; }
  function ownedSelected() {
    var b = build();
    var list = [];
    ORDER.forEach(function (c) { if (b[c] && ownedOn(b[c].id)) list.push(b[c]); });
    extraParts().forEach(function (p) { if (ownedOn(p.id)) list.push(p); });
    return list;
  }
  function ownedSum() {
    return ownedSelected().reduce(function (a, p) { return a + (E.priceOf(p, priceMap()) || 0); }, 0);
  }
  function summaryRow(cat, p, act) {
    var pr = effectivePrice(p);
    var owned = ownedOn(p.id);
    return '<div class="summary-row">' +
      '<span class="s-icon">' + icon(CAT[cat].icon) + '</span>' +
      '<span class="s-name">' + esc(p.name) + ' <span class="s-brand">' + esc(p.brand) + '</span>' + (act === "remove-extra" ? '<span class="s-extra">extra</span>' : "") + (owned ? '<span class="s-owned">já tenho</span>' : "") + '</span>' +
      '<span class="s-price' + (pr == null ? " missing" : "") + '">' + (pr == null ? "sem preço" : brl.format(pr)) + (state.live[p.id] != null && state.prices[p.id] == null ? '<span class="s-live" title="preço ao vivo da loja">ao vivo</span>' : "") + '</span>' +
      '<button type="button" class="s-owned-btn' + (owned ? " on" : "") + '" data-act="owned" data-id="' + p.id + '" title="' + (owned ? "Já tenho - clique para desmarcar" : "Já tenho esta peça") + '" aria-label="' + (owned ? "Desmarcar já tenho" : "Marcar já tenho") + '">' + icon("box") + '</button>' +
      (act === "remove" ? '<button type="button" class="s-lock' + (state.locked[cat] ? " on" : "") + '" data-act="lock" data-cat="' + cat + '" title="' + (state.locked[cat] ? "Destravar" : "Travar esta peça no otimizador") + '" aria-label="' + (state.locked[cat] ? "Destravar" : "Travar") + '">' + icon("lock") + '</button>' : "") +
      '<button type="button" class="s-remove" data-act="' + act + '" data-cat="' + cat + '" data-id="' + p.id + '" aria-label="Remover ' + esc(p.name) + '">×</button>' +
    '</div>';
  }

  function slotBuild(slot) {
    var b = {};
    ORDER.forEach(function (c) { var id = slot.sel[c]; if (id && PART[id]) b[c] = PART[id]; });
    return b;
  }
  function slotExtras(slot) { return (slot.extras || []).map(function (id) { return PART[id]; }).filter(Boolean); }
  function slotTotal(slot) {
    var tot = E.buildTotal(slotBuild(slot), state.prices);
    slotExtras(slot).forEach(function (p) { var pr = E.priceOf(p, state.prices); if (pr == null) tot.missing++; else tot.total += pr; });
    return tot;
  }
  function slotLoad(slot) {
    return E.estimateLoad(slotBuild(slot)) + slotExtras(slot).reduce(function (a, p) { return a + (p.cat === "ram" ? 3 : p.specs.kind === "HDD" ? 10 : 7); }, 0);
  }
  function renderSlots() {
    var rows = ["A", "B"].map(function (k) {
      var s = slots[k];
      if (!s) return '<div class="slot-row empty"><span class="slot-key">' + k + '</span><span class="slot-name">vazio</span></div>';
      var t = slotTotal(s);
      return '<div class="slot-row"><span class="slot-key">' + k + '</span>' +
        '<span class="slot-name">' + brl.format(t.total) + (t.missing ? " + " + t.missing + " sem preço" : "") + '</span>' +
        '<button type="button" class="slot-mini" data-act="load-slot" data-slot="' + k + '">carregar</button>' +
        '<button type="button" class="slot-mini" data-act="clear-slot" data-slot="' + k + '" aria-label="Apagar build ' + k + '">×</button></div>';
    }).join("");
    return '<div class="slots">' +
      '<div class="slots-head"><span>builds guardados</span><span>' +
        '<button type="button" data-act="save-slot" data-slot="A">guardar A</button>' +
        '<button type="button" data-act="save-slot" data-slot="B">guardar B</button>' +
      '</span></div>' + rows +
      '<button type="button" class="btn btn-small slots-compare" data-act="compare-slots"' + (slots.A && slots.B ? "" : " disabled") + '>' + icon("scale") + ' Comparar A × B</button>' +
    '</div>';
  }

  /* ---------- precos ---------- */
  function parsePriceInput(rawv) { return E.parsePrice(rawv); }
  /* preço digitado pelo usuário manda; senão vale o preço ao vivo do servidor local */
  function priceMap() { return Object.assign({}, state.live, state.prices); }
  function effectivePrice(part) { return E.priceOf(part, priceMap()); }
  function fmtPrice(part) { var v = effectivePrice(part); return v == null ? "sem preço" : brl.format(v); }

  /* ---------- specs ---------- */
  var UNITS = {
    base: function (v) { return v + " GHz"; }, boost: function (v) { return v + " GHz"; },
    tdp: function (v) { return v + " W"; }, l3: function (v) { return v + " MB"; },
    capacity: function (v) { return v >= 1000 ? (v / 1000) + " TB" : v + " GB"; },
    speed: function (v) { return v + " MT/s"; }, voltage: function (v) { return v + " V"; },
    cl: function (v) { return "CL" + v; }, vram: function (v) { return v + " GB"; },
    bus: function (v) { return v + "-bit"; }, length: function (v) { return v + " mm"; },
    read: function (v) { return v + " MB/s"; }, write: function (v) { return v + " MB/s"; },
    watts: function (v) { return v + " W"; }, height: function (v) { return v + " mm"; },
    tdpRated: function (v) { return v + " W"; }, maxGpu: function (v) { return v + " mm"; },
    maxCooler: function (v) { return v + " mm"; }, size: function (v) { return nf.format(v) + '"'; },
    refresh: function (v) { return v + " Hz"; },
    dpi: function (v) { return nf.format(v) + " DPI"; },
    buttons: function (v) { return v + " botões"; },
    weight: function (v) { return v + " g"; },
    driver: function (v) { return v + " mm"; },
    fps: function (v) { return v + " fps"; },
    width: function (v) { return v + " mm"; },
    thickness: function (v) { return v + " mm"; },
    sampleRate: function (v) { return v + " kHz"; },
    power: function (v) { return v + " W RMS"; },
    pesoMax: function (v) { return v + " kg"; }
  };
  function fmtSpec(key, val) {
    if (val === true) return "Sim";
    if (val === false) return "Não";
    if (val == null) return (key === "maxGpu" || key === "maxCooler" || key === "height" || key === "thickness") ? "n/d" : "Não";
    if (UNITS[key]) return UNITS[key](val);
    return String(val);
  }
  function dirMark(k) {
    var dir = E.directionOf(k);
    if (!dir) return "";
    return '<span class="spec-dir" title="' + (dir > 0 ? "quanto mais, melhor" : "quanto menos, melhor") + '">' + (dir > 0 ? "↑" : "↓") + '</span>';
  }
  function specSheet(p) {
    var labels = D.specLabels[p.cat] || {};
    var keys = Object.keys(labels).filter(function (k) { return p.specs[k] !== undefined; });
    if (!keys.length) return "";
    return '<details class="spec-sheet"><summary>ficha técnica</summary><dl>' +
      keys.map(function (k) { return '<dt>' + esc(labels[k]) + dirMark(k) + '</dt><dd>' + esc(fmtSpec(k, p.specs[k])) + '</dd>'; }).join("") +
      '</dl></details>';
  }
  function chips(part) {
    var s = part.specs, out = [];
    switch (part.cat) {
      case "cpu": out = [s.socket, s.cores + "c/" + s.threads + "t", s.boost + " GHz", s.mem, s.tdp + " W", s.igpu ? "iGPU" : null]; break;
      case "mb": out = [s.socket, s.chipset, s.form, s.memType, s.wifi ? "Wi-Fi" : null]; break;
      case "ram": out = [s.type, s.capacity + " GB", s.modules, s.speed + " MT/s", "CL" + s.cl]; break;
      case "gpu": out = [s.vram + " GB " + s.vramType, s.bus + "-bit", s.tdp + " W", s.length + " mm"]; break;
      case "storage": out = [s.kind, UNITS.capacity(s.capacity), s.read + " MB/s leitura"]; break;
      case "psu": out = [s.watts + " W", s.efficiency, s.modular === "Total" ? "modular" : null]; break;
      case "case": out = [s.forms, s.maxGpu != null ? "GPU " + s.maxGpu + " mm" : "GPU: limite n/d", s.maxCooler != null ? "cooler " + s.maxCooler + " mm" : "cooler: limite n/d"]; break;
      case "cooler": out = [s.kind, s.height != null ? s.height + " mm" : "altura n/d", s.tdpRated + " W TDP"]; break;
      case "monitor": out = [UNITS.size(s.size), s.resolution, s.refresh + " Hz", s.panel]; break;
      case "mouse": out = [s.connection, nf.format(s.dpi) + " DPI", s.buttons != null ? s.buttons + " botões" : null, s.weight != null ? s.weight + " g" : null]; break;
      case "keyboard": out = [s.type, s.layout, s.connection, s.switch]; break;
      case "headset": out = [s.connection, s.driver != null ? s.driver + " mm" : null, s.weight != null ? s.weight + " g" : null, s.mic ? "mic " + s.mic : null]; break;
      case "webcam": out = [s.resolution, s.fps + " fps", s.connection, s.mic ? "mic " + s.mic : null, s.light]; break;
      case "mousepad": out = [s.width + " × " + s.height + " mm", s.thickness != null ? s.thickness + " mm de espessura" : null]; break;
      case "microphone": out = [s.type, s.polar, s.connection, s.sampleRate != null ? s.sampleRate + " kHz" : null]; break;
      case "speaker": out = [s.type, s.power != null ? s.power + " W RMS" : null, s.connection]; break;
      case "chair": out = [s.tipo, "até " + s.pesoMax + " kg"]; break;
    }
    return out.filter(function (x) { return x != null; });
  }

  /* ---------- desempenho e valor ---------- */
  var PERF_RANGE = {};
  ORDER.forEach(function (cat) {
    var vals = PARTS.filter(function (p) { return p.cat === cat; }).map(function (p) { return E.rawPerf(p); });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    PERF_RANGE[cat] = { min: min, max: max === min ? min + 1 : max };
  });
  function perfPct(part) {
    var r = PERF_RANGE[part.cat];
    return Math.round(Math.max(0, Math.min(1, (E.rawPerf(part) - r.min) / (r.max - r.min))) * 100);
  }
  /* Fronteira: peça que nenhuma outra bate sendo mais barata E mais rápida ao mesmo tempo. */
  function paretoSet(catParts) {
    var priced = catParts.filter(function (p) { return effectivePrice(p) != null; });
    var map = {};
    priced.forEach(function (p) {
      var pr = effectivePrice(p), pf = E.rawPerf(p);
      var dominated = priced.some(function (q) {
        if (q.id === p.id) return false;
        var qr = effectivePrice(q), qf = E.rawPerf(q);
        return qr <= pr && qf >= pf && (qr < pr || qf > pf);
      });
      if (!dominated) map[p.id] = true;
    });
    return map;
  }
  function valueScore(part) {
    var pr = effectivePrice(part);
    if (pr == null || pr <= 0) return null;
    var best = 0;
    PARTS.forEach(function (p) {
      if (p.cat !== part.cat) return;
      var pp = effectivePrice(p);
      if (pp == null || pp <= 0) return;
      var v = E.rawPerf(p) / pp;
      if (v > best) best = v;
    });
    if (!best) return null;
    return Math.round((E.rawPerf(part) / pr) / best * 100);
  }

  /* ---------- próximo upgrade ---------- */
  function suggestUpgrades() { return E.suggestUpgrades(PARTS, build(), priceMap(), 0); }

  /* ---------- compatibilidade ---------- */
  function baseMsgs() { return E.check(build()); }
  function incompatFor(part) {
    var base = baseMsgs();
    if (base.some(function (m) { return m.level === "error"; })) return null;
    var probe = build();
    probe[part.cat] = part;
    var msgs = E.check(probe);
    var fresh = msgs.filter(function (m) {
      return m.level === "error" && !base.some(function (b) { return b.msg === m.msg; });
    });
    return fresh.length ? fresh[0].msg : null;
  }

  /* ---------- lojas ---------- */
  function slug(s) {
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  /* afiliado: com o código configurado em affiliates.js o link monetiza; sem código, é o link normal */
  var AFF = window.AFFILIATES || {};
  var STORE_KEYS = { "KaBuM!": "kabum", "Pichau": "pichau", "Terabyte": "terabyte", "Mercado Livre": "mercadolivre", "Amazon": "amazon" };
  function affiliateUrl(url, store) {
    var a = AFF[store];
    if (!a || !url) return url;
    if (store === "amazon" && a.tag) {
      if (/([?&])tag=/.test(url)) return url;
      return url + (url.indexOf("?") >= 0 ? "&" : "?") + "tag=" + encodeURIComponent(a.tag);
    }
    if (store === "kabum" && a.awinmid && a.awinaffid) {
      return "https://www.awin1.com/cread.php?awinmid=" + encodeURIComponent(a.awinmid) + "&awinaffid=" + encodeURIComponent(a.awinaffid) + "&ued=" + encodeURIComponent(url);
    }
    return url;
  }
  var STORES = [
    { key: "ML", store: "mercadolivre", name: "Mercado Livre", url: function (n) { return affiliateUrl("https://lista.mercadolivre.com.br/" + slug(n), "mercadolivre"); } },
    { key: "KM", store: "kabum", name: "KaBuM!", url: function (n) { return affiliateUrl("https://www.kabum.com.br/busca/" + slug(n), "kabum"); } },
    { key: "PC", store: "pichau", name: "Pichau", url: function (n) { return affiliateUrl("https://www.pichau.com.br/search?q=" + encodeURIComponent(n), "pichau"); } },
    { key: "TB", store: "terabyte", name: "Terabyte", url: function (n) { return affiliateUrl("https://www.terabyteshop.com.br/busca?str=" + encodeURIComponent(n), "terabyte"); } },
    { key: "AM", store: "amazon", name: "Amazon", url: function (n) { return affiliateUrl("https://www.amazon.com.br/s?k=" + encodeURIComponent(n), "amazon"); } }
  ];

  /* ---------- render: rail ---------- */
  var railEl = $("#rail");
  function renderRail() {
    railEl.innerHTML = CATS.map(function (c) {
      var sel = !!state.sel[c.id] || state.extras.some(function (id) { return PART[id] && PART[id].cat === c.id; });
      return '<button type="button" class="rail-item' + (state.active === c.id ? " active" : "") + '" data-cat="' + c.id + '">' +
        icon(c.icon) +
        '<span class="rail-label">' + esc(c.label) + '</span>' +
        (c.optional ? '<span class="rail-optional">opcional</span>' : "") +
        (sel ? '<span class="rail-dot" title="já escolhido"></span>' : "") +
        '</button>';
    }).join("");
  }

  /* ---------- render: board ---------- */
  var FACET_KEYS = D.facets.keys, FACET_META = D.facets.meta;
  var SUBS = {
    cpu: "O ponto de partida: define socket, memória e o resto da plataforma.",
    mb: "Tem que casar com o socket do processador e o tipo de memória.",
    ram: "DDR4 ou DDR5 tem que casar com a placa-mãe. Dá para somar mais de um kit como extra.",
    gpu: "Comprimento típico (varia por modelo); o gabinete é checado automaticamente.",
    storage: "NVMe usa M.2; SATA e HDD são universais. Some até 4 discos no mesmo build.",
    psu: "Consumo estimado e folga da fonte aparecem no resumo.",
    case: "Limites de GPU e de altura do cooler são checados.",
    cooler: "Altura máxima depende do gabinete.",
    monitor: "Entra no orçamento e no total do setup como qualquer peça.",
    mouse: "DPI, peso e botões - sem regra de compatibilidade.",
    keyboard: "Layout ABNT2 quando existir.",
    headset: "Conexão USB ou 3,5 mm.",
    webcam: "Resolução e taxa de quadros - sem regra de compatibilidade.",
    mousepad: "Tamanho e espessura em milímetros.",
    microphone: "Padrão polar e conexão - sem regra de compatibilidade.",
    speaker: "Potência RMS e conexão - sem regra de compatibilidade.",
    chair: "Tipo e peso máximo - sem regra de compatibilidade."
  };
  var boardHead = $("#boardHead"), boardToolbar = $("#boardToolbar"), grid = $("#cardGrid");
  function renderBoard() {
    var cat = CAT[state.active];
    boardHead.innerHTML = '<div class="board-head"><div><h1>' + esc(cat.label) + '</h1><p class="board-sub">' + esc(SUBS[cat.id]) + '</p></div><span class="board-count">' + PARTS.filter(function (p) { return p.cat === cat.id; }).length + ' peças na base</span></div>';
    var fkey = FACET_KEYS[cat.id];
    var facetVals = fkey ? Array.from(new Set(PARTS.filter(function (p) { return p.cat === cat.id; }).map(function (p) { return p.specs[fkey]; }))).filter(function (v) { return v != null; }) : [];
    if (fkey && typeof facetVals[0] === "number") facetVals.sort(function (a, c) { return a - c; });
    else facetVals.sort();
    var curFacets = state.facet[cat.id] || [];
    var facetHTML = facetVals.length > 1
      ? '<div class="facets"><span class="facet-label">' + esc(FACET_META[fkey].label) + '</span>' +
          '<button type="button" class="facet' + (!curFacets.length ? " on" : "") + '" data-facet="" aria-pressed="' + (!curFacets.length) + '">todas</button>' +
          facetVals.map(function (v) {
            var on = curFacets.indexOf(String(v)) >= 0;
            return '<button type="button" class="facet' + (on ? " on" : "") + '" data-facet="' + esc(String(v)) + '" aria-pressed="' + on + '">' + esc(fmtSpec(fkey, v)) + '</button>';
          }).join("") + '</div>'
      : "";
    boardToolbar.innerHTML =
      '<div class="toolbar">' +
        '<label class="search">' + icon("search") + '<input id="searchInput" type="search" placeholder="buscar em ' + esc(cat.label.toLowerCase()) + ' (nome ou spec)" value="' + esc(state.query) + '" aria-label="Buscar peças"></label>' +
        '<div class="select-wrap"><select id="sortSelect" aria-label="Ordenar">' +
          '<option value="valor"' + (sortMode() === "valor" ? " selected" : "") + '>custo-benefício</option>' +
          '<option value="preco-asc"' + (sortMode() === "preco-asc" ? " selected" : "") + '>preço menor</option>' +
          '<option value="preco-desc"' + (sortMode() === "preco-desc" ? " selected" : "") + '>preço maior</option>' +
          '<option value="perf"' + (sortMode() === "perf" ? " selected" : "") + '>desempenho</option>' +
        '</select></div>' +
        '<label class="check-inline"><input type="checkbox" id="showIncompat"' + (state.showIncompatible ? " checked" : "") + '> mostrar incompatíveis</label>' +
        '<label class="check-inline"><input type="checkbox" id="onlyOffers"' + (state.onlyOffers ? " checked" : "") + '> só com oferta verificada</label>' +
        '<label class="max-price">até <input id="maxPrice" type="text" inputmode="decimal" placeholder="R$" value="' + (state.maxPrice[state.active] != null ? esc(nf.format(state.maxPrice[state.active])) : "") + '" aria-label="Preço máximo"></label>' +
        '<button type="button" class="btn btn-small" id="clearFilters"' + (hasFilters() ? "" : " hidden") + '>limpar filtros</button>' +
      '</div>' + facetHTML;
    renderGrid();
  }
  function sortMode() { return state.sort[state.active] || "valor"; }
  function hasFilters() {
    return !!state.query || Object.keys(state.facet || {}).length > 0 || Object.keys(state.maxPrice || {}).length > 0 || state.showIncompatible || state.onlyOffers;
  }
  function matchHay(p) {
    return (p.name + " " + p.brand + " " + p.search + " " + Object.keys(p.specs).map(function (k) { return p.specs[k]; }).join(" ")).toLowerCase();
  }
  function visibleEntries() {
    var cat = state.active;
    var q = state.query.trim().toLowerCase();
    var arr = PARTS.filter(function (p) { return p.cat === cat; });
    if (q) arr = arr.filter(function (p) { return matchHay(p).indexOf(q) >= 0; });
    var fkey = FACET_KEYS[cat], fvals = state.facet[cat] || [];
    if (fkey && fvals.length) arr = arr.filter(function (p) { return fvals.indexOf(String(p.specs[fkey])) >= 0; });
    var cap = state.maxPrice[cat];
    if (cap != null) arr = arr.filter(function (p) { var pr = effectivePrice(p); return pr != null && pr <= cap; });
    var entries = arr.map(function (p) { return { part: p, incompat: incompatFor(p) }; });
    if (!state.showIncompatible) entries = entries.filter(function (e) { return !e.incompat; });
    if (state.onlyOffers) entries = entries.filter(function (e) { return e.part.offers && e.part.offers.length; });
    var mode = sortMode();
    entries.sort(function (a, b) {
      var pa = effectivePrice(a.part), pb = effectivePrice(b.part);
      if (mode === "preco-asc") return (pa == null ? Infinity : pa) - (pb == null ? Infinity : pb);
      if (mode === "preco-desc") return (pb == null ? -Infinity : pb) - (pa == null ? -Infinity : pa);
      if (mode === "perf") return E.rawPerf(b.part) - E.rawPerf(a.part);
      var va = valueScore(a.part), vb = valueScore(b.part);
      if (va == null && vb == null) return (pa == null ? Infinity : pa) - (pb == null ? Infinity : pb);
      if (va == null) return 1;
      if (vb == null) return -1;
      if (vb !== va) return vb - va;
      return (pa == null ? Infinity : pa) - (pb == null ? Infinity : pb);
    });
    return entries;
  }
  function renderGrid() {
    var cf = $("#clearFilters");
    if (cf) cf.hidden = !hasFilters();
    var entries = visibleEntries();
    /* busca global: mostra em quais outras categorias o termo aparece */
    var q = state.query.trim().toLowerCase();
    var hint = "";
    if (q) {
      var counts = {};
      PARTS.forEach(function (p) { if (p.cat !== state.active && matchHay(p).indexOf(q) >= 0) counts[p.cat] = (counts[p.cat] || 0) + 1; });
      var chips = Object.keys(counts).map(function (c) {
        return '<button type="button" class="hint-chip" data-act="goto-cat" data-cat="' + c + '">' + esc(CAT[c].label) + ' <b>' + counts[c] + '</b></button>';
      }).join("");
      if (chips) hint = '<div class="search-hint"><span>também em</span>' + chips + '</div>';
    }
    if (!entries.length) {
      grid.innerHTML = hint + '<div class="empty">' + (state.onlyOffers
        ? 'Nenhuma peça com oferta verificada para esse filtro. Desmarque "só com oferta verificada" para ver todas.'
        : state.showIncompatible
          ? 'Nada encontrado para esse filtro.'
          : 'Nenhuma peça compatível com o resto do setup. <strong>Marque "mostrar incompatíveis" para ver todas.</strong>') + '</div>';
      return;
    }
    var frontier = paretoSet(PARTS.filter(function (p) { return p.cat === state.active; }));
    var upMap = {};
    if (hasAny()) suggestUpgrades().forEach(function (u) { upMap[u.cand.id] = u; });
    grid.innerHTML = hint + entries.map(function (e) { return cardHTML(e, frontier, upMap); }).join("");
  }
  function cardHTML(entry, frontier, upMap) {
    var p = entry.part;
    var selected = state.sel[p.cat] === p.id;
    var vi = valueScore(p);
    var pr = effectivePrice(p);
    var inCompare = state.compare.indexOf(p.id) >= 0;
    var extraQty = state.extras.filter(function (x) { return x === p.id; }).length;
    var links = (p.offers && p.offers.length
      ? p.offers.map(function (o) {
          return '<a class="store-link' + (o.stock === false ? " oos" : "") + '" href="' + esc(affiliateUrl(o.url, STORE_KEYS[o.store] || "")) + '" target="_blank" rel="noopener" title="' + esc(o.store + ' - R$ ' + nf.format(o.price) + ' - ' + (o.stock === false ? 'esgotado' : 'em estoque') + ' - verificado em ' + o.checked) + '">' + esc(o.store) + ' · ' + brl.format(o.price) + (o.stock === false ? ' (esgotado)' : '') + '</a>';
        }).join("")
      : STORES.map(function (s) {
          return '<a class="store-link" href="' + s.url(p.search) + '" target="_blank" rel="noopener" title="Buscar no ' + esc(s.name) + ' - ainda sem link direto verificado do produto">' + s.key + '·busca</a>';
        }).join(""));
    return '<article class="card' + (selected ? " selected" : "") + (entry.incompat ? " incompatible" : "") + '" data-id="' + p.id + '">' +
      '<div class="card-top"><span class="card-icon">' + icon(CAT[p.cat].icon) + '</span>' +
        '<div class="card-title"><h2>' + esc(p.name) + '</h2><span class="brand-chip">' + esc(p.brand) + '</span></div></div>' +
      '<div class="chips">' + (extraQty ? '<span class="chip chip-extra">' + (p.cat === "storage" ? "disco extra" : p.cat === "ram" ? "RAM extra" : "monitor extra") + (extraQty > 1 ? " ×" + extraQty : "") + '</span>' : "") +
        (frontier && frontier[p.id] ? '<span class="chip chip-frontier" title="Nenhuma outra peça é mais barata e mais rápida ao mesmo tempo">fronteira</span>' : "") +
        (upMap && upMap[p.id] ? '<span class="chip chip-upgrade" title="Próximo upgrade sugerido para o seu build: +' + (upMap[p.id].gain * 100).toFixed(1).replace(".", ",") + ' pts por ' + brl.format(upMap[p.id].delta) + '">upgrade +' + (upMap[p.id].gain * 100).toFixed(1).replace(".", ",") + '</span>' : "") +
        chips(p).map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join("") + '</div>' +
      specSheet(p) +
      '<div class="meters">' +
        '<div class="meter"><span style="width:' + perfPct(p) + '%"></span></div>' +
        '<span class="value-badge' + (vi == null ? " none" : "") + '">' + (vi == null ? "defina o preço" : "valor " + vi) + '</span>' +
        '<span class="meter-label">desempenho relativo</span>' +
        '<span class="meter-label" style="text-align:right">custo-benefício</span>' +
      '</div>' +
      (entry.incompat ? '<div class="incompat-note">' + icon("alert") + '<span>' + esc(entry.incompat) + '</span></div>' : "") +
      '<div class="price-row">' +
        '<label class="price-field"><span class="currency">R$</span><input type="text" inputmode="decimal" placeholder="preço real" value="' + (pr == null ? "" : esc(nf.format(pr))) + '" data-price="' + p.id + '" aria-label="Preço de ' + esc(p.name) + '" title="Cole aqui o preço do anúncio. Vazio = volta para a referência."></label>' +
        '<div class="store-links">' + links + '</div>' +
      '</div>' +
      '<div class="card-actions">' +
        '<button type="button" class="btn btn-small' + (selected ? " btn-primary" : "") + '" data-act="select" data-id="' + p.id + '">' + (selected ? icon("check") + " Selecionado" : "Selecionar") + '</button>' +
        ((p.cat === "ram" || p.cat === "monitor" || (p.cat === "storage" && !selected)) ? '<button type="button" class="compare-btn' + (extraQty ? " on" : "") + '" data-act="extra" data-id="' + p.id + '" title="Somar outra unidade ao build (até 4 de cada peça)">' + (extraQty ? icon("check") + ' +1' : '+ extra') + '</button>' : "") +
        '<button type="button" class="compare-btn' + (inCompare ? " on" : "") + '" data-act="compare" data-id="' + p.id + '">' + icon("scale") + ' comparar</button>' +
      '</div>' +
    '</article>';
  }

  /* ---------- render: resumo ---------- */
  var summaryEl = $("#summary");
  function renderSummary() {
    var b = build();
    var selCats = ORDER.filter(function (c) { return b[c]; });
    var rows = "";
    selCats.forEach(function (cat) {
      rows += summaryRow(cat, b[cat], "remove");
      extraParts().forEach(function (xp) { if (xp.cat === cat) rows += summaryRow(cat, xp, "remove-extra"); });
    });
    extraParts().forEach(function (xp) { if (!b[xp.cat]) rows += summaryRow(xp.cat, xp, "remove-extra"); });
    var tot = totalWithExtras();
    var load = E.estimateLoad(b) + extrasPower();
    var rec = E.recommendedPsu(load);
    var psu = b.psu;
    var psuW = psu ? psu.specs.watts : null;
    var scale = Math.max(psuW || rec, rec);
    var fill = Math.min(100, Math.round(load / scale * 100));
    var psuState = psuW == null ? "" : (psuW >= rec ? "" : (psuW >= load * 1.1 ? "warn" : "bad"));
    var msgs = E.check(b, extraParts());
    var msgHTML = "";
    if (!hasAny()) {
      msgHTML = '<div class="msg info">' + icon("info") + '<span>Escolha as peças à esquerda. Incompatibilidades aparecem aqui na hora.</span></div>';
    } else if (!msgs.length) {
      msgHTML = '<div class="msg ok">' + icon("check") + '<span>Tudo compatível até agora.</span></div>';
    } else {
      msgHTML = msgs.map(function (m) {
        return '<div class="msg ' + m.level + '">' + icon(m.level === "error" ? "alert" : (m.level === "warn" ? "alert" : "info")) + '<span>' + esc(m.msg) + '</span></div>';
      }).join("");
    }
    var slotHTML = renderSlots();
    summaryEl.innerHTML =
      '<div class="summary-head"><h2>Seu setup</h2><span class="summary-head-actions">' +
        (redoStack.length ? '<button type="button" class="clear-btn" id="redoBuild">refazer</button>' : "") +
        (undoStack.length ? '<button type="button" class="clear-btn" id="undoBuild">desfazer</button>' : "") +
        (hasAny() ? '<button type="button" class="clear-btn" id="clearBuild">limpar tudo</button>' : "") +
      '</span></div>' +
      (rows ? '<div class="summary-rows">' + rows + '</div>' : '<div class="summary-empty">Nada selecionado ainda. Comece pelo processador.</div>') +
      (function () {
        var vals = {};
        selCats.forEach(function (cat) { var pr = effectivePrice(b[cat]); if (pr != null) vals[cat] = (vals[cat] || 0) + pr; });
        extraParts().forEach(function (xp) { var pr = E.priceOf(xp, state.prices); if (pr != null) vals[xp.cat] = (vals[xp.cat] || 0) + pr; });
        var rows = Object.keys(vals).map(function (cat) { return { cat: cat, v: vals[cat] }; });
        var sum = rows.reduce(function (a, r) { return a + r.v; }, 0);
        if (!sum) return "";
        return '<div class="spend"><div class="spend-bar">' + rows.map(function (r) {
          return '<span style="width:' + (r.v / sum * 100) + '%;background:' + CAT_COLORS[r.cat] + '" title="' + esc(CAT[r.cat].label) + ': ' + brl.format(r.v) + '"></span>';
        }).join("") + '</div><div class="spend-legend">' + rows.map(function (r) {
          return '<span><i style="background:' + CAT_COLORS[r.cat] + '"></i>' + esc(CAT[r.cat].short) + ' ' + Math.round(r.v / sum * 100) + '%</span>';
        }).join("") + '</div></div>';
      })() +
      (function () {
        var ownedV = ownedSum();
        var notes = [];
        if (tot.missing) notes.push(tot.missing + " peça(s) sem preço - não entram no total.");
        if (ownedV > 0) notes.push("já tenho: " + brl.format(ownedV));
        var mods = 0;
        [b.ram].concat(extraParts().filter(function (x) { return x.cat === "ram"; })).forEach(function (x) {
          var mm = x && String(x.specs.modules || "").match(/^(\d+)/);
          if (mm) mods += Number(mm[1]);
        });
        if (state.extras.length) notes.push("extras " + state.extras.length + " (máx 4 por peça)");
        if (mods) notes.push("módulos de RAM: " + mods);
        if (!notes.length) notes.push("novo, usado, qualquer marca - só especificação e preço.");
        return '<div class="totals"><span class="total-label">' + (ownedV > 0 ? "total a comprar" : "total do setup") + '</span><span class="total-value">' + brl.format(tot.total - ownedV) + '</span>' +
          '<span class="total-note">' + notes.join(" · ") + '</span></div>';
      })() +
      '<div class="power">' +
        '<div class="power-nums"><span>consumo ~<strong>' + load + ' W</strong></span><span>' + (psuW ? 'fonte <strong>' + psuW + ' W</strong>' : "sem fonte") + '</span></div>' +
        '<div class="power-track"><div class="power-fill ' + psuState + '" style="width:' + fill + '%"></div></div>' +
        '<div class="power-note">fonte recomendada: ' + rec + ' W' + (psuW && psuW >= rec ? " · folga ok" : "") + '</div>' +
      '</div>' +
      '<div class="messages">' + msgHTML + '</div>' +
      (function () {
        if (!hasAny()) return "";
        var ups = suggestUpgrades();
        if (!ups.length) {
          return '<div class="upgrades"><div class="upgrades-head">próximo upgrade · nenhum viável</div>' +
            '<div class="opt-hint">Nenhum upgrade viável agora: adicione peças com preço ao build para ver sugestões.</div></div>';
        }
        var top = ups;
        return '<div class="upgrades"><div class="upgrades-head">próximo upgrade · ' + ups.length + ' opç' + (ups.length === 1 ? "ão" : "ões") + '</div>' + top.map(function (u, i) {
          return '<button type="button" class="upgrade-row' + (i === 0 ? " is-next" : "") + '" data-act="upgrade" data-id="' + u.cand.id + '">' +
            '<span class="u-cat">' + esc(CAT[u.cat].short) + '</span>' +
            '<span class="u-name">' + esc(u.cand.name) + (u.cur ? '<span class="u-cur">troca ' + esc(u.cur.name) + '</span>' : '') + '</span>' +
            '<span class="u-gain">+' + (u.gain * 100).toFixed(1).replace(".", ",") + ' pts<br>+' + brl.format(u.delta) + '</span>' +
          '</button>';
        }).join("") + '</div>';
      })() +
      '<div class="summary-actions">' +
        '<button type="button" class="btn" id="livePrices">' + icon("search") + ' Preços ao vivo</button>' +
        '<button type="button" class="btn" id="copySummary">' + icon("copy") + ' Copiar resumo</button>' +
        '<button type="button" class="btn" id="copyLink">' + icon("link") + ' Copiar link do build</button>' +
        '<button type="button" class="btn" id="shareBuild">' + icon("link") + ' Compartilhar</button>' +
        '<button type="button" class="btn" id="openJson">' + icon("json") + ' Build em JSON</button>' +
        '<button type="button" class="btn" id="copyLinks">' + icon("link") + ' Copiar links das peças</button>' +
        '<button type="button" class="btn" id="printSummary">' + icon("printer") + ' Imprimir resumo</button>' +
      '</div>' +
      slotHTML +
      '<div class="price-note">' + esc(D.meta.priceNote) + '</div>';
  }

  /* ---------- comparação ---------- */
  var compareBar = $("#compareBar");
  function renderCompareBar() {
    if (!state.compare.length) { compareBar.hidden = true; compareBar.innerHTML = ""; return; }
    compareBar.hidden = false;
    compareBar.innerHTML = state.compare.map(function (id) {
      var p = PART[id];
      return '<span class="cb-chip">' + esc(p.name) + '<button type="button" data-act="uncompare" data-id="' + id + '" aria-label="Remover da comparação">×</button></span>';
    }).join("") +
      '<button type="button" class="btn btn-small btn-primary" data-act="open-compare"' + (state.compare.length < 2 ? " disabled" : "") + '>Comparar ' + state.compare.length + '</button>' +
      '<button type="button" class="btn btn-small btn-ghost" data-act="clear-compare">limpar</button>';
  }
  function renderCompareDialog() {
    var parts = state.compare.map(function (id) { return PART[id]; }).filter(Boolean);
    var body = $("#compareBody");
    if (parts.length < 2) {
      body.innerHTML = '<p class="compare-empty">Marque 2 ou mais peças da mesma categoria para comparar.</p>';
      return;
    }
    var cat = parts[0].cat;
    var labels = D.specLabels[cat] || {};
    var keys = Object.keys(labels).filter(function (k) {
      return parts.some(function (p) { return p.specs[k] !== undefined; });
    });
    var head = parts.map(function (p) {
      return '<th class="cmp-head">' + esc(p.name) + '<span>' + esc(p.brand) + '</span></th>';
    }).join("");
    var rows = keys.map(function (k) {
      return '<tr><td>' + esc(labels[k]) + dirMark(k) + '</td>' + parts.map(function (p) {
        return p.specs[k] === undefined ? '<td class="slot-empty">-</td>' : '<td>' + esc(fmtSpec(k, p.specs[k])) + '</td>';
      }).join("") + '</tr>';
    }).join("");
    body.innerHTML = '<table class="compare-table"><thead><tr><th></th>' + head + '</tr></thead><tbody>' + rows +
      '<tr><td>Preço</td>' + parts.map(function (p) { return '<td>' + esc(fmtPrice(p)) + '</td>'; }).join("") + '</tr></tbody></table>';
  }

  /* ---------- catálogo completo ---------- */
  function renderCatalog() {
    $("#catalogBody").innerHTML =
      '<div class="field"><label for="catalogSearch">Buscar em tudo</label><input id="catalogSearch" class="input" type="search" placeholder="nome, marca ou spec (ex.: ddr3, xeon, 144 hz)"></div>' +
      '<label class="check-inline"><input type="checkbox" id="catalogUnpriced"> só sem preço</label>' +
      '<div class="catalog-count" id="catalogCount"></div>' +
      '<div class="catalog-list" id="catalogList"></div>';
    renderCatalogList();
  }
  function renderCatalogList() {
    var q = (($("#catalogSearch") || {}).value || "").trim().toLowerCase();
    var onlyUnpriced = !!(($("#catalogUnpriced") || {}).checked);
    var shown = 0;
    var html = CATS.map(function (c) {
      var ps = PARTS.filter(function (p) { return p.cat === c.id && (!q || matchHay(p).indexOf(q) >= 0) && (!onlyUnpriced || effectivePrice(p) == null); });
      if (!ps.length) return "";
      shown += ps.length;
      return '<div class="catalog-cat">' + icon(c.icon) + esc(c.label) + ' <span>' + ps.length + '</span></div>' +
        ps.map(function (p) {
          var ch = chips(p).slice(0, 2).map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join("");
          var pr = effectivePrice(p);
          return '<div class="catalog-row">' +
            '<span class="c-icon">' + icon(c.icon) + '</span>' +
            '<div class="c-main"><strong>' + esc(p.name) + '</strong><span class="c-brand">' + esc(p.brand) + '</span>' +
              '<div class="c-chips">' + ch + '</div></div>' +
            '<span class="c-price">' + (pr == null ? "sem preço" : brl.format(pr)) + '</span>' +
            '<button type="button" class="btn btn-small" data-act="use-part" data-id="' + p.id + '">usar</button>' +
          '</div>';
        }).join("");
    }).join("");
    $("#catalogCount").textContent = shown + " de " + PARTS.length + " peças";
    $("#catalogList").innerHTML = html || '<div class="empty">Nada encontrado.</div>';
  }

  function renderBuildsDialog() {
    var body = $("#buildsBody");
    if (!slots.A || !slots.B) {
      body.innerHTML = '<p class="compare-empty">Guarde dois builds (A e B) para comparar.</p>';
      return;
    }
    var bA = slotBuild(slots.A), bB = slotBuild(slots.B);
    var eA = slotExtras(slots.A), eB = slotExtras(slots.B);
    function cell(p) {
      if (!p) return '<td class="slot-empty">-</td>';
      var pr = E.priceOf(p, state.prices);
      return '<td><strong>' + esc(p.name) + '</strong><span class="cmp-price">' + (pr == null ? "sem preço" : brl.format(pr)) + '</span></td>';
    }
    var rows = ORDER.filter(function (c) { return bA[c] || bB[c]; }).map(function (c) {
      return '<tr><td>' + esc(CAT[c].label) + '</td>' + cell(bA[c]) + cell(bB[c]) + '</tr>';
    }).join("");
    if (eA.length || eB.length) {
      function extrasCell(list) {
        return '<td>' + (list.length ? list.map(function (p) { return '<strong>+ ' + esc(p.name) + '</strong>'; }).join("") : '<span class="slot-empty">-</span>') + '</td>';
      }
      rows += '<tr><td>Extras</td>' + extrasCell(eA) + extrasCell(eB) + '</tr>';
    }
    var tA = slotTotal(slots.A), tB = slotTotal(slots.B);
    var diff = tB.total - tA.total;
    body.innerHTML = '<table class="compare-table slot-table"><thead><tr><th></th><th>A</th><th>B</th></tr></thead><tbody>' + rows +
      '<tr class="slot-total-row"><td>Total</td><td>' + brl.format(tA.total) + '</td><td>' + brl.format(tB.total) + '</td></tr>' +
      '<tr><td>Consumo</td><td>~' + slotLoad(slots.A) + ' W</td><td>~' + slotLoad(slots.B) + ' W</td></tr>' +
      '</tbody></table>' +
      '<p class="opt-hint">' + (diff === 0 ? "Totais iguais." : "B - A: " + brl.format(diff)) + '</p>';
  }

  /* ---------- pedidos ---------- */
  function requestContext() {
    var b = build();
    var names = ORDER.filter(function (c) { return b[c]; }).map(function (c) { return CAT[c].short + " " + b[c].name; });
    var caps = Object.keys(state.maxPrice).map(function (c) { return CAT[c].short + " até " + brl.format(state.maxPrice[c]); });
    var bits = ["categoria aberta: " + CAT[state.active].label];
    if (names.length) bits.push("build: " + names.join(", "));
    if (caps.length) bits.push("limites: " + caps.join(", "));
    return bits.join(" · ");
  }
  function requestText(r) {
    return "Pedido - Monta Setup (" + new Date(r.t).toLocaleString("pt-BR") + ")\nQuero: " + r.text + "\nContexto: " + r.ctx;
  }
  function renderRequests() {
    $("#requestBody").innerHTML =
      '<div class="field"><label for="requestText">O que você quer melhorar ou adicionar?</label>' +
        '<textarea id="requestText" class="input request-input" placeholder="ex.: adiciona mais monitores baratos, ou um filtro por consumo"></textarea></div>' +
      '<div class="request-context"><span>vai junto no pedido:</span> ' + esc(requestContext()) + '</div>' +
      '<button type="button" class="btn btn-primary" data-act="add-request">Guardar pedido</button>' +
      '<div class="requests-list">' +
        (requests.length
          ? requests.map(function (r) {
              return '<div class="request-row"><div class="r-main"><p>' + esc(r.text) + '</p>' +
                '<span class="r-ctx">' + esc(r.ctx) + '</span>' +
                '<span class="r-date">' + new Date(r.t).toLocaleString("pt-BR") + '</span></div>' +
                '<button type="button" class="slot-mini" data-act="copy-request" data-id="' + r.id + '">copiar</button>' +
                '<button type="button" class="slot-mini" data-act="remove-request" data-id="' + r.id + '" aria-label="Apagar pedido">×</button></div>';
            }).join("")
          : '<p class="opt-hint">Nenhum pedido guardado ainda. Escreva acima: o site junta o contexto do seu build e deixa pronto para colar no chat do assistente.</p>') +
      '</div>' +
      (requests.length ? '<div class="json-actions"><button type="button" class="btn btn-small" data-act="copy-all-requests">copiar todos</button><button type="button" class="btn btn-small" data-act="download-requests">baixar .txt</button></div>' : "") +
      '<p class="opt-hint">O site é estático: ele não conversa sozinho com um modelo. Ele monta o pedido com contexto - cole no chat do assistente para ser avaliado e virar melhoria.</p>';
  }
  var lastOptimized = null;
  function pricedPart(cat) {
    return PARTS.some(function (p) { return p.cat === cat && E.priceOf(p, state.prices) != null; });
  }
  function defaultOptCats() {
    return CATS.filter(function (c) {
      return (E.BASE_CATS.indexOf(c.id) >= 0 || !!state.sel[c.id]) && pricedPart(c.id);
    }).map(function (c) { return c.id; });
  }
  function optCatsHTML() {
    var chosen = state.optCats || [];
    return CATS.map(function (c) {
      var enabled = pricedPart(c.id);
      var on = chosen.indexOf(c.id) >= 0;
      return '<button type="button" class="facet' + (on ? " on" : "") + '" data-optcat="' + c.id + '" aria-pressed="' + on + '"' + (enabled ? "" : ' disabled title="Nenhuma peça com preço"') + '>' + esc(c.label) + '</button>';
    }).join("");
  }
  function renderOptimizerForm() {
    var b = build();
    var tot = totalWithExtras().total;
    var suggestion = tot > 0 ? Math.max(2500, Math.ceil(tot / 500) * 500) : 5000;
    $("#optimizerBody").innerHTML =
      '<div class="field"><label for="optBudget">Orçamento total (R$)</label><input id="optBudget" class="input" inputmode="decimal" value="' + nf.format(suggestion) + '"></div>' +
      '<div class="field"><label>Categorias do orçamento</label><div class="opt-cats" id="optCats">' + optCatsHTML() + '</div>' +
        '<div class="opt-cats-links"><button type="button" data-optcat="__all">todas</button><button type="button" data-optcat="__build">só as do build</button><button type="button" data-optcat="__game">perfil gamer</button><button type="button" data-optcat="__work">perfil trabalho</button></div></div>' +
      '<label class="check-inline"><input type="checkbox" id="optFromBuild"' + (Object.keys(b).length ? "" : " disabled") + '> travar as peças do build atual</label>' +
      '<button type="button" class="btn btn-primary" id="runOptimizer">Gerar build</button>' +
      '<button type="button" class="btn" id="runMinBuild">Ver o menor build compatível</button>' +
      '<div id="optResult"></div>' +
      '<p class="opt-hint">Índice geral, sem recorte de uso: usa as peças com preço conhecido, respeita os limites "até R$" das categorias e mantém as peças travadas com cadeado no resumo. Peças marcadas "já tenho" custam 0 no orçamento. Extras do build (RAM, discos, monitores) continuam no setup e entram no orçamento. Marca e condição não entram na conta.</p>';
  }
  function runOptimizer(minimize) {
    var result = $("#optResult");
    var budget = minimize ? Infinity : parsePriceInput($("#optBudget").value);
    if (budget == null || budget <= 0) { result.innerHTML = '<div class="opt-error">Informe um orçamento válido.</div>'; return; }
    var locks = {};
    Object.keys(state.locked).forEach(function (c) { if (state.sel[c]) locks[c] = state.sel[c]; });
    var fromBuild = $("#optFromBuild");
    if (fromBuild && fromBuild.checked) Object.keys(state.sel).forEach(function (c) { locks[c] = state.sel[c]; });
    /* peças "já tenho" ficam travadas e custam 0 no orçamento */
    var ownedPM = Object.assign({}, priceMap());
    ORDER.forEach(function (c) {
      var op = state.sel[c] && PART[state.sel[c]];
      if (op && ownedOn(op.id)) { locks[c] = op.id; ownedPM[op.id] = 0; }
    });
    extraParts().forEach(function (xp) { if (ownedOn(xp.id)) ownedPM[xp.id] = 0; });
    var chosen = (state.optCats || []).filter(pricedPart);
    if (!chosen.length) { result.innerHTML = '<div class="opt-error">Escolha ao menos uma categoria com preço.</div>'; return; }
    var r = E.optimize({ parts: PARTS, priceMap: ownedPM, budget: budget, minimize: !!minimize, caps: state.maxPrice, locks: locks, cats: chosen, extras: extraParts() });
    if (r.error) {
      result.innerHTML = '<div class="opt-error">' + esc(r.error) + '</div>';
      return;
    }
    lastOptimized = r.build;
    var rows = ORDER.filter(function (c) { return r.build[c]; }).map(function (c) {
      var p = r.build[c];
      return '<div class="opt-row"><span class="o-cat">' + esc(CAT[c].short) + '</span><span class="o-name">' + esc(p.name) + '</span><span class="o-price">' + (ownedOn(p.id) ? "já tenho" : brl.format(E.priceOf(p, state.prices))) + '</span></div>';
    }).join("");
    var extrasCost = extraParts().reduce(function (a, xp) { var pr = E.priceOf(xp, ownedPM); return a + (pr == null ? 0 : pr); }, 0);
    var msgs = E.check(r.build, extraParts()).filter(function (m) { return m.level !== "info"; });
    result.innerHTML = '<div class="opt-result">' + rows +
      (extraParts().length ? '<div class="opt-row"><span class="o-cat">extras</span><span class="o-name">' + extraParts().length + ' peça(s) do seu build continuam</span><span class="o-price">' + brl.format(extrasCost) + '</span></div>' : "") +
      '<div class="opt-total"><span class="lbl">total · índice ' + r.score + '/100</span><span class="val">' + brl.format(r.total + extrasCost) + '</span></div>' +
      (msgs.length ? '<div class="messages">' + msgs.map(function (m) { return '<div class="msg ' + m.level + '">' + icon("alert") + '<span>' + esc(m.msg) + '</span></div>'; }).join("") + '</div>' : "") +
      '<button type="button" class="btn btn-primary" id="applyOptimized">Aplicar este build</button></div>';
  }

  /* ---------- dialogs ---------- */
  var optimizerDialog = $("#optimizerDialog"), compareDialog = $("#compareDialog"), buildsDialog = $("#buildsDialog"), jsonDialog = $("#jsonDialog"), catalogDialog = $("#catalogDialog"), helpDialog = $("#helpDialog"), requestDialog = $("#requestDialog");
  function openOptimizer() {
    if (!state.optCats) state.optCats = defaultOptCats();
    renderOptimizerForm();
    optimizerDialog.showModal();
  }

  /* ---------- toast ---------- */
  var toastEl = $("#toast"), toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  /* ---------- copiar resumo ---------- */
  function summaryText() {
    var b = build();
    var lines = ["Meu setup - Monta Setup"];
    ORDER.forEach(function (cat) {
      var p = b[cat];
      if (!p) return;
      var pr = effectivePrice(p);
      lines.push(CAT[cat].label + ": " + p.brand + " " + p.name + (pr != null ? " - " + brl.format(pr) : " - preço a definir") + (ownedOn(p.id) ? " (já tenho)" : ""));
    });
    extraParts().forEach(function (p) {
      var pr = E.priceOf(p, state.prices);
      lines.push(extraLabel(p) + ": " + p.brand + " " + p.name + (pr != null ? " - " + brl.format(pr) : " - preço a definir"));
    });
    var tot = totalWithExtras();
    lines.push("Total: " + brl.format(tot.total) + (tot.missing ? " (+ " + tot.missing + " sem preço)" : ""));
    var ownedV = ownedSum();
    if (ownedV > 0) lines.push("A comprar: " + brl.format(tot.total - ownedV) + " (já tenho: " + brl.format(ownedV) + ")");
    return lines.join("\n");
  }
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); toast(okMsg); } catch (e) { toast("Não consegui copiar neste navegador."); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, fallback);
    } else fallback();
  }
  function copySummary() { copyText(summaryText(), "Resumo copiado."); }
  /* preço ao vivo: consulta o servidor local (npm run serve) e guarda só na sessão */
  function refreshLivePrices() {
    if (typeof fetch !== "function") { toast("Preço ao vivo precisa do servidor local (npm run serve)."); return; }
    var ids = ORDER.map(function (c) { return state.sel[c]; }).filter(Boolean).concat(state.extras);
    if (!ids.length) { toast("Monte algo antes de buscar preços."); return; }
    toast("Buscando preços ao vivo...");
    fetch("/api/prices?ids=" + ids.join(",")).then(function (r) {
      if (!r.ok) throw new Error("servidor");
      return r.json();
    }).then(function (data) {
      state.live = {};
      (data.prices || []).forEach(function (x) { if (x && x.id && x.price != null) state.live[x.id] = x.price; });
      var n = Object.keys(state.live).length;
      renderAll();
      toast(n ? "Preços ao vivo: " + n + " peça(s)." : "Nenhum preço ao vivo encontrado.");
    }).catch(function () {
      toast("Preço ao vivo precisa do servidor local (npm run serve).");
    });
  }
  function linksText() {
    var b = build();
    var lines = ["Links - Monta Setup"];
    ORDER.forEach(function (cat) {
      var p = b[cat];
      if (!p) return;
      lines.push(CAT[cat].label + " (" + p.name + "): " + STORES[0].url(p.search));
    });
    extraParts().forEach(function (p) {
      lines.push(extraLabel(p) + " (" + p.name + "): " + STORES[0].url(p.search));
    });
    return lines.join("\n");
  }
  function copyLink() { save(); copyText(location.href, "Link do build copiado."); }
  /* compartilhar: usa o menu do sistema quando existe; senão abre o WhatsApp */
  function shareBuild() {
    save();
    var url = location.href;
    if (navigator.share) {
      navigator.share({ title: "Meu build no Monta Setup", url: url }).catch(function () {});
      return;
    }
    window.open("https://wa.me/?text=" + encodeURIComponent("Meu build no Monta Setup: " + url), "_blank", "noopener");
  }

  /* Build em JSON: backup portátil (peças, extras e preços). */
  function buildJSON() {
    return JSON.stringify({ app: "monta-setup", v: 1, sel: state.sel, extras: state.extras, prices: state.prices, requests: requests }, null, 2);
  }
  function applyJSON(text) {
    var obj;
    try { obj = JSON.parse(text); } catch (e) { toast("JSON inválido."); return false; }
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) { toast("JSON inválido."); return false; }
    var sel = {}, extras = [], prices = {};
    var srcSel = obj.sel && typeof obj.sel === "object" ? obj.sel : {};
    ORDER.forEach(function (c) { var id = srcSel[c]; if (id && PART[id] && PART[id].cat === c) sel[c] = id; });
    extras = capExtras((Array.isArray(obj.extras) ? obj.extras : []).filter(function (id) {
      return PART[id] && (PART[id].cat === "storage" || PART[id].cat === "ram" || PART[id].cat === "monitor") && sel[PART[id].cat] !== id;
    }));
    if (obj.prices && typeof obj.prices === "object") {
      Object.keys(obj.prices).forEach(function (id) {
        var v = obj.prices[id];
        if (PART[id] && isFinite(v) && v >= 0) prices[id] = v;
      });
    }
    state.sel = sel;
    state.extras = extras;
    Object.keys(prices).forEach(function (id) { state.prices[id] = prices[id]; });
    if (Array.isArray(obj.requests)) {
      obj.requests.forEach(function (r) {
        if (!r || typeof r.text !== "string") return;
        if (requests.some(function (x) { return x.id === r.id; })) return;
        requests.push({ id: String(r.id || "r_" + Date.now()), t: Number(r.t) || Date.now(), text: r.text, ctx: String(r.ctx || "") });
      });
      requests.sort(function (a, b) { return b.t - a.t; });
      saveRequests();
    }
    save(); renderAll();
    return true;
  }
  function openJson() {
    $("#jsonText").value = buildJSON();
    jsonDialog.showModal();
  }
  function downloadJSON() {
    var blob = new Blob([$("#jsonText").value], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "monta-setup-build.json";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    toast("Download iniciado.");
  }

  /* ---------- render geral ---------- */
  function renderAll() { renderRail(); renderBoard(); renderSummary(); renderCompareBar(); }

  /* ---------- eventos ---------- */
  document.addEventListener("click", function (ev) {
    var f = ev.target.closest("[data-facet]");
    if (f) {
      var fv = f.getAttribute("data-facet");
      var list = state.facet[state.active] || [];
      if (!fv) delete state.facet[state.active];
      else {
        var fi = list.indexOf(fv);
        if (fi >= 0) list.splice(fi, 1); else list.push(fv);
        if (list.length) state.facet[state.active] = list; else delete state.facet[state.active];
      }
      renderBoard();
      return;
    }
    var t = ev.target.closest("[data-cat], [data-act]");
    if (!t) return;
    if (t.hasAttribute("data-cat") && !t.hasAttribute("data-act")) {
      state.active = t.getAttribute("data-cat");
      state.query = "";
      renderRail(); renderBoard();
      return;
    }
    var act = t.getAttribute("data-act");
    var id = t.getAttribute("data-id");
    if (act === "select") {
      var p = PART[id];
      if (state.sel[p.cat] === id) delete state.sel[p.cat];
      else {
        state.sel[p.cat] = id;
        state.extras = state.extras.filter(function (x) { return x !== id; });
      }
      save(); renderAll();
    } else if (act === "extra") {
      if (state.sel.storage === id) { toast("Este já é o disco principal."); return; }
      {
        var xp = PART[id];
        var before = E.check(build(), extraParts());
        var after = E.check(build(), extraParts().concat([xp]));
        var freshExtra = after.filter(function (m) {
          return m.level === "error" && !before.some(function (b) { return b.msg === m.msg; });
        });
        if (freshExtra.length) { toast(freshExtra[0].msg); return; }
        if (state.extras.filter(function (x) { return x === id; }).length >= 4) { toast("Máximo de 4 unidades extras desta peça."); return; }
        state.extras.push(id);
      }
      save(); renderAll();
    } else if (act === "remove-extra") {
      var xi = state.extras.indexOf(id);
      if (xi >= 0) state.extras.splice(xi, 1);
      save(); renderAll();
    } else if (act === "lock") {
      var lc = t.getAttribute("data-cat");
      if (state.locked[lc]) delete state.locked[lc];
      else state.locked[lc] = true;
      renderSummary();
      toast(state.locked[lc] ? "Travada no otimizador." : "Destravada.");
    } else if (act === "remove") {
      delete state.locked[t.getAttribute("data-cat")];
      delete state.sel[t.getAttribute("data-cat")];
      save(); renderAll();
    } else if (act === "compare") {
      var q = PART[id];
      var idx = state.compare.indexOf(id);
      if (idx >= 0) state.compare.splice(idx, 1);
      else {
        if (state.compare.length >= 4) { toast("Máximo de 4 peças na comparação."); return; }
        var other = state.compare.map(function (x) { return PART[x]; }).filter(function (x) { return x && x.cat !== q.cat; });
        if (other.length) { toast("Compare peças da mesma categoria."); return; }
        state.compare.push(id);
      }
      renderCompareBar();
      $$(".compare-btn").forEach(function (btn) {
        if (btn.getAttribute("data-id") === id) btn.classList.toggle("on", state.compare.indexOf(id) >= 0);
      });
    } else if (act === "uncompare") {
      state.compare = state.compare.filter(function (x) { return x !== id; });
      renderCompareBar(); renderGrid();
    } else if (act === "clear-compare") {
      state.compare = [];
      renderCompareBar(); renderGrid();
    } else if (act === "open-compare") {
      renderCompareDialog();
      compareDialog.showModal();
    } else if (act === "use-part") {
      var up = PART[id];
      var why = incompatFor(up);
      if (why) { toast(why); return; }
      state.sel[up.cat] = id;
      if (up.cat === "storage") state.extras = state.extras.filter(function (x) { return x !== id; });
      state.active = up.cat;
      catalogDialog.close();
      save(); renderAll();
    } else if (act === "goto-cat") {
      state.active = t.getAttribute("data-cat");
      renderRail(); renderBoard();
      var gsi = $("#searchInput");
      if (gsi) { gsi.focus(); if (gsi.select) gsi.select(); }
    } else if (act === "upgrade") {
      var up = PART[id];
      if (!up) return;
      state.sel[up.cat] = up.id;
      if (up.cat === "storage") state.extras = state.extras.filter(function (x) { return x !== id; });
      save(); renderAll();
    } else if (act === "add-request") {
      var reqText = ($("#requestText").value || "").trim();
      if (!reqText) { toast("Escreva o pedido primeiro."); return; }
      requests.unshift({ id: "r_" + Date.now(), t: Date.now(), text: reqText, ctx: requestContext() });
      saveRequests(); renderRequests();
      toast("Pedido guardado.");
    } else if (act === "copy-request") {
      var reqItem = requests.filter(function (x) { return x.id === id; })[0];
      if (reqItem) copyText(requestText(reqItem), "Pedido copiado.");
    } else if (act === "remove-request") {
      requests = requests.filter(function (x) { return x.id !== id; });
      saveRequests(); renderRequests();
    } else if (act === "copy-all-requests") {
      copyText(requests.map(requestText).join("\n\n"), "Pedidos copiados.");
    } else if (act === "download-requests") {
      var blob = new Blob([requests.map(requestText).join("\n\n")], { type: "text/plain" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "monta-setup-pedidos.txt";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
      toast("Download iniciado.");
    } else if (act === "owned") {
      var ow = state.owned.indexOf(id);
      if (ow >= 0) state.owned.splice(ow, 1); else state.owned.push(id);
      save(); renderSummary();
    } else if (act === "save-slot") {
      if (!hasAny()) { toast("Monte algo antes de guardar."); return; }
      var k = t.getAttribute("data-slot");
      slots[k] = { sel: Object.assign({}, state.sel), extras: state.extras.slice() };
      saveSlots(); renderSummary();
      toast("Build " + k + " guardado.");
    } else if (act === "load-slot") {
      var ks = t.getAttribute("data-slot");
      if (!slots[ks]) return;
      state.sel = Object.assign({}, slots[ks].sel);
      state.extras = (slots[ks].extras || []).slice();
      save(); renderAll();
      toast("Build " + ks + " carregado.");
    } else if (act === "clear-slot") {
      delete slots[t.getAttribute("data-slot")];
      saveSlots(); renderSummary();
    } else if (act === "compare-slots") {
      renderBuildsDialog();
      buildsDialog.showModal();
    }
  });

  document.addEventListener("input", function (ev) {
    var el = ev.target;
    if (el.id === "catalogSearch") {
      renderCatalogList();
    } else if (el.id === "searchInput") {
      state.query = el.value;
      renderGrid();
    } else if (el.id === "maxPrice") {
      var mp = parsePriceInput(el.value);
      if (mp == null) delete state.maxPrice[state.active];
      else state.maxPrice[state.active] = mp;
      renderGrid();
    } else if (el.hasAttribute && el.hasAttribute("data-price")) {
      var id = el.getAttribute("data-price");
      var v = parsePriceInput(el.value);
      if (v == null) delete state.prices[id];
      else state.prices[id] = v;
      save();
      renderSummary();
    }
  });

  document.addEventListener("change", function (ev) {
    var el = ev.target;
    if (el.id === "sortSelect") { state.sort[state.active] = el.value; renderGrid(); }
    else if (el.id === "showIncompat") { state.showIncompatible = el.checked; renderGrid(); }
    else if (el.id === "onlyOffers") { state.onlyOffers = el.checked; renderGrid(); }
    else if (el.id === "catalogUnpriced") { renderCatalogList(); }
  });

  document.addEventListener("blur", function (ev) {
    var el = ev.target;
    if (el.hasAttribute && el.hasAttribute("data-price")) {
      var id = el.getAttribute("data-price");
      var v = parsePriceInput(el.value);
      if (v == null) el.value = "";
      else el.value = nf.format(v);
      /* adia: o clique que tirou o foco precisa chegar antes do re-render */
      setTimeout(function () {
        renderSummary();
        var ae = document.activeElement;
        if (ae && ae.closest && ae.closest("#cardGrid")) return;
        renderGrid();
      }, 0);
    }
  }, true);

  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest("#clearBuild");
    if (btn) { state.sel = {}; state.extras = []; state.owned = []; state.locked = {}; save(); renderAll(); }
    if (ev.target.closest("#undoBuild")) undo();
    if (ev.target.closest("#redoBuild")) redo();
    if (ev.target.closest("#livePrices")) refreshLivePrices();
    var cp = ev.target.closest("[data-copy]");
    if (cp) copyText(cp.getAttribute("data-copy"), cp.getAttribute("data-copy-msg") || "Copiado.");
    var copy = ev.target.closest("#copySummary");
    if (copy) copySummary();
    var link = ev.target.closest("#copyLink");
    if (link) copyLink();
    if (ev.target.closest("#shareBuild")) shareBuild();
    if (ev.target.closest("#copyLinks")) copyText(linksText(), "Links copiados.");
    if (ev.target.closest("#clearFilters")) { state.query = ""; state.facet = {}; state.maxPrice = {}; state.showIncompatible = false; state.onlyOffers = false; renderBoard(); }
    if (ev.target.closest("#printSummary")) window.print();
    var jsonBtn = ev.target.closest("#openJson");
    if (jsonBtn) openJson();
    var open = ev.target.closest("#openOptimizer");
    if (open) openOptimizer();
  });

  $("#closeOptimizer").addEventListener("click", function () { optimizerDialog.close(); });
  $("#closeCompare").addEventListener("click", function () { compareDialog.close(); });
  $("#closeBuilds").addEventListener("click", function () { buildsDialog.close(); });
  $("#closeCatalog").addEventListener("click", function () { catalogDialog.close(); });
  $("#openRequests").addEventListener("click", function () { renderRequests(); requestDialog.showModal(); });
  $("#closeRequests").addEventListener("click", function () { requestDialog.close(); });
  $("#openHelp").addEventListener("click", function () {
    var priced = PARTS.filter(function (p) { return effectivePrice(p) != null; }).length;
    $("#helpStats").textContent = PARTS.length + " peças em " + CATS.length + " categorias · " + priced + " com preço de referência · " + (PARTS.length - priced) + " esperando o seu preço";
    helpDialog.showModal();
  });
  $("#closeHelp").addEventListener("click", function () { helpDialog.close(); });
  $("#closeJson").addEventListener("click", function () { jsonDialog.close(); });
  $("#jsonCopy").addEventListener("click", function () { copyText($("#jsonText").value, "JSON copiado."); });
  $("#jsonDownload").addEventListener("click", downloadJSON);
  $("#jsonApply").addEventListener("click", function () {
    if (applyJSON($("#jsonText").value)) { jsonDialog.close(); toast("Build carregado do JSON."); }
  });
  [optimizerDialog, compareDialog, buildsDialog, jsonDialog, catalogDialog, helpDialog, requestDialog].forEach(function (dlg) {
    dlg.addEventListener("click", function (ev) { if (ev.target === dlg) dlg.close(); });
  });

  $("#optimizerDialog").addEventListener("click", function (ev) {
    var catBtn = ev.target.closest("[data-optcat]");
    if (catBtn && !catBtn.disabled) {
      var cid = catBtn.getAttribute("data-optcat");
      if (cid === "__all") state.optCats = CATS.filter(function (c) { return pricedPart(c.id); }).map(function (c) { return c.id; });
      else if (cid === "__build") state.optCats = defaultOptCats();
      else if (cid === "__game") state.optCats = ["cpu", "mb", "ram", "gpu", "storage", "psu", "case", "cooler"].filter(pricedPart);
      else if (cid === "__work") state.optCats = ["cpu", "mb", "ram", "storage", "psu", "case", "cooler"].filter(pricedPart);
      else {
        var oi = state.optCats.indexOf(cid);
        if (oi >= 0) state.optCats.splice(oi, 1); else state.optCats.push(cid);
      }
      save();
      $("#optCats").innerHTML = optCatsHTML();
      return;
    }
    if (ev.target.closest("#runOptimizer")) runOptimizer(false);
    if (ev.target.closest("#runMinBuild")) runOptimizer(true);
    if (ev.target.closest("#applyOptimized") && lastOptimized) {
      ORDER.forEach(function (c) { if (lastOptimized[c]) state.sel[c] = lastOptimized[c].id; });
      if (lastOptimized.storage) state.extras = state.extras.filter(function (x) { return x !== lastOptimized.storage.id; });
      save(); renderAll(); optimizerDialog.close();
      toast("Build aplicado.");
    }
  });

  $("#openOptimizer").addEventListener("click", openOptimizer);
  $("#openCatalog").addEventListener("click", function () { renderCatalog(); catalogDialog.showModal(); });

  /* atalho: "/" foca a busca */
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "/" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var t = ev.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    var si = $("#searchInput");
    if (si) { ev.preventDefault(); si.focus(); }
  });

    /* atalhos: Ctrl/Cmd+Z desfaz, Ctrl+Shift+Z ou Ctrl+Y refaz */
  document.addEventListener("keydown", function (ev) {
    if (!(ev.ctrlKey || ev.metaKey)) return;
    var k = String(ev.key).toLowerCase();
    if (k !== "z" && k !== "y") return;
    var t = ev.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    ev.preventDefault();
    if (k === "y" || ev.shiftKey) redo(); else undo();
  });

  /* ---------- anúncios (AdSense) ---------- */
  (function loadAds() {
    var ads = window.ADS || {};
    if (!ads.client || /X{3}/.test(ads.client)) return;
    if (!/^https?:$/.test(location.protocol)) return; /* node:coverage disable */
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(ads.client);
    s.crossOrigin = "anonymous";
    document.head.appendChild(s);
    $$("[data-ad]").forEach(function (el) {
      var slot = (ads.slots || {})[el.getAttribute("data-ad")];
      if (!slot) return;
      el.innerHTML = '<ins class="adsbygoogle" style="display:block" data-ad-client="' + ads.client + '" data-ad-slot="' + slot + '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    });
    /* node:coverage enable */
  })();

  /* ---------- PWA: offline pelo link online (file:// não tem service worker) ---------- */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) { /* node:coverage disable */
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
  /* node:coverage enable */

  /* ---------- init ---------- */
  $("#logoMark").innerHTML = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="6" y="6" width="20" height="20" rx="5"/><rect x="13" y="13" width="6" height="6" rx="1.5" fill="currentColor" stroke="none"/><path d="M12 6V3M16 6V3M20 6V3M12 29v-3M16 29v-3M20 29v-3M6 12H3M6 16H3M6 20H3M29 12h-3M29 16h-3M29 20h-3"/></svg>';
  renderAll();
  })();
