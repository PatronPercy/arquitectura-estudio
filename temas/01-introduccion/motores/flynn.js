/* SISD, SIMD y MIMD ejecutando las mismas operaciones, ciclo a ciclo. Sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; AE.m = AE.m || {};
  const SIGNO = { '+': '+', '-': '−', '−': '−', '*': '×', 'x': '×', 'X': '×', '×': '×', '·': '×' };
  const HACER = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b };

  /** Lee «1 2 3», «1; 2; 3» o «1, 2, 3». La coma seguida de cifra es decimal: «1,5 2». */
  AE.m.flynnLista = function (txt, nombre) {
    const trozos = String(txt).trim().split(/[\s;]+|,(?!\d)/).filter(Boolean);
    if (!trozos.length) throw new Error(`«${nombre}» está vacío. Escribe números separados por espacios.`);
    return trozos.map(t => {
      const x = Number(t.replace(',', '.'));
      if (!Number.isFinite(x)) throw new Error(`En «${nombre}», «${t}» no es un número. Si son varios, sepáralos con espacios: la coma es decimal.`);
      return x;
    });
  };
  /** Una operación para todos, o una por elemento. */
  AE.m.flynnOps = function (txt, n) {
    const ops = String(txt).replace(/[\s,;]+/g, '').split('').map(c => {
      if (!SIGNO[c]) throw new Error(`«${c}» no es una operación. Usa +, - o *.`);
      return SIGNO[c];
    });
    if (ops.length === 1) return Array(n).fill(ops[0]);
    if (ops.length !== n) throw new Error(`Hay ${ops.length} operaciones para ${n} ${n === 1 ? 'elemento' : 'elementos'}. Escribe una sola o exactamente ${n}.`);
    return ops;
  };

  /** cfg: {a:[], b:[], ops:[], unidades, ciclosMul, coord, cadena}
   *  cadena: cada operación parte del resultado de la anterior (solo se usa el primer valor de a). */
  AE.m.flynnEjecuta = function (cfg) {
    const { a, b, ops } = cfg, U = cfg.unidades || 1, kMul = cfg.ciclosMul || 1, coord = cfg.coord || 0, cadena = !!cfg.cadena;
    const n = a.length;
    if (n !== b.length) throw new Error(`Los dos vectores tienen que medir lo mismo: A tiene ${n} y B tiene ${b.length}.`);
    if (n < 1 || n > 32) throw new Error('Usa entre 1 y 32 elementos.');
    if (ops.length !== n) throw new Error('Falta la operación de algún elemento.');
    const res = [];
    for (let i = 0; i < n; i++) res.push(HACER[ops[i]](cadena && i ? res[i - 1] : a[i], b[i]));
    const dur = i => ops[i] === '×' ? kMul : 1;
    const trabajo = ops.reduce((s, _, i) => s + dur(i), 0);

    const acaba = (maq, unidades, tramos, ciclos, instrucciones) => ({
      maq, unidades, tramos, ciclos, instrucciones,
      ocupacion: trabajo / (unidades * ciclos),
    });

    // SISD: un elemento detrás de otro
    let t = 0;
    const sisd = [];
    for (let i = 0; i < n; i++) { sisd.push({ u: 0, i, ini: t + 1, fin: t + dur(i) }); t += dur(i); }
    const rSisd = acaba('SISD', 1, sisd, t, n);

    // SIMD: una instrucción para hasta U elementos con la MISMA operación
    const lotes = [];
    if (cadena) for (let i = 0; i < n; i++) lotes.push([i]);
    else {
      const grupos = new Map();
      ops.forEach((o, i) => { if (!grupos.has(o)) grupos.set(o, []); grupos.get(o).push(i); });
      for (const g2 of grupos.values()) for (let k = 0; k < g2.length; k += U) lotes.push(g2.slice(k, k + U));
    }
    t = 0;
    const simd = [];
    lotes.forEach((l, k) => { const d = dur(l[0]); l.forEach((i, u) => simd.push({ u, i, lote: k, ini: t + 1, fin: t + d })); t += d; });
    const rSimd = acaba('SIMD', U, simd, t, lotes.length);
    rSimd.lotes = lotes;

    // MIMD: cada unidad coge el siguiente elemento cuando queda libre
    const libre = Array(U).fill(coord), mimd = [];
    let listo = coord;
    for (let i = 0; i < n; i++) {
      let u = 0;
      for (let k = 1; k < U; k++) if (libre[k] < libre[u]) u = k;
      const ini = cadena ? Math.max(libre[u], listo) : libre[u];
      mimd.push({ u, i, ini: ini + 1, fin: ini + dur(i) });
      libre[u] = ini + dur(i); listo = ini + dur(i);
    }
    const rMimd = acaba('MIMD', U, mimd, Math.max(...mimd.map(x => x.fin)), n);

    for (const r of [rSisd, rSimd, rMimd]) r.aceleracion = rSisd.ciclos / r.ciclos;
    return { n, ops, resultados: res, trabajo, coord, maquinas: [rSisd, rSimd, rMimd] };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
