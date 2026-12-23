/* Cerrojos de espera activa: estado de la línea y tráfico. Sin DOM.
   Costes como en E5_4: fallo de caché = petición F + bloque B; invalidación I; actualización U. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {};
  AE.m = AE.m || {};
  const mp = AE.m.mp = AE.m.mp || {};

  mp.CERROJOS = [['ts', 'Test-and-set'], ['tts', 'Test-and-test-and-set'], ['llsc', 'LL / SC'], ['swap', 'Swap (intercambio)'],
    ['fa', 'Fetch-and-add (bucle mientras ≠ 0)'], ['famal', 'Fetch-and-add (bucle mientras == 1)'], ['ticket', 'Con etiquetas (ticket lock)']];
  const NOMBRE = { ts: 't&s', tts: 't&s', llsc: 'sc', swap: 'swap', fa: 'fetch_add', famal: 'fetch_add' };

  mp.cerrojos = function (cfg) {
    const { tipo = 'ts', protocolo = 'inval', hilos = 2, intentos = 1e6, espera = 'no', d = 1, llegada = 'junta', mismoBloque = false, ver = 3 } = cfg;
    const F = cfg.fallo ?? 2, B = cfg.bloque ?? 64, I = cfg.invalidacion ?? 4, U = cfg.actualizacion ?? 64;
    if (!mp.CERROJOS.some(c => c[0] === tipo)) throw new Error('Tipo de cerrojo desconocido.');
    if (!(hilos >= 2 && hilos <= 6)) throw new Error('El número de hilos va de 2 a 6.');
    if (!(Number.isInteger(intentos) && intentos >= 1 && intentos <= 1e9)) throw new Error('Los intentos durante la sección crítica van de 1 a 1.000.000.000.');
    if (espera !== 'no' && !(Number.isInteger(d) && d >= 1)) throw new Error('El retardo tiene que ser un entero desde 1.');
    if (espera === 'cte' && intentos / d > 1e9) throw new Error('Retardo demasiado pequeño.');
    const ticket = tipo === 'ticket', actu = protocolo === 'actu';
    const claves = ticket ? (mismoBloque ? ['adq+lib'] : ['adq', 'lib']) : ['cerrojo'];
    const bl = v => ticket ? (mismoBloque ? 'adq+lib' : v) : 'cerrojo';
    const st = {}; claves.forEach(k => { st[k] = Array(hilos).fill('I'); });
    const val = ticket ? { adq: 0, lib: 0 } : { cerrojo: 0 };
    const enlace = Array(hilos).fill(false);
    const T = Array.from({ length: hilos }, () => ({ fase: 'llega', sig: 0, n: 0, sale: 0, ticket: null }));
    const eventos = [], orden = [], porHilo = Array(hilos).fill(0);
    let total = 0, t = 0, maxDentro = 0, listaTick = [], primeraViolacion = null;

    const dentro = () => T.map((h, i) => h.fase === 'dentro' ? i : -1).filter(i => i >= 0);
    const anota = (p, op, res, coste, bus) => {
      total += coste; porHilo[p] += coste;
      const e = { t, p, op, res, coste, bus, total, valor: { ...val }, estados: Object.fromEntries(claves.map(k => [k, st[k].slice()])), dentro: dentro() };
      eventos.push(e); listaTick.push(e); return e;
    };
    const lee = (p, k) => {
      if (st[k][p] !== 'I') return [0, 'acierto'];
      const due = st[k].indexOf('M'); if (due >= 0) st[k][due] = 'S';
      st[k][p] = 'S'; return [F + B, due >= 0 ? 'fallo de lectura: el propietario escribe el bloque' : 'fallo de lectura'];
    };
    const escribe = (p, k) => {
      for (let q = 0; q < hilos; q++) if (q !== p) enlace[q] = false;
      if (actu) {
        const fallo = st[k][p] === 'I'; st[k][p] = 'S';
        return [fallo ? F + B + U : U, fallo ? 'fallo de escritura y actualización' : 'actualización'];
      }
      const antes = st[k][p];
      if (antes === 'M') return [0, 'acierto en M'];
      for (let q = 0; q < hilos; q++) st[k][q] = q === p ? 'M' : 'I';
      return antes === 'S' ? [I, 'invalidación'] : [F + B + I, 'fallo de escritura'];
    };
    const entra = p => {
      const h = T[p]; h.fase = 'dentro'; h.sale = t + intentos + 1; orden.push(p);
      const n = dentro().length; maxDentro = Math.max(maxDentro, n);
    };
    const falla = p => { const h = T[p]; h.fase = 'espera'; h.n++; h.sig = t + (espera === 'no' ? 1 : espera === 'cte' ? d : d * Math.pow(2, h.n - 1)); };
    const acaba = (p, op, ok, coste, bus, txt) => {
      if (ok) entra(p); else falla(p);
      const e = anota(p, op, ok ? 'entra' : 'espera', coste, bus); e.txt = txt;
      if (ok && e.dentro.length > 1 && !primeraViolacion) primeraViolacion = { t, hilos: e.dentro.slice(), evento: eventos.length - 1 };
    };
    /* primera fase del intento; devuelve true si queda una segunda fase */
    function fase1(p) {
      const h = T[p];
      if (ticket) {
        if (h.ticket == null) {
          const [c, bus] = escribe(p, bl('adq')); h.ticket = val.adq; val.adq++;
          const e = anota(p, 'fetch_add(adq)', 'etiqueta', c, bus); e.txt = `toma la etiqueta ${h.ticket}`;
        }
        const [c, bus] = lee(p, bl('lib')), ok = val.lib === h.ticket;
        acaba(p, 'lee lib', ok, c, bus, ok ? `lib = ${val.lib}: es su turno` : `lib = ${val.lib}, su etiqueta es ${h.ticket}: espera`);
        return false;
      }
      if (tipo === 'tts' || tipo === 'llsc') {
        const [c, bus] = lee(p, 'cerrojo'), libre = val.cerrojo === 0, op = tipo === 'tts' ? 'load' : 'll';
        if (tipo === 'llsc') enlace[p] = true;
        if (libre) { const e = anota(p, op, 'libre', c, bus); e.txt = 'lee 0: intenta adquirir'; return true; }
        falla(p); const e = anota(p, op, 'espera', c, bus); e.txt = `lee ${val.cerrojo}: sigue esperando`; return false;
      }
      const v = val.cerrojo, [c, bus] = escribe(p, 'cerrojo');
      val.cerrojo = tipo === 'fa' || tipo === 'famal' ? v + 1 : 1;
      const ok = tipo === 'famal' ? v !== 1 : v === 0;
      acaba(p, NOMBRE[tipo], ok, c, bus, `devuelve ${v}: ${ok ? 'entra' : 'espera'}`);
      return false;
    }
    function fase2(p) {
      if (tipo === 'llsc') {
        if (!enlace[p]) { falla(p); const e = anota(p, 'sc', 'espera', 0, 'sin tráfico'); e.txt = 'otro escribió desde su ll: sc falla'; return; }
        const [c, bus] = escribe(p, 'cerrojo'); val.cerrojo = 1; acaba(p, 'sc', true, c, bus, 'sc tiene éxito');
        return;
      }
      const v = val.cerrojo, [c, bus] = escribe(p, 'cerrojo'); val.cerrojo = 1;
      acaba(p, 't&s', v === 0, c, bus, `devuelve ${v}: ${v === 0 ? 'entra' : 'vuelve a esperar'}`);
    }
    function intenta(ps) {
      if (llegada === 'junta') { const seg = ps.filter(p => fase1(p)); seg.forEach(fase2); }
      else ps.forEach(p => { if (fase1(p)) fase2(p); });
    }
    function libera(p) {
      let c, bus, op = 'store 0';
      if (ticket) { val.lib++; [c, bus] = escribe(p, bl('lib')); op = `lib++ (vale ${val.lib})`; }
      else { val.cerrojo = 0; [c, bus] = escribe(p, 'cerrojo'); }
      T[p].fase = 'fin';
      const e = anota(p, op, 'sale', c, bus); e.txt = 'sale de la sección crítica';
    }

    listaTick = [];
    intenta(T.map((_, i) => i));
    let previo = null, callados = 0;
    while (T.some(h => h.fase !== 'fin')) {
      const proximo = Math.min(...T.filter(h => h.fase === 'dentro').map(h => h.sale), ...T.filter(h => h.fase === 'espera').map(h => h.sig));
      t = proximo; listaTick = [];
      const salen = dentro().filter(p => T[p].sale === t);
      salen.forEach(libera);
      const quieren = T.map((h, i) => h.fase === 'espera' && h.sig <= t ? i : -1).filter(i => i >= 0);
      intenta(quieren);
      if (eventos.length > 3000) throw new Error('La simulación es demasiado larga. Reduce los hilos o los intentos.');
      // vueltas de espera iguales: se cuentan de golpe
      const quieta = !salen.length && listaTick.every(e => e.res === 'espera') && espera !== 'exp';
      const firma = quieta ? listaTick.map(e => e.p + ':' + e.coste).join() + JSON.stringify(st) : null;
      callados = quieta && firma === previo ? callados + 1 : quieta ? 1 : 0;
      previo = firma;
      if (quieta && callados >= ver) {
        const salida = Math.min(...T.filter(h => h.fase === 'dentro').map(h => h.sale)), paso = espera === 'no' ? 1 : d;
        const quedan = Math.floor((salida - 1 - t) / paso);
        if (Number.isFinite(quedan) && quedan > 0) {
          const coste = listaTick.reduce((s, e) => s + e.coste, 0) * quedan;
          listaTick.forEach(e => { porHilo[e.p] += e.coste * quedan; });
          total += coste;
          quieren.forEach(p => { T[p].sig += quedan * paso; T[p].n += quedan; });
          if (tipo === 'fa' || tipo === 'famal') val.cerrojo += quedan * quieren.length;
          t += quedan * paso;
          eventos.push({ t, salto: quedan, coste, total, valor: { ...val }, estados: Object.fromEntries(claves.map(k => [k, st[k].slice()])), dentro: dentro(), txt: `se repiten ${AE.fmt ? AE.fmt(quedan, 0) : quedan} vueltas de espera iguales` });
          callados = 0; previo = null;
        }
      }
    }
    return { eventos, total, porHilo, orden, maxDentro, violacion: primeraViolacion, claves, duracion: t };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
