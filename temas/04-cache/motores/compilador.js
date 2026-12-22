/* Optimizaciones del compilador (L4_4 · 6 a 11): se generan los accesos del código de antes y del de después
   y se ejecutan sobre una caché LRU con post-escritura. Las variables sueltas (i, j, k, r) van en registros. */
(function (g) {
  'use strict';
  const m = g.AE.m;
  const entero = (x, min, max, t) => { if (!Number.isInteger(x) || x < min || x > max) throw new Error(`«${t}» tiene que ser un entero entre ${min} y ${max}.`); };
  const sube = (x, k) => Math.ceil(x / k) * k;

  /* Cada versión: {codigo, arrays:[{nombre, filas, cols, dir(f,c)}], ejecuta(acceso(array, fila, col, escribe))} */
  const OPT = {
    fusion(p, cache) {
      const { n, k = 2, usados = k, disposicion = 'alineados' } = p; entero(n, 4, 100000, 'N'); entero(k, 2, 4, 'Arrays'); entero(usados, 1, k, 'Arrays que se usan');
      const nom = ['key', 'val', 'peso', 'edad'].slice(0, k), paso = disposicion === 'alineados' ? sube(n * 4, cache.tam) : n * 4;
      const bucle = ac => { for (let i = 0; i < n; i++) for (let a = 0; a < usados; a++) ac(a, 0, i, false); };
      const usa = nom.slice(0, usados);
      return [
        { codigo: `int ${nom.map(x => x + '[N]').join(', ')};\n\nfor (int i = 0; i < N; ++i) {\n    usa(${usa.map(x => x + '[i]').join(', ')});\n}`, arrays: nom.map((x, a) => ({ nombre: x, filas: 1, cols: n, dir: (f, c) => a * paso + c * 4 })), ejecuta: bucle },
        { codigo: `struct entry { int ${nom.join(', ')}; };\nentry v[N];\n\nfor (int i = 0; i < N; ++i) {\n    usa(${usa.map(x => 'v[i].' + x).join(', ')});\n}`, arrays: nom.map((x, a) => ({ nombre: 'v[].' + x, filas: 1, cols: n, dir: (f, c) => c * k * 4 + a * 4 })), ejecuta: bucle },
      ];
    },
    intercambio(p) {
      const { filas: F, cols: C } = p; entero(F, 2, 5000, 'Filas'); entero(C, 2, 1000, 'Columnas'); if (F * C > 2e6) throw new Error('La matriz es demasiado grande: como máximo 2 millones de elementos.');
      const v = [{ nombre: 'v', filas: F, cols: C, dir: (f, c) => (f * C + c) * 4 }];
      const uno = (ac, i, j) => { ac(0, i, j, false); ac(0, i, j, true); };
      const cab = `int v[${F}][${C}];\n\n`, cuerpo = '        v[i][j] = k * v[i][j];\n    }\n}';
      return [
        { codigo: cab + `for (int j = 0; j < ${C}; ++j) {\n    for (int i = 0; i < ${F}; ++i) {\n` + cuerpo, arrays: v, ejecuta: ac => { for (let j = 0; j < C; j++) for (let i = 0; i < F; i++) uno(ac, i, j); } },
        { codigo: cab + `for (int i = 0; i < ${F}; ++i) {\n    for (int j = 0; j < ${C}; ++j) {\n` + cuerpo, arrays: v, ejecuta: ac => { for (let i = 0; i < F; i++) for (let j = 0; j < C; j++) uno(ac, i, j); } },
      ];
    },
    bucles(p) {
      const { filas: F, cols: C } = p; entero(F, 1, 1000, 'Filas'); entero(C, 1, 1000, 'Columnas'); if (F * C > 1e6) throw new Error('Las matrices son demasiado grandes: como máximo un millón de elementos.');
      const bytes = F * C * 4, arr = ['a', 'b', 'c', 'd'].map((x, a) => ({ nombre: x, filas: F, cols: C, dir: (f, c) => a * bytes + (f * C + c) * 4 }));
      const uno = (ac, i, j) => { ac(1, i, j, false); ac(2, i, j, false); ac(0, i, j, true); };
      const dos = (ac, i, j) => { ac(0, i, j, false); ac(2, i, j, false); ac(3, i, j, true); };
      const todo = (ac, f) => { for (let i = 0; i < F; i++) for (let j = 0; j < C; j++) f(ac, i, j); };
      const cab = `int a[${F}][${C}], b[${F}][${C}], c[${F}][${C}], d[${F}][${C}];\n\n`, ab = `for (int i = 0; i < ${F}; ++i) {\n    for (int j = 0; j < ${C}; ++j) {\n`, ci = '\n    }\n}';
      return [
        { codigo: cab + ab + '        a[i][j] = b[i][j] * c[i][j];' + ci + '\n' + ab + '        d[i][j] = a[i][j] + c[i][j];' + ci, arrays: arr, ejecuta: ac => { todo(ac, uno); todo(ac, dos); } },
        { codigo: cab + ab + '        a[i][j] = b[i][j] * c[i][j];\n        d[i][j] = a[i][j] + c[i][j];' + ci, arrays: arr, ejecuta: ac => todo(ac, (x, i, j) => { uno(x, i, j); dos(x, i, j); }) },
      ];
    },
    bloques(p) {
      const { n, bloque: B } = p; entero(n, 2, 160, 'Tamaño de la matriz'); entero(B, 1, n, 'Tamaño del bloque');
      const bytes = n * n * 8, arr = ['a', 'b', 'c'].map((x, a) => ({ nombre: x, filas: n, cols: n, dir: (f, c) => a * bytes + (f * n + c) * 8 }));
      return [
        { codigo: `double a[${n}][${n}], b[${n}][${n}], c[${n}][${n}];\n\nfor (int i = 0; i < ${n}; ++i) {\n    for (int j = 0; j < ${n}; ++j) {\n        double r = 0.0;\n        for (int k = 0; k < ${n}; ++k) {\n            r += b[i][k] * c[k][j];\n        }\n        a[i][j] = r;\n    }\n}`, arrays: arr,
          ejecuta: ac => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { for (let k = 0; k < n; k++) { ac(1, i, k, false); ac(2, k, j, false); } ac(0, i, j, true); } } },
        { codigo: `double a[${n}][${n}] = {0.0}, b[${n}][${n}], c[${n}][${n}];\n\nfor (int bj = 0; bj < ${n}; bj += ${B}) {\n  for (int bk = 0; bk < ${n}; bk += ${B}) {\n    for (int i = 0; i < ${n}; ++i) {\n      for (int j = bj; j < min(bj + ${B}, ${n}); ++j) {\n        double r = 0.0;\n        for (int k = bk; k < min(bk + ${B}, ${n}); ++k) {\n          r += b[i][k] * c[k][j];\n        }\n        a[i][j] += r;\n      }\n    }\n  }\n}`, arrays: arr,
          ejecuta: ac => { for (let bj = 0; bj < n; bj += B) for (let bk = 0; bk < n; bk += B) for (let i = 0; i < n; i++) for (let j = bj; j < Math.min(bj + B, n); j++) { for (let k = bk; k < Math.min(bk + B, n); k++) { ac(1, i, k, false); ac(2, k, j, false); } ac(0, i, j, false); ac(0, i, j, true); } } },
      ];
    },
  };

  /** optimiza('intercambio', {filas, cols}, {tam, linea, vias}, muestra) → {antes, despues} */
  m.optimiza = function (id, params, cache, muestra = 0) {
    const geo = m.geometria(cache); if (geo.vias > 64) throw new Error('En este simulador, como máximo 64 vías.');
    const [antes, despues] = OPT[id](params, cache).map(v => {
      const c = new m.Cache(cache), porArray = v.arrays.map(a => ({ nombre: a.nombre, acc: 0, fallos: 0 })), traza = [];
      let acc = 0, fallos = 0, post = 0;
      v.ejecuta((a, f, col, w) => {
        const h = c.acceso(v.arrays[a].dir(f, col), w); acc++; porArray[a].acc++;
        if (!h) { fallos++; porArray[a].fallos++; }
        if (c.victimaSucia) post++;
        if (traza.length < muestra) traza.push({ a, f, c: col, w, h, fallos });
      });
      return { codigo: v.codigo, arrays: v.arrays.map(({ nombre, filas, cols }) => ({ nombre, filas, cols })), acc, fallos, tasa: fallos / acc, post, porArray, traza };
    });
    return { antes, despues, geo };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
