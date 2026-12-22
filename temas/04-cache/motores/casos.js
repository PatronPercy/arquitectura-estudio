/* Datos de los recorridos que salen en los ejercicios. Los usan el simulador, los ejercicios y las pruebas. */
(function (g) {
  'use strict';
  const m = g.AE.m;
  const c = (tam, vias, linea = 64) => ({ tam, vias, linea });
  const e43 = { arrays: 'a 8\nb 8\nc 8\nd 8', bucles: 'R a, R b, R c, W c\nR c, R d, W d', N: 1048576, L1: c(32768, 4), L2: c(262144, 4) };
  const ene = { N: 2048, L1: c(32768, 8), L2: c(1048576, 16) };
  const aos = 'v x:8 y:8 z:8 r:8', jun = { N: 1024, L1: c(32768, 8), L2: c(1048576, 16) };
  const img = { N: 4096, L1: c(32768, 8), L2: c(1048576, 16) };
  const imAoS = 'im1 r:1 g:1 b:1\nim2 r:1 g:1 b:1', imSoA = 'r1 1\ng1 1\nb1 1\nr2 1\ng2 1\nb2 1';
  m.BUCLES = {
    e431: e43,
    e432: { ...e43, L1: c(32768, 2) },
    ene8: { ...ene, arrays: aos, bucles: 'R v.r\nR v.x, R v.y, R v.z' },
    ene9: { ...ene, arrays: 'x 8\ny 8\nz 8\nr 8', bucles: 'R r\nR x, R y, R z' },
    fundido: { ...ene, arrays: aos, bucles: 'R v.r, R v.x, R v.y, R v.z' },
    jun9: { ...jun, arrays: 'v 8 @0x1000000\nw 8 @0x2000000\nz 8 @0x3000000', bucles: 'R v, R w, R z, W v' },
    jun10: { ...jun, arrays: 'e v:8 w:8 z:8 @0x1000000', bucles: 'R e.v, R e.w, R e.z, W e.v' },
    imAoS: { ...img, arrays: imAoS, bucles: 'R im1.r, R im1.g, R im1.b, R im2.r, R im2.g, R im2.b' },
    imSoA: { ...img, arrays: imSoA, bucles: 'R r1, R g1, R b1, R r2, R g2, R b2' },
    rojoAoS: { ...img, arrays: imAoS, bucles: 'R im1.r, R im2.r' },
    rojoSoA: { ...img, arrays: imSoA, bucles: 'R r1, R r2' },
  };
  /** Ejecuta un caso, con cambios opcionales ({N, L1, L2, muestra}) */
  m.caso = (id, mas = {}) => { const k = { ...m.BUCLES[id], ...mas }; return m.recorre(m.patron(k.arrays, k.bucles), k); };
})(typeof globalThis !== 'undefined' ? globalThis : this);
