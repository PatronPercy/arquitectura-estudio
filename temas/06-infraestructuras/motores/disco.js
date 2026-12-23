/* Disco magnético: Tacceso = n·Tbúsqueda + Tlatencia + Ttransferencia (L6_2 · 11), y comparación con SSD. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; AE.m = AE.m || {};
  const D = AE.m.disco06 = {};

  const pos = (v, que) => { if (!(v > 0) || !Number.isFinite(v)) throw new Error(`${que} tiene que ser un número mayor que 0.`); };
  const nat = (v, que) => { if (!(v >= 0) || !Number.isFinite(v)) throw new Error(`${que} no puede ser negativo.`); };

  /** Un acceso a «sectores» sectores seguidos tras desplazar la cabeza n pistas. Tiempos en ms.
   *  Si ocupan más de una pista, cada pista de más cuesta un salto de una pista y ninguna latencia (suposición). */
  D.acceso = function ({ rpm, spt, tb, n, sectores = 1 }) {
    pos(rpm, 'La velocidad de giro'); pos(spt, 'El número de sectores por pista'); nat(tb, 'El tiempo de búsqueda por pista'); nat(n, 'El número de pistas'); pos(sectores, 'El número de sectores');
    const vuelta = 60000 / rpm, tsector = vuelta / spt, pistas = Math.ceil(sectores / spt);
    const busqueda = n * tb, latencia = vuelta / 2, transferencia = sectores * tsector, saltos = (pistas - 1) * tb;
    return { vuelta, tsector, pistas, busqueda, latencia, transferencia, saltos, total: busqueda + latencia + transferencia + saltos };
  };

  /** La lectura larga usa una sola superficie: desde la pista «desde» hacia las de número mayor.
   *  Lanza un error con mensaje si la búsqueda o la lectura no caben. */
  D.cabe = function ({ pistas, spt, desde, sectores, busqueda = 0 }) {
    const num = x => x.toLocaleString('es-ES');
    if (desde >= pistas) throw new Error(`Las pistas van de 0 a ${num(pistas - 1)}.`);
    if (busqueda > pistas - 1) throw new Error(`La búsqueda no cabe en el disco: entre la primera y la última pista hay ${num(pistas - 1)}.`);
    const quedan = (pistas - desde) * spt;
    if (sectores > quedan) throw new Error(`La lectura no cabe en el disco: son ${num(sectores)} sectores y desde la pista ${num(desde)} quedan ${num(quedan)} en esta superficie.`);
  };

  /** Leer «bytes» de una vez (secuencial) o a trozos de «porAcceso» sectores repartidos (aleatorio) */
  D.compara = function ({ rpm, spt, tb, n, sector, bytes, porAcceso = 1, nMedio }) {
    pos(sector, 'El tamaño de sector'); pos(bytes, 'El tamaño a leer'); pos(porAcceso, 'Los sectores por acceso');
    const sectores = Math.ceil(bytes / sector), accesos = Math.ceil(sectores / porAcceso);
    const sec = D.acceso({ rpm, spt, tb, n, sectores }), uno = D.acceso({ rpm, spt, tb, n: nMedio, sectores: porAcceso });
    const ale = accesos * uno.total;
    return { sectores, accesos, secuencial: sec.total, aleatorio: ale, detalleSec: sec, detalleUno: uno, veces: ale / sec.total, mbsSec: bytes / sec.total / 1000, mbsAle: bytes / ale / 1000, iops: 1000 / uno.total };
  };

  /** Capacidad en bytes */
  D.capacidad = ({ superficies, pistas, spt, sector }) => superficies * pistas * spt * sector;

  /** Cifras de la tabla de L6_2 · 17. Latencias en µs, el intervalo completo. */
  D.TABLA = [
    { t: 'HDD mecánico', bus: 'SATA 3.0', mbs: 150, iops: 200, lat: '5–10 ms', colas: '1 cola (32)' },
    { t: 'SSD SATA (AHCI)', bus: 'SATA 3.0', mbs: 550, iops: 95000, lat: '100–300 µs', colas: '1 cola (32)' },
    { t: 'SSD NVMe (PCIe 4.0)', bus: 'PCIe 4.0 x4', mbs: 7000, iops: 1000000, lat: '15–20 µs', colas: '65.535 colas' },
  ];
  /** Tiempo en segundos con los datos de la tabla: secuencial por ancho de banda, aleatorio por IOPS de 4 KB (4096 bytes) */
  D.porTabla = (x, bytes) => { pos(bytes, 'El tamaño a leer'); return { secuencial: bytes / (x.mbs * 1e6), aleatorio: Math.ceil(bytes / 4096) / x.iops }; };
})(typeof globalThis !== 'undefined' ? globalThis : this);
