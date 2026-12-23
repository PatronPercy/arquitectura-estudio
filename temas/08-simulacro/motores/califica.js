/* Corrección y puntuación del simulacro. Sin DOM.
   Una cuestión tiene partes (apartados) con sus puntos. Cada parte es de casillas, de cronograma o de tabla.
   Las respuestas son un objeto plano {clave: texto}. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {};
  AE.m = AE.m || {};
  const E = AE.m.ex08 = AE.m.ex08 || {};

  /* ── lectura de una casilla ──
     Se admite lo que se escribe con normalidad: «2501 ciclos de reloj», «28.650 € al año», «S ≈ 1,14», «dos».
     Lo que no se entiende no vale: una palabra desconocida, otra unidad o dos números («4 o 5») son un fallo. */
  const PALABRAS = {};
  'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve treinta'.split(' ').forEach((w, i) => { PALABRAS[w] = i; PALABRAS[w.normalize('NFD').replace(/[\u0300-\u036f]/g, '')] = i; });
  Object.assign(PALABRAS, { un: 1, una: 1, ninguno: 0, ninguna: 0 });
  const TIEMPO = { ns: 1e-9, us: 1e-6, 'µs': 1e-6, 'μs': 1e-6, microsegundo: 1e-6, microsegundos: 1e-6, ms: 1e-3, milisegundo: 1e-3, milisegundos: 1e-3, s: 1, seg: 1, segundo: 1, segundos: 1, min: 60, minuto: 60, minutos: 60, h: 3600, hora: 3600, horas: 3600, 'día': 86400, dia: 86400, 'días': 86400, dias: 86400 };
  const MULT = { mil: 1e3, 'millón': 1e6, millon: 1e6, millones: 1e6 };
  const DINERO = ['€', 'euro', 'euros', 'eur'];
  /** Palabras que acompañan a un número sin cambiarlo */
  const RELLENO = new Set(('ciclo ciclos reloj de del en por al año años anual anuales b byte bytes bit bits vía vías via vias núcleo núcleos nucleo nucleos físico físicos fisico fisicos lógico lógicos logico logicos hilo hilos ' +
    'vuelta vueltas iteración iteraciones iteracion instrucción instrucciones instruccion detención detenciones detencion parada paradas bloque bloques contador contadores copia copias registro registros dobles conjunto conjuntos línea líneas linea lineas ' +
    'vez veces x × media medio total totales aprox aproximadamente más mas rápido rapido mayor ventas perdidas perdidos ahorrado ahorrados cada bucle código programa').split(' '));

  /** Los valores que puede querer decir «texto» en la casilla c. [] si no es un número de esa casilla. */
  E.numeros = function (c, texto) {
    let s = String(texto).toLowerCase().replace(/−/g, '-').replace(/\u00a0|\u202f/g, ' ').trim();
    if (/[<>≤≥]/.test(s)) return [];
    // «1/8 (0,125)»: la aclaración se admite si dice lo mismo que el número
    const par = s.match(/^(.*[^\s(])\s*\(\s*(?:=|≈)?\s*([^()]*)\)$/);
    if (par) {
      const a = E.numeros(c, par[1]), b = E.numeros(c, par[2]);
      if (b.length) return a.some(x => b.some(y => AE.igual(x, y, 0.01))) ? a : [];
    }
    s = s.split(/[=≈]/).pop().trim(); // «t = 2501», «v[0] = 1», «1/8 = 0,125»: cuenta lo último
    s = s.replace(/^(?:(?:~|aproximadamente|aprox\.?|unos|unas|son|es|cerca de)\s*)+/, '').replace(/[.;]+$/, '').trim();
    const pct = /%|por ciento/.test(s);
    s = s.replace(/%|por ciento/g, ' ').replace(/€/g, ' € ').trim();
    const dinero = /^€/.test(s);
    if (dinero) s = s.slice(1).trim();
    if (!c.u) s = s.replace(/^[x×]\s*(?=\d)/, ''); // «×10»
    let n, resto;
    const q = s.match(/^([-+]?\d[\d.,]*(?: \d{3})*(?:\s*\/\s*\d[\d.,]*)?(?:e[-+]?\d+)?)(.*)$/);
    if (q) {
      const t = q[1].replace(/\s/g, '').replace(/[.,]+$/, '');
      n = [AE.num(t)];
      if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) n.push(AE.num(t.replace(/\./g, ''))); // «2.501»
      resto = q[2];
    } else {
      const p = s.match(/^([a-záéíóúñ]+)(.*)$/);
      if (!p || !(p[1] in PALABRAS) || c.tasa) return [];
      n = [PALABRAS[p[1]]]; resto = p[2];
    }
    let factor = 1, hayTiempo = null, hayDinero = dinero;
    for (const w of resto.split(/[\s,;:()/·.]+/).filter(Boolean)) {
      if (w in MULT) factor *= MULT[w];
      else if (w in TIEMPO) { if (hayTiempo) return []; hayTiempo = w; }
      else if (DINERO.includes(w)) hayDinero = true;
      else if (!RELLENO.has(w)) return [];
    }
    if (hayDinero && c.u !== '€') return [];
    if (hayTiempo) { // «0,4 s» no es 0,4 ms: se convierte a la unidad de la casilla
      if (!(c.u in TIEMPO)) return [];
      factor *= TIEMPO[hayTiempo] / TIEMPO[c.u];
    }
    let xs = n.map(x => x * factor).filter(Number.isFinite);
    if (c.u === '%') return pct ? xs : xs.concat(xs.filter(x => Math.abs(x) <= 1).map(x => 100 * x));
    if (pct) return xs.map(x => x / 100);
    if (c.tasa) xs = xs.map(x => x > 1 ? x / 100 : x); // una tasa no pasa de 1: «9,4» es un porcentaje
    return xs;
  };

  /** «1, 0», «(1,0)», «v0=1, v1=0» o «v[1]=0; v[0]=1» → «1,0». null si no se entiende. */
  E.par = function (texto) {
    const s = String(texto).toLowerCase().trim();
    const con = /v\s*(?:\[\s*(\d)\s*\]|(\d))\s*[=:]\s*(\d+)/g, puestos = [...s.matchAll(con)];
    if (puestos.length) {
      if (!/^[\s,;(){}y.]*$/.test(s.replace(con, ''))) return null;
      const v = {};
      for (const q of puestos) { const i = +(q[1] ?? q[2]); if (i in v) return null; v[i] = +q[3]; }
      return Object.keys(v).sort().map(i => v[i]).join(',');
    }
    const t = s.replace(/^v\s*[=:]\s*/, '');
    return /^[\s{([]*\d+(?:(?:\s*(?:[,;./]|y)\s*|\s+)\d+)*[\s})\]]*$/.test(t) ? t.match(/\d+/g).map(Number).join(',') : null;
  };
  /** Lista de nodos: «P1, P3», «{P3 y P1}», «nodos 1 y 3» → «1,3». null si lleva algo más. */
  E.nodos = function (texto) {
    const ws = String(texto).toLowerCase().split(/[\s,;{}()[\]+]+/).filter(w => w && !/^(y|e|p|nodo|nodos)$/.test(w));
    if (!ws.length || !ws.every(w => /^(p\d+)+$|^\d+$/.test(w))) return null;
    return [...new Set(ws.join(' ').match(/\d+/g).map(Number))].sort((a, b) => a - b).join(',');
  };

  /** ¿Es «texto» el número r? */
  function esNumero(c, v, r) {
    const tol = c.tol != null ? c.tol : Number.isInteger(r) ? 0 : 0.01;
    return E.numeros(c, v).some(x => AE.igual(x, r, tol));
  }

  function coincide(c, v, r) {
    if (c.op) return [].concat(r).map(String).includes(v);
    if (c.lista === 'conj') return E.nodos(v) === E.nodos(r);
    if (c.lista) return E.par(v) === E.par(r);
    if (typeof r === 'number') return esNumero(c, v, r);
    const n = c.norma || AE.norma;
    return [].concat(r).some(x => n(x) === n(v));
  }

  /** → 'vacia' | 'bien' | 'oficial' (es la de la solución oficial) | 'alt' (otra lectura válida) | 'mal' */
  E.valor = function (c, texto) {
    const v = String(texto == null ? '' : texto).trim();
    if (!v) return 'vacia';
    if (coincide(c, v, c.r)) return 'bien';
    if (c.oficial != null && [].concat(c.oficial).some(x => coincide(c, v, x))) return 'oficial';
    if (c.alt != null && [].concat(c.alt).some(x => coincide(c, v, x))) return 'alt';
    return 'mal';
  };
  E.acierta = e => e === 'bien' || e === 'oficial' || e === 'alt';

  /* ── cronogramas ── */
  E.normaCelda = s => {
    s = String(s == null ? '' : s).trim().toUpperCase();
    if (/^(?:[-‐-―−_]\s*)+$|^(STALL|ESPERA)$/.test(s)) return '-'; // «--», «—», «stall»
    s = s.replace(/\.$/, '').replace(/^(IF|ID|EX|M|MEM|WB)\d$/, '$1').replace(/^MEM$/, 'M').replace(/^F$/, 'IF').replace(/^D$/, 'ID').replace(/^E$/, 'EX').replace(/^W$/, 'WB');
    return s === '✕' || s === 'CANCEL' ? 'X' : s;
  };
  /** cr: {filas:[texto], n, dadas:[índices de filas ya escritas], sol:[{'f,c':'IF'}…] (la correcta y, si la hay,
   *  la oficial), opc:{'f,c':['X']} (celdas que ni puntúan ni restan), esp:{'f,c':'ID'} (etapa que espera en
   *  cada guion: vale también repetirla)} ; resp: {clave+'/f,c': texto}.
   *  Puntúa bien / max(celdas de la solución, celdas escritas). Con más del doble escritas, 0. */
  E.crono = function (cr, resp, clave) {
    const escritas = [];
    for (let f = 0; f < cr.filas.length; f++) {
      if (cr.dadas && cr.dadas.includes(f)) continue;
      for (let c = 1; c <= cr.n; c++) {
        const v = E.normaCelda(resp[`${clave}/${f},${c}`]);
        if (v) escritas.push([`${f},${c}`, v]);
      }
    }
    const contra = (entera, i) => {
      const sol = Object.fromEntries(Object.entries(entera).filter(([k]) => !(cr.dadas && cr.dadas.includes(+k.split(',')[0])))); // las filas ya escritas no puntúan
      const total = Object.keys(sol).length;
      let bien = 0, fuera = 0, mal = 0;
      const marcas = {};
      for (const [k, v] of escritas) {
        const opc = cr.opc && cr.opc[k];
        if (sol[k] != null) { const ok = v === sol[k] || (v === 'X' && sol[k] === 'EX') /* «X» también vale por EX */ || (sol[k] === '-' && !!cr.esp && cr.esp[k] === v) || !!(opc && opc.includes(v)); ok ? bien++ : mal++; marcas[k] = ok ? 'si' : 'no'; }
        else if (opc && opc.includes(v)) marcas[k] = 'opc';
        else { fuera++; marcas[k] = 'no'; }
      }
      const puestas = bien + mal + fuera, sobra = puestas > 2 * total; // rellenarlo todo no puntúa
      return { i, bien, fuera, mal, total, puestas, sobra, frac: total && !sobra ? bien / Math.max(total, puestas) : 0, marcas };
    };
    const todas = cr.sol.map(contra);
    const mejor = todas.reduce((a, b) => b.frac > a.frac ? b : a);
    return { ...mejor, escritas: escritas.length };
  };

  /* ── casillas y tablas ── */
  /** Las casillas de una parte en orden, con su clave. Las de tabla llevan su fila y columna. */
  E.casillas = function (parte, clave) {
    if (parte.campos) return parte.campos.map((c, i) => ({ c, k: `${clave}.${i}` }));
    if (parte.tabla) return parte.tabla.filas.flatMap((f, i) => f.celdas.map((c, j) => c ? { c, k: `${clave}.${i}_${j}`, fila: i, col: j } : null).filter(Boolean));
    return [];
  };
  /** Peso de cada casilla. Las neutras (p. ej. el valor de una copia inválida) no puntúan. */
  const peso = c => c.neutra ? 0 : c.w == null ? 1 : c.w;

  E.parte = function (p, resp, clave) {
    if (p.crono) {
      const r = E.crono(p.crono, resp, clave);
      return { puntos: p.puntos * r.frac, max: p.puntos, crono: r };
    }
    const xs = E.casillas(p, clave), total = xs.reduce((s, x) => s + peso(x.c), 0), usados = {};
    let suma = 0;
    const det = xs.map(x => {
      let estado = E.valor(x.c, resp[x.k]);
      if (x.c.conj && E.acierta(estado)) { // «di dos razones»: la misma no cuenta dos veces
        const u = usados[x.c.conj] = usados[x.c.conj] || new Set();
        const v = String(resp[x.k]);
        if (u.has(v)) estado = 'repetida'; else u.add(v);
      }
      const max = total ? p.puntos * peso(x.c) / total : 0, puntos = E.acierta(estado) ? max : 0;
      suma += puntos;
      return { ...x, estado, puntos, max };
    });
    return { puntos: suma, max: p.puntos, casillas: det };
  };

  /** 'blanco' | 'medias' | 'hecha', sin mirar si está bien */
  E.estado = function (q, resp) {
    let algo = false, falta = false;
    q.partes.forEach((p, n) => {
      const clave = `${q.id}.${n}`;
      const hay = k => String(resp[k] == null ? '' : resp[k]).trim() !== '';
      if (p.crono) {
        const cr = p.crono;
        for (let f = 0; f < cr.filas.length; f++) {
          if ((cr.dadas && cr.dadas.includes(f)) || (cr.libres && cr.libres.includes(f))) continue;
          let fila = false;
          for (let c = 1; c <= cr.n; c++) if (hay(`${clave}/${f},${c}`)) fila = true;
          fila ? algo = true : falta = true;
        }
        return;
      }
      // En una tabla, una columna con alguna celda que no puntúa no se exige entera:
      // si se exigieran solo las que puntúan, el estado delataría cuáles son.
      const xs = E.casillas(p, clave), sueltas = new Set(xs.filter(x => x.c.libre && x.col != null).map(x => x.col));
      for (const x of xs) {
        if (hay(x.k)) algo = true;
        else if (!x.c.libre && !sueltas.has(x.col)) falta = true;
      }
    });
    return !algo ? 'blanco' : falta ? 'medias' : 'hecha';
  };

  E.cuestion = function (q, resp) {
    const partes = q.partes.map((p, n) => E.parte(p, resp, `${q.id}.${n}`));
    return { puntos: partes.reduce((s, p) => s + p.puntos, 0), max: q.puntos, partes };
  };
  E.red = x => Math.round(x * 100 + 1e-7) / 100;
  E.examen = function (cuestiones, resp) {
    const qs = cuestiones.map(q => ({ q, ...E.cuestion(q, resp), estado: E.estado(q, resp) }));
    return { qs, nota: E.red(qs.reduce((s, q) => s + q.puntos, 0)), max: E.red(qs.reduce((s, q) => s + q.max, 0)) };
  };

  /** Respuestas que dan la máxima nota. cual: 'r' las correctas, 'oficial' las de la solución publicada */
  E.solucion = function (cuestiones, cual = 'r') {
    const resp = {};
    for (const q of cuestiones) q.partes.forEach((p, n) => {
      const clave = `${q.id}.${n}`;
      if (p.crono) {
        const s = p.crono.sol[cual === 'oficial' && p.crono.sol.length > 1 ? 1 : 0];
        for (const k in s) resp[`${clave}/${k}`] = s[k];
        return;
      }
      const dados = {};
      for (const x of E.casillas(p, clave)) {
        if (x.c.neutra) continue;
        let v = cual === 'oficial' && x.c.oficial != null ? [].concat(x.c.oficial)[0] : x.c.r;
        if (x.c.conj) { const i = dados[x.c.conj] = (dados[x.c.conj] == null ? 0 : dados[x.c.conj] + 1); v = [].concat(x.c.r)[i]; }
        else if (Array.isArray(v)) v = v[0];
        resp[x.k] = typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6).replace('.', ',') : String(v);
      }
    });
    return resp;
  };

  /* ── reloj ── */
  /** Milisegundos gastados. s: {inicio, pausado, pausaDesde} */
  E.gastado = (s, ahora) => Math.max(0, (s.pausaDesde != null ? s.pausaDesde : ahora) - s.inicio - (s.pausado || 0));
  E.queda = (s, ahora) => Math.max(0, s.dur * 60000 - E.gastado(s, ahora));
  E.reloj = ms => { const t = Math.ceil(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return `${h}:${String(m).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
  E.pausar = (s, ahora) => s.pausaDesde != null ? s : { ...s, pausaDesde: ahora, pausas: (s.pausas || 0) + 1 };
  E.seguir = (s, ahora) => {
    if (s.pausaDesde == null) return s;
    const parado = ahora - s.pausaDesde; // negativo si el reloj del equipo se ha atrasado durante la pausa
    return { ...s, inicio: s.inicio + Math.min(0, parado), pausado: (s.pausado || 0) + Math.max(0, parado), pausaDesde: null, ult: ahora };
  };
  /** Si el reloj del equipo se ha atrasado respecto a la última vez, el examen sigue donde iba */
  E.atraso = (s, ahora) => s.ult != null && ahora < s.ult - 5000 ? { ...s, inicio: s.inicio - (s.ult - ahora), pausaDesde: s.pausaDesde == null ? null : s.pausaDesde - (s.ult - ahora), ult: ahora } : s;
})(typeof globalThis !== 'undefined' ? globalThis : this);
