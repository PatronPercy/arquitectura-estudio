/* Tiempo medio de acceso, ciclos de detención y políticas de escritura (L4_1 · 13 a 16, L4_2 · 8 y E4_2). */
(function (g) {
  'use strict';
  const m = g.AE.m;

  /** niveles: [{t: tiempo de acierto, m: tasa de fallos local}], mem: tiempo de memoria.
   *  Devuelve el tiempo medio y las cuentas de dentro afuera. */
  m.tma = function (niveles, mem) {
    const pasos = []; let pen = mem;
    for (let i = niveles.length - 1; i >= 0; i--) {
      const { t, m: f } = niveles[i], v = t + f * pen;
      pasos.push({ nivel: i + 1, t, m: f, penalizacion: pen, valor: v }); pen = v;
    }
    let acum = 1;
    return { total: pen, pasos, globales: niveles.map(n => acum *= n.m) };
  };

  /** CPI con detenciones de memoria. Fracciones entre 0 y 1; penalizaciones en ciclos. */
  m.cpiMemoria = function ({ cpi, cargas, almacenamientos = 0, mL, mE = 0, penL, penE = 0, mI = 0, penI = 0 }) {
    const dI = mI * penI, dL = cargas * mL * penL, dE = almacenamientos * mE * penE, det = dI + dL + dE, total = cpi + det;
    return { dI, dL, dE, det, total, S: total / cpi };
  };

  /** Tiempo medio de una lectura o una escritura con dos niveles y memoria, con el modelo secuencial de E4_2.
   *  o: {t1, h1, t2, h2, mem, politica:'wt'|'wb', bufer, tBuf, sucias (fracción de fallos de L1 que expulsan una línea sucia)} */
  m.escritura = function (o) {
    const { t1, h1, t2, h2, mem, politica, bufer, tBuf = t1, sucias = 0 } = o;
    const m1 = 1 - h1, m2 = 1 - h2, fallo = t2 + m2 * mem, relleno = m1 * fallo;
    let base, extra = 0;
    if (politica === 'wt') base = bufer ? Math.max(t1, tBuf) : t1 + t2 + mem;
    else { base = t1; extra = bufer ? 0 : m1 * sucias * t2; }
    return { base, relleno, extra, total: base + relleno + extra, lectura: t1 + relleno + (politica === 'wb' ? extra : 0) };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
