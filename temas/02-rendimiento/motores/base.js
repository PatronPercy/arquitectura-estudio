/* Espacio de nombres de los motores del tema 02 y comprobaciones comunes. Sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE;
  AE.m = AE.m || {};
  const T = AE.m.t02 = AE.m.t02 || {};
  /** Lanza un error con mensaje claro si x no es un número dentro de los límites */
  T.pide = (x, nombre, min, max) => {
    if (!Number.isFinite(x) || (min != null && x < min) || (max != null && x > max))
      // un mínimo diminuto quiere decir «mayor que 0»
      throw new Error(`${nombre} tiene que ser un número${min == null ? '' : min > 0 && min <= 1e-6 ? ' mayor que 0' : ` desde ${AE.fmt(min)}`}${max != null ? ` hasta ${AE.fmt(max)}` : ''}.`);
    return x;
  };
  /** Comprueba que unos porcentajes suman 100 */
  T.suman100 = (ps, nombre = 'Los porcentajes') => {
    const s = ps.reduce((a, b) => a + b, 0);
    if (Math.abs(s - 100) > 0.05) throw new Error(`${nombre} suman ${AE.fmt(s, 2)} %. Tienen que sumar 100 %.`);
    return s;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
