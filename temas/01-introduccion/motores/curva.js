/* Curva de crecimiento anual de la diapositiva 5. Sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; AE.m = AE.m || {};

  /** Tramos de la gráfica de L1_1 · 5. Los límites son aproximados, leídos de la figura. */
  AE.m.REV_TRAMOS = [[1978, 1986, 0.25], [1986, 2003, 0.52], [2003, 2011, 0.23], [2011, 2015, 0.12], [2015, 2018, 0.035]];
  AE.m.revTasa = anio => { const t = AE.m.REV_TRAMOS.find(x => anio >= x[0] && anio < x[1]); if (!t) throw new Error('La gráfica solo llega de 1978 a 2018.'); return t[2]; };
  /** Años que tarda en doblarse algo que crece una fracción r al año */
  AE.m.revDoblar = r => Math.log(2) / Math.log(1 + r);
  /** Crecimiento acumulado entre dos años: una fila por año */
  AE.m.revCurva = function (desde, hasta) {
    if (!Number.isInteger(desde) || !Number.isInteger(hasta) || desde < 1978 || hasta > 2018) throw new Error('Elige años enteros entre 1978 y 2018.');
    if (hasta <= desde) throw new Error('El año final tiene que ser posterior al inicial.');
    const filas = [];
    let factor = 1;
    for (let a = desde; a < hasta; a++) { const r = AE.m.revTasa(a); factor *= 1 + r; filas.push({ de: a, a: a + 1, tasa: r, factor }); }
    return { filas, factor };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
