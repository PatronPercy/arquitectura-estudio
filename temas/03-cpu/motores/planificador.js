/* Planificación y desenrollado de un bucle.
   «Latencia» es el número de ciclos que tienen que quedar ENTRE la instrucción que produce el dato y la que lo usa. */
(function (g) {
  'use strict';
  const m = g.AE.m;
  const nomTipo = x => x.clase === 'carga' ? 'carga' : x.clase === 'alm' ? 'alm' : x.clase === 'salto' ? 'salto' : x.ind ? 'ent' : 'op';

  /** Analiza el texto: instrucciones previas, cuerpo, salto e inducciones */
  m.bucle = function (texto) {
    const p = m.programa(texto), j = p.instr.findIndex(x => x.clase === 'salto');
    if (j < 0) throw new Error('El bucle tiene que terminar en un salto a su etiqueta.');
    const ini = p.etiquetas[String(p.instr[j].destino).toLowerCase()];
    if (ini == null || ini > j) throw new Error('El salto tiene que ir a una etiqueta anterior.');
    if (p.instr.slice(j + 1).some(x => x.clase !== 'nop')) throw new Error('Quita las instrucciones que hay después del salto.');
    const previas = p.instr.slice(0, ini), cuerpo = p.instr.slice(ini, j).filter(x => x.clase !== 'nop').map(x => ({ ...x })), salto = { ...p.instr[j] };
    const ind = {};
    for (const x of cuerpo) if (x.clase === 'sum' && x.dest && x.o1 && x.o1.r === x.dest && x.o2 && x.o2.v != null && cuerpo.filter(y => y.dest === x.dest).length === 1) { x.ind = true; ind[x.dest] = x.o2.v; }
    for (const x of cuerpo) if (!x.ind && x.clase !== 'carga' && x.clase !== 'alm' && x.fuentes.some(r => r in ind)) throw new Error(`«${x.texto}» usa el índice del bucle en un cálculo. El desenrollador solo admite índices en direcciones y en el salto.`);
    if (cuerpo.some(x => (x.clase === 'carga' || x.clase === 'alm') && x.base && !(x.base in ind) && cuerpo.some(y => y.dest === x.base))) throw new Error('Las direcciones tienen que usar un registro índice o uno que no cambie.');
    const guarda = cuerpo.find(x => x.clase === 'alm' && x.dato in ind); if (guarda) throw new Error(`«${guarda.texto}» guarda el índice del bucle. El desenrollador solo admite índices en direcciones y en el salto.`);
    // las sumas de índice pasan al final: a los accesos que iban detrás hay que sumarles el paso
    cuerpo.forEach((x, i) => { x.orig = i; if ((x.clase === 'carga' || x.clase === 'alm') && x.base in ind && cuerpo.slice(0, i).some(y => y.ind && y.dest === x.base)) x.desp = (x.desp || 0) + ind[x.base]; });
    if (cuerpo.length > 14) throw new Error('El cuerpo admite como máximo 14 instrucciones.');
    // registros que pasan de una iteración a otra (acumuladores)
    const arrastre = new Set(), esc = new Set();
    for (const x of cuerpo) { for (const r of x.fuentes) if (!esc.has(r) && !(r in ind) && cuerpo.some(y => y.dest === r)) arrastre.add(r); if (x.dest) esc.add(x.dest); }
    return { previas, cuerpo, salto, ind, arrastre: [...arrastre] };
  };

  const texto = x => {
    if (x.clase === 'carga' || x.clase === 'alm') return `${x.op} ${x.clase === 'carga' ? x.dest : x.dato}, ${x.base ? `${x.desp}(${x.base})` : x.simbolo || x.desp}`;
    if (x.clase === 'salto') return x.texto;
    const o = q => q.r || q.v; return x.texto.split(' ')[0] + ` ${x.dest}, ${o(x.o1)}` + (/^(li|la|mv|move)$/.test(x.op) ? '' : `, ${o(x.o2)}`);
  };
  m.textoInstr = texto;

  /** Desenrolla k veces. dobles: los registros f se toman de dos en dos. banco: registros de coma flotante que hay en total. */
  m.desenrolla = function (b, k, { dobles = false, banco = dobles ? 16 : 32 } = {}) {
    const usados = new Set([...b.cuerpo, ...b.previas, b.salto].flatMap(x => [x.dest, ...x.fuentes].filter(Boolean)));
    const temp = [...new Set(b.cuerpo.filter(x => x.dest && !x.ind).map(x => x.dest))];
    const nuevo = r => {
      const [, pre] = r.match(/^([a-z]+)/), paso = pre === 'f' && dobles ? 2 : 1;
      const tope = pre === 'f' ? banco * paso : pre === 't' ? 7 : pre === 's' ? 12 : 32, orig = Number(r.match(/\d+$/)[0]);
      const libres = []; for (let i = 0; i < tope; i += paso) if (!usados.has(pre + i) && pre + i !== 'x0') libres.push(i);
      const i = libres.find(q => q > orig) ?? libres[0];
      if (i != null) { usados.add(pre + i); return pre + i; }
      if (pre === 't' || pre === 's') { for (let i = 0; i < 32; i++) { const q = 'x' + i; if (i > 4 && !usados.has(q)) { usados.add(q); return q; } } }
      throw new Error(`No quedan registros ${pre} libres para un factor ${k}.`);
    };
    const out = [], act = {}; // nombre actual de cada registro
    for (let c = 0; c < k; c++) {
      const vistos = {};
      for (const x of b.cuerpo) {
        if (x.ind) continue;
        const y = { ...x, copia: c }, n = r => act[r] || r;
        if (y.base) { if (y.base in b.ind) y.desp = (x.desp || 0) + c * b.ind[x.base]; else y.base = n(y.base); }
        if (y.dato) y.dato = n(x.dato);
        if (x.o1) y.o1 = x.o1.r ? { r: n(x.o1.r) } : x.o1;
        if (x.o2) y.o2 = x.o2.r ? { r: n(x.o2.r) } : x.o2;
        y.fuentes = [...new Set(x.fuentes.map(n))];
        if (x.dest) {
          const ultima = !b.cuerpo.slice(b.cuerpo.indexOf(x) + 1).some(z => z.dest === x.dest);
          let q;
          if (b.arrastre.includes(x.dest)) q = c === k - 1 && ultima ? x.dest : nuevo(x.dest);
          else q = c === 0 ? x.dest : (vistos[x.dest] || (vistos[x.dest] = nuevo(x.dest)));
          act[x.dest] = q; y.dest = q;
        }
        out.push(y);
      }
      for (const r of temp) if (!b.arrastre.includes(r)) delete act[r];
    }
    for (const x of b.cuerpo) if (x.ind) { const v = x.o2.v * k; out.push({ ...x, o2: { v }, ind: true, paso: v, copia: k - 1 }); }
    out.push({ ...b.salto });
    out.forEach((x, i) => { x.id = i; x.tipo = nomTipo(x); });
    return out;
  };

  /** Orden de partida: con una sola copia, el que ha escrito la persona; si no, las copias seguidas y los índices al final */
  m.ordenInicial = (xs, k) => k === 1 ? [...xs.slice(0, -1)].sort((a, b) => a.orig - b.orig).map(x => x.id).concat(xs.length - 1) : xs.map(x => x.id);

  const latencia = (p, c, L) => {
    if (p.tipo === 'carga') return c.tipo === 'alm' && c.dato === p.dest ? L.cargaAlm : L.cargaOp;
    if (p.tipo === 'op') return c.tipo === 'alm' && c.dato === p.dest ? L.opAlm : L.opOp;
    return L.ent;
  };
  /** Dependencias del orden canónico. Las de índice↔dirección no obligan a un orden: basta con corregir el desplazamiento. */
  function grafo(xs, L) {
    const E = [];
    for (let j = 0; j < xs.length; j++) for (let i = 0; i < j; i++) {
      const a = xs[i], b = xs[j]; let lat = null, tipo = '';
      if (a.dest && b.fuentes.includes(a.dest) && !xs.slice(i + 1, j).some(z => z.dest === a.dest)) { lat = latencia(a, b, L); tipo = 'RAW'; }
      else if (b.dest && a.fuentes.includes(b.dest)) { if (b.ind && a.base === b.dest && a.dato !== b.dest) { E.push({ i, j, indice: true }); continue; } lat = -1; tipo = 'WAR'; }
      else if (a.dest && a.dest === b.dest) { lat = -1; tipo = 'WAW'; }
      else if ((a.tipo === 'alm' || b.tipo === 'alm') && a.base && a.base === b.base && a.desp === b.desp && (a.tipo === 'alm' || a.tipo === 'carga') && (b.tipo === 'alm' || b.tipo === 'carga')) { lat = -1; tipo = 'memoria'; }
      if (lat != null) E.push({ i, j, lat: Math.max(lat, tipo === 'RAW' ? lat : 0), raw: tipo === 'RAW', tipo });
    }
    return E;
  }

  /** Coste de un orden concreto. orden: lista de id. Devuelve líneas con sus detenciones y el total de ciclos por vuelta. */
  m.costeOrden = function (xs, orden, L, ranura) {
    const E = grafo(xs, L), pos = {}; orden.forEach((id, k) => { pos[id] = k; });
    const err = [], S = xs.length - 1;
    for (const e of E) if (!e.indice && pos[e.i] > pos[e.j]) err.push({ tipo: e.tipo, a: e.i, b: e.j });
    const detras = orden.slice(pos[S] + 1);
    if (detras.length > (ranura ? 1 : 0)) err.push({ tipo: 'salto', a: detras[detras.length - 1], b: S });
    const t = {}, lineas = []; let ant = 0;
    const minimo = id => { // primer ciclo en el que puede ir según sus productores ya colocados
      let q = 1;
      for (const e of E) {
        if (e.indice) { if (e.i === id && t[e.j] != null) q = Math.max(q, t[e.j] + L.ent + 1); continue; }
        if (e.j === id && t[e.i] != null) q = Math.max(q, t[e.i] + (e.raw ? e.lat : 0) + 1);
      }
      return q;
    };
    orden.forEach((id, k) => {
      let c = Math.max(ant + 1, minimo(id));
      if (id === S && ranura && detras.length === 1) { t[S] = c; const z = Math.max(c + 1, minimo(detras[0])); delete t[S]; c = z - 1; }
      if (c > ant + 1) lineas.push({ paradas: c - ant - 1 });
      const x = xs[id]; let y = x;
      if (x.base) { const e = E.find(q => q.indice && q.i === id && t[q.j] != null); if (e) y = { ...x, desp: x.desp - xs[e.j].paso, corregido: true }; }
      t[id] = c; lineas.push({ id, x: y, ciclo: c, texto: texto(y), corregido: !!y.corregido }); ant = c;
    });
    let total = ant;
    if (ranura && !detras.length) { total++; lineas.push({ nop: true, ciclo: total, texto: 'nop' }); }
    // dependencias con la vuelta siguiente
    let extra = 0;
    for (let j = 0; j < xs.length; j++) for (const r of xs[j].fuentes) {
      if (xs.slice(0, j).some(z => z.dest === r)) continue;
      const p = xs.filter(z => z.dest === r).pop(); if (!p || t[p.id] == null) continue;
      if (xs[j].base === r && p.ind && t[p.id] < t[j] && xs[j].dato !== r) continue;
      extra = Math.max(extra, t[p.id] + latencia(p, xs[j], L) + 1 - (t[j] + total));
    }
    if (extra > 0) { lineas.push({ paradas: extra, vuelta: true }); total += extra; }
    return { lineas, total, errores: err, t };
  };

  /** Busca un orden bueno: planificación por lista con prioridad de camino crítico y reintentos con semilla fija */
  m.optimiza = function (xs, L, ranura, intentos = 500) {
    const E = grafo(xs, L).filter(e => !e.indice), S = xs.length - 1, n = xs.length;
    const alt = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) for (const e of E) if (e.i === i) alt[i] = Math.max(alt[i], alt[e.j] + (e.raw ? e.lat : 0) + 1);
    const cota = Math.max(n, Math.max(...alt) + 1);
    const r = g.AE.azar ? g.AE.azar(11) : Math.random; let mejor = null;
    const prueba = o => { const c = m.costeOrden(xs, o, L, ranura); if (!c.errores.length && (!mejor || c.total < mejor.total)) mejor = { ...c, orden: o }; };
    prueba(xs.map(x => x.id)); if (xs.every(x => !x.copia)) prueba(m.ordenInicial(xs, 1));
    for (let q = 0; q < intentos && !(mejor && mejor.total === cota); q++) {
      const pr = alt.map((a, i) => a + (q ? r() * (1 + q % 7) : 0) + (xs[i].ind ? -0.5 : 0)), t = {}, o = []; let c = 0;
      while (o.length < n - 1) {
        c++; const L2 = [];
        for (let i = 0; i < n - 1; i++) {
          if (t[i] != null) continue; let ok = true;
          for (const e of E) if (e.j === i && (t[e.i] == null || t[e.i] + (e.raw ? e.lat : 0) + 1 > c)) { ok = false; break; }
          if (ok && xs[i].base) for (let k = 0; k < n - 1; k++) if (xs[k].ind && xs[k].dest === xs[i].base && t[k] != null && t[k] + L.ent + 1 > c) ok = false;
          if (ok) L2.push(i);
        }
        if (L2.length) { L2.sort((a, b) => pr[b] - pr[a]); t[L2[0]] = c; o.push(L2[0]); }
        if (c > 2000) break;
      }
      if (o.length < n - 1) continue;
      prueba([...o, S]);
      if (ranura) for (let k = o.length - 1; k >= Math.max(0, o.length - 5); k--) prueba([...o.slice(0, k), ...o.slice(k + 1), S, o[k]]);
      for (let k = 0; k < o.length; k++) if (xs[o[k]].ind) for (let z = 0; z < o.length; z += 1 + (n > 25 ? 3 : 0)) { const w = o.filter(i => i !== o[k]); w.splice(z, 0, o[k]); prueba([...w, S]); }
    }
    return { ...mejor, cota: Math.max(n, cota), optimo: mejor.total === cota };
  };

  /** Registros que gasta cada copia y factor máximo */
  m.maxFactor = function (b, disponibles) { const t = new Set(b.cuerpo.filter(x => x.dest && !x.ind).map(x => x.dest)); return { porCopia: t.size, max: Math.floor(disponibles / t.size) }; };
})(globalThis);
