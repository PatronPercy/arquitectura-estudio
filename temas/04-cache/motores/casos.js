/* Datos de los recorridos que salen en los ejercicios. Los usan el simulador, los ejercicios y las pruebas. */
(function (g) {
  'use strict';
  const m = g.AE.m;
  const c = (tam, vias, linea = 64) => ({ tam, vias, linea });
  const e43 = { arrays: 'p 8\nq 8\nr 8\ns 8', bucles: 'R p, R q, R r, W r\nR r, R s, W s', N: 1048576, L1: c(32768, 4), L2: c(262144, 4) };
  const ene = { N: 2048, L1: c(32768, 8), L2: c(1048576, 16) };
  const aos = 'nube px:8 py:8 pz:8 masa:8', jun = { N: 1024, L1: c(32768, 8), L2: c(1048576, 16) };
  const img = { N: 4096, L1: c(32768, 8), L2: c(1048576, 16) };
  const imAoS = 'p1 c:1 m:1 a:1\np2 c:1 m:1 a:1', imSoA = 'c1 1\nm1 1\na1 1\nc2 1\nm2 1\na2 1';
  m.BUCLES = {
    e431: e43,
    e432: { ...e43, L1: c(32768, 2) },
    ene8: { ...ene, arrays: aos, bucles: 'R nube.masa\nR nube.px, R nube.py, R nube.pz' },
    ene9: { ...ene, arrays: 'px 8\npy 8\npz 8\nmasa 8', bucles: 'R masa\nR px, R py, R pz' },
    fundido: { ...ene, arrays: aos, bucles: 'R nube.masa, R nube.px, R nube.py, R nube.pz' },
    jun9: { ...jun, arrays: 'muestra 8 @0x1000000\nganancia 8 @0x2000000\najuste 8 @0x3000000', bucles: 'R muestra, R ganancia, R ajuste, W muestra' },
    jun10: { ...jun, arrays: 'c muestra:8 ganancia:8 ajuste:8 @0x1000000', bucles: 'R c.muestra, R c.ganancia, R c.ajuste, W c.muestra' },
    imAoS: { ...img, arrays: imAoS, bucles: 'R p1.c, R p1.m, R p1.a, R p2.c, R p2.m, R p2.a' },
    imSoA: { ...img, arrays: imSoA, bucles: 'R c1, R m1, R a1, R c2, R m2, R a2' },
    cianAoS: { ...img, arrays: imAoS, bucles: 'R p1.c, R p2.c' },
    cianSoA: { ...img, arrays: imSoA, bucles: 'R c1, R c2' },
  };
  /** Ejecuta un caso, con cambios opcionales ({N, L1, L2, muestra}) */
  m.caso = (id, mas = {}) => { const k = { ...m.BUCLES[id], ...mas }; return m.recorre(m.patron(k.arrays, k.bucles), k); };
})(typeof globalThis !== 'undefined' ? globalThis : this);
