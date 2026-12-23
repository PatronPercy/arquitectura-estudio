/* Bus: triestado, un solo emisor, arbitraje, envío y recepción, y ancho de banda (L6_2 · 2 a 6). */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; AE.m = AE.m || {};
  const B = AE.m.bus06 = {};

  /** valores: cadenas de bits iguales de largas; activos: qué triestados están abiertos.
   *  Cada línea del bus queda en 0, 1, Z (nadie la maneja) o X (dos emisores a la vez). */
  B.triestado = function (valores, activos) {
    const ancho = valores[0].length;
    for (const v of valores) if (!/^[01]+$/.test(v) || v.length !== ancho) throw new Error('Cada dispositivo necesita el mismo número de bits, solo ceros y unos.');
    if (ancho > 16) throw new Error('Como mucho 16 líneas, para que se vea bien.');
    const emisores = activos.map((a, i) => a ? i : -1).filter(i => i >= 0);
    const lineas = Array.from({ length: ancho }, (_, j) => {
      if (!emisores.length) return 'Z';
      if (emisores.length === 1) return valores[emisores[0]][j];
      const s = new Set(emisores.map(i => valores[i][j]));
      return s.size === 1 ? valores[emisores[0]][j] : 'X';
    });
    return { emisores, lineas, estado: emisores.length === 0 ? 'libre' : emisores.length === 1 ? 'ok' : 'conflicto', choques: lineas.filter(x => x === 'X').length };
  };

  /** pide[i] = transferencias que quiere hacer el dispositivo i. Una por ciclo y un solo dueño por ciclo.
   *  «fija»: gana el de número más bajo. «turno»: se empieza a mirar tras el último atendido.
   *  Las políticas no vienen en las diapositivas. */
  B.arbitraje = function (pide, politica) {
    if (pide.some(x => !Number.isInteger(x) || x < 0 || x > 8)) throw new Error('Cada dispositivo pide de 0 a 8 transferencias.');
    const q = pide.slice(), ciclos = [], fin = pide.map(() => 0); let ultimo = -1;
    while (q.some(x => x > 0)) {
      let gana = -1;
      for (let k = 0; k < q.length && gana < 0; k++) { const i = politica === 'turno' ? (ultimo + 1 + k) % q.length : k; if (q[i] > 0) gana = i; }
      const piden = q.map((x, i) => x > 0 ? i : -1).filter(i => i >= 0);
      q[gana]--; ultimo = gana; ciclos.push({ gana, piden, esperan: piden.filter(i => i !== gana), quedan: q.slice() });
      if (!q[gana]) fin[gana] = ciclos.length;
    }
    return { ciclos, fin };
  };

  /** Pasos de un envío o de una recepción (L6_2 · 6). Cada paso dice quién maneja cada grupo de líneas. */
  B.transaccion = function ({ tipo, ack, espera = 2, dato = '', dir = '' }) {
    const P = [], paso = (t, txt, l = {}) => P.push({ t, txt, direcciones: l.direcciones || null, datos: l.datos || null, control: l.control || null });
    const A = 'A', Bm = 'B';
    paso('Bus libre', 'Nadie maneja las líneas: todos los triestados están cerrados.');
    paso('Obtener el bus', 'A pide el bus y el árbitro se lo concede. Los demás esperan.', { control: { de: A, v: 'petición y concesión' } });
    if (tipo === 'envio') {
      paso('Transferir los datos', 'A abre su triestado y pone los datos en el bus. B los toma.', { datos: { de: A, v: dato }, control: { de: A, v: 'escritura' } });
      if (ack) paso('Asentimiento (ACK)', 'B confirma que ha recibido los datos.', { control: { de: Bm, v: 'ACK' } });
    } else {
      paso('Enviar la dirección', 'A pone en el bus la dirección de los datos que quiere.', { direcciones: { de: A, v: dir }, control: { de: A, v: 'lectura' } });
      for (let i = 1; i <= espera; i++) paso(`Esperar ${i} de ${espera}`, 'B busca los datos. A tiene que esperar.');
      paso('B envía los datos', 'B pone los datos en el bus y A los toma.', { datos: { de: Bm, v: dato }, control: { de: Bm, v: 'datos válidos' } });
      if (ack) paso('Asentimiento (ACK)', 'A confirma que ha recibido los datos.', { control: { de: A, v: 'ACK' } });
    }
    paso('Liberar el bus', 'Se cierran los triestados. Otro dispositivo puede pedir el bus.');
    return P;
  };

  const pos = (v, que) => { if (!(v > 0) || !Number.isFinite(v)) throw new Error(`${que} tiene que ser un número mayor que 0.`); };
  /** Ancho de banda en MB/s (1 MB = 10⁶ bytes) */
  B.paralelo = ({ bits, mhz, porCiclo = 1 }) => { pos(bits, 'La anchura'); pos(mhz, 'La frecuencia'); pos(porCiclo, 'Las transferencias por ciclo'); return bits * mhz * porCiclo / 8; };
  B.serie = ({ gbps, lineas = 1, util = 100 }) => { pos(gbps, 'La velocidad de línea'); pos(lineas, 'El número de líneas'); pos(util, 'El porcentaje útil'); if (util > 100) throw new Error('El porcentaje útil no puede pasar de 100.'); return gbps * 1000 * lineas * (util / 100) / 8; };
  /** Tiempo en ms para mover «bytes» a «mbs» MB/s */
  B.tiempo = (bytes, mbs) => bytes / (mbs * 1000);
  /** Turnos de línea para una operación: en paralelo van a la vez; en serie, uno detrás de otro (L6_2 · 5) */
  B.turnos = ({ dir, datos, control }) => ({ paralelo: 1, serie: dir + datos + control, lineas: dir + datos + control });
})(typeof globalThis !== 'undefined' ? globalThis : this);
