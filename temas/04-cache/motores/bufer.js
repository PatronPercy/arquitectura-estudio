/* Búfer de escritura con y sin mezcla (L4_3 · 12 a 14), palabra crítica y reinicio temprano (L4_3 · 11)
   y caché no bloqueante (L4_3 · 10). */
(function (g) {
  'use strict';
  const m = g.AE.m;

  /** ops: [{w, dir}]. La CPU lanza una por ciclo. La entrada más antigua tarda «vaciado» ciclos en salir y,
   *  mientras está en el búfer, admite mezcla. Sin mezcla, cada entrada guarda una sola palabra.
   *  origen: una dirección donde empieza una línea (la figura de clase empieza una en 100). */
  m.bufer = function (ops, { entradas = 4, palabras = 4, palabra = 8, vaciado = 10, mezcla = true, origen = 0 }) {
    const ancho = mezcla ? palabras * palabra : palabra, resto = origen % ancho;
    let t = 0, cola = [], sale = 0, paradas = 0, transacciones = 0, maximo = 0;
    const purga = () => { while (cola.length && sale <= t) { cola.shift(); transacciones++; sale = cola.length ? sale + vaciado : 0; } };
    const foto = () => cola.map(e => ({ base: e.base, validas: e.validas.slice(), dirs: e.dirs.slice() }));
    const pasos = ops.map(op => {
      t++; purga();
      const base = Math.floor((op.dir - resto) / ancho) * ancho + resto, j = Math.floor((op.dir - base) / palabra);
      let accion, parada = 0;
      if (!op.w) accion = cola.some(e => op.dir >= e.base && op.dir < e.base + ancho && e.validas[Math.floor((op.dir - e.base) / palabra)]) ? 'reenvia' : 'lee';
      else {
        let e = mezcla ? cola.find(x => x.base === base) : null;
        if (e) accion = 'mezcla';
        else {
          if (cola.length >= entradas) { parada = sale - t; paradas += parada; t = sale; purga(); }
          e = { base, validas: Array(mezcla ? palabras : 1).fill(false), dirs: [] };
          if (!cola.length) sale = t + vaciado;
          cola.push(e); accion = 'nueva';
        }
        e.validas[j] = true; e.dirs[j] = op.dir;
        maximo = Math.max(maximo, cola.length);
      }
      return { ...op, ciclo: t, base, accion, parada, cola: foto(), transacciones, paradas };
    });
    const fin = cola.length ? sale + (cola.length - 1) * vaciado : t;
    return { pasos, paradas, transacciones: transacciones + cola.length, maximo, ciclos: Math.max(t, fin), ancho };
  };

  /** Ciclos que espera la CPU por una palabra. «pedida» empieza en 1. */
  m.llegada = function ({ palabras, latencia, porPalabra, pedida }) {
    const orden = Array.from({ length: palabras }, (_, i) => i + 1);
    return {
      completo: latencia + palabras * porPalabra, temprano: latencia + pedida * porPalabra, critica: latencia + porPalabra,
      orden, ordenCritica: [pedida, ...orden.filter(x => x !== pedida)],
    };
  };

  /** Accesos independientes, uno nuevo por ciclo. seq: array de true (acierto) / false (fallo).
   *  pendientes: 0 = bloqueante; 1 = acierto bajo fallo; 2 o más = fallo bajo fallo. */
  m.noBloqueante = function (seq, { penalizacion, pendientes }) {
    let t = 0, enVuelo = [], fin = 0;
    const accesos = seq.map(acierto => {
      t++;
      enVuelo = enVuelo.filter(x => x >= t);
      if (pendientes === 0 && enVuelo.length) { t = Math.max(...enVuelo) + 1; enVuelo = []; }
      else if (!acierto && pendientes > 0 && enVuelo.length >= pendientes) { enVuelo.sort((a, b) => a - b); t = enVuelo[enVuelo.length - pendientes] + 1; enVuelo = enVuelo.filter(x => x >= t); }
      const hasta = acierto ? t : t + penalizacion;
      if (!acierto) enVuelo.push(hasta);
      fin = Math.max(fin, hasta);
      return { acierto, ini: t, fin: hasta };
    });
    return { accesos, total: fin };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
