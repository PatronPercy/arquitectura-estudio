/* Invalidación frente a actualización (boletín Coherencia 1). Sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {};
  AE.m = AE.m || {};
  const mp = AE.m.mp = AE.m.mp || {};

  /** «P C P C», «PPPPPCCCCC», «P C1 C2 P»: P escribe el productor; C, C2, C3 leen consumidores */
  mp.patron = function (texto) {
    const t = String(texto).toUpperCase().replace(/(→|->|,|;|\s)+/g, ' ').trim();
    const xs = t.match(/P|C\d?|\S/g) || [];
    const malo = xs.find(x => !/^(P|C\d?)$/.test(x));
    if (malo) throw new Error(`Patrón: no entiendo «${malo}». Usa P (escribe el productor) y C, C2 o C3 (lee un consumidor).`);
    if (!xs.length) throw new Error('Escribe un patrón, por ejemplo «P C P C».');
    if (xs.length > 60) throw new Error('Como mucho 60 accesos.');
    return xs.map(x => x === 'C' ? 'C1' : x);
  };

  mp.trafico = function ({ patron, actualizacion = 4, invalidacion = 1, fallo = 4, copias = true }) {
    const xs = mp.patron(patron), cons = [...new Set(xs.filter(x => x !== 'P'))];
    const valida = new Map(cons.map(c => [c, copias]));
    let a = 0, i = 0, nA = 0, nI = 0, nF = 0;
    const filas = xs.map(x => {
      let ca = 0, ci = 0, qa = '', qi = '';
      if (x === 'P') {
        ca = actualizacion; qa = 'actualización'; nA++;
        if ([...valida.values()].some(Boolean)) { ci = invalidacion; qi = 'invalidación'; nI++; cons.forEach(c => valida.set(c, false)); }
        else qi = 'sin mensaje: no queda ninguna otra copia';
      } else {
        if (!valida.get(x)) { ci = fallo; qi = 'fallo de caché'; nF++; valida.set(x, true); } else qi = 'acierto';
        qa = 'acierto';
      }
      // con actualización las copias no se invalidan: solo falla la primera lectura si no había copia
      return { x, ca, ci, qa, qi };
    });
    if (!copias) { const vistos = new Set(); filas.forEach(f => { if (f.x !== 'P' && !vistos.has(f.x)) { vistos.add(f.x); f.ca = fallo; f.qa = 'fallo de caché (primera vez)'; } }); }
    filas.forEach(f => { a += f.ca; i += f.ci; f.ta = a; f.ti = i; });
    return { filas, actualizacion: a, invalidacion: i, actualizaciones: nA, invalidaciones: nI, fallos: nF };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
