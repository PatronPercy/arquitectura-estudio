/* Coherencia por directorio (diagramas de L5_2 · 14). Cada variable es un bloque. Sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {};
  AE.m = AE.m || {};
  const mp = AE.m.mp = AE.m.mp || {};

  /** «P1: lw t1, a», «P2: sw t2, a», «P2: sw 7, a», «P2: desalojar a» */
  mp.accesosDir = function (texto, nodos) {
    const vars = [];
    String(texto).split(/[\n;]+/).forEach((l, i) => {
      const limpia = l.replace(/(\/\/|#).*$/, '').trim(), m = limpia.match(/^P\d+\s*:?\s*\w+\s+(.+)$/);
      if (!m) return;
      const partes = m[1].split(/[\s,]+/).filter(Boolean), x = partes[partes.length - 1].replace(/^\$/, '');
      if (partes.length === 1 && /^\$?[rst]\d+$/i.test(partes[0])) throw new Error(`Accesos, línea ${i + 1}: en «${limpia}» falta la variable. Escribe, por ejemplo, «P1: lw ${partes[0]}, x».`);
      if (!vars.includes(x)) vars.push(x);
    });
    if (vars.length > 4) throw new Error('Como mucho 4 variables (cada una es un bloque).');
    const ops = mp.accesos(texto, nodos, (vars.length ? vars : ['x']).map((n, i) => ({ n, dir: i * 64, ini: 0 })));
    return { vars, ops };
  };

  /** mp.directorio({nodos, texto}) → {vars, pasos:[{o, nodos:[{estado, envia, recibe}], dir:{estado, lista, acciones}}]} */
  mp.directorio = function ({ nodos = 4, texto }) {
    if (!(nodos >= 2 && nodos <= 8)) throw new Error('El número de nodos va de 2 a 8.');
    const { vars, ops } = mp.accesosDir(texto, nodos);
    const B = {}; vars.forEach(x => { B[x] = { dir: 'U', lista: new Set(), nodos: Array(nodos).fill('I') }; });
    const pasos = [], cuenta = { mensajes: 0, peticiones: 0, ordenes: 0, respuestas: 0 };
    for (const o of ops) {
      const b = B[o.x], p = o.p, envia = Array.from({ length: nodos }, () => []), recibe = Array.from({ length: nodos }, () => []);
      const acciones = [], trans = [], notas = [], red = [];
      const antesDir = b.dir, est = b.nodos;
      const pide = m => { envia[p].push(m); red.push(`P${p + 1} → directorio: ${m}`); cuenta.peticiones++; };
      const manda = (q, m) => { recibe[q].push(m); red.push(`directorio → P${q + 1}: ${m}`); cuenta.ordenes++; };
      const contesta = () => { manda(p, 'Data value reply'); cuenta.ordenes--; cuenta.respuestas++; };
      const vuelve = q => { envia[q].push('Write back'); red.push(`P${q + 1} → directorio: Data write-back`); cuenta.respuestas++; };
      const nodo = (q, a, ev) => { trans.push({ lado: 'nodo', p: q, de: est[q], a, ev }); est[q] = a; };
      const invalidaOtros = () => {
        const otros = [...b.lista].filter(q => q !== p).sort((x, y) => x - y);
        if (!otros.length) return;
        acciones.push('Invalidate');
        otros.forEach(q => { manda(q, 'Invalidate'); if (est[q] === 'S') nodo(q, 'I', 'invalidate'); });
      };
      if (o.op === 'des') {
        if (est[p] === 'M') { envia[p].push('Write back'); red.push(`P${p + 1} → directorio: Data write-back`); cuenta.peticiones++; nodo(p, 'I', 'desalojo'); b.lista.clear(); b.dir = 'U'; trans.push({ lado: 'dir', de: 'E', a: 'U', ev: 'wb' }); }
        else if (est[p] === 'S') { nodo(p, 'I', 'desalojo'); notas.push('Una copia compartida se tira sin avisar: el directorio sigue creyendo que está.'); }
        else notas.push('No había copia que desalojar.');
      } else if (o.op === 'lw') {
        if (est[p] !== 'I') { trans.push({ lado: 'nodo', p, de: est[p], a: est[p], ev: 'rh' }); notas.push('Acierto: no sale ningún mensaje.'); }
        else {
          pide('Read miss');
          if (b.dir === 'E') {
            const q = [...b.lista][0];
            acciones.push('Fetch'); manda(q, 'Fetch'); vuelve(q); nodo(q, 'S', 'fetch');
          }
          acciones.push('Data value reply'); contesta();
          b.lista.add(p); trans.push({ lado: 'dir', de: b.dir, a: 'S', ev: 'rm' }); b.dir = 'S';
          nodo(p, 'S', 'rm');
        }
      } else {
        if (est[p] === 'M') { trans.push({ lado: 'nodo', p, de: 'M', a: 'M', ev: 'wh' }); notas.push('Ya es el propietario: escribe sin mensajes.'); }
        else if (est[p] === 'S') {
          pide('Invalidate');
          invalidaOtros();
          b.lista = new Set([p]); trans.push({ lado: 'dir', de: b.dir, a: 'E', ev: 'inv' }); b.dir = 'E';
          nodo(p, 'M', 'wh');
          notas.push('Acierto de escritura sobre una copia compartida: solo se pide permiso; el dato ya lo tiene.');
        } else {
          pide('Write miss');
          if (b.dir === 'E') {
            const q = [...b.lista][0];
            acciones.push('Fetch/invalidate'); manda(q, 'Fetch/invalidate'); vuelve(q); nodo(q, 'I', 'fetchinv');
          } else if (b.dir === 'S') invalidaOtros();
          acciones.push('Data value reply'); contesta();
          b.lista = new Set([p]); trans.push({ lado: 'dir', de: b.dir, a: 'E', ev: 'wm' }); b.dir = 'E';
          nodo(p, 'M', 'wm');
        }
      }
      cuenta.mensajes += red.length;
      pasos.push({ o, x: o.x, nodos: est.map((e, q) => ({ estado: e, envia: envia[q], recibe: recibe[q] })), dir: { estado: b.dir, antes: antesDir, lista: [...b.lista].sort((x, y) => x - y), acciones }, trans, notas, red });
    }
    return { nodos, vars, pasos, cuenta };
  };

  mp.diagramaDir = {
    nodo: { estados: ['I', 'S', 'M'], aristas: [
      { de: 'I', a: 'S', ev: 'rm', t: 'Lectura de la CPU', sale: 'envía Read miss' }, { de: 'I', a: 'M', ev: 'wm', t: 'Escritura de la CPU', sale: 'envía Write miss' },
      { de: 'S', a: 'S', ev: 'rh', t: 'Acierto de lectura' }, { de: 'S', a: 'M', ev: 'wh', t: 'Acierto de escritura', sale: 'envía Invalidate' },
      { de: 'S', a: 'I', ev: 'invalidate', t: 'Llega Invalidate' }, { de: 'S', a: 'I', ev: 'desalojo', t: 'Reemplazo de una copia limpia' },
      { de: 'M', a: 'M', ev: 'rh', t: 'Acierto de lectura' }, { de: 'M', a: 'M', ev: 'wh', t: 'Acierto de escritura' },
      { de: 'M', a: 'S', ev: 'fetch', t: 'Llega Fetch', sale: 'Data write-back' }, { de: 'M', a: 'I', ev: 'fetchinv', t: 'Llega Fetch/invalidate', sale: 'Data write-back' },
      { de: 'M', a: 'I', ev: 'desalojo', t: 'Reemplazo', sale: 'Data write-back' }] },
    dir: { estados: ['U', 'S', 'E'], aristas: [
      { de: 'U', a: 'S', ev: 'rm', t: 'Read miss', sale: 'Data value reply; Nodos = {P}' }, { de: 'U', a: 'E', ev: 'wm', t: 'Write miss', sale: 'Data value reply; Nodos = {P}' },
      { de: 'S', a: 'S', ev: 'rm', t: 'Read miss', sale: 'Data value reply; Nodos + {P}' }, { de: 'S', a: 'E', ev: 'wm', t: 'Write miss', sale: 'Invalidate; Data value reply; Nodos = {P}' },
      { de: 'S', a: 'E', ev: 'inv', t: 'Invalidate (suposición)', sale: 'Invalidate; Nodos = {P}' },
      { de: 'E', a: 'S', ev: 'rm', t: 'Read miss', sale: 'Fetch; Data value reply; Nodos + {P}' }, { de: 'E', a: 'E', ev: 'wm', t: 'Write miss', sale: 'Fetch/invalidate; Data value reply; Nodos = {P}' },
      { de: 'E', a: 'U', ev: 'wb', t: 'Data write-back', sale: 'Nodos = {}' }] },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
