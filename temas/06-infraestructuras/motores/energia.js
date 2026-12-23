/* Tiempo, energía y coste de una carga a partir de las tablas de L6_1 · 55 y 56.
   La 55 da intervalos de TOPS/W por familia: los resultados también son intervalos. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; AE.m = AE.m || {};
  const E = AE.m.energia06 = {};

  /** Intervalos de TOPS/W de L6_1 · 55 */
  E.TOPSW = { CPU: [0.1, 0.5], GPU: [2, 5], 'TPU / NPU': [10, 20] };
  /** L6_1 · 56: modelo, orden de transistores y consumo en vatios */
  E.MODELOS = [
    ['CPU', 'AMD EPYC 9654', '10^11', 360], ['GPU', 'NVIDIA B200 Blackwell SXM', '10^11', 1000], ['TPU', 'Google Cloud TPU v6e (Trillium)', '10^11', 350],
    ['DSP', 'Texas Instruments TMS320C6678', '10^9', 10], ['VPU', 'Intel Movidius Myriad X', '10^9', 2.5], ['NPU', 'Hailo-8', '10^10', 2.5],
    ['LPU', 'GroqChip 1 / Groq LPU', '10^10', 215], ['DPU', 'NVIDIA BlueField-3', '10^10', 150],
  ];
  /** ops: operaciones totales. tw: TOPS por vatio. w: vatios de cada unidad.
   *  Rendimiento = tw·w (10¹² op/s). Energía = ops / (tw·10¹²) julios. Tiempo = energía / potencia. */
  E.estima = function ({ ops, tw, w, unidades = 1, precio = 0 }) {
    for (const [v, t] of [[ops, 'El número de operaciones'], [tw, 'La eficiencia'], [w, 'La potencia'], [unidades, 'El número de unidades']]) if (!(v > 0) || !Number.isFinite(v)) throw new Error(`${t} tiene que ser mayor que 0.`);
    if (!(precio >= 0)) throw new Error('El precio de la energía no puede ser negativo.');
    const tops = tw * w * unidades, julios = ops / (tw * 1e12), segundos = julios / (w * unidades), kwh = julios / 3.6e6;
    return { tops, julios, segundos, kwh, coste: kwh * precio, potencia: w * unidades };
  };
  /** Con TOPS/W entre tw[0] y tw[1]: cada magnitud sale como [mínimo, máximo] */
  E.intervalo = function ({ ops, tw, w, precio = 0 }) {
    if (!(tw[0] <= tw[1])) throw new Error('El TOPS/W mínimo no puede ser mayor que el máximo.');
    const lento = E.estima({ ops, tw: tw[0], w, precio }), rapido = E.estima({ ops, tw: tw[1], w, precio });
    const par = k => [Math.min(lento[k], rapido[k]), Math.max(lento[k], rapido[k])];
    return { tops: par('tops'), julios: par('julios'), segundos: par('segundos'), kwh: par('kwh'), coste: par('coste') };
  };
  /** Quiénes ganan con seguridad: los de menor intervalo, si ningún otro intervalo se mete en él.
   *  Devuelve sus índices, o [] si depende del valor elegido dentro de cada intervalo. */
  E.ganan = function (xs) {
    const min = Math.min(...xs.map(x => x[0])), mejores = xs.map((_, i) => i).filter(i => xs[i][0] === min), tope = Math.max(...mejores.map(i => xs[i][1]));
    const iguales = mejores.every(i => xs[i][1] === tope), otros = xs.filter((_, i) => !mejores.includes(i));
    return iguales && otros.every(x => x[0] > tope) ? mejores : [];
  };
  /** Segundos como texto corto */
  E.duracion = s => s < 1e-3 ? [s * 1e6, 'µs'] : s < 1 ? [s * 1e3, 'ms'] : s < 120 ? [s, 's'] : s < 7200 ? [s / 60, 'min'] : s < 172800 ? [s / 3600, 'h'] : [s / 86400, 'días'];
})(typeof globalThis !== 'undefined' ? globalThis : this);
