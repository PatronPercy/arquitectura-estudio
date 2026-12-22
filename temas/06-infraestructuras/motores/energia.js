/* Tiempo, energía y coste de una carga a partir de las tablas de L6_1 · 55 y 56. */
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
  E.punto = ([a, b], que) => que === 'min' ? a : que === 'max' ? b : (a + b) / 2;

  /** ops: operaciones totales. tw: TOPS por vatio. w: vatios de cada unidad.
   *  Rendimiento = tw·w (10¹² op/s). Energía = ops / (tw·10¹²) julios. Tiempo = energía / potencia. */
  E.estima = function ({ ops, tw, w, unidades = 1, precio = 0 }) {
    for (const [v, t] of [[ops, 'El número de operaciones'], [tw, 'La eficiencia'], [w, 'La potencia'], [unidades, 'El número de unidades']]) if (!(v > 0) || !Number.isFinite(v)) throw new Error(`${t} tiene que ser mayor que 0.`);
    if (!(precio >= 0)) throw new Error('El precio de la energía no puede ser negativo.');
    const tops = tw * w * unidades, julios = ops / (tw * 1e12), segundos = julios / (w * unidades), kwh = julios / 3.6e6;
    return { tops, julios, segundos, kwh, coste: kwh * precio, potencia: w * unidades };
  };
  /** Cuántas inferencias caben en una batería de «wh» vatios hora */
  E.porBateria = ({ wh, opsInf, tw }) => Math.floor(wh * 3600 / (opsInf / (tw * 1e12)));
  /** Segundos como texto corto */
  E.duracion = s => s < 1e-3 ? [s * 1e6, 'µs'] : s < 1 ? [s * 1e3, 'ms'] : s < 120 ? [s, 's'] : s < 7200 ? [s / 60, 'min'] : s < 172800 ? [s / 3600, 'h'] : [s / 86400, 'días'];
})(typeof globalThis !== 'undefined' ? globalThis : this);
