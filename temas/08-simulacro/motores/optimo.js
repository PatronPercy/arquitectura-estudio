/* Planificación EXACTA de un bucle desenrollado (una instrucción por ciclo, sin ranura de salto).
   El planificador de la web 03 es una heurística: aquí se comprueba que su resultado no se puede mejorar.
   Si una variante de la mezcla no queda demostrada óptima, no se usa. Sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {};
  AE.m = AE.m || {};
  const E = AE.m.ex08 = AE.m.ex08 || {};

  /** xs: salida de m.desenrolla. L: latencias {cargaOp, cargaAlm, opOp, opAlm, ent}.
   *  Devuelve el menor número de ciclos por vuelta, o null si la búsqueda supera el límite de nodos. */
  E.optimo = function (xs, L, limite = 4e5, tope = Infinity) {
    const n = xs.length - 1, S = n; // la última es el salto
    const lat = (p, c) => p.tipo === 'carga' ? (c.tipo === 'alm' && c.dato === p.dest ? L.cargaAlm : L.cargaOp)
      : p.tipo === 'op' ? (c.tipo === 'alm' && c.dato === p.dest ? L.opAlm : L.opOp) : L.ent;
    const preds = xs.map(() => []), indice = []; // indice: [addi, memoria] — solo obliga si el addi va antes
    for (let j = 0; j < xs.length; j++) for (let i = 0; i < j; i++) {
      const a = xs[i], b = xs[j];
      if (a.dest && b.fuentes.includes(a.dest) && !xs.slice(i + 1, j).some(z => z.dest === a.dest)) preds[j].push([i, lat(a, b)]);
      else if (b.dest && a.fuentes.includes(b.dest)) { if (b.ind && a.base === b.dest && a.dato !== b.dest) indice.push([j, i]); else preds[j].push([i, 0]); }
      else if (a.dest && a.dest === b.dest) preds[j].push([i, 0]);
      else if ((a.tipo === 'alm' || b.tipo === 'alm') && a.base && a.base === b.base && a.desp === b.desp) preds[j].push([i, 0]);
    }
    // dependencias con la vuelta siguiente: t[p] + l + 1 <= t[c] + total
    const vuelta = [];
    for (let j = 0; j < xs.length; j++) for (const r of xs[j].fuentes) {
      if (xs.slice(0, j).some(z => z.dest === r)) continue;
      const p = xs.filter(z => z.dest === r).pop(); if (!p) continue;
      vuelta.push({ p: p.id, c: j, l: lat(p, xs[j]), ind: p.ind && xs[j].base === r && xs[j].dato !== r });
    }
    const hijos = xs.map(() => []);
    preds.forEach((ps, j) => ps.forEach(([i, l]) => hijos[i].push([j, l])));
    const alt = Array(xs.length).fill(0);
    for (let i = xs.length - 1; i >= 0; i--) for (const [j, l] of hijos[i]) alt[i] = Math.max(alt[i], alt[j] + l + 1);
    for (let i = 0; i < n; i++) alt[i] = Math.max(alt[i], 1); // el salto va detrás de todas
    // copias iguales: la de número menor, primero (se pueden intercambiar sin perder ciclos)
    const antes = xs.map((x, i) => { for (let k = i - 1; k >= 0; k--) if (xs[k].orig === x.orig && !x.ind) return k; return -1; });
    const t = Array(xs.length).fill(0), memo = new Map();
    let mejor = tope, nodos = 0, corta = false;
    const listo = j => { // primer ciclo en que puede salir j; -1 si le falta un productor
      let q = 1;
      for (const [i, l] of preds[j]) { if (!t[i]) return -1; q = Math.max(q, t[i] + l + 1); }
      for (const [a, u] of indice) if (u === j && t[a]) q = Math.max(q, t[a] + L.ent + 1);
      return q;
    };
    const busca = (hechas, cur) => {
      if (corta) return;
      if (hechas === n) {
        const c = Math.max(cur + 1, listo(S));
        t[S] = c;
        let total = c;
        for (const v of vuelta) {
          if (v.ind && t[v.p] < t[v.c]) continue;
          total = Math.max(total, t[v.p] + v.l + 1 - t[v.c]);
        }
        t[S] = 0;
        if (total < mejor) mejor = total;
        return;
      }
      if (++nodos > limite) { corta = true; return; }
      const cand = [];
      let cota = cur + (n - hechas) + 1, clave = '';
      for (let j = 0; j < n; j++) {
        if (t[j]) { clave += 'x'; continue; }
        const q = listo(j);
        let desde = q;
        if (q < 0) { desde = 1; for (const [i, l] of preds[j]) desde = Math.max(desde, (t[i] || cur + 1) + l + 1); }
        cota = Math.max(cota, Math.max(desde, cur + 1) + alt[j]);
        clave += q < 0 ? '?' + preds[j].map(([i, l]) => t[i] ? Math.max(0, t[i] + l - cur) : '_').join('.') : '.' + Math.max(0, q - cur - 1);
        if (q >= 0 && (antes[j] < 0 || t[antes[j]])) cand.push([j, Math.max(cur + 1, q)]);
      }
      if (cota >= mejor) return;
      for (const v of vuelta) clave += '|' + (t[v.c] ? cur - t[v.c] : 'n') + ',' + (t[v.p] ? cur - t[v.p] : 'n');
      const visto = memo.get(clave);
      if (visto != null && visto <= cur) return;
      memo.set(clave, cur);
      cand.sort((a, b) => a[1] - b[1] || alt[b[0]] - alt[a[0]]);
      for (const [j, c] of cand) { t[j] = c; busca(hechas + 1, c); t[j] = 0; }
    };
    busca(0, 0);
    return corta ? null : mejor;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
