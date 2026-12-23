/* Núcleo de las cachés: geometría, campos de la dirección, una caché que decide acierto o fallo
   y la traza paso a paso con la clase de cada fallo. Sin DOM. */
(function (g) {
  'use strict';
  const { AE } = g;
  const m = AE.m = AE.m || {};
  const potencia = x => Number.isInteger(x) && x > 0 && Number.isInteger(Math.log2(x));
  const hex = (x, cifras = 1) => '0x' + x.toString(16).toUpperCase().padStart(cifras, '0');
  m.hex = hex;

  /** 49152 → «48 KiB» */
  m.tamTexto = b => b >= 1048576 && b % 1048576 === 0 ? b / 1048576 + ' MiB' : b >= 1024 && b % 256 === 0 ? String(b / 1024).replace('.', ',') + ' KiB' : b + ' B';

  /** geometria({tam, linea, vias}). vias = 'total' (o 0) para totalmente asociativa. Lanza un Error con mensaje claro. */
  m.geometria = function ({ tam, linea, vias }, nombre = 'La caché') {
    if (!potencia(linea)) throw new Error(`${nombre}: el tamaño de línea tiene que ser una potencia de 2.`);
    if (!Number.isInteger(tam) || tam < linea) throw new Error(`${nombre}: la capacidad tiene que ser un número entero de bytes, al menos una línea.`);
    if (tam % linea) throw new Error(`${nombre}: la capacidad tiene que ser múltiplo del tamaño de línea.`);
    const lineas = tam / linea, v = vias === 'total' || +vias === 0 ? lineas : Number(vias);
    if (!Number.isInteger(v) || v < 1) throw new Error(`${nombre}: el número de vías tiene que ser un entero positivo.`);
    if (v > lineas) throw new Error(`${nombre}: hay ${v} vías, pero solo ${lineas} líneas.`);
    if (lineas % v) throw new Error(`${nombre}: ${lineas} líneas no se reparten en conjuntos de ${v} vías.`);
    const conj = lineas / v;
    if (!potencia(conj)) throw new Error(`${nombre}: salen ${conj} conjuntos y tienen que ser una potencia de 2.`);
    return { tam, linea, vias: v, lineas, conj, bd: Math.log2(linea), bi: Math.log2(conj) };
  };

  /** Lee «1024», «32K», «32 KiB», «1,25 MB». Devuelve bytes. */
  m.tamano = function (s, nombre = 'La capacidad') {
    const q = String(s).trim().toLowerCase().match(/^(\d+(?:[.,]\d+)?)\s*(b|k|kb|kib|m|mb|mib)?$/);
    const x = q ? Number(q[1].replace(',', '.')) * (/^k/.test(q[2] || '') ? 1024 : /^m/.test(q[2] || '') ? 1048576 : 1) : NaN;
    if (!Number.isInteger(x) || x <= 0 || x > 2 ** 30) throw new Error(`${nombre}: escribe los bytes, como 1024, 32K o 1M (hasta 1 GiB).`);
    return x;
  };
  /** 655360 / 7340032 → «5/56» */
  m.fraccion = function (a, b) {
    if (!b) return '0';
    let x = a, y = b; while (y) [x, y] = [y, x % y];
    return b / x === 1 ? String(a / x) : `${a / x}/${b / x}`;
  };

  /** Lee «0x3A7C», «14972» o «0b1010». */
  m.direccion = function (s) {
    const t = String(s).trim().replace(/_/g, '');
    const x = /^0x[0-9a-f]+$/i.test(t) ? parseInt(t.slice(2), 16) : /^0b[01]+$/i.test(t) ? parseInt(t.slice(2), 2) : /^\d+$/.test(t) ? Number(t) : NaN;
    if (!Number.isSafeInteger(x)) throw new Error(`«${s}» no es una dirección. Escribe un número, en decimal o en hexadecimal con 0x.`);
    return x;
  };

  /** Divide una dirección en etiqueta, índice y desplazamiento. No usa operadores de bits: sirven direcciones de más de 32. */
  m.partir = function (dir, geo, bits) {
    if (!Number.isInteger(bits) || bits < 1 || bits > 52) throw new Error('La dirección tiene que tener entre 1 y 52 bits.');
    if (bits < geo.bd + geo.bi) throw new Error(`Con ${bits} bits no caben los ${geo.bd} de desplazamiento y los ${geo.bi} de índice.`);
    if (dir >= 2 ** bits) throw new Error(`La dirección ${hex(dir)} no cabe en ${bits} bits.`);
    const bloque = Math.floor(dir / geo.linea), desp = dir % geo.linea, indice = bloque % geo.conj, etiqueta = Math.floor(bloque / geo.conj), bt = bits - geo.bd - geo.bi;
    const bin = dir.toString(2).padStart(bits, '0');
    return { dir, bloque, desp, indice, etiqueta, bt, bin: { todo: bin, e: bin.slice(0, bt), i: bin.slice(bt, bt + geo.bi), d: bin.slice(bt + geo.bi) } };
  };

  /** Caché de un nivel. cfg: {tam, linea, vias, reemplazo:'lru'|'fifo'|'azar', semilla, wb, asigna}
   *  acceso(dir, escribe) devuelve true si acierta y deja en el objeto lo que ha pasado. */
  m.Cache = class {
    constructor(cfg, nombre) {
      const geo = this.geo = m.geometria(cfg, nombre);
      this.reemplazo = cfg.reemplazo || 'lru'; this.wb = cfg.wb !== false; this.asigna = cfg.asigna !== false;
      this.azar = AE.azar(cfg.semilla == null ? 1 : cfg.semilla);
      this.bl = new Float64Array(geo.lineas).fill(-1); this.sucia = new Uint8Array(geo.lineas); this.marca = new Float64Array(geo.lineas); this.reloj = 0;
    }
    /** Posición de un bloque o -1 */
    buscar(bloque) {
      const v = this.geo.vias, ini = (bloque % this.geo.conj) * v;
      for (let k = ini; k < ini + v; k++) if (this.bl[k] === bloque) return k;
      return -1;
    }
    acceso(dir, escribe) {
      const geo = this.geo, v = geo.vias, bloque = Math.floor(dir / geo.linea), conj = bloque % geo.conj, ini = conj * v;
      this.bloque = bloque; this.conj = conj; this.victima = -1; this.victimaSucia = false; this.relleno = false; this.alNivelInferior = false; this.via = -1;
      let libre = -1;
      for (let k = ini; k < ini + v; k++) {
        const b = this.bl[k];
        if (b === bloque) {
          this.via = k - ini;
          if (this.reemplazo === 'lru') this.marca[k] = ++this.reloj;
          if (escribe) { if (this.wb) this.sucia[k] = 1; else this.alNivelInferior = true; }
          return true;
        }
        if (b === -1 && libre < 0) libre = k;
      }
      if (escribe && !this.asigna) { this.alNivelInferior = true; return false; }
      let k = libre;
      if (k < 0) {
        if (this.reemplazo === 'azar') k = ini + Math.floor(this.azar() * v);
        else { k = ini; for (let j = ini + 1; j < ini + v; j++) if (this.marca[j] < this.marca[k]) k = j; }
        this.victima = this.bl[k]; this.victimaSucia = this.sucia[k] === 1;
      }
      this.bl[k] = bloque; this.marca[k] = ++this.reloj; this.sucia[k] = escribe && this.wb ? 1 : 0; this.relleno = true; this.via = k - ini;
      if (escribe && !this.wb) this.alNivelInferior = true;
      return false;
    }
    /** Contenido de un conjunto, de la vía 0 a la última. «orden»: 1 = próxima candidata a salir. */
    conjunto(c) {
      const v = this.geo.vias, ini = c * v, vivos = [];
      for (let k = ini; k < ini + v; k++) if (this.bl[k] !== -1) vivos.push(this.marca[k]);
      vivos.sort((a, b) => a - b);
      return Array.from({ length: v }, (_, j) => { const k = ini + j; return this.bl[k] === -1 ? null : { bloque: this.bl[k], etiqueta: Math.floor(this.bl[k] / this.geo.conj), sucia: this.sucia[k] === 1, orden: vivos.indexOf(this.marca[k]) + 1 }; });
    }
    sucias() { let n = 0; for (let k = 0; k < this.sucia.length; k++) if (this.sucia[k] && this.bl[k] !== -1) n++; return n; }
  };

  /** Lee una secuencia: «R 0x10, W 32» o una por línea. Sin letra es una lectura. */
  m.leeAccesos = function (txt, max = 300) {
    const trozos = String(txt).split(/[\n,;]+/).map(s => s.replace(/(#|\/\/).*/, '').trim()).filter(Boolean);
    if (!trozos.length) throw new Error('Escribe al menos un acceso, por ejemplo «R 0x40».');
    if (trozos.length > max) throw new Error(`Como máximo ${max} accesos.`);
    return trozos.map((s, i) => {
      const q = s.match(/^(?:([RWLE])\s*[: ]\s*)?(\S+)$/i);
      if (!q) throw new Error(`Acceso ${i + 1}: no entiendo «${s}». Escribe R o W y la dirección.`);
      return { w: !!q[1] && /[WE]/i.test(q[1]), dir: m.direccion(q[2]) };
    });
  };

  /** Traza de una secuencia de accesos.
   *  La clase de cada fallo se decide comparando con una caché totalmente asociativa LRU del mismo tamaño:
   *  obligatorio si el bloque nunca había estado en la caché; conflicto si la totalmente asociativa acertaría; si no, capacidad. */
  m.traza = function (accesos, cfg, { bits = 32, palabra = 4 } = {}) {
    if (palabra > cfg.linea) throw new Error('El dato de cada acceso no puede ser mayor que la línea.');
    const c = new m.Cache(cfg), ref = new m.Cache({ ...cfg, vias: 'total', reemplazo: 'lru' }), cargados = new Set(), usados = new Set();
    const tot = { accesos: 0, lecturas: 0, escrituras: 0, fallos: 0, obligatorios: 0, capacidad: 0, conflicto: 0, leidos: 0, escritos: 0, expulsiones: 0, postEscrituras: 0 };
    const pasos = accesos.map((a, n) => {
      const p = m.partir(a.dir, c.geo, bits), acierto = c.acceso(a.dir, a.w), refAcierta = ref.acceso(a.dir, a.w);
      let clase = null;
      if (!acierto) clase = !cargados.has(p.bloque) ? 'obligatorio' : refAcierta && c.geo.conj > 1 ? 'conflicto' : 'capacidad';
      if (c.relleno) cargados.add(p.bloque);
      usados.add(p.indice);
      const leidos = c.relleno ? c.geo.linea : 0, post = c.victimaSucia ? c.geo.linea : 0, directo = c.alNivelInferior ? palabra : 0;
      tot.accesos++; a.w ? tot.escrituras++ : tot.lecturas++;
      if (!acierto) { tot.fallos++; tot[clase === 'obligatorio' ? 'obligatorios' : clase]++; }
      tot.leidos += leidos; tot.escritos += post + directo; if (c.victima >= 0) tot.expulsiones++; if (post) tot.postEscrituras++;
      return { n: n + 1, ...a, ...p, acierto, clase, via: c.via, victima: c.victima < 0 ? null : { bloque: c.victima, etiqueta: Math.floor(c.victima / c.geo.conj), sucia: c.victimaSucia }, relleno: c.relleno, leidos, post, directo, sucia: c.via >= 0 && c.sucia[p.indice * c.geo.vias + c.via] === 1, foto: c.conjunto(p.indice), tot: { ...tot } };
    });
    return { geo: c.geo, pasos, tot: { ...tot, sucias: c.sucias(), tasa: tot.fallos / tot.accesos }, conjuntos: [...usados].sort((a, b) => a - b) };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
