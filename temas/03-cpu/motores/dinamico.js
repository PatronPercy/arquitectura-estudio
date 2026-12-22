/* Planificación dinámica con las reglas de la asignatura (L3_6 a L3_8 y el resumen de cronogramas):
   Marcador:  IF IS RO EX M WB   · WB y RO se solapan · WAW espera en IS · WAR espera en WB
   Tomasulo:  IF IS EX M WB      · WB y EX se solapan · sin WAR ni WAW
   Con ROB:   IF IS EX M WB C    · se confirma en orden                                         */
(function (g) {
  'use strict';
  const m = g.AE.m;
  m.DIN = { nop: 1, sum: 2, res: 2, mul: 3, div: 4, mem: 1, salto: 1, nSum: 1, nRes: 1, nMul: 1, nDiv: 1, nMem: 0, rSum: 3, rRes: 3, rMul: 2, rDiv: 2, rMem: 4, rSalto: 2, rob: 16, cdb: 0, commit: 0, salto_: 'calcular', vueltas: 1, esperaSalto: false };
  const TIPO = c => c === 'carga' || c === 'alm' ? 'mem' : c;
  const Tit = { sum: 'Sum', res: 'Res', mul: 'Mul', div: 'Div', mem: 'Mem', salto: 'Salto', nop: 'Nop' };
  const uds = (cfg, t) => t === 'salto' ? 1 : t === 'nop' ? 0 : cfg['n' + Tit[t]];
  const celda = (c, k, e, x) => { c[k] = { e, x: x || e }; };

  // ───────────────────────── Marcador ─────────────────────────
  m.marcador = function (prog, cfg) {
    cfg = { ...m.DIN, ...cfg };
    const { traza, recortada } = m.ejecutar(prog, { valores: cfg.valores, salto: cfg.salto_, vueltas: cfg.vueltas });
    const filas = [], motivos = [];
    let est = { p: null, w: {}, lect: [], uf: {}, ifMin: 1, trasSalto: 0, almac: [] };  // almac: accesos a memoria ya planificados
    const copia = e => ({ ...e, w: { ...e.w }, lect: e.lect.slice(), uf: Object.fromEntries(Object.entries(e.uf).map(([k, v]) => [k, v.slice()])), almac: e.almac.slice() });

    function plan(s, e) {
      const T = { s, why: [] }, p = e.p, t = TIPO(s.clase);
      const pon = (et, a, b, txt) => { if (b >= a) T.why.push({ et, desde: a, hasta: b, txt }); };
      T.IF = Math.max(e.ifMin, p ? p.IS : 1);
      T.IS = Math.max(T.IF + 1, p ? p.RO : 1);
      pon('IF', T.IF + 1, T.IS - 1, 'la emisión es en orden y la instrucción anterior sigue en IS');
      T.ISf = T.IS;
      const waw = s.dest && e.w[s.dest];
      if (waw && waw.WBf > T.ISf) { T.ISf = waw.WBf; pon('IS', T.IS + 1, T.ISf, `riesgo WAW: «${waw.s.texto}» también escribe ${s.dest} y no termina WB hasta el ciclo ${waw.WBf}`); }
      const N = uds(cfg, t), lista = e.uf[t] = e.uf[t] || [];
      if (N > 0) {
        let k = lista.length < N ? lista.length : lista.reduce((b, x, i) => x.hasta < lista[b].hasta ? i : b, 0);
        if (lista[k] && lista[k].hasta > T.ISf) { pon('IS', T.ISf + 1, lista[k].hasta, `riesgo estructural: la unidad ${Tit[t]} está ocupada por «${lista[k].txt}»`); T.ISf = lista[k].hasta; }
        T.uf = Tit[t] + (N > 1 ? k + 1 : ''); T.k = k;
      } else T.uf = Tit[t] + ((lista.total = (lista.total || 0) + 1));
      T.RO = T.ISf + 1; T.ROf = T.RO; let raw = null; T.q = {};
      for (const r of s.fuentes) { const w = e.w[r]; if (w) { T.q[r] = w; if (w.WBf > T.ROf) { T.ROf = w.WBf; raw = { r, w }; } } }
      if (raw) pon('RO', T.RO + 1, T.ROf, `riesgo RAW: ${raw.r} lo escribe «${raw.w.s.texto}» en el ciclo ${raw.w.WBf}`);
      T.EX = T.ROf + 1;
      if (e.trasSalto && cfg.esperaSalto && T.EX <= e.trasSalto) { pon('RO', T.EX, e.trasSalto, 'espera a que se resuelva el salto'); T.EX = e.trasSalto + 1; }
      if (t === 'mem') {
        T.EXf = T.EX; T.M = T.EX + 1;
        for (const a of e.almac) if ((a.s.clase === 'alm' || s.clase === 'alm') && a.s.dir === s.dir && a.Mf >= T.M) { pon('EX', T.M, a.Mf, `espera a que «${a.s.texto}» acceda antes a la misma dirección`); T.M = a.Mf + 1; }
        T.Mf = T.M + cfg.mem - 1; T.WB = T.Mf + 1; e.almac.push(T);
      } else { T.EXf = T.EX + cfg[t] - 1; T.WB = T.EXf + 1; }
      T.WBf = T.WB; let war = null;
      if (s.dest) for (const l of e.lect) if (l.s.fuentes.includes(s.dest) && l.ROf + 1 > T.WBf) { T.WBf = l.ROf + 1; war = l; }
      if (war) pon('WB', T.WB + 1, T.WBf, `riesgo WAR: «${war.s.texto}» todavía tiene que leer el valor antiguo de ${s.dest} (lo lee en el ciclo ${war.ROf})`);
      if (N > 0) lista[T.k] = { hasta: T.WBf, txt: s.texto };
      if (s.dest) e.w[s.dest] = T;
      e.lect.push(T); e.p = T;
      return T;
    }
    function pinta(T, tope = Infinity) {
      const c = {}, put = (k, e, x) => { if (k <= tope) celda(c, k, e, x); }, tramo = (a, b, e) => { put(a, e); for (let k = a + 1; k <= b; k++) put(k, e, '-'); };
      tramo(T.IF, T.IS - 1, 'IF'); tramo(T.IS, T.ISf, 'IS'); tramo(T.RO, T.EX - 1, 'RO');
      for (let k = T.EX; k <= T.EXf; k++) put(k, 'EX');
      if (T.M) { for (let k = T.EXf + 1; k < T.M; k++) put(k, 'EX', '-'); for (let k = T.M; k <= T.Mf; k++) put(k, 'M'); }
      tramo(T.WB, T.WBf, 'WB');
      if (tope !== Infinity) celda(c, tope + 1, 'X', 'Cancel');
      return c;
    }
    const mete = (T, mala, tope = Infinity) => { T.fila = filas.length; T.mala = mala; T.tope = tope; filas.push({ texto: T.s.texto, celdas: pinta(T, tope), mala, T }); for (const w of T.why) if (w.desde <= tope) motivos.push({ fila: T.fila, ...w, hasta: Math.min(w.hasta, tope) }); };
    traza.forEach(s => {
      const T = plan(s, est); mete(T, false);
      if (s.clase !== 'salto') return;
      const R = T.R = T.EXf; est.trasSalto = Math.max(est.trasSalto, R);
      if (!s.tomado) return;
      const e = copia(est), malas = [];
      for (let pc = s.pc + 1; pc < prog.instr.length; pc++) { const W = plan(prog.instr[pc], e); if (W.IF > R) break; malas.push(W); }
      malas.forEach(W => mete(W, true, R));
      if (malas.length) motivos.push({ fila: malas[0].fila, et: 'X', desde: R + 1, hasta: R + 1, txt: `el salto se resuelve en EX (ciclo ${R}) y es tomado: se anulan ${malas.length}` });
      const ya = malas.filter(W => W.WBf <= R && W.s.dest); ya.forEach(W => motivos.push({ fila: W.fila, et: 'X', desde: R + 1, hasta: R + 1, txt: `«${W.s.texto}» ya había escrito ${W.s.dest}: sin búfer de reordenación no se puede deshacer` }));
      est.ifMin = R + 1; est.p = { IS: R + 1, RO: R + 1 };
    });
    const n = Math.max(...filas.filter(f => !f.mala).map(f => f.T.WBf));
    return { filas, n, motivos, recortada, N: traza.length, traza };
  };

  /** Estado de las tablas del Marcador en el ciclo t */
  m.estadoMarcador = function (r, t) {
    const ufs = [], regs = {};
    for (const { T } of r.filas) {
      if (T.mala && t > T.tope) continue;
      if (t >= T.ISf && t <= T.WBf) {
        const f = m.operandos(T.s).filter(x => x[0] !== '#'), q = f.map(x => T.q[x] && T.q[x].WBf >= t && T.q[x].WBf > T.ISf - 1 ? T.q[x] : null);
        ufs.push({ uf: T.uf, op: T.s.op, Fi: T.s.dest || '', Fj: f[0] || '', Fk: f[1] || '', Qj: q[0] ? q[0].uf : '', Qk: q[1] ? q[1].uf : '', Rj: f[0] ? (t > T.ROf ? 'leído' : q[0] ? 'no' : 'sí') : '', Rk: f[1] ? (t > T.ROf ? 'leído' : q[1] ? 'no' : 'sí') : '', fase: t < T.RO ? 'IS' : t < T.EX ? 'RO' : t <= T.EXf ? 'EX' : t < T.WB ? 'M' : 'WB' });
        if (T.s.dest) regs[T.s.dest] = T.uf;
      }
    }
    return { ufs, regs };
  };

  // ───────────────────────── Tomasulo, con o sin especulación ─────────────────────────
  m.tomasulo = function (prog, cfg) {
    cfg = { ...m.DIN, ...cfg };
    const spec = !!cfg.especula;
    const { traza, recortada } = m.ejecutar(prog, { valores: cfg.valores, salto: cfg.salto_, vueltas: cfg.vueltas });
    const L = [], motivos = [], difusion = {};
    let k = 0, mala = null, ifMin = 1, t = 0; const w = {};       // w: último productor emitido de cada registro
    const viva = x => !x.can, dentro = (x, c) => x.IS != null && viva(x);
    const espera = (x, et, txt) => { const u = x.why; const z = u[u.length - 1]; if (z && z.et === et && z.txt === txt && z.hasta === t - 1) z.hasta = t; else u.push({ et, desde: t, hasta: t, txt }); };
    const anula = (b, desde) => { for (const x of L) if (x.n > b.n && viva(x)) { x.can = desde; } for (const r in w) if (w[r].can) { const v = L.filter(x => viva(x) && x.IS && x.s.dest === r); if (v.length) w[r] = v[v.length - 1]; else delete w[r]; } mala = null; ifMin = desde; };
    const nEst = {};
    while (t < 400) {
      t++;
      // 1 · WB: difusión por el bus común
      const fin = L.filter(x => viva(x) && x.WB == null && (x.M ? x.Mf < t : x.esMem ? false : x.EXf != null && x.EXf < t));
      let bus = 0;
      for (const x of fin) {
        if (x.s.dest && cfg.cdb > 0 && bus >= cfg.cdb) { espera(x, x.esMem ? 'M' : 'EX', `el bus común está ocupado (${cfg.cdb} por ciclo)`); continue; }
        x.WB = t; if (x.s.dest) { bus++; (difusion[t] = difusion[t] || []).push(x); }
      }
      // 2 · Confirmación en orden
      if (spec) {
        const cola = L.filter(x => dentro(x) && x.C == null), usadas = new Set(); let cuantas = 0;
        for (const x of cola) {
          const tp = TIPO(x.s.clase);
          if (x.WB == null || x.WB >= t) break;
          if (cfg.commit > 0 ? cuantas >= cfg.commit : usadas.has(tp)) { espera(x, 'WB', cfg.commit > 0 ? `solo se confirman ${cfg.commit} por ciclo` : 'otra instrucción de la misma unidad se confirma en este ciclo'); break; }
          x.C = t; cuantas++; usadas.add(tp);
          if (x.s.clase === 'salto') { if (x.s.tomado && !x.mala) { anula(x, t + 1); motivos.push({ fila: x, et: 'X', desde: t + 1, hasta: t + 1, txt: `el salto se confirma en el ciclo ${t} y la predicción era errónea: se vacía el ROB y se capta el camino correcto` }); } break; }
        }
        for (const x of cola) if (viva(x) && x.C == null && x.WB != null && x.WB < t) { const a = cola[0]; if (a !== x && !x.why.some(z => z.hasta === t)) espera(x, 'WB', 'resultado en el ROB: espera a que confirmen las anteriores'); }
      }
      // 3 · Inicio de EX y de M
      for (const x of L) {
        if (!viva(x) || x.IS == null || x.IS >= t) continue;
        if (x.EX == null) {
          const falta = Object.entries(x.prod).filter(([, p]) => p && !(p.WB != null && p.WB <= t));
          if (falta.length) { espera(x, 'IS', `espera en la estación de reserva: ${falta.map(([r, p]) => `${r} de «${p.s.texto}»`).join(' y ')} (riesgo RAW)`); continue; }
          if (!spec && cfg.esperaSalto) { const b = L.find(y => y.n < x.n && viva(y) && y.s.clase === 'salto' && !(y.EXf < t)); if (b) { espera(x, 'IS', 'espera a que se resuelva el salto'); continue; } }
          const tp = TIPO(x.s.clase), N = x.esMem ? 0 : uds(cfg, tp);
          if (N > 0 && L.filter(y => y.EX != null && y.EX <= t && y.EXf >= t && TIPO(y.s.clase) === tp && (viva(y) || y.can > t)).length >= N) { espera(x, 'IS', `riesgo estructural: la unidad ${Tit[tp]} está ocupada`); continue; }
          x.EX = t; x.EXf = t + (x.esMem ? 1 : cfg[tp]) - 1;
        } else if (x.esMem && x.M == null && x.EXf < t) {
          let por = null;
          for (const y of L) {
            if (y.n >= x.n || !viva(y) || !y.esMem) continue;
            const alm = y.s.clase === 'alm', igual = y.s.dir === x.s.dir;
            if (x.s.clase === 'carga') {
              if (alm && !(y.EXf < t)) por = `el almacenamiento anterior «${y.s.texto}» aún no tiene dirección`;
              else if (alm && igual && !(spec ? y.C < t : y.Mf < t)) por = `«${y.s.texto}» escribe la misma dirección y no ha terminado`;
            } else if (alm && !(y.M < t)) por = 'los almacenamientos acceden a memoria en orden';
            else if (!alm && igual && !(y.Mf < t)) por = `«${y.s.texto}» todavía tiene que leer esa dirección`;
          }
          if (!por && cfg.nMem > 0 && L.filter(y => y.M != null && y.M <= t && y.Mf >= t && viva(y)).length >= cfg.nMem) por = 'la memoria está ocupada';
          if (por) { espera(x, 'EX', por); continue; }
          x.M = t; x.Mf = t + cfg.mem - 1;
        }
      }
      // 4 · Emisión en orden (una por ciclo)
      const x = L.find(y => viva(y) && y.IS == null && y.IF < t);
      if (x) {
        const tp = TIPO(x.s.clase), R = cfg['r' + Tit[tp]];
        const ocup = L.filter(y => dentro(y) && TIPO(y.s.clase) === tp && (y.WB == null || y.WB >= t));
        const rob = spec ? L.filter(y => dentro(y) && (y.C == null || y.C >= t)).length : 0;
        if (ocup.length >= R) espera(x, 'IF', `riesgo estructural: no queda estación de reserva libre de tipo ${Tit[tp]}`);
        else if (spec && rob >= cfg.rob) espera(x, 'IF', 'riesgo estructural: el ROB está lleno');
        else {
          x.IS = t; let e = 1; while (ocup.some(y => y.est === e)) e++; x.est = e; x.uf = Tit[tp] + e;
          if (spec) x.rob = (nEst.rob = (nEst.rob || 0) % cfg.rob + 1);
          for (const r of x.s.fuentes) { const p = w[r]; x.prod[r] = p && viva(p) ? p : null; }
          if (x.s.dest) w[x.s.dest] = x;
        }
      }
      // 5 · Captación
      if (t >= ifMin && !L.some(y => viva(y) && (y.IS == null || y.IS > t))) {
        let s = null, esMala = false;
        if (mala != null) { if (mala < prog.instr.length) { s = prog.instr[mala++]; esMala = true; } }
        else if (k < traza.length) { s = traza[k++]; if (s.clase === 'salto' && s.tomado) mala = s.pc + 1; }
        if (s) L.push({ s, n: L.length, IF: t, prod: {}, why: [], mala: esMala, esMem: s.clase === 'carga' || s.clase === 'alm' });
      }
      // 6 · Sin especulación, el salto se resuelve al acabar EX
      if (!spec) for (const y of L) if (viva(y) && !y.mala && y.s.clase === 'salto' && y.EXf === t && y.s.tomado) {
        const ya = L.filter(z => z.n > y.n && viva(z) && z.WB != null && z.s.dest);
        anula(y, t + 1); motivos.push({ fila: y, et: 'X', desde: t + 1, hasta: t + 1, txt: `el salto se resuelve en EX (ciclo ${t}) y es tomado: se anula lo captado después` });
        ya.forEach(z => motivos.push({ fila: z, et: 'X', desde: t + 1, hasta: t + 1, txt: `«${z.s.texto}» ya había escrito ${z.s.dest}: sin ROB no se puede deshacer` }));
      }
      if (k >= traza.length && mala == null && L.length && L.every(y => !viva(y) || (spec ? y.C != null : y.WB != null))) break;
    }
    const filas = L.map((x, i) => {
      x.fila = i; const c = {}, tope = x.can ? x.can - 1 : Infinity, put = (q, e, z) => { if (q <= tope && q != null) celda(c, q, e, z); };
      const F = x.can || Infinity, hasta = (a, b, e) => { for (let q = a; q < Math.min(b == null ? F : b, F); q++) if (q < 1e6) put(q, e, '-'); };
      put(x.IF, 'IF'); hasta(x.IF + 1, x.IS, 'IF');
      if (x.IS != null) { put(x.IS, 'IS'); hasta(x.IS + 1, x.EX, 'IS'); }
      if (x.EX != null) { for (let q = x.EX; q <= x.EXf; q++) put(q, 'EX'); hasta(x.EXf + 1, x.esMem ? x.M : x.WB, 'EX'); }
      if (x.M != null) { for (let q = x.M; q <= x.Mf; q++) put(q, 'M'); hasta(x.Mf + 1, x.WB, 'M'); }
      if (x.WB != null) { put(x.WB, 'WB'); if (spec) hasta(x.WB + 1, x.C, 'WB'); }
      if (x.C != null) put(x.C, 'C');
      if (x.can) celda(c, x.can, 'X', 'Cancel');
      for (const z of x.why) if (z.desde < F) motivos.push({ fila: i, ...z, hasta: Math.min(z.hasta, F - 1) });
      return { texto: x.s.texto, celdas: c, mala: x.can != null, T: x };
    });
    motivos.forEach(z => { if (typeof z.fila !== 'number') z.fila = z.fila.fila; });
    const n = Math.max(...filas.map(f => Math.max(...Object.keys(f.celdas).map(Number))));
    return { filas, n, motivos, difusion, recortada, N: traza.length, traza, agotado: t >= 400 };
  };

  /** Estaciones, registros y ROB al final del ciclo t */
  m.estadoTomasulo = function (r, t, spec) {
    const est = [], rob = [], regs = {};
    const et = p => spec ? '#' + p.rob : p.uf;
    for (const { T: x } of r.filas) {
      if (x.IS == null || x.IS > t || (x.can && t >= x.can)) continue;
      if (x.WB == null || x.WB >= t) {
        const f = m.operandos(x.s), v = f.map(q => { const p = x.prod[q]; return !p ? { v: q.replace('#', '') } : p.WB != null && p.WB <= t ? { v: `${q} ← ${et(p)}` } : { q: et(p) }; });
        est.push({ uf: x.uf, op: x.s.op, Vj: v[0] ? v[0].v || '' : '', Vk: v[1] ? v[1].v || '' : '', Qj: v[0] ? v[0].q || '' : '', Qk: v[1] ? v[1].q || '' : '', A: x.esMem ? (x.EXf != null && x.EXf <= t ? x.s.dir : 'sin calcular') : '', fase: x.EX == null || x.EX > t ? 'espera' : x.WB === t ? 'WB' : x.M != null && x.M <= t ? 'M' : 'EX', x });
      }
      if (spec && (x.C == null || x.C >= t)) rob.push({ n: x.rob, op: x.s.texto, tipo: x.s.clase === 'salto' ? 'salto' : x.s.clase === 'alm' ? 'almacenamiento' : 'registro', dest: x.s.dest || (x.s.clase === 'alm' ? `M[${x.s.dir ?? '?'}]` : '—'), listo: x.WB != null && x.WB <= t, valor: x.WB != null && x.WB <= t && x.s.valor != null ? x.s.valor : '', c: x.C === t, x });
      if (x.s.dest && (spec ? x.C == null || x.C > t : x.WB == null || x.WB > t)) regs[x.s.dest] = et(x);
    }
    return { est, rob, regs, bus: (r.difusion[t] || []).filter(x => !x.can || x.can > t).map(x => ({ de: et(x), dest: x.s.dest, valor: x.s.valor })) };
  };
})(globalThis);
