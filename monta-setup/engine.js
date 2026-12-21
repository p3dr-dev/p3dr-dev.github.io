/* Monta Setup - motor puro (sem DOM): compatibilidade, pontuação e otimizador. */
(function (root) {
  "use strict";
  const ORDER = ["cpu", "mb", "ram", "gpu", "storage", "psu", "case", "cooler", "monitor", "mouse", "keyboard", "headset", "webcam", "mousepad", "microphone", "speaker", "chair"];
  const BASE_CATS = ["cpu", "mb", "ram", "gpu", "storage", "psu", "case", "cooler"];

  /* Um índice geral: um PC serve para tudo, sem recorte de uso. */
  const WEIGHTS = { gpu: 0.34, cpu: 0.32, ram: 0.10, storage: 0.12, psu: 0.02, case: 0.01, cooler: 0.05, mb: 0.04, monitor: 0.08 };

  function list(parts, cat) { return parts.filter(function (p) { return p.cat === cat; }); }
  function byId(parts) { const m = {}; parts.forEach(function (p) { m[p.id] = p; }); return m; }

  function priceOf(part, priceMap) {
    if (!part) return null;
    const o = priceMap && priceMap[part.id];
    return (o != null && isFinite(o)) ? o : part.price;
  }

  /* Preço em formato brasileiro: "1.234,56", "R$ 1.039", "1500", "1.5". */
  function parsePrice(rawv) {
    let s = String(rawv == null ? "" : rawv).trim();
    if (!s) return null;
    s = s.replace(/R\$/gi, "").replace(/\s/g, "");
    if (s.indexOf(",") >= 0) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    const v = parseFloat(s);
    return isFinite(v) && v >= 0 ? v : null;
  }

  function buildTotal(build, priceMap) {
    let total = 0, missing = 0;
    ORDER.forEach(function (cat) {
      const p = build[cat];
      if (!p) return;
      const pr = priceOf(p, priceMap);
      if (pr == null) missing++; else total += pr;
    });
    return { total: total, missing: missing };
  }

  /* Estado do build no endereço: #s=ids&p=id:preço&e=discos extras */
  function encodeState(st) {
    const sel = ORDER.map(function (c) { return st.sel && st.sel[c]; }).filter(Boolean).join(",");
    const prices = Object.keys(st.prices || {}).map(function (id) { return id + ":" + st.prices[id]; }).join(",");
    const extras = (st.extras || []).join(",");
    const owned = (st.owned || []).join(",");
    let h = "";
    if (sel) h += "s=" + sel;
    if (prices) h += (h ? "&" : "") + "p=" + prices;
    if (extras) h += (h ? "&" : "") + "e=" + extras;
    if (owned) h += (h ? "&" : "") + "o=" + owned;
    return h ? "#" + h : "";
  }
  function decodeState(hash, partsById) {
    const h = String(hash || "").replace(/^#/, "");
    if (!h) return null;
    const out = { sel: {}, prices: {}, extras: [], owned: [] };
    h.split("&").forEach(function (seg) {
      const kv = seg.split("=");
      if (kv.length < 2 || !kv[1]) return;
      if (kv[0] === "s") kv[1].split(",").forEach(function (id) { if (partsById[id]) out.sel[partsById[id].cat] = id; });
      if (kv[0] === "e") kv[1].split(",").forEach(function (id) { if (partsById[id]) out.extras.push(id); });
      if (kv[0] === "o") kv[1].split(",").forEach(function (id) { if (partsById[id]) out.owned.push(id); });
      if (kv[0] === "p") kv[1].split(",").forEach(function (pair) {
        const p = pair.split(":"), n = parseFloat(p[1]);
        if (partsById[p[0]] && isFinite(n) && n >= 0) out.prices[p[0]] = n;
      });
    });
    return out;
  }

  function estimateLoad(build, extras) {
    let w = 60; /* placa-mãe, RAM, SSD, fans */
    if (build.cpu) w += build.cpu.power || 65;
    if (build.gpu) w += build.gpu.power || 150;
    if (build.ram) w += 6;
    if (build.storage) w += build.storage.specs.kind === "HDD" ? 10 : 7;
    if (build.cooler) w += 5;
    (extras || []).forEach(function (p) { w += p.cat === "ram" ? 3 : (p.specs.kind === "HDD" ? 10 : 7); });
    return Math.round(w);
  }

  function recommendedPsu(load) { return Math.ceil(load * 1.35 / 50) * 50; }

  /* Sockets do cooler: lista explícita, atalho (LGA115x) ou faixa (AM2-AM5, LGA115x-1700).
     Devolve false só quando a lista é explícita e não cobre o socket do CPU. */
  function coolerSocketSupport(part, socket) {
    if (!part || !socket || !part.specs || !part.specs.sockets) return true;
    const want = String(socket).toUpperCase();
    for (const raw of String(part.specs.sockets).split(",")) {
      const tok = raw.trim().toUpperCase();
      if (!tok) continue;
      if (tok === want) return true;
      if (tok === "LGA2011-3") continue;
      if (/^LGA\d+X$/.test(tok)) {
        /* LGA115x cobre 1150/1151/1155/1156 e, na prática, LGA1200 (mesma furação) */
        if (/^LGA115\d$/.test(want) || want === "LGA1200") return true;
        continue;
      }
      const lgaRange = tok.match(/^LGA(\d+)X?-(\d+)$/);
      if (lgaRange) {
        const lo = tok.split("-")[0].indexOf("X") >= 0 ? Number(lgaRange[1]) * 10 : Number(lgaRange[1]);
        const hi = Number(lgaRange[2]);
        const wNum = (want.match(/^LGA(\d+)/) || [])[1];
        if (wNum && Number(wNum) >= lo && Number(wNum) <= hi) return true;
        continue;
      }
      const amRange = tok.match(/^AM(\d)\+?-\s*AM(\d)/);
      if (amRange) {
        const amNum = (want.match(/^AM(\d)/) || [])[1];
        if (amNum && Number(amNum) >= Number(amRange[1]) && Number(amNum) <= Number(amRange[2])) return true;
      }
    }
    return false;
  }

  function check(build, extras) {
    const msgs = [];
    function add(level, msg, cats) { msgs.push({ level: level, msg: msg, cats: cats || [] }); }
    const cpu = build.cpu, mb = build.mb, ram = build.ram, gpu = build.gpu, psu = build.psu,
          monitor = build.monitor, storage = build.storage, cooler = build.cooler, gcase = build.case;

    if (cpu && mb && cpu.specs.socket !== mb.specs.socket) {
      add("error", "CPU é " + cpu.specs.socket + " e a placa-mãe é " + mb.specs.socket + ".", ["cpu", "mb"]);
    }
    if (mb && ram && mb.specs.memType !== ram.specs.type) {
      add("error", "A placa usa " + mb.specs.memType + " e a memória é " + ram.specs.type + ".", ["mb", "ram"]);
    }
    if (mb && gcase) {
      const forms = String(gcase.specs.forms).split(",").map(function (s) { return s.trim(); });
      if (forms.indexOf(mb.specs.form) === -1) {
        add("error", "Placa " + mb.specs.form + " não cabe no gabinete (" + gcase.specs.forms + ").", ["mb", "case"]);
      }
    }
    if (gpu && gcase && gcase.specs.maxGpu != null && gpu.specs.length > gcase.specs.maxGpu) {
      add("error", "GPU de " + gpu.specs.length + " mm não cabe no gabinete (limite " + gcase.specs.maxGpu + " mm).", ["gpu", "case"]);
    }
    if (cooler && gcase && gcase.specs.maxCooler != null && cooler.specs.height != null && cooler.specs.height > gcase.specs.maxCooler) {
      add("error", "Cooler de " + cooler.specs.height + " mm não cabe no gabinete (limite " + gcase.specs.maxCooler + " mm).", ["cooler", "case"]);
    }
    if (gcase && cooler && cooler.specs.height == null) {
      add("info", "Altura deste cooler não está na base: confira no anúncio.", ["cooler", "case"]);
    }
    if (gcase && gpu && gcase.specs.maxGpu == null) {
      add("info", "Limite de GPU deste gabinete não está na base: confira o comprimento no anúncio.", ["gpu", "case"]);
    }

    const hasCore = cpu || gpu;
    const load = estimateLoad(build, extras);
    const rec = recommendedPsu(load);
    if (psu && hasCore) {
      if (psu.specs.watts < load * 1.1) {
        add("error", "Fonte de " + psu.specs.watts + " W abaixo do consumo estimado (~" + load + " W).", ["psu"]);
      } else if (psu.specs.watts < rec) {
        add("warn", "Pouca folga: consumo ~" + load + " W, ideal " + rec + " W. A fonte dá conta, mas fica no limite.", ["psu"]);
      }
    } else if (hasCore && !psu) {
      add("info", "Sem fonte: consumo estimado ~" + load + " W, fonte recomendada " + rec + " W.");
    }

    if (cpu && !gpu && !cpu.specs.igpu && !(mb && mb.specs.igpu)) {
      add("warn", "CPU e placa sem vídeo integrado, e ainda não há GPU: o PC não dá imagem.", ["cpu", "gpu"]);
    }
    if (cpu && !cpu.specs.stockCooler && !cooler) {
      add("warn", "Este CPU não vem com cooler.", ["cpu", "cooler"]);
    }
    if (cpu && cooler && cooler.specs.tdpRated < cpu.power) {
      add("warn", "Cooler de " + cooler.specs.tdpRated + " W TDP pode não segurar este CPU (~" + cpu.power + " W).", ["cpu", "cooler"]);
    }
    if (cpu && cooler && !coolerSocketSupport(cooler, cpu.specs.socket)) {
      add("warn", "Cooler não lista suporte ao socket " + cpu.specs.socket + " - confira o kit de montagem no anúncio.", ["cpu", "cooler"]);
    }
    if (gpu && psu && !psu.specs.atx3 && /^gpu-rtx5/.test(gpu.id)) {
      add("info", "RTX 50 série usa conector 12V-2x6: fonte sem ATX 3.x normalmente exige o adaptador que vem com a GPU.", ["gpu", "psu"]);
    }
    if (cpu && mb && (mb.specs.chipset === "A320" || mb.specs.chipset === "B450") && /^cpu-5/.test(cpu.id)) {
      add("warn", mb.specs.chipset + " + Ryzen 5000: confira se a BIOS da placa já suporta o CPU.", ["cpu", "mb"]);
    }
    if (cpu && mb && mb.specs.chipset === "H610" && /^cpu-14/.test(cpu.id)) {
      add("warn", "H610 + 14ª geração Intel: confira se a BIOS da placa já suporta o CPU.", ["cpu", "mb"]);
    }
    if (cpu && mb && mb.specs.chipset === "X99" && /v4$/.test(cpu.id)) {
      add("warn", "Xeon v4 em X99: pode exigir BIOS atualizada da placa.", ["cpu", "mb"]);
    }
    if (cpu && mb && mb.specs.chipset === "H610" && cpu.specs.tdp >= 125) {
      add("warn", "H610 com CPU de 125 W: VRM de entrada pode limitar o desempenho; prefira B760 ou Z790.", ["cpu", "mb"]);
    }
    if (cpu && mb && (mb.specs.chipset === "H310" || mb.specs.chipset === "B360") && cpu.id === "cpu-9400f") {
      add("warn", "H310/B360 + 9ª geração Intel: pode exigir BIOS atualizada.", ["cpu", "mb"]);
    }
    if (gpu && monitor && monitor.specs.resolution === "1440p" && (gpu.perfGame || 100) < 130) {
      add("info", "GPU modesta para 1440p: será preciso baixar ajustes em jogos pesados.", ["gpu", "monitor"]);
    }
    if (mb && ram && ram.specs.ecc && !mb.specs.eccReg) {
      add("warn", "Memória ECC REG é para placa de servidor (X99) - em placa comum costuma não dar boot.", ["mb", "ram"]);
    }
    if (ram && String(ram.specs.modules).indexOf("1 x") === 0) {
      add("info", "Um único módulo = canal único. Dois módulos dobram a banda de memória.", ["ram"]);
    }
    var ramExtras = (extras || []).filter(function (x) { return x && x.cat === "ram"; });
    if (mb) {
      ramExtras.forEach(function (x) {
        if (x.specs.type !== mb.specs.memType) add("error", "RAM extra é " + x.specs.type + " e a placa usa " + mb.specs.memType + ".", ["mb", "ram"]);
        if (x.specs.ecc && !mb.specs.eccReg) add("warn", "RAM extra ECC REG é para placa de servidor (X99) - em placa comum costuma não dar boot.", ["mb", "ram"]);
      });
    }
    (function () {
      var mods = 0;
      [ram].concat(ramExtras).forEach(function (x) {
        var m = x && String(x.specs.modules || "").match(/^(\d+)/);
        if (m) mods += Number(m[1]);
      });
      if (mods > 4) add("warn", "São " + mods + " módulos de RAM - a maioria das placas tem só 4 slots.", ["ram"]);
    })();
    if (storage && storage.specs.kind === "HDD") {
      add("info", "HDD é lento para sistema: use como disco extra, não como único disco.", ["storage"]);
    }
    return msgs;
  }

  function compatible(build) {
    return !check(build).some(function (m) { return m.level === "error"; });
  }

  function rawPerf(part) {
    switch (part.cat) {
      case "cpu": return (part.perfGame + part.perfWork) / 2;
      case "gpu": return part.perfGame;
      case "ram": return part.specs.capacity * (part.specs.speed / 3200);
      case "storage": return part.specs.read;
      case "psu": {
        const eff = String(part.specs.efficiency);
        const factor = eff.indexOf("Gold") >= 0 ? 1.15 : eff.indexOf("White") >= 0 ? 0.92 : 1;
        return part.specs.watts * factor;
      }
      case "cooler": return part.specs.tdpRated;
      case "monitor": {
        const px = part.specs.resolution === "1440p" ? 2560 * 1440 : 1920 * 1080;
        return px * part.specs.refresh / 1e6;
      }
      default: return 1;
    }
  }

  /* Direção das specs numéricas: 1 = quanto mais, melhor; -1 = quanto menos, melhor; 0 = neutro.
     É a régua usada quando a categoria não tem métrica de desempenho própria (mouse, gabinete...). */
  const SPEC_DIRECTION = {
    dpi: 1, buttons: 1, weight: -1, driver: 1,
    maxGpu: 1, maxCooler: 1,
    power: 1,   /* potência RMS da caixa de som */
    pesoMax: 1, /* peso suportado da cadeira */
    fps: 1      /* taxa de quadros da webcam */
  };
  function directionOf(key) { return SPEC_DIRECTION[key] || 0; }
  function specScore(part, catParts) {
    let sum = 0, n = 0;
    Object.keys(SPEC_DIRECTION).forEach(function (k) {
      const dir = SPEC_DIRECTION[k];
      if (!dir || part.specs[k] == null) return;
      const vals = catParts.map(function (q) { return q.specs[k]; }).filter(function (v) { return v != null; });
      if (vals.length < 2) return;
      const min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
      if (max === min) return;
      const norm = (part.specs[k] - min) / (max - min);
      sum += dir > 0 ? norm : 1 - norm;
      n++;
    });
    return n ? sum / n : 0;
  }
  function categoryPerf(part, catParts) {
    const base = rawPerf(part);
    return base !== 1 ? base : specScore(part, catParts);
  }

  /* Próximo upgrade: melhor troca por categoria, com ganho e custo extra. */
  function suggestUpgrades(parts, build, priceMap, limit) {
    if (!Object.keys(build).length) return [];
    const norm = profile(parts);
    const cur = scoreRaw(build, parts, norm);
    const out = [];
    ORDER.forEach(function (cat) {
      const curPart = build[cat];
      if (!curPart && BASE_CATS.indexOf(cat) < 0) return;
      list(parts, cat).forEach(function (cand) {
        if (curPart && cand.id === curPart.id) return;
        const pr = priceOf(cand, priceMap);
        const curPr = curPart ? priceOf(curPart, priceMap) : 0;
        if (pr == null || curPr == null) return;
        const delta = pr - curPr;
        if (delta <= 0) return;
        const probe = Object.assign({}, build);
        probe[cat] = cand;
        if (!compatible(probe)) return;
        const gain = scoreRaw(probe, parts, norm) - cur;
        if (gain <= 0) return;
        out.push({ cat: cat, cand: cand, cur: curPart, delta: delta, gain: gain, ratio: gain / delta });
      });
    });
    out.sort(function (x, y) { return (y.gain - x.gain) || (y.ratio - x.ratio); });
    const seen = {}, top = [];
    out.forEach(function (u) {
      if (seen[u.cat] || (limit && top.length >= limit)) return;
      seen[u.cat] = 1;
      top.push(u);
    });
    return top;
  }

  function profile(parts) {
    const norm = {};
    ORDER.forEach(function (cat) {
      const catParts = list(parts, cat);
      const values = {};
      const vals = catParts.map(function (p) {
        const v = categoryPerf(p, catParts);
        values[p.id] = v;
        return v;
      });
      if (!vals.length) { norm[cat] = { min: 0, max: 1, values: values }; return; }
      const min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
      norm[cat] = { min: min, max: max === min ? min + 1 : max, values: values };
    });
    return norm;
  }

  function normPerf(part, norm) {
    const n = norm[part.cat];
    const v = n.values[part.id] != null ? n.values[part.id] : rawPerf(part);
    return Math.max(0, Math.min(1, (v - n.min) / (n.max - n.min)));
  }

  function weightsFor(hasMonitor) {
    const w = Object.assign({}, WEIGHTS);
    if (!hasMonitor) delete w.monitor;
    return w;
  }

  function scoreRaw(build, parts, norm) {
    const n = norm || profile(parts);
    const w = weightsFor(!!build.monitor);
    let sum = 0, wsum = 0;
    ORDER.forEach(function (cat) {
      const p = build[cat];
      if (!p || !w[cat]) return;
      sum += w[cat] * normPerf(p, n);
      wsum += w[cat];
    });
    return wsum ? sum / wsum : 0;
  }
  function scoreBuild(build, parts) { return Math.round(scoreRaw(build, parts) * 100); }

  /* ---------------- Otimizador ---------------- */

  function optimize(opts) {
    const parts = opts.parts, priceMap = opts.priceMap || {}, budget = opts.budget;
    /* categorias do orçamento: as escolhidas ou, por padrão, o núcleo do PC */
    const cats = opts.cats && opts.cats.length
      ? ORDER.filter(function (c) { return opts.cats.indexOf(c) >= 0; })
      : BASE_CATS.slice();
    if (!cats.length) return { error: "Escolha ao menos uma categoria para o orçamento." };
    const norm = profile(parts);
    const w = weightsFor(cats.indexOf("monitor") >= 0);

    const caps = opts.caps || {};
    const locks = opts.locks || {};
    const extras = (opts.extras || []).filter(Boolean);
    /* extras do build continuam no setup depois de aplicar: entram na compatibilidade e no orçamento */
    const extrasCost = extras.reduce(function (a, p) { const pr = priceOf(p, priceMap); return a + (pr == null ? 0 : pr); }, 0);
    const budgetForBuild = budget - extrasCost;
    function fits(b) { return !check(b, extras).some(function (m) { return m.level === "error"; }); }
    const partsById = byId(parts);
    const candidates = {};
    cats.forEach(function (cat) {
      candidates[cat] = list(parts, cat).filter(function (p) {
        const pr = priceOf(p, priceMap);
        if (pr == null) return false;
        if (caps[cat] != null && pr > caps[cat]) return false;
        /* o otimizador só usa gabinete com limites conhecidos: recomendação checada de ponta a ponta */
        if (cat === "case" && (p.specs.maxGpu == null || p.specs.maxCooler == null)) return false;
        return true;
      });
    });
    /* travadas: só a peça escolhida entra naquela categoria */
    Object.keys(locks).forEach(function (cat) {
      if (cats.indexOf(cat) < 0) return;
      candidates[cat] = candidates[cat].filter(function (p) { return p.id === locks[cat]; });
    });
    const missingCats = cats.filter(function (cat) { return !candidates[cat].length; });
    if (missingCats.length) {
      const lockedBad = missingCats.filter(function (cat) { return locks[cat]; });
      if (lockedBad.length) return { error: "A peça travada em " + lockedBad.join(", ") + " não tem preço ou passa do limite." };
      const capped = missingCats.filter(function (cat) { return caps[cat] != null; });
      return { error: "Sem opção para: " + missingCats.join(", ") + ". " + (capped.length ? "O limite de preço de " + capped.join(", ") + " está apertado demais." : "Informe um preço para pelo menos um item de cada categoria.") };
    }

    function total(build) { return buildTotal(build, priceMap).total; }
    function score(build) {
      let sum = 0, wsum = 0;
      cats.forEach(function (cat) {
        const p = build[cat];
        if (!p) return;
        sum += (w[cat] || 0) * normPerf(p, norm);
        wsum += w[cat] || 0;
      });
      return wsum ? sum / wsum : 0;
    }
    /* Com RAM extra o tipo de memória é fixo: começa pela placa (o hub de socket/memória),
       senão o CPU mais barato pode não ter placa nenhuma do tipo certo. */
    const seedOrder = extras.some(function (p) { return p.cat === "ram"; })
      ? ["mb", "ram", "cpu"].filter(function (c) { return cats.indexOf(c) >= 0; }).concat(cats.filter(function (c) { return ["mb", "ram", "cpu"].indexOf(c) < 0; }))
      : cats;
    function cheapestFrom(seed) {
      const b = Object.assign({}, seed);
      for (const cat of seedOrder) {
        if (b[cat]) continue;
        let best = null;
        for (const cand of candidates[cat]) {
          if (cand.id === (seed[cat] && seed[cat].id)) continue;
          const nb = Object.assign({}, b, { [cat]: cand });
          if (!fits(nb)) continue;
          const pr = priceOf(cand, priceMap);
          if (!best || pr < priceOf(best, priceMap)) best = cand;
        }
        /* nenhuma peça da categoria combina com o que já foi escolhido:
           adicionar mais peças não desfaz um conflito, então não há build possível. */
        if (!best) return null;
        b[cat] = best;
      }
      return b;
    }
    function climb(start) {
      let b = start, s = score(b), t = total(b);
      for (let guard = 0; guard < 60; guard++) {
        let move = null;
        for (const cat of cats) {
          for (const cand of candidates[cat]) {
            if (b[cat] && b[cat].id === cand.id) continue;
            const nb = Object.assign({}, b, { [cat]: cand });
            if (!fits(nb)) continue;
            const nt = total(nb);
            if (nt > budgetForBuild) continue;
            const ns = score(nb);
            const gain = ns - s;
            if (gain <= 1e-9) continue;
            const ratio = gain / Math.max(1, nt - t);
            if (!move || ratio > move.ratio) move = { nb: nb, ratio: ratio, s: ns, t: nt };
          }
        }
        if (!move) break;
        b = move.nb; s = move.s; t = move.t;
      }
      return { build: b, score: s, total: t };
    }

    const lockedSeed = {};
    Object.keys(locks).forEach(function (c) {
      if (cats.indexOf(c) < 0) return;
      if (partsById[locks[c]]) lockedSeed[c] = partsById[locks[c]];
    });
    if (!compatible(lockedSeed)) return { error: "As peças travadas não são compatíveis entre si." };

    const seeds = [];
    const base = cheapestFrom(lockedSeed);
    if (base) seeds.push(base);
    /* sementes por GPU: cobre o espectro de preço/desempenho */
    const gpus = cats.indexOf("gpu") >= 0
      ? candidates.gpu.slice().sort(function (a, c) { return priceOf(a, priceMap) - priceOf(c, priceMap); })
      : [];
    const pick = gpus.filter(function (_, i) { return i === 0 || i === gpus.length - 1 || i === Math.floor(gpus.length / 2); });
    for (const gpu of pick) {
      const s = cheapestFrom(Object.assign({ gpu: gpu }, lockedSeed));
      if (s) seeds.push(s);
    }
    if (!seeds.length) return { error: "Não consegui montar um setup compatível com esses preços" + (extras.length ? " e com os extras do build" : "") + "." };

    /* menor build: só o mais barato compatível, sem gastar o orçamento */
    if (opts.minimize) {
      let bestSeed = seeds[0];
      seeds.forEach(function (s) { if (total(s) < total(bestSeed)) bestSeed = s; });
      return { build: bestSeed, score: Math.round(score(bestSeed) * 100), total: total(bestSeed) };
    }

    const cheapest = seeds.map(function (s) { return total(s); });
    const minTotal = Math.min.apply(null, cheapest);
    if (minTotal > budgetForBuild) {
      const minimum = minTotal + extrasCost;
      return { error: "Orçamento insuficiente: o mínimo compatível sai por ~R$ " + Math.round(minimum).toLocaleString("pt-BR") + ".", minimum: minimum };
    }

    let best = null;
    for (const seed of seeds) {
      if (total(seed) > budgetForBuild) continue;
      const r = climb(seed);
      if (!best || r.score > best.score || (r.score === best.score && r.total < best.total)) best = r;
    }
    if (!best) return { error: "Orçamento insuficiente para um setup compatível." };
    return { build: best.build, score: Math.round(best.score * 100), total: best.total };
  }

  root.Engine = {
    ORDER: ORDER, BASE_CATS: BASE_CATS,
    list: list, byId: byId, priceOf: priceOf, buildTotal: buildTotal,
    parsePrice: parsePrice, encodeState: encodeState, decodeState: decodeState, directionOf: directionOf,
    estimateLoad: estimateLoad, recommendedPsu: recommendedPsu,
    check: check, compatible: compatible,
    scoreBuild: scoreBuild, optimize: optimize, suggestUpgrades: suggestUpgrades, rawPerf: rawPerf, specScore: specScore
  };
})(typeof window !== "undefined" ? window : globalThis);
