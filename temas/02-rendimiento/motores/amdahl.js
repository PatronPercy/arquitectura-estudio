/* Ley de Amdahl (también con varias partes), Gustafson y eficiencia */
(function (g) {
  'use strict';
  const T = g.AE.m.t02;

  /** F: fracción mejorable del tiempo (0 a 1). s: factor de mejora de esa fracción */
  T.amdahl = (F, s) => 1 / ((1 - F) + F / s);
  /** F: fracción paralela (0 a 1). p: procesadores */
  T.gustafson = (F, p) => p - (1 - F) * (p - 1);
  T.eficiencia = (S, p) => S / p;

  /** partes: [{t, p: % del tiempo original, par: ¿se reparte entre núcleos?, vel: factor de cada núcleo}]
   *  n0 núcleos tiene la máquina original y n la nueva. Aceleración de una parte = (par ? n/n0 : 1) · vel. */
  T.partes = function (partes, n0 = 1, n = 1) {
    if (!partes.length) throw new Error('Pon al menos una parte.');
    T.pide(n0, 'El número de núcleos original', 1);
    T.pide(n, 'El número de núcleos nuevo', 1);
    partes.forEach(q => {
      T.pide(q.p, `El porcentaje de «${q.t}»`, 0, 100.05);
      T.pide(q.vel, `El factor de «${q.t}»`, 1e-6);
    });
    T.suman100(partes.map(q => q.p), 'Las partes');
    const filas = partes.map(q => {
      const acel = (q.par ? n / n0 : 1) * q.vel;
      return { t: q.t, par: !!q.par, vel: q.vel, antes: q.p, acel, despues: q.p / acel };
    });
    const despues = filas.reduce((s, f) => s + f.despues, 0);
    const fijo = filas.reduce((s, f) => s + (f.par ? 0 : f.despues), 0);
    // tiempo y aceleración cuando solo se han cambiado las k primeras partes
    const hasta = k => {
      const t = filas.reduce((s, f, i) => s + (i < k ? f.despues : f.antes), 0);
      return { t, S: 100 / t };
    };
    return { filas, antes: 100, despues, S: 100 / despues, limite: fijo > 1e-12 ? 100 / fijo : Infinity, hasta };
  };

  /** Curvas para varias fracciones paralelas. metrica: amdahl | gustafson | efA | efG */
  T.curvas = function (Fs, ns, metrica = 'amdahl') {
    const val = {
      amdahl: (F, p) => T.amdahl(F, p),
      gustafson: (F, p) => T.gustafson(F, p),
      efA: (F, p) => T.amdahl(F, p) / p,
      efG: (F, p) => T.gustafson(F, p) / p,
    }[metrica];
    return Fs.map(F => ({ F, pts: ns.map(p => [p, val(F, p)]) }));
  };
  /** 1, 2, 4, 8… hasta max, añadiendo max si no es potencia de 2 */
  T.potencias = max => {
    const r = [];
    for (let p = 1; p <= max; p *= 2) r.push(p);
    if (r[r.length - 1] !== max) r.push(max);
    return r;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
