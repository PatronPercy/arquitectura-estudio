/* Matriz dispersa en formato CSC (por columnas), su producto por un vector y el reparto de columnas entre hilos. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; const m = AE.m = AE.m || {};

  /** Una fila por línea; 0 o punto = hueco. Como máximo 16 × 16 */
  m.cscLee = function (texto) {
    const filas = String(texto).split('\n').map(l => l.trim()).filter(Boolean).map((l, i) => l.split(/[\s;]+/).map(x => {
      const v = x === '.' || x === '·' ? 0 : Number(x.replace(',', '.'));
      if (!Number.isFinite(v)) throw new Error(`Fila ${i + 1}: «${x}» no es un número. Usa 0 o un punto para los huecos.`);
      return v;
    }));
    if (!filas.length) throw new Error('Escribe la matriz: una fila por línea.');
    if (filas.some(f => f.length !== filas[0].length)) throw new Error('Todas las filas tienen que tener el mismo número de columnas.');
    if (filas.length > 16 || filas[0].length > 16) throw new Error('Como máximo 16 filas y 16 columnas.');
    return filas;
  };
  /** A → {M, N, nnz, values, rowInd, colPtr} */
  m.cscDe = function (A) {
    const M = A.length, N = A[0].length, values = [], rowInd = [], colPtr = [0];
    for (let j = 0; j < N; j++) { for (let i = 0; i < M; i++) if (A[i][j] !== 0) { values.push(A[i][j]); rowInd.push(i); } colPtr.push(values.length); }
    return { M, N, nnz: values.length, values, rowInd, colPtr };
  };
  /** y = A·x recorriendo las columnas; un paso por cada no nulo */
  m.cscProducto = function (c, x) {
    if (x.length !== c.N) throw new Error(`El vector x necesita ${c.N} valores, uno por columna.`);
    const y = Array(c.M).fill(0), pasos = [];
    for (let j = 0; j < c.N; j++) for (let k = c.colPtr[j]; k < c.colPtr[j + 1]; k++) {
      const i = c.rowInd[k], antes = y[i]; y[i] = Math.round((antes + c.values[k] * x[j]) * 1e9) / 1e9;
      pasos.push({ j, k, i, v: c.values[k], x: x[j], antes, despues: y[i] });
    }
    return { y, pasos };
  };
  /** Corte por no nulos: el bloque b acaba cerca de nnz·(b+1)/p no nulos acumulados → [{desde, hasta}] de columnas */
  m.cscCortes = function (colPtr, p) {
    const N = colPtr.length - 1, nnz = colPtr[N], out = []; let j = 0;
    for (let b = 0; b < p; b++) {
      const desde = j;
      if (b === p - 1) j = N;
      else {
        const meta = nnz * (b + 1) / p;
        while (j < N && colPtr[j + 1] <= meta) j++;
        if (j < N && colPtr[j + 1] - meta < meta - colPtr[j]) j++;
      }
      out.push({ hilo: b, desde, hasta: j });
    }
    return out;
  };
  /** modo: 'columnas' (static) | 'nnz' (balanceo a mano) | 'dynamic' (dynamic,1). coste: tiempo por no nulo */
  m.cscReparto = function ({ colPtr, p, modo, coste = 1, sobrecarga = 0 }) {
    const N = colPtr.length - 1, pesos = Array.from({ length: N }, (_, j) => (colPtr[j + 1] - colPtr[j]) * coste);
    if (!Number.isInteger(p) || p < 1 || p > 16) throw new Error('«Hilos» tiene que ser un entero entre 1 y 16.');
    let bloques;
    if (modo === 'dynamic') return m.ompPlan({ costes: pesos, p, tipo: 'dynamic', chunk: 1, sobrecarga });
    if (modo === 'columnas') bloques = m.ompContiguos(N, p); else if (modo === 'nnz') bloques = m.cscCortes(colPtr, p); else throw new Error('Reparto desconocido.');
    const suma = a => a.reduce((s, x) => s + x, 0);
    const bs = bloques.filter(b => b.hasta > b.desde).map(b => ({ ...b, ini: 0, sobre: 0, fin: suma(pesos.slice(b.desde, b.hasta)) }));
    const hilos = bloques.map(b => { const t = suma(pesos.slice(b.desde, b.hasta)); return { iter: b.hasta - b.desde, trabajo: t, sobre: 0, fin: t }; });
    const total = Math.max(...hilos.map(h => h.fin)), serie = suma(pesos), media = serie / p, porIter = Array(N);
    for (const b of bs) for (let i = b.desde; i < b.hasta; i++) porIter[i] = b.hilo;
    return { bloques: bs, hilos, total, serie, speedup: total ? serie / total : p, eficiencia: total ? serie / total / p : 1, desequilibrio: media ? total / media - 1 : 0, espera: suma(hilos.map(h => total - h.fin)), peticiones: 0, porIter };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
