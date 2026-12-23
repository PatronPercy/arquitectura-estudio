/* Coherencia por espionaje: MSI (diagramas de L5_2 · 4), MESI y MOESI. Sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {};
  AE.m = AE.m || {};
  const mp = AE.m.mp = AE.m.mp || {};

  const trozos = t => String(t).split(/[\n;]+/).map(s => s.replace(/(\/\/|#).*$/, '').trim());

  /** «X 0x40000000 1» (una variable por línea) → [{n, dir, ini}] */
  mp.variables = function (texto) {
    const out = [];
    trozos(texto).forEach((l, i) => {
      if (!l) return;
      const p = l.replace(/[=,@]/g, ' ').split(/\s+/).filter(Boolean);
      if (p.length < 2) throw new Error(`Variables, línea ${i + 1}: escribe «nombre dirección valor», por ejemplo «X 0x40000000 1».`);
      const [n, d, v = '0'] = p, dir = Number(d), ini = Number(v);
      if (!/^[A-Za-z_]\w*(\[\d+\])?$/.test(n)) throw new Error(`Variables, línea ${i + 1}: «${n}» no es un nombre válido.`);
      if (!Number.isInteger(dir) || dir < 0) throw new Error(`Variables, línea ${i + 1}: «${d}» no es una dirección (usa 0x40000000 o un entero).`);
      if (!Number.isFinite(ini)) throw new Error(`Variables, línea ${i + 1}: «${v}» no es un número.`);
      if (out.some(x => x.n === n)) throw new Error(`Variables: «${n}» está repetida.`);
      if (out.some(x => x.dir === dir)) throw new Error(`Variables: «${n}» tiene la misma dirección que otra.`);
      out.push({ n, dir, ini });
    });
    if (!out.length) throw new Error('Escribe al menos una variable.');
    if (out.length > 6) throw new Error('Como mucho 6 variables.');
    return out;
  };

  /** «P1: lw t1, X», «P2: sw t2, X», «P1: sw 5, X», «P1: lw X» */
  mp.accesos = function (texto, procesos, vars) {
    const out = [];
    trozos(texto).forEach((l, i) => {
      if (!l) return;
      const m = l.match(/^P(\d+)\s*:?\s*(lw|sw|lee|escribe|desalojar|reemplazar)\s+(.+)$/i);
      if (!m) throw new Error(`Accesos, línea ${i + 1}: no entiendo «${l}». Ejemplos: «P1: lw t1, X», «P2: sw t2, X», «P1: sw 5, X».`);
      const p = +m[1], op = /^(lw|lee)$/i.test(m[2]) ? 'lw' : /^(sw|escribe)$/i.test(m[2]) ? 'sw' : 'des';
      if (p < 1 || p > procesos) throw new Error(`Accesos, línea ${i + 1}: P${p} no existe; hay ${procesos} procesadores.`);
      const a = m[3].split(/[\s,]+/).filter(Boolean), x = a[a.length - 1].replace(/^\$/, ''), fuente = a.length > 1 ? a[0].replace(/^\$/, '') : null;
      if (a.length > 2) throw new Error(`Accesos, línea ${i + 1}: sobran datos en «${l}».`);
      if (!vars.some(v => v.n === x)) throw new Error(`Accesos, línea ${i + 1}: la variable «${x}» no está declarada.`);
      const o = { p: p - 1, op, x, texto: l.replace(/\s+/g, ' ') };
      if (op === 'sw') {
        if (fuente == null) throw new Error(`Accesos, línea ${i + 1}: falta el valor o el registro que se escribe.`);
        if (/^-?\d+$/.test(fuente)) o.val = +fuente; else o.reg = fuente;
      } else if (fuente != null) o.reg = fuente;
      out.push(o);
    });
    if (!out.length) throw new Error('Escribe al menos un acceso.');
    if (out.length > 40) throw new Error('Como mucho 40 accesos.');
    return out;
  };

  /** Aristas de cada diagrama. ev: rh/wh acierto, rm/wm fallo, inv invalidación */
  mp.diagrama = function (protocolo) {
    const cpu = [], bus = [];
    const c = (de, a, ev, t, sale) => cpu.push({ de, a, ev, t, sale: sale || '' });
    const b = (de, a, ev, t, sale) => bus.push({ de, a, ev, t, sale: sale || '' });
    const msi = protocolo === 'MSI', moesi = protocolo === 'MOESI';
    const FL = 'Bus: fallo de lectura', FE = 'Bus: fallo de escritura', INV = 'Bus: invalidación', EB = 'escribir bloque';
    if (msi) c('I', 'S', 'rm', 'Lectura con fallo', FL);
    else { c('I', 'E', 'rm', 'Lectura con fallo, nadie más la tiene', FL); c('I', 'S', 'rm', 'Lectura con fallo, hay otra copia', FL); }
    c('I', 'M', 'wm', 'Escritura con fallo', FE);
    c('S', 'S', 'rh', 'Acierto de lectura');
    c('S', 'S', 'rm', 'Fallo de lectura (reemplaza la línea)', FL);
    c('S', 'M', 'wh', 'Acierto de escritura', INV);
    c('S', 'M', 'wm', 'Fallo de escritura (reemplaza la línea)', FE);
    c('M', 'M', 'rh', 'Acierto de lectura');
    c('M', 'M', 'wh', 'Acierto de escritura');
    c('M', 'S', 'rm', 'Fallo de lectura (reemplaza la línea)', EB + ' · ' + FL);
    c('M', 'M', 'wm', 'Fallo de escritura (reemplaza la línea)', EB + ' · ' + FE);
    if (!msi) {
      c('S', 'E', 'rm', 'Fallo de lectura (reemplaza), nadie más la tiene', FL);
      c('M', 'E', 'rm', 'Fallo de lectura (reemplaza), nadie más la tiene', EB + ' · ' + FL);
      c('E', 'E', 'rh', 'Acierto de lectura');
      c('E', 'M', 'wh', 'Acierto de escritura, sin mensaje');
      c('E', 'S', 'rm', 'Fallo de lectura (reemplaza la línea)', FL);
      c('E', 'E', 'rm', 'Fallo de lectura (reemplaza), nadie más la tiene', FL);
      c('E', 'M', 'wm', 'Fallo de escritura (reemplaza la línea)', FE);
    }
    if (moesi) {
      c('O', 'O', 'rh', 'Acierto de lectura');
      c('O', 'M', 'wh', 'Acierto de escritura', INV);
      c('O', 'S', 'rm', 'Fallo de lectura (reemplaza la línea)', EB + ' · ' + FL);
      c('O', 'E', 'rm', 'Fallo de lectura (reemplaza), nadie más la tiene', EB + ' · ' + FL);
      c('O', 'M', 'wm', 'Fallo de escritura (reemplaza la línea)', EB + ' · ' + FE);
    }
    b('S', 'I', 'wm', 'Fallo de escritura de otro');
    b('S', 'I', 'inv', 'Invalidación de otro');
    b('S', 'S', 'rm', 'Fallo de lectura de otro');
    if (moesi) {
      b('M', 'O', 'rm', 'Fallo de lectura de otro', 'transferir bloque · abortar acceso a memoria');
      b('M', 'I', 'wm', 'Fallo de escritura de otro', 'transferir bloque · abortar acceso a memoria');
      b('O', 'O', 'rm', 'Fallo de lectura de otro', 'transferir bloque · abortar acceso a memoria');
      b('O', 'I', 'wm', 'Fallo de escritura de otro', 'transferir bloque · abortar acceso a memoria');
      b('O', 'I', 'inv', 'Invalidación de otro');
    } else {
      b('M', 'S', 'rm', 'Fallo de lectura de otro', EB + ' · abortar acceso a memoria');
      b('M', 'I', 'wm', 'Fallo de escritura de otro', EB + ' · abortar acceso a memoria');
    }
    if (!msi) { b('E', 'S', 'rm', 'Fallo de lectura de otro'); b('E', 'I', 'wm', 'Fallo de escritura de otro'); }
    return { estados: msi ? ['I', 'S', 'M'] : moesi ? ['I', 'S', 'E', 'O', 'M'] : ['I', 'S', 'E', 'M'], cpu, bus };
  };

  /**
   * mp.espionaje({protocolo, procesos, linea, cache, vars, ops})
   * → {bloques:[{id, vars:[nombres]}], pasos:[…], cuenta:{…}}
   * Cada paso lleva estados y datos de cada caché, memoria, registros, mensajes y transiciones.
   */
  mp.espionaje = function (cfg) {
    const { protocolo = 'MSI', procesos = 2, linea = 64, cache = 32768, vars, ops } = cfg;
    if (!['MSI', 'MESI', 'MOESI'].includes(protocolo)) throw new Error('Protocolo desconocido.');
    if (!(procesos >= 2 && procesos <= 4)) throw new Error('El número de procesadores va de 2 a 4.');
    if (!(linea >= 4 && (linea & (linea - 1)) === 0)) throw new Error('El tamaño de línea tiene que ser una potencia de 2, desde 4 bytes.');
    const conjuntos = cache / linea;
    if (!Number.isInteger(conjuntos) || conjuntos < 1) throw new Error('La caché tiene que medir un múltiplo del tamaño de línea.');
    const moesi = protocolo === 'MOESI', msi = protocolo === 'MSI';
    const bloqueDe = x => Math.floor(vars.find(v => v.n === x).dir / linea);
    const ids = [...new Set(vars.map(v => bloqueDe(v.n)))].sort((a, b) => a - b);
    const enBloque = b => vars.filter(v => bloqueDe(v.n) === b).map(v => v.n);
    const mem = {}; vars.forEach(v => { mem[v.n] = v.ini; });
    const lineas = Array.from({ length: procesos }, () => new Map()), regs = Array.from({ length: procesos }, () => ({}));
    const perdido = Array.from({ length: procesos }, () => new Map()); // bloque → palabras escritas por otros desde que se invalidó
    const cuenta = { aciertos: 0, fallosLectura: 0, fallosEscritura: 0, invalidaciones: 0, escriturasBloque: 0, transferencias: 0, verdadera: 0, falsa: 0 };
    const pasos = [];
    const tiene = (q, b) => { const l = lineas[q].get(b % conjuntos); return l && l.bloque === b && l.estado !== 'I' ? l : null; };
    const copia = (b, d) => { const r = {}; enBloque(b).forEach(n => { r[n] = d[n]; }); return r; };
    const aMemoria = l => { Object.assign(mem, l.datos); cuenta.escriturasBloque++; };
    const foto = (extra) => ({
      ...extra,
      caches: lineas.map((_, q) => ids.map(b => { const l = tiene(q, b); return l ? { estado: l.estado, datos: { ...l.datos } } : { estado: 'I', datos: null }; })),
      mem: { ...mem }, regs: regs.map(r => ({ ...r })),
    });
    const inicial = foto({});

    for (const o of ops) {
      const p = o.p, b = bloqueDe(o.x), s = b % conjuntos, msgs = [], trans = [], notas = [];
      if (o.op === 'des') {
        const l = tiene(p, b);
        if (l) { if (l.estado === 'M' || l.estado === 'O') { aMemoria(l); msgs.push('Escribir bloque (reemplazo)'); } l.estado = 'I'; }
        pasos.push(foto({ o, bloque: b, msgs, trans, notas: ['Línea desalojada.'], coh: null, acierto: false, clave: msgs.length ? 'Escribir bloque' : '—' }));
        continue;
      }
      let val;
      if (o.op === 'sw') {
        if (o.val != null) val = o.val;
        else if (o.reg in regs[p]) val = regs[p][o.reg];
        else throw new Error(`«${o.texto}»: P${p + 1} todavía no tiene valor en ${o.reg}. Cárgalo antes con lw o escribe un número.`);
      }
      let l = lineas[p].get(s);
      const acierto = !!tiene(p, b), antes = l && l.estado !== 'I' ? l.estado : 'I';
      let coh = null, principal = null;
      const invalida = q => {
        const lq = tiene(q, b); lq.estado = 'I';
        perdido[q].set(b, new Set());
      };
      if (acierto) {
        cuenta.aciertos++;
        if (o.op === 'lw') trans.push({ p, lado: 'cpu', de: antes, a: antes, ev: 'rh' });
        else {
          if (l.estado === 'S' || l.estado === 'O') {
            principal = 'Invalidación'; msgs.push(principal); cuenta.invalidaciones++;
            for (let q = 0; q < procesos; q++) if (q !== p) { const lq = tiene(q, b); if (lq) { trans.push({ p: q, lado: 'bus', de: lq.estado, a: 'I', ev: 'inv' }); invalida(q); } }
          }
          trans.push({ p, lado: 'cpu', de: antes, a: 'M', ev: 'wh' });
          l.estado = 'M';
        }
      } else {
        const lectura = o.op === 'lw';
        if (perdido[p].has(b)) { coh = perdido[p].get(b).has(o.x) ? 'verdadera' : 'falsa'; cuenta[coh]++; perdido[p].delete(b); }
        if (l && l.estado !== 'I' && l.bloque !== b) {
          if (l.estado === 'M' || l.estado === 'O') { aMemoria(l); msgs.push('Escribir bloque (reemplazo)'); }
          notas.push(`La línea tenía otro bloque (${enBloque(l.bloque).join(', ')}): se desaloja.`);
        }
        principal = lectura ? 'Fallo de lectura' : 'Fallo de escritura';
        msgs.push(principal);
        cuenta[lectura ? 'fallosLectura' : 'fallosEscritura']++;
        let datos = null, compartida = false;
        for (let q = 0; q < procesos; q++) {
          if (q === p) continue;
          const lq = tiene(q, b); if (!lq) continue;
          compartida = true;
          const de = lq.estado;
          if (de === 'M' || de === 'O') {
            datos = { ...lq.datos };
            if (moesi) { msgs.push('Transferir bloque', 'Abortar acceso a memoria'); cuenta.transferencias++; }
            else { aMemoria(lq); msgs.push('Escribir bloque', 'Abortar acceso a memoria'); }
          }
          const a = !lectura ? 'I' : moesi && (de === 'M' || de === 'O') ? 'O' : 'S';
          trans.push({ p: q, lado: 'bus', de, a, ev: lectura ? 'rm' : 'wm' });
          if (a === 'I') invalida(q); else lq.estado = a;
        }
        const nuevo = !lectura ? 'M' : !msi && !compartida ? 'E' : 'S';
        l = { bloque: b, estado: nuevo, datos: datos || copia(b, mem) };
        lineas[p].set(s, l);
        trans.push({ p, lado: 'cpu', de: antes, a: nuevo, ev: lectura ? 'rm' : 'wm' });
      }
      if (o.op === 'lw') { if (o.reg) regs[p][o.reg] = l.datos[o.x]; }
      else {
        l.datos[o.x] = val;
        for (let q = 0; q < procesos; q++) if (q !== p && perdido[q].has(b)) perdido[q].get(b).add(o.x);
      }
      const escribe = msgs.some(x => x.startsWith('Escribir bloque')), transfiere = msgs.includes('Transferir bloque');
      const clave = (principal || '—') + (escribe ? ' + escribir bloque' : transfiere ? ' + transferir bloque' : '');
      pasos.push(foto({ o, bloque: b, msgs: [...new Set(msgs)], trans, notas, coh, acierto, val: o.op === 'lw' ? l.datos[o.x] : val, clave: principal || escribe ? clave : '—' }));
    }
    return { protocolo, procesos, bloques: ids.map(b => ({ id: b, vars: enBloque(b), dir: b * linea })), inicial, pasos, cuenta };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
