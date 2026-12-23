/* MTTF, MTTR, FIT, disponibilidad y composición en serie y en paralelo */
(function (g) {
  'use strict';
  const T = g.AE.m.t02;
  const HORAS_ANIO = T.HORAS_ANIO = 8760;

  T.mttfDeFit = fit => 1e9 / T.pide(fit, 'El FIT', 1e-9);      // horas
  T.fitDeMttf = mttf => 1e9 / T.pide(mttf, 'El MTTF', 1e-9);
  T.disponibilidad = (mttf, mttr) => { T.pide(mttf, 'El MTTF', 1e-9); T.pide(mttr, 'El MTTR', 0); return mttf / (mttf + mttr); };
  T.caidaAnual = a => (1 - a) * HORAS_ANIO;                    // horas sin servicio en un año de 365 días
  T.costeCaida = (a, ventas) => (1 - a) * ventas;
  T.serie = as => as.reduce((p, a) => p * a, 1);
  T.paralelo = as => 1 - as.reduce((p, a) => p * (1 - a), 1);

  /** etapas: [[{t, a}…]…]. Las etapas van en serie y los componentes de una etapa, en paralelo.
   *  Cada componente lleva «a» (0 a 1) o bien «mttf» y «mttr» en horas. Con «horas» y mttf calcula también R(t). */
  T.compuesto = function (etapas, horas) {
    if (!etapas.length || etapas.some(e => !e.length)) throw new Error('Cada etapa necesita al menos un componente.');
    let conR = horas != null;
    const det = etapas.map(e => {
      const cs = e.map(c => {
        const a = c.mttf != null ? T.disponibilidad(c.mttf, c.mttr) : T.pide(c.a, `La disponibilidad de «${c.t}»`, 0, 1);
        let r = null;
        if (c.mttf != null && horas != null) r = Math.exp(-T.pide(horas, 'El tiempo', 0) / c.mttf);
        else conR = false;
        return { ...c, a, r };
      });
      return { cs, a: T.paralelo(cs.map(c => c.a)), r: cs.every(c => c.r != null) ? T.paralelo(cs.map(c => c.r)) : null };
    });
    const a = T.serie(det.map(e => e.a));
    return { etapas: det, a, caida: T.caidaAnual(a), r: conR ? T.serie(det.map(e => e.r)) : null };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
