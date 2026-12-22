/* Predictores de salto. El de 2 bits por defecto es el autómata de L3_5, diapositiva 7. */
(function (g) {
  'use strict';
  const m = g.AE.m;
  // estado → [predicción, si se toma, si no se toma]
  m.AUTOMATAS = {
    1: { ini: '1', e: { 1: [true, '1', '0'], 0: [false, '1', '0'] } },
    2: { ini: '11', e: { 11: [true, '11', '10'], 10: [true, '11', '00'], '01': [false, '11', '00'], '00': [false, '01', '00'] } },
    sat: { ini: '11', e: { 11: [true, '11', '10'], 10: [true, '11', '01'], '01': [false, '10', '00'], '00': [false, '01', '00'] } },
  };
  /** Lee «TTTN», «T T T NT» o «1T 2N 3T». Repite la secuencia «rep» veces. */
  m.secuencia = function (s, rep = 1) {
    const out = [];
    for (const p of String(s).toUpperCase().split(/[\s,;]+/).filter(Boolean).flatMap(q => /^\d*NT$/.test(q) ? [q.replace('NT', 'N')] : q.replace(/([TN])(?=[TN\d])/g, '$1 ').split(' '))) {
      const q = p.match(/^(\d*)([TN])$/); if (!q) throw new Error(`No entiendo «${p}». Usa T (tomado) y N (no tomado), con el número de salto delante si hay varios: 1T 2N.`);
      out.push({ pc: q[1] || '1', t: q[2] === 'T' });
    }
    if (!out.length) throw new Error('Escribe al menos un salto.');
    const r = []; for (let i = 0; i < rep; i++) r.push(...out);
    if (r.length > 200) throw new Error('Como máximo 200 saltos.');
    return r;
  };
  /** predictor(eventos, {tipo:1|2|'sat', m: bits de historia global, ini}) */
  m.predictor = function (ev, { tipo = 2, hist = 0, ini, compartida = false } = {}) {
    const A = m.AUTOMATAS[tipo], tabla = {}; let h = 'N'.repeat(hist); const pasos = [];
    for (const v of ev) {
      const clave = (compartida ? '*' : v.pc) + (hist ? '|' + h : ''), antes = tabla[clave] || ini || A.ini, [pred, st, sn] = A.e[antes];
      const desp = v.t ? st : sn; tabla[clave] = desp;
      pasos.push({ pc: v.pc, hist: h, antes, pred, real: v.t, ok: pred === v.t, desp });
      if (hist) h = (h + (v.t ? 'T' : 'N')).slice(-hist);
    }
    const fallos = pasos.filter(p => !p.ok).length;
    return { pasos, fallos, tasa: fallos / pasos.length, tabla };
  };
  /** Torneo: local de 2 bits frente a global (m,2), con selector de 2 bits por salto (empieza a favor del local) */
  m.torneo = function (ev, { hist = 2, ini } = {}) {
    const L = m.predictor(ev, { tipo: 2, ini }), G = m.predictor(ev, { tipo: 2, hist, ini }), sel = {}; let f = 0;
    const pasos = ev.map((v, i) => { const s = sel[v.pc] == null ? 0 : sel[v.pc], l = L.pasos[i], q = G.pasos[i], usa = s >= 2 ? 'global' : 'local', ok = (usa === 'global' ? q : l).ok; if (!ok) f++; if (l.ok !== q.ok) sel[v.pc] = Math.max(0, Math.min(3, s + (q.ok ? 1 : -1))); return { pc: v.pc, real: v.t, l: l.ok, g: q.ok, usa, ok, sel: s }; });
    return { pasos, fallos: f, tasa: f / ev.length, local: L.fallos, global: G.fallos };
  };
  /** Coste en bits de un predictor (m,n) con E entradas */
  m.costePredictor = (mm, n, E) => 2 ** mm * n * E;
  /** El programa de L3_5, d. 11: tres condiciones sobre x1 y x2. Salto tomado = no se cumple la condición. */
  m.saltosEjemplo = pares => pares.flatMap(([a, b]) => { const o = [{ pc: '1', t: a !== 10 }]; if (a === 10) a = 1; o.push({ pc: '2', t: b !== 20 }); if (b === 20) b = 1; o.push({ pc: '3', t: a !== b }); return o; });
})(globalThis);
