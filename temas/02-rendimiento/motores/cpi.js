/* CPI por clases de instrucción y tiempo de CPU. Fracción de tiempo frente a fracción de instrucciones. */
(function (g) {
  'use strict';
  const T = g.AE.m.t02;

  /** clases: [{t, pct: % de instrucciones, cpi}]. ic: instrucciones. f: frecuencia en Hz */
  T.porClases = function (clases, { ic = 1e9, f = 1e9 } = {}) {
    clases.forEach(c => { T.pide(c.pct, `El porcentaje de «${c.t}»`, 0, 100.05); T.pide(c.cpi, `El CPI de «${c.t}»`, 0); });
    T.suman100(clases.map(c => c.pct));
    T.pide(ic, 'El número de instrucciones', 1);
    T.pide(f, 'La frecuencia', 1);
    const cpi = clases.reduce((s, c) => s + c.pct * c.cpi, 0) / 100;
    if (!(cpi > 0)) throw new Error('El CPI medio no puede ser cero.');
    const filas = clases.map(c => ({ t: c.t, pct: c.pct, cpi: c.cpi, ic: ic * c.pct / 100, ciclos: ic * c.pct / 100 * c.cpi, fracT: c.pct * c.cpi / 100 / cpi }));
    return { filas, cpi, ciclos: ic * cpi, t: ic * cpi / f, ic, f };
  };

  /** CPI medio a partir del tiempo medido */
  T.cpiMedido = (t, f, ic) => t * f / ic;

  /** CPI de las instrucciones restantes, conocidos el CPI medio y las demás clases */
  T.cpiResto = function (medio, conocidas) {
    const pct = conocidas.reduce((s, c) => s + c.pct, 0), resto = 100 - pct;
    if (!(resto > 1e-9)) throw new Error('No queda ninguna instrucción para las demás: las clases conocidas ya suman el 100 %.');
    const x = (medio * 100 - conocidas.reduce((s, c) => s + c.pct * c.cpi, 0)) / resto;
    if (x < -1e-9) throw new Error('Con esos datos el CPI del resto saldría negativo: las clases conocidas ya gastan más ciclos que el CPI medio.');
    return { pct: resto, cpi: Math.max(0, x) };
  };

  /** Acelerar «factor» veces la clase i. Compara Amdahl bien hecho (fracción de tiempo) con el error habitual */
  T.acelerarClase = function (clases, i, factor, maq) {
    T.pide(factor, 'El factor de mejora', 1e-6);
    const a = T.porClases(clases, maq);
    const b = T.porClases(clases.map((c, k) => k === i ? { ...c, cpi: c.cpi / factor } : c), maq);
    return { base: a, nueva: b, S: a.t / b.t, ahorro: a.t - b.t, fracT: a.filas[i].fracT, fracI: clases[i].pct / 100, Smal: T.amdahl(clases[i].pct / 100, factor) };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
