/* El mismo cálculo de forma escalar, SIMD y MIMD, y un array sistólico que multiplica matrices ciclo a ciclo. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; AE.m = AE.m || {};
  const C = AE.m.calculo06 = {};

  /** Elementos que caben en un registro */
  C.carriles = (registro, elemento) => Math.max(1, Math.floor(registro / elemento));

  /** c[i] = a[i] op b[i]. Cada núcleo ejecuta una instrucción por ciclo sobre «ancho» elementos.
   *  El reparto entre núcleos es por bloques seguidos. No se cuentan los accesos a memoria. */
  C.vectores = function ({ a, b, op = 'suma', ancho = 1, nucleos = 1 }) {
    if (!a.length || a.length !== b.length) throw new Error('Los dos vectores necesitan el mismo número de elementos.');
    if (a.length > 64) throw new Error('Como mucho 64 elementos.');
    if (!(ancho >= 1) || !(nucleos >= 1)) throw new Error('El ancho y los núcleos valen 1 como mínimo.');
    const f = op === 'producto' ? (x, y) => x * y : (x, y) => x + y;
    const N = a.length, trozo = Math.ceil(N / nucleos), c = Array(N).fill(null), ciclos = [];
    const porNucleo = Array.from({ length: nucleos }, (_, k) => Array.from({ length: N }, (_, i) => i).slice(k * trozo, (k + 1) * trozo));
    const total = Math.max(...porNucleo.map(v => Math.ceil(v.length / ancho)));
    let instr = 0;
    for (let t = 0; t < total; t++) {
      ciclos.push(porNucleo.map((v, k) => {
        const idx = v.slice(t * ancho, (t + 1) * ancho);
        if (idx.length) instr++;
        idx.forEach(i => { c[i] = f(a[i], b[i]); });
        return { nucleo: k, indices: idx };
      }));
    }
    return { c, ciclos, instrucciones: instr, total, uso: N / (total * ancho * nucleos), aceleracion: N / total };
  };

  const mat = (M, nombre) => {
    if (!M.length || !M[0].length || M.some(f => f.length !== M[0].length || f.some(x => !Number.isFinite(x)))) throw new Error(`La matriz ${nombre} necesita filas de la misma longitud y solo números.`);
    if (M.length > 4 || M[0].length > 4) throw new Error('Las matrices son de 4×4 como mucho.');
  };
  /** Lee «1 2; 3 4»: números separados por espacios, decimales con punto, filas por salto de línea o «;» */
  C.leeMatriz = s => String(s).split(/[;\n]+/).map(f => f.trim()).filter(Boolean).map(f => f.split(/\s+/).map(x => {
    if (!/^-?\d+(\.\d+)?$/.test(x)) throw new Error(`«${x}» no vale. Escribe solo números separados por espacios, con punto para los decimales (1.5 y no 1,5). Cada fila, en una línea o separada por «;».`);
    return Number(x);
  }));

  /** Producto I×K por K×J en un array sistólico I×J de celdas que guardan su suma.
   *  La fila i de A entra por la izquierda con i ciclos de retraso; la columna j de B, por arriba, con j.
   *  En el ciclo t, la celda (i, j) recibe a[i][k] y b[k][j] con k = t − 1 − i − j. */
  C.sistolico = function (A, B) {
    mat(A, 'A'); mat(B, 'B');
    const I = A.length, K = A[0].length, J = B[0].length;
    if (B.length !== K) throw new Error(`No se pueden multiplicar: A tiene ${K} columnas y B tiene ${B.length} filas.`);
    const total = I + J + K - 2;
    let pe = Array.from({ length: I }, () => Array.from({ length: J }, () => ({ a: null, b: null, s: 0 })));
    const ciclos = [];
    for (let t = 1; t <= total; t++) {
      const sig = Array.from({ length: I }, (_, i) => Array.from({ length: J }, (_, j) => {
        /* cada celda pasa su a a la derecha y su b hacia abajo */
        const k = t - 1 - i - j;
        const a = j === 0 ? (k >= 0 && k < K ? { v: A[i][k], k } : null) : pe[i][j - 1].a;
        const b = i === 0 ? (k >= 0 && k < K ? { v: B[k][j], k } : null) : pe[i - 1][j].b;
        const activa = a != null && b != null;
        return { a, b, activa, s: pe[i][j].s + (activa ? a.v * b.v : 0), antes: pe[i][j].s };
      }));
      pe = sig;
      ciclos.push(pe);
    }
    const Cm = pe.map(f => f.map(c => c.s)), macs = I * J * K;
    return { I, J, K, total, ciclos, C: Cm, macs, celdas: I * J, lecturas: I * K + K * J, lecturasSinReuso: 2 * macs, activas: ciclos.map(c => c.flat().filter(x => x.activa).length) };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
