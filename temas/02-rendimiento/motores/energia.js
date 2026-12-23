/* Potencia y energía en CMOS, comparación de dos sistemas, núcleos heterogéneos y DVFS.
   Unidades: capacidad conmutada en nF, voltaje en V, frecuencia en GHz, corriente en A. Así ½·C·V²·f sale en vatios. */
(function (g) {
  'use strict';
  const T = g.AE.m.t02;

  T.energiaConm = (C, V) => 0.5 * C * V * V;          // nJ por conmutación
  T.potDinamica = (C, V, f) => 0.5 * C * V * V * f;   // W
  T.potEstatica = (I, V) => I * V;                    // W

  /** s: {C, V, f, I} y además «ciclos» (miles de millones: trabajo fijo) o «t» (segundos: tiempo fijo) */
  T.sistema = function (s) {
    T.pide(s.C, 'La capacidad', 0); T.pide(s.V, 'El voltaje', 1e-6); T.pide(s.f, 'La frecuencia', 1e-6); T.pide(s.I, 'La corriente estática', 0);
    const pd = T.potDinamica(s.C, s.V, s.f), ps = T.potEstatica(s.I, s.V), p = pd + ps;
    const t = s.ciclos != null ? T.pide(s.ciclos, 'El número de ciclos', 1e-9) / s.f : T.pide(s.t, 'El tiempo', 1e-9);
    return { pd, ps, p, t, ed: pd * t, es: ps * t, e: p * t, edp: p * t * t };
  };

  /** Factores relativos al cambiar el voltaje (kv) y la frecuencia (kf) respecto a la situación inicial */
  T.escala = function (kv, kf) {
    T.pide(kv, 'El factor de voltaje', 1e-6); T.pide(kf, 'El factor de frecuencia', 1e-6);
    return { econm: kv * kv, pd: kv * kv * kf, tcpu: 1 / kf, ecpu: kv * kv, etfijo: kv * kv * kf };
  };

  /** Núcleos con distinto voltaje. usos: [{v: voltaje relativo, t: % del tiempo}]. n: núcleos del original ocupados */
  T.nucleos = function (usos, n = 1) {
    usos.forEach(u => { T.pide(u.v, 'El voltaje relativo', 0); T.pide(u.t, 'El porcentaje de tiempo', 0, 100); });
    T.pide(n, 'Los núcleos ocupados en el original', 1);
    const nuevo = usos.reduce((s, u) => s + u.t / 100 * u.v * u.v, 0);
    return { nuevo, original: n, frac: nuevo / n };
  };

  /* ── DVFS. Todo relativo a la situación de partida (frecuencia 1, potencia total del procesador 1) ──
     est: parte estática de la potencia del procesador (0 a 1)   vmin: voltaje mínimo
     resto: potencia del resto del equipo mientras la tarea corre   reposo: potencia del equipo al terminar
     plazo: tiempo disponible, en múltiplos del tiempo a frecuencia 1
     Modelo: V = max(vmin, x), corriente estática constante, tiempo = 1/x. */
  T.dvfsPunto = function (c, x) {
    const V = Math.max(c.vmin, x), pd = (1 - c.est) * V * V * x, ps = c.est * V, t = 1 / x;
    const ed = pd * t, es = ps * t, er = c.resto * t, eo = c.reposo * Math.max(0, c.plazo - t);
    return { x, V, t, pd, ps, p: pd + ps + c.resto, ed, es, er, eo, e: ed + es + er + eo };
  };
  T.dvfs = function (c) {
    T.pide(c.est, 'La parte estática', 0, 1); T.pide(c.vmin, 'El voltaje mínimo', 0.05, 1); T.pide(c.fmin, 'La frecuencia mínima', 0.05, 1);
    T.pide(c.resto, 'La potencia del resto', 0); T.pide(c.reposo, 'La potencia en reposo', 0); T.pide(c.plazo, 'El plazo', 1);
    const lo = Math.max(c.fmin, 1 / c.plazo), N = 2000;
    let mejor = null;
    const prueba = x => { const q = T.dvfsPunto(c, Math.min(1, Math.max(lo, x))); if (!mejor || q.e < mejor.e - 1e-12) mejor = q; };
    for (let i = 0; i <= N; i++) prueba(lo + (1 - lo) * i / N);
    prueba(c.vmin);                                   // el codo de la curva
    const paso = (1 - lo) / N, x0 = mejor.x;          // y se afina alrededor del mejor
    for (let i = -100; i <= 100; i++) prueba(x0 + paso * i / 100);
    const curva = Array.from({ length: 41 }, (_, i) => T.dvfsPunto(c, lo + (1 - lo) * i / 40));
    return { lo, mejor, curva, tope: T.dvfsPunto(c, 1), minimo: T.dvfsPunto(c, lo) };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
