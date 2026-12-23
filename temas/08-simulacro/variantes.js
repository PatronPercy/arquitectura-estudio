/* El quinto modelo: la estructura de un examen real, cuestiones del mismo tipo y puntos tomadas de los cuatro,
   y las de cálculo con números sacados al azar. La misma versión da siempre el mismo examen. */
(function (g) {
  'use strict';
  const { AE } = g, m = AE.m, B = AE.banco08;

  /* Ternas (carga, coma flotante, almacenamiento) para las que la planificación con factor 2 y 4
     está demostrada óptima (búsqueda exacta; se vuelve a comprobar en las pruebas). */
  B.LATENCIAS = [[2,7,5],[2,7,6],[2,8,4],[2,8,5],[2,8,6],[3,6,5],[3,6,6],[3,7,5],[3,7,6],[3,8,4],[3,8,5],[3,8,6],[4,7,4],[4,7,5],[4,7,6],[4,8,3],[4,8,4],[4,8,5],[4,8,6]];

  const azar = semilla => {
    const r = AE.azar(semilla);
    const R = () => r();
    R.de = xs => xs[Math.floor(r() * xs.length)];
    R.ent = (a, b) => a + Math.floor(r() * (b - a + 1));
    R.baraja = xs => { const v = [...xs]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
    return R;
  };
  B.azar = azar;
  /** Repite hasta que «vale» acepte los parámetros */
  const busca = (saca, vale) => { for (let i = 0; i < 4000; i++) { const p = saca(); if (vale(p)) return p; } throw new Error('No sale una variante razonable.'); };
  const limpio = (x, d = 2) => Math.abs(x * 10 ** d - Math.round(x * 10 ** d)) < 1e-6;

  /* ── parámetros de cada cuestión de cálculo ── */
  const PARAMS = {
    'ene25-c3': R => busca(() => ({ k: R.de([10, 12, 15, 16, 18, 20, 24, 25, 30]), a: R.de([10, 20, 30, 40]), b: R.de([10, 20, 30, 40, 50]) }),
      p => p.a + p.b <= 80 && limpio(p.k / (1 + p.a / 50 + p.b / 100)) && !(p.k === 20 && p.a === 40 && p.b === 20)),
    'ene25-p1': R => busca(() => ({ fit: R.de([100000, 125000, 200000, 250000, 400000, 500000]), mttr: R.de([12, 24, 36, 48]), ventas: 1e6 * R.de([2, 3, 4, 5, 8, 10, 12, 20]) }),
      p => !(p.mttr === 24 && p.ventas === 5e6) && p.mttr * p.fit / 1e9 > .0055),
    'jun25-p1': R => busca(() => { const n0 = R.de([2, 4, 8]); return { n0, n1: n0 * R.de([2, 4, 8]), pp: R.de([80, 90, 95]), num: 1, den: R.de([2, 3, 4, 5]), vel: R.de([.5, .25, 2]) }; },
      p => (p.n1 / p.n0) * p.vel !== 1 && p.n1 <= 64 && !(p.n0 === 4 && p.n1 === 16 && p.pp === 95 && p.den === 3 && p.vel === .5)),
    'ene26-c7': R => busca(() => ({ ic: 1e9 * R.de([10, 20, 25, 40, 50]), ghz: R.de([2, 4, 5]), cpi: R.de([3, 4, 5, 6, 8]), p1: R.de([10, 15, 20, 25]), c1: R.de([4, 5, 6, 8]), p2: R.de([5, 10]), c2: R.de([16, 20, 24, 30]), nuevo: R.de([4, 5, 8, 10]) }),
      p => {
        p.t = p.cpi * p.ic / (p.ghz * 1e9);
        const x = (p.cpi * 100 - p.p1 * p.c1 - p.p2 * p.c2) / (100 - p.p1 - p.p2);
        return limpio(p.t, 1) && x >= 1 && x <= 8 && Math.abs(x - p.cpi) > .2 && p.c2 / p.nuevo >= 2 && p.cpi / (p.cpi - p.p2 * (p.c2 - p.nuevo) / 100) >= 1.08 && !(p.ic === 25e9 && p.t === 30);
      }),
    'jun26-c4': R => busca(() => ({ ls: R.de([10, 15, 20, 25, 30]), fp: R.de([5, 10, 15, 20]), ent: R.de([20, 30, 40, 50]), cpi: R.de([1.2, 1.5, 2, 2.5]), ghz: R.de([1, 2, 2.5, 4]), ic: 1e6 * R.de([1, 2, 4, 5, 8, 10]), k: R.de([2, 3, 4, 5]) }),
      p => {
        const t = p.ic * p.cpi / (p.ghz * 1e9) * 1000, a = t * p.ent / 100 * (1 - 1 / p.k);
        return p.ls + p.fp + p.ent <= 95 && limpio(t, 3) && limpio(a, 3) && a >= .05;
      }),
    'ene26-c1': R => busca(() => { const [l2, vias2] = R.de([[524288, 8], [1048576, 16], [1310720, 20], [2097152, 16], [2097152, 8]]); return { socks: R.de([1, 2]), cores: R.de([8, 16, 24, 28, 32, 64]), l1: R.de([32768, 49152]), l2, vias2, conj: 64, bits: R.de([39, 40, 44, 46, 48]) }; },
      p => !(p.cores === 28 && p.socks === 2)),
    'jun26-c8': R => busca(() => { const [t1, v1] = R.de([[16, 4], [32, 4], [32, 8], [48, 12], [64, 4], [64, 8]]), [t2, v2] = R.de([[256, 4], [256, 8], [512, 8], [1024, 8], [1024, 16], [2048, 16], [1280, 20]]); return { t1, v1, t2, v2, linea: R.de([32, 64, 128]), bits: R.de([32, 36, 40, 44, 48]) }; },
      p => !(p.t1 === 32 && p.v1 === 8 && p.t2 === 1024 && p.v2 === 16 && p.bits === 40)),
    'ene26-c8': R => busca(() => { const campos = R.de([2, 4, 8]); return { N: R.de([512, 1024, 2048, 4096, 8192]), campos, kb: R.de([8, 16, 32, 64]), primeros: campos === 2 ? 1 : R.ent(1, 2), leidos: campos === 2 ? 1 : R.ent(1, 3), l2: R.de([64, 128]), kb2: R.de([256, 1024]) }; },
      p => !(p.N === 2048 && p.campos === 4 && p.kb === 32 && p.primeros === 1 && p.leidos === 3 && p.l2 === 64 && p.kb2 === 1024) && p.primeros + p.leidos <= p.campos && (p.N * p.campos * 8 > p.kb * 1024 || R() < .3) && B.casoAoS(p).r.mg < 1),
    'jun26-c9': R => busca(() => { const l1 = R.de([32, 64]); return { N: R.de([512, 1024, 2048]), fuentes: R.de([2, 3, 4]), elem: R.de([4, 8]), l1, l2: l1 * R.de([1, 2]) }; },
      p => !(p.fuentes === 3 && p.elem === 8 && p.l1 === 64 && p.l2 === 64)),
    'ene26-c10': R => busca(() => ({ rs: R.baraja(Array.from({ length: 14 }, (_, i) => 'x' + (i + 5))).slice(0, 8), alu: R.de(['add', 'sub', 'and', 'or', 'xor']), usaCarga: R() < .75, br: R.de(['beq', 'bne']), sig: R.de(['or', 'and', 'add', 'sub', 'xor']), memL: R.de([1, 2, 3]) }),
      p => {
        if (p.memL === 2 && p.usaCarga && p.br === 'beq' && p.alu === 'sub') return false;
        const prog = m.programa(B.prog26(p));
        return [true, false].every(t => { const r = m.segmentado(prog, { memL: p.memL, memE: p.memL, salto: t ? 'si' : 'no' }); return r.n <= 16 && r.paradas >= 1; });
      }),
    'jun25-p3': R => busca(() => ({ a: R.de(['add', 'sub', 'and', 'or', 'xor']), b: R.de(['mul', 'add', 'sub']), memL: R.de([1, 2, 3]), exSalto: R.de([1, 2]) }),
      p => {
        if (p.a === 'add' && p.b === 'mul' && p.memL === 2 && p.exSalto === 2) return false;
        const prog = m.programa(B.prog25(p));
        return [true, false].every(ad => m.segmentado(prog, { memL: p.memL, memE: p.memL, exSalto: p.exSalto, politica: 'si', vueltas: 2, adelanto: ad }).filas[9].T.WB <= 40);
      }),
    'ene25-p2': R => { const [c, o, a] = R.de(B.LATENCIAS); return { c, o, a, op1: R.de(['fadd.d', 'fsub.d']), op2: R.de(['fmul.d', 'fadd.d']), N: R.de([128, 144, 176, 192, 208, 224, 256]) }; },
    'jun26-c11': R => {
      // con el índice sin la latencia aritmética (0 o 1) la aceleración deja de ser siempre 2
      const p = busca(() => ({ mul: R.de(['mul', 'add', 'sub']), add: R.de(['add', 'sub']), me: R.de([2, 3, 4, 5, 6]), ar: R.de([2, 3, 4, 5, 6]), ent: R.de([0, 1]) }), p => {
        const x = B.casoBucle26(p);
        return x.dos.lineas.some(l => l.corregido) && x.llano.total > x.dos.total && x.uno.total * 2 > x.dos.total && m.ex08.optimo(x.x2, x.L) === x.dos.total;
      });
      return { ...p, orden: R.baraja([0, 1, 2, 3]) };
    },
    'ene25-p3': R => busca(() => {
      const ini = R.baraja([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20]), vars = `X 0x40000000 ${ini[0]}\nZ 0x40000008 ${ini[1]}`;
      let v = 20;
      const ops = [`P1: lw t1, ${R.de(['X', 'Z'])}`];
      for (let i = 1; i < 9; i++) { const p = R.ent(1, 2), x = R.de(['X', 'Z']); ops.push(R() < .55 ? `P${p}: sw ${v += R.ent(1, 7)}, ${x}` : `P${p}: lw t${p}, ${x}`); }
      return { vars, ops: ops.join('\n') };
    }, p => {
      const { r } = B.corre(p.vars, p.ops), ms = r.pasos.map(x => B.mensaje(x.msgs));
      return ms.includes('Invalidación') && ms.includes('Fallo de escritura y escribir bloque') && ms.includes('Fallo de lectura y escribir bloque') && ms.filter(x => x === 'ninguno').length <= 2;
    }),
    'ene26-c11': R => busca(() => {
      const vals = R.baraja([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      let k = 0;
      return { ops: Array.from({ length: 4 }, () => { const c = R.ent(1, 2), i = R.ent(0, 1); return R() < .5 ? [c, 'escribe', i, vals[k++]] : [c, 'lee', i]; }) };
    }, p => {
      const { r } = B.corre('v0 0x4000 0\nv1 0x4004 0', p.ops.map(([c, o, i, v]) => o === 'lee' ? `P${c}: lw t${c}, v${i}` : `P${c}: sw ${v}, v${i}`).join('\n'));
      const ms = r.pasos.map(x => B.mensaje(x.msgs));
      return ms.some(x => /escribir bloque/.test(x)) && !ms.includes('ninguno') && new Set(p.ops.map(o => o[0])).size === 2 && new Set(p.ops.map(o => o[2])).size === 2;
    }),
    'jun26-c12': R => busca(() => ({ ops: Array.from({ length: 4 }, () => [R.ent(1, 4), R() < .45 ? 'sw' : 'lw']) }), p => {
      // sin aciertos y sin escrituras sobre una copia propia compartida (las diapositivas no las dibujan)
      const r = m.mp.directorio({ texto: B.textoDir(p.ops) });
      const acc = r.pasos.map(x => B.accion(x.dir.acciones));
      return r.pasos.every(x => x.nodos.some(n => n.envia.includes('Read miss') || n.envia.includes('Write miss')) && !x.nodos.some(n => n.envia.includes('Invalidate')))
        && acc.some(a => /^Invalidate/.test(a)) && acc.some(a => /^Fetch/.test(a))
        && B.todoI(p.ops) < .19
        && JSON.stringify(p.ops) !== JSON.stringify([[1, 'lw'], [3, 'lw'], [2, 'sw'], [4, 'lw']]);
    }),
  };
  /** Lo que sacaría, en la tabla de los nodos, quien pusiera «I» en todos los estados */
  B.todoI = ops => {
    const q = { id: 'x', ...B.qDir({ ops }) }, resp = {};
    q.partes[0].tabla.filas.forEach((fila, i) => fila.celdas.forEach((c, j) => { if (j % 2 === 0) resp[`x.0.${i}_${j}`] = 'I'; }));
    return m.ex08.parte(q.partes[0], resp, 'x.0').puntos;
  };
  const HACE = {
    'ene25-c3': B.qDetenc, 'ene25-p1': B.qVentas, 'jun25-p1': B.qAmdahl, 'ene26-c7': B.qCPI, 'jun26-c4': B.qAhorro, 'ene26-c1': B.qLscpu, 'jun26-c8': B.qTags,
    'ene26-c8': B.qAoS, 'jun26-c9': B.qTres, 'ene26-c10': B.qCrono26, 'jun25-p3': B.qCronoJ25, 'ene25-p2': B.qDesenrolla, 'jun26-c11': B.qUnroll,
    'ene25-p3': B.qMSI, 'ene26-c11': B.qMSIv, 'jun26-c12': B.qDir,
  };
  B.CALCULO = Object.keys(HACE);
  B.parametros = (id, semilla) => PARAMS[id](azar(semilla));
  B.variante = (id, semilla) => { const p = B.parametros(id, semilla); return { id, etq: B.etiqueta(id), origen: B.origen(id), ...HACE[id](p), variante: true, params: p }; };

  /** Categoría, puntos y grupo de cada cuestión, sin construirla (así la mezcla es rápida) */
  let fichas = null;
  B.fichas = () => {
    if (!fichas) { fichas = {}; for (const id of B.IDS) { const q = B.cuestion(id); fichas[id] = { cat: q.cat, puntos: q.puntos, grupos: B.grupos(q) }; } }
    return fichas;
  };

  /** mezcla(versión) → {version, base, min, plan:[{id, variante, semilla}]} */
  B.plan = version => {
    const R = azar(version * 7919 + 17), F = B.fichas(), base = R.de(Object.keys(B.MODELOS)), usadas = new Set(), grupos = new Set();
    const plan = B.MODELOS[base].qs.map((molde, i) => {
      const f = F[molde];
      let cand = B.IDS.filter(id => F[id].cat === f.cat && F[id].puntos === f.puntos && !usadas.has(id) && !F[id].grupos.some(g => grupos.has(g)));
      if (!cand.length) cand = [molde];
      const id = R.de(cand);
      usadas.add(id);
      F[id].grupos.forEach(g => grupos.add(g));
      return { id, hueco: molde, variante: !!HACE[id], semilla: (version * 131 + i * 9973 + 1) >>> 0 };
    });
    return { version, base, min: B.MODELOS[base].min, plan };
  };
  B.mezcla = version => {
    const p = B.plan(version);
    const cuestiones = p.plan.map(x => ({ ...(x.variante ? B.variante(x.id, x.semilla) : B.cuestion(x.id)), etq: B.etiqueta(x.hueco) }));
    return { ...p, cuestiones };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
