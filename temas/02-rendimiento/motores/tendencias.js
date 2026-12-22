/* Crecimiento compuesto, ley de Moore y brecha entre CPU y memoria */
(function (g) {
  'use strict';
  const T = g.AE.m.t02;

  /** Factor tras n años creciendo una tasa r (0,42 = 42 %) cada año */
  T.crece = (r, n) => Math.pow(1 + r, n);
  /** Factor tras n años duplicando cada «cada» años */
  T.doblando = (n, cada) => Math.pow(2, n / cada);
  T.tasaDeDoblar = cada => Math.pow(2, 1 / cada) - 1;

  /** base: {cpu GFLOPS, bw GB/s, lat ns}; mult: factores por periodo de cinco años */
  T.decada = function ({ base, mult, periodos = 2, anio = 2020, datos = 100, accesos = 500e6 }) {
    T.pide(base.cpu, 'El rendimiento de la CPU', 1e-9); T.pide(base.bw, 'El ancho de banda', 1e-9); T.pide(base.lat, 'La latencia', 1e-9);
    T.pide(mult.cpu, 'El factor de la CPU', 1e-6); T.pide(mult.bw, 'El factor del ancho de banda', 1e-6); T.pide(mult.lat, 'El factor de la latencia', 1e-6);
    T.pide(periodos, 'El número de periodos', 1, 12); T.pide(datos, 'Los datos', 0); T.pide(accesos, 'Los accesos', 0);
    return Array.from({ length: periodos + 1 }, (_, i) => {
      const cpu = base.cpu * Math.pow(mult.cpu, i), bw = base.bw * Math.pow(mult.bw, i), lat = base.lat * Math.pow(mult.lat, i);
      return { anio: anio + 5 * i, cpu, bw, lat, tTransf: datos / bw, tLat: accesos * lat * 1e-9, ratio: cpu / bw };
    });
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
