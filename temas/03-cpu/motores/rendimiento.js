/* Fórmulas de rendimiento y simulador de multihilo */
(function (g) {
  'use strict';
  const m = g.AE.m;
  m.cpi = clases => clases.reduce((s, c) => s + c.p * c.cpi, 0) / clases.reduce((s, c) => s + c.p, 0);
  m.amdahl = (f, s) => 1 / ((1 - f) + f / s);
  /** Tiempo de n instrucciones en k etapas de periodo T con p paradas por instrucción */
  m.tSeg = (n, k, T, p = 0) => (k + n - 1 + p * n) * T;
  m.speedupProf = (k, p) => k / (1 + p);

  /** Lee un hilo: «2 1:3 4» = emite 2, después 1 y espera 3 ciclos, después 4 */
  m.hilo = s => {
    const r = String(s).trim().split(/[\s,]+/).filter(Boolean).map(p => { const q = p.match(/^(\d)(?::(\d{1,2}))?$/); if (!q || q[1] === '0') throw new Error(`No entiendo «${p}». Cada paquete es un número de instrucciones, con «:ciclos» si después se detiene. Ejemplo: 2 1:3 4`); return { n: +q[1], e: +(q[2] || 0) }; });
    if (!r.length) throw new Error('Cada hilo necesita al menos un paquete.');
    return r;
  };
  /** multihilo(hilos, {ancho, modo:'uno'|'fino'|'grueso'|'smt', umbral, cambio}) → {ciclos:[[hilo|null…]], uso, fin} */
  m.multihilo = function (hs, { ancho = 4, modo = 'smt', umbral = 2, cambio = 1 } = {}) {
    const H = hs.map((p, i) => ({ i, p: p.map(x => ({ ...x })), k: 0, listo: 1, fin: 0 }));
    const ciclos = []; let act = 0, t = 0, vacia = 0; const vivo = x => x.k < x.p.length;
    while (H.some(vivo) && t < 300) {
      t++; const fila = Array(ancho).fill(null); let hueco = 0;
      const emite = x => { const q = x.p[x.k], c = Math.min(q.n, ancho - hueco); for (let i = 0; i < c; i++) fila[hueco++] = x.i; q.n -= c; if (q.n === 0) { x.k++; x.listo = t + 1 + q.e; x.fin = t; } else x.listo = t + 1; };
      const puede = x => vivo(x) && x.listo <= t;
      if (vacia > 0) { vacia--; ciclos.push({ fila, nota: 'cambio' }); continue; }
      if (modo === 'uno') { const x = H.find(vivo); if (puede(x)) emite(x); }
      else if (modo === 'fino') { for (let q = 0; q < H.length; q++) { const x = H[(act + q) % H.length]; if (puede(x)) { emite(x); act = (x.i + 1) % H.length; break; } } }
      else if (modo === 'grueso') {
        let x = H[act];
        if (!vivo(x) || x.listo - t >= umbral) { const o = H.map((_, q) => H[(act + q + 1) % H.length]).find(y => y !== x && puede(y)); if (o) { act = o.i; if (cambio > 0) { vacia = cambio - 1; ciclos.push({ fila, nota: 'cambio' }); continue; } x = o; } else if (!vivo(x)) { const v = H.find(vivo); act = v.i; x = v; } }
        if (puede(x)) emite(x);
      } else for (let q = 0; q < H.length && hueco < ancho; q++) { const x = H[(act + q) % H.length]; if (puede(x)) emite(x); }
      if (modo === 'smt') act = (act + 1) % H.length;
      ciclos.push({ fila });
    }
    const usados = ciclos.reduce((s, c) => s + c.fila.filter(x => x != null).length, 0);
    return { ciclos, usados, uso: usados / (ciclos.length * ancho), ipc: usados / ciclos.length, fin: H.map(x => x.fin) };
  };
})(globalThis);
