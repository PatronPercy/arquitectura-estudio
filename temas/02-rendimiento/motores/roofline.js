/* Modelo Roofline y modelo de coste de un circuito integrado */
(function (g) {
  'use strict';
  const T = g.AE.m.t02;

  /** pico en GFLOP/s, bw en GB/s, i: intensidad aritmética en FLOP/byte */
  T.roofline = function (pico, bw, i) {
    T.pide(pico, 'El rendimiento máximo', 1e-9); T.pide(bw, 'El ancho de banda', 1e-9); T.pide(i, 'La intensidad aritmética', 1e-9);
    const mem = bw * i, corte = pico / bw, rend = Math.min(pico, mem);
    return { rend, mem, corte, limita: Math.abs(i - corte) <= corte * 1e-9 ? 'los dos' : i < corte ? 'la memoria' : 'el cómputo', uso: rend / pico };
  };

  /* Coste. La fórmula del circuito integrado es la de Tendencias · 15. El dado y el yield del dado siguen el modelo
     estándar de Hennessy y Patterson, que las diapositivas no traen. Diámetro en cm, área en cm², defectos por cm². */
  T.dadosPorOblea = (diam, area) => Math.floor(Math.PI * diam * diam / 4 / area - Math.PI * diam / Math.sqrt(2 * area));
  T.yieldDado = (defectos, area, n) => Math.pow(1 + defectos * area, -n);
  T.coste = function ({ oblea, diam, area, defectos, n, prueba, empaq, yfinal }) {
    T.pide(oblea, 'El coste de la oblea', 0); T.pide(diam, 'El diámetro', 1e-3); T.pide(area, 'El área del dado', 1e-3); T.pide(defectos, 'La densidad de defectos', 0);
    T.pide(n, 'El factor de complejidad', 1); T.pide(prueba, 'El coste de probar el dado', 0); T.pide(empaq, 'El coste de encapsulado', 0); T.pide(yfinal, 'El yield final', 1e-6, 1);
    const dados = T.dadosPorOblea(diam, area);
    if (!(dados >= 1)) throw new Error('El dado es demasiado grande: no cabe ni uno en la oblea.');
    const y = T.yieldDado(defectos, area, n), buenos = dados * y, dado = oblea / buenos;
    return { dados, y, buenos, dado, ci: T.circuito(dado, prueba, empaq, yfinal) };
  };
  /** Tendencias · 15: (dado + prueba del dado + encapsulado y prueba final) / yield de la prueba final */
  T.circuito = (dado, prueba, empaq, yfinal) => (dado + prueba + empaq) / yfinal;
})(typeof globalThis !== 'undefined' ? globalThis : this);
