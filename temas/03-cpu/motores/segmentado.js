/* Segmentado en orden de 5 etapas, con las reglas de la asignatura:
   - una instrucción por etapa y ciclo; WB escribe en la primera mitad e ID lee en la segunda;
   - el salto se resuelve al final de ID (o de EX, como en Ripes);
   - con adelantamiento, la ALU entrega el dato al pasar a M y la carga al terminar M. */
(function (g) {
  'use strict';
  const m = g.AE.m;
  const celda = (c, ciclo, e, x) => { c[ciclo] = { e, x: x || e }; };

  m.SEG = { adelanto: true, exAlu: 1, exMul: 1, exDiv: 1, exSalto: 1, memL: 1, memE: 1, unica: false, resuelve: 'ID', politica: 'no', salto: 'calcular', vueltas: 1 };

  /** segmentado(prog, cfg) → {filas, n, motivos, envios, N, cpi, paradas} */
  m.segmentado = function (prog, cfg) {
    cfg = { ...m.SEG, ...cfg };
    const { traza, recortada } = m.ejecutar(prog, { valores: cfg.valores, salto: cfg.salto, vueltas: cfg.vueltas, ranuras: cfg.politica === 'retardada' ? 1 : 0 });
    const filas = [], motivos = [], envios = [];
    let est = { prev: null, w: {}, mem: new Set(), ifMin: 1 };
    const copia = e => ({ prev: e.prev, w: { ...e.w }, mem: new Set(e.mem), ifMin: e.ifMin });

    function plan(s, e, mala) {
      const p = e.prev, T = { s, mala }, why = [];
      const pon = (et, desde, hasta, txt) => { if (hasta >= desde) why.push({ et, desde, hasta, txt }); };
      T.IF0 = Math.max(e.ifMin, p ? p.ID : 1); T.IF = T.IF0;
      if (cfg.unica) while (e.mem.has(T.IF)) T.IF++;
      if (T.IF > T.IF0) pon('IF', T.IF0, T.IF - 1, 'la memoria única está atendiendo a una carga o almacenamiento (riesgo estructural)');
      T.ID = Math.max(T.IF + 1, p ? p.EX : 1);
      if (T.ID > T.IF + 1) pon('IF', T.IF + 1, T.ID - 1, 'la etapa ID sigue ocupada por la instrucción anterior');
      T.IDf = T.ID;
      const salto = s.clase === 'salto', enID = salto && cfg.resuelve === 'ID';
      let culpa = null;
      for (const r of s.fuentes) {
        const w = e.w[r]; if (!w) continue;
        const listo = !cfg.adelanto ? w.WB : enID ? Math.min(w.WB, w.carga ? w.Mf + 1 : w.M) : 0;
        if (listo > T.IDf) { T.IDf = listo; culpa = { r, w }; }
      }
      if (culpa) pon('ID', T.ID + 1, T.IDf, cfg.adelanto ? `el salto se decide en ID y necesita ${culpa.r}, que «${culpa.w.s.texto}» tiene listo para el ciclo ${T.IDf} (riesgo RAW)` : `necesita ${culpa.r} y «${culpa.w.s.texto}» no lo escribe hasta el ciclo ${culpa.w.WB} (riesgo RAW)`);
      T.EX = T.IDf + 1; let c2 = null;
      if (cfg.adelanto && !enID) for (const r of s.fuentes) { const w = e.w[r]; if (!w) continue; const l = (w.carga ? w.Mf : w.EXf) + 1; if (l > T.EX) { T.EX = l; c2 = { r, w }; } }
      if (c2) pon('ID', T.IDf + 1, T.EX - 1, `necesita ${c2.r} al empezar EX y «${c2.w.s.texto}» lo tiene al acabar ${c2.w.carga ? 'M' : 'EX'} en el ciclo ${T.EX - 1} (riesgo RAW)`);
      if (p && p.M > T.EX) { pon('ID', T.EX, p.M - 1, 'la etapa EX sigue ocupada por la instrucción anterior'); T.EX = p.M; }
      const lat = s.clase === 'mul' ? cfg.exMul : s.clase === 'div' ? cfg.exDiv : salto ? cfg.exSalto : cfg.exAlu;
      T.EXf = T.EX + lat - 1;
      T.M = T.EXf + 1;
      if (p && p.WB > T.M) { pon('EX', T.M, p.WB - 1, 'la etapa M sigue ocupada por la instrucción anterior (riesgo estructural)'); T.M = p.WB; }
      const acc = s.clase === 'carga' ? cfg.memL : s.clase === 'alm' ? cfg.memE : 1;
      T.Mf = T.M + acc - 1; T.WB = T.Mf + 1; T.carga = s.clase === 'carga'; T.why = why;
      if (cfg.adelanto) for (const r of s.fuentes) { const w = e.w[r]; if (w && T.IDf < w.WB) T.env = (T.env || []).concat({ r, w, ciclo: enID ? T.IDf : T.EX, de: w.carga ? 'M' : 'EX', a: enID ? 'ID' : 'EX' }); }
      if (s.clase === 'carga' || s.clase === 'alm') for (let c = T.M; c <= T.Mf; c++) e.mem.add(c);
      if (s.dest) e.w[s.dest] = T;
      e.prev = T;
      return T;
    }
    /** pinta las celdas hasta el ciclo «tope» (para las instrucciones que se cancelan) */
    function pinta(T, tope = Infinity) {
      const c = {}, put = (cic, e, x) => { if (cic <= tope) celda(c, cic, e, x); };
      for (let k = T.IF0; k < T.IF; k++) put(k, 'IF', '-');
      put(T.IF, 'IF'); for (let k = T.IF + 1; k < T.ID; k++) put(k, 'IF', '-');
      put(T.ID, 'ID'); for (let k = T.ID + 1; k < T.EX; k++) put(k, 'ID', '-');
      for (let k = T.EX; k <= T.EXf; k++) put(k, 'EX'); for (let k = T.EXf + 1; k < T.M; k++) put(k, 'EX', '-');
      for (let k = T.M; k <= T.Mf; k++) put(k, 'M');
      put(T.WB, 'WB');
      if (tope !== Infinity) celda(c, tope + 1, 'X', 'Cancel');
      return c;
    }
    const anota = (T, f, tope = Infinity) => { for (const w of T.why) if (w.desde <= tope) motivos.push({ fila: f, ...w, hasta: Math.min(w.hasta, tope) }); for (const v of T.env || []) if (v.ciclo <= tope) envios.push({ ciclo: v.ciclo, reg: v.r, de: v.w.fila, a: f, eDe: v.de, eA: v.a }); };

    let ranura = null;
    traza.forEach((s, k) => {
      const T = plan(s, est, false); T.fila = filas.length;
      const f = { texto: s.texto, celdas: pinta(T), T }; filas.push(f); anota(T, T.fila);
      if (ranura != null && s.clase !== 'salto') { est.ifMin = Math.max(est.ifMin, ranura + 1); ranura = null; }
      if (s.clase !== 'salto') return;
      const R = T.R = cfg.resuelve === 'ID' ? T.IDf : T.EXf, sigue = k + 1 < traza.length;
      if (cfg.politica === 'retardada') { ranura = R; return; }
      const malas = [];
      if (cfg.politica === 'no' && s.tomado) { const e = copia(est); for (let pc = s.pc + 1; pc < prog.instr.length; pc++) { const W = plan(prog.instr[pc], e, true); if (W.IF > R) break; malas.push(W); } }
      if (cfg.politica !== 'no') {
        // hasta conocer el salto se capta la siguiente en secuencia, pero esa captación no sirve
        const pc = s.pc + 1, ini = Math.max(est.ifMin, T.ID);
        if (pc < prog.instr.length && (s.tomado || sigue)) {
          const c = {}; for (let q = ini; q <= R; q++) celda(c, q, 'IF', q === ini || cfg.politica === 'congelar' ? 'IF' : '-');
          if (s.tomado) { celda(c, R + 1, 'X', 'Cancel'); filas.push({ texto: prog.instr[pc].texto, celdas: c, mala: true }); }
          motivos.push({ fila: s.tomado ? filas.length - 1 : filas.length, et: 'IF', desde: ini, hasta: R, txt: cfg.politica === 'congelar' ? 'el salto no está resuelto: la captación se repite' : 'se predice tomado, pero el destino no se conoce hasta resolver el salto' });
        }
        est.ifMin = R + 1;
      } else if (s.tomado) est.ifMin = R + 1;
      for (const W of malas) { W.fila = filas.length; filas.push({ texto: W.s.texto, celdas: pinta(W, R), mala: true, T: W }); anota(W, W.fila, R); }
      if (malas.length) motivos.push({ fila: malas[0].fila, et: 'X', desde: R + 1, hasta: R + 1, txt: `el salto se resuelve en el ciclo ${R} y es tomado: ${malas.length === 1 ? 'se anula la instrucción captada' : `se anulan ${malas.length} instrucciones captadas`}` });
    });
    // si el salto no se toma, la captación repetida se pinta en la fila de la instrucción siguiente
    filas.forEach((f, i) => { if (f.T && f.T.s.clase === 'salto' && !f.T.s.tomado && !f.mala && (cfg.politica === 'congelar' || cfg.politica === 'si') && filas[i + 1] && filas[i + 1].T) { const R = f.T.R, nx = filas[i + 1]; for (let q = f.T.ID; q <= R; q++) celda(nx.celdas, q, 'IF', q === f.T.ID || cfg.politica === 'congelar' ? 'IF' : '-'); } });
    const N = traza.length, n = Math.max(...filas.filter(f => !f.mala).map(f => f.T.WB));
    return { filas, n, motivos, envios, N, cpi: n / N, ideal: N + 4, paradas: n - (N + 4), recortada, traza };
  };

  /** Segmentado profundo sin riesgos de datos: solo estudia los saltos.
   *  etapas: ['IF','ID1',…]; iD, iC: índice de la etapa que calcula el destino y la que evalúa la condición */
  m.profundo = function (prog, cfg) {
    const { etapas, iD, iC, politica } = cfg, L = etapas.length;
    const { traza, recortada } = m.ejecutar(prog, { salto: cfg.salto, valores: cfg.valores, vueltas: cfg.vueltas || 1, ranuras: politica === 'retardada' ? iC : 0 });
    const filas = []; let IF = 1, libre = null;
    const fila = (s, t, tope = Infinity, mala) => { const c = {}; for (let k = 0; k < L && t + k <= tope; k++) celda(c, t + k, etapas[k]); if (tope !== Infinity) celda(c, tope + 1, 'X', 'Cancel'); filas.push({ texto: s.texto, celdas: c, mala, IF: t }); };
    let perdidos = 0, resta = 0;
    traza.forEach((s, k) => {
      if (libre != null && resta === 0) { IF = Math.max(IF, libre); libre = null; }
      fila(s, IF); const t = IF; IF++;
      if (resta > 0) resta--;
      if (s.clase !== 'salto') return;
      const R = t + iC, D = t + iD, ideal = t + 1; let sig = ideal;
      const sec = pc => prog.instr[pc];
      if (politica === 'retardada') { resta = iC; libre = R + 1; return; }
      if (politica === 'no') { if (s.tomado) { sig = R + 1; for (let q = 1; t + q <= R && sec(s.pc + q); q++) fila(sec(s.pc + q), t + q, R, true); } }
      else if (politica === 'si') {
        if (s.tomado) sig = D + 1;
        else { sig = R + 1; for (let q = 0; D + 1 + q <= R && !s.fuera && sec(s.pcDestino + q); q++) fila(sec(s.pcDestino + q), D + 1 + q, R, true); }
      } else {
        sig = R + 1; const x = sec(s.pc + 1);
        if (x && s.tomado) { const c = {}; for (let q = t + 1; q <= R; q++) celda(c, q, 'IF'); celda(c, R + 1, 'X', 'Cancel'); filas.push({ texto: x.texto, celdas: c, mala: true }); }
      }
      perdidos += sig - ideal; IF = sig;
    });
    if (politica === 'congelar') { const buenas = filas.filter(f => !f.mala); traza.forEach((s, k) => { if (s.clase === 'salto' && !s.tomado && buenas[k + 1]) { const t = buenas[k].IF; for (let q = t + 1; q <= t + iC; q++) celda(buenas[k + 1].celdas, q, 'IF'); } }); }
    const n = Math.max(...filas.filter(f => !f.mala).map(f => f.IF + L - 1));
    return { filas, n, N: traza.length, perdidos, recortada };
  };

  /** Penalización por tipo de salto según la política: ciclos perdidos frente a captar cada ciclo */
  m.penalizaciones = (iD, iC, iDinc = iD) => ({ vaciar: { inc: iDinc, nt: iC, t: iC }, si: { inc: iDinc, nt: iC, t: iD }, no: { inc: iDinc, nt: 0, t: iC } });
  /** CPI añadido: Σ frecuencia · penalización */
  m.cpiSaltos = (frec, pen) => frec.inc * pen.inc + frec.nt * pen.nt + frec.t * pen.t;
})(globalThis);
