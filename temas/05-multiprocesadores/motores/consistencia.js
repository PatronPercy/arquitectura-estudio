/* Modelos de consistencia: enumera todos los intercalados de 2 o 3 hilos. Sin DOM.
   Las escrituras se ven a la vez en todos los demás hilos. Un hilo puede leer antes su propia escritura (búfer). */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {};
  AE.m = AE.m || {};
  const mp = AE.m.mp = AE.m.mp || {};

  mp.MODELOS = [['sc', 'Secuencial'], ['pc', 'Processor'], ['weak', 'Weak (SYNC)'], ['rc', 'Release (ACQUIRE / RELEASE)']];
  const esReg = s => /^r\d+$/i.test(s);
  const CMP = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b };
  const NO = { '==': '!=', '!=': '==', '<': '>=', '>=': '<', '>': '<=', '<=': '>' };

  /** Una línea por operación → {k:'st'|'ld'|'wait'|'sync'|'acq'|'rel', x, r, v, src, op, acq, rel, texto} */
  mp.hilo = function (texto, nombre) {
    const out = [];
    String(texto).split(/[\n;]+/).forEach((l0, i) => {
      const l = l0.replace(/(\/\/|#).*$/, '').trim();
      if (!l) return;
      const mal = m => new Error(`${nombre}, línea ${i + 1}: ${m}`);
      let m, o;
      if (/^SYNC$/i.test(l)) o = { k: 'sync' };
      else if (/^ACQUIRE$/i.test(l)) o = { k: 'acq', acq: true };
      else if (/^RELEASE$/i.test(l)) o = { k: 'rel', rel: true };
      else if ((m = l.match(/^(?:espera|wait)\s+(ACQUIRE\s+)?([A-Za-z_]\w*)\s*(==|!=|<=|>=|<|>)\s*(-?\d+)$/i))) o = { k: 'wait', acq: !!m[1], x: m[2], op: m[3], v: +m[4] };
      else if ((m = l.match(/^while\s*\(\s*(ACQUIRE\s+)?([A-Za-z_]\w*)\s*(==|!=|<=|>=|<|>)\s*(-?\d+)\s*\)\s*(\{\s*\})?$/i))) o = { k: 'wait', acq: !!m[1], x: m[2], op: NO[m[3]], v: +m[4] };
      else if ((m = l.match(/^(RELEASE\s+|ACQUIRE\s+)?([A-Za-z_]\w*)\s*=\s*(RELEASE\s+|ACQUIRE\s+)?(-?\d+|[A-Za-z_]\w*)$/i))) {
        const [, p1, a, p2, b] = m, marca = (p1 || p2 || '').trim().toUpperCase();
        if (esReg(a)) {
          if (/^-?\d+$/.test(b) || esReg(b)) throw mal('a un registro solo se le asigna una lectura de memoria, por ejemplo «r1 = x».');
          if (marca === 'RELEASE') throw mal('RELEASE es una escritura; una lectura usa ACQUIRE.');
          o = { k: 'ld', r: a, x: b, acq: marca === 'ACQUIRE' };
        } else {
          if (marca === 'ACQUIRE') throw mal('ACQUIRE es una lectura; una escritura usa RELEASE.');
          if (/^-?\d+$/.test(b)) o = { k: 'st', x: a, v: +b };
          else if (esReg(b)) o = { k: 'st', x: a, src: b };
          else throw mal('no se puede copiar de memoria a memoria; lee antes a un registro (r1, r2…).');
          o.rel = marca === 'RELEASE';
        }
      } else throw mal(`no entiendo «${l}».`);
      if (o.x && esReg(o.x)) throw mal(`«${o.x}» es un nombre de registro; las variables de memoria se llaman de otra forma.`);
      o.texto = l.replace(/\s+/g, ' ');
      out.push(o);
    });
    return out;
  };

  mp.iniciales = function (texto) {
    const r = {};
    String(texto || '').split(/[\s,;]+/).filter(Boolean).forEach(p => {
      const m = p.match(/^([A-Za-z_]\w*)=(-?\d+)$/);
      if (!m) throw new Error(`Valores iniciales: escribe «A=0 flag=0 r1=1», no «${p}».`);
      r[m[1]] = +m[2];
    });
    return r;
  };

  /** ¿Tiene que completarse «a» antes que «b»? (a va antes en el programa del mismo hilo) */
  function ordenado(modelo, a, b) {
    if (modelo === 'sc') return true;
    if (a.k === 'sync' || b.k === 'sync') return true;
    if (modelo === 'weak' && (a.acq || a.rel || b.acq || b.rel)) return true; // cuentan como SYNC, también en su dirección
    const def = o => o.k === 'ld' ? o.r : null, usa = o => o.k === 'st' && o.src ? o.src : null;
    if (def(a) && (def(a) === usa(b) || def(a) === def(b))) return true;
    if (usa(a) && usa(a) === def(b)) return true;
    if (a.k === 'wait' && b.k === 'st') return true; // dependencia de control: no se escribe antes de salir del bucle
    const WR = a.k === 'st' && (b.k === 'ld' || b.k === 'wait');
    if (a.x && b.x && a.x === b.x) return !WR;       // misma dirección: en orden, salvo que la lectura salga del búfer
    if (modelo === 'pc') return a.k === 'acq' || a.k === 'rel' || b.k === 'acq' || b.k === 'rel' || !WR;
    if (modelo === 'weak') return false;
    return !!(a.acq || b.rel);
  }
  mp.ordenado = ordenado;

  /**
   * mp.consistencia({hilos:[texto|ops], iniciales, modelo})
   * → {hilos, claves:['r1','r2'], resultados:[{valores, clave, traza:[{t,i,texto,val,bufer}]}], bloqueo, estados}
   */
  mp.consistencia = function ({ hilos, iniciales = '', modelo = 'sc', memoriaFinal = false }) {
    const H = hilos.map((t, i) => typeof t === 'string' ? mp.hilo(t, `Hilo ${i + 1}`) : t).filter(h => h.length);
    if (H.length < 2 || H.length > 3) throw new Error('Hacen falta 2 o 3 hilos con al menos una operación.');
    if (H.some(h => h.length > 8)) throw new Error('Como mucho 8 operaciones por hilo.');
    if (H.reduce((s, h) => s + h.length, 0) > 18) throw new Error('Como mucho 18 operaciones en total.');
    const ini = typeof iniciales === 'string' ? mp.iniciales(iniciales) : iniciales;
    const vars = [...new Set(H.flat().map(o => o.x).filter(Boolean))];
    // registros: los de cada hilo son suyos
    const regs = [], idx = H.map(() => ({}));
    H.forEach((h, t) => h.forEach(o => { for (const r of [o.r, o.src]) if (r && !(r in idx[t])) { idx[t][r] = regs.length; regs.push({ t, r, ini: r in ini ? ini[r] : null, leido: false }); } }));
    H.forEach((h, t) => h.forEach(o => { if (o.k === 'ld') regs[idx[t][o.r]].leido = true; }));
    H.forEach((h, t) => h.forEach((o, i) => { if (o.src && regs[idx[t][o.src]].ini == null && !h.slice(0, i).some(q => q.k === 'ld' && q.r === o.src)) throw new Error(`Hilo ${t + 1}: «${o.texto}» usa ${o.src} sin valor. Dale un valor inicial o cárgalo antes.`); }));
    const antes = H.map(h => h.map((o, j) => h.slice(0, j).reduce((mask, a, i) => ordenado(modelo, a, o) ? mask | (1 << i) : mask, 0)));
    const nombres = regs.map((r, i) => regs.some((q, j) => j !== i && q.r === r.r && q.leido && r.leido) ? `P${r.t + 1}.${r.r}` : r.r);
    const verMem = memoriaFinal || !regs.some(r => r.leido);
    const claves = [...regs.map((r, i) => r.leido ? nombres[i] : null).filter(Boolean), ...(verMem ? vars : [])];

    const vistos = new Set(), res = new Map(), camino = [];
    let bloqueo = null, estados = 0;
    const hecho = H.map(() => 0), mem = vars.map(v => ini[v] || 0), reg = regs.map(r => r.ini);
    (function dfs() {
      const k = hecho.join('.') + '|' + mem.join(',') + '|' + reg.join(',');
      if (vistos.has(k)) return;
      vistos.add(k);
      if (++estados > 400000) throw new Error('Demasiadas combinaciones. Quita alguna operación.');
      let avanza = false, faltan = false;
      for (let t = 0; t < H.length; t++) {
        const h = H[t];
        for (let i = 0; i < h.length; i++) {
          if (hecho[t] >> i & 1) continue;
          faltan = true;
          if ((antes[t][i] & ~hecho[t]) !== 0) continue;
          const o = h[i];
          let val = null, bufer = false, guardaM = null, guardaR = null;
          if (o.k === 'st') {
            val = o.src ? reg[idx[t][o.src]] : o.v;
            guardaM = [vars.indexOf(o.x), val];
          } else if (o.k === 'ld' || o.k === 'wait') {
            let j = i - 1;
            while (j >= 0 && !(h[j].k === 'st' && h[j].x === o.x && !(hecho[t] >> j & 1))) j--;
            if (j >= 0) { val = h[j].src ? reg[idx[t][h[j].src]] : h[j].v; bufer = true; if (val == null) continue; }
            else val = mem[vars.indexOf(o.x)];
            if (o.k === 'wait' && !CMP[o.op](val, o.v)) continue;
            if (o.k === 'ld') guardaR = [idx[t][o.r], val];
          }
          avanza = true;
          const vm = guardaM && mem[guardaM[0]], vr = guardaR && reg[guardaR[0]];
          if (guardaM) mem[guardaM[0]] = guardaM[1];
          if (guardaR) reg[guardaR[0]] = guardaR[1];
          hecho[t] |= 1 << i;
          camino.push({ t, i, val, bufer });
          dfs();
          camino.pop();
          hecho[t] &= ~(1 << i);
          if (guardaM) mem[guardaM[0]] = vm;
          if (guardaR) reg[guardaR[0]] = vr;
        }
      }
      if (!faltan) {
        const valores = [...regs.map((r, i) => r.leido ? reg[i] : undefined).filter(v => v !== undefined), ...(verMem ? mem : [])];
        const c = valores.join(',');
        if (!res.has(c)) res.set(c, { valores, clave: c, traza: camino.map(p => ({ ...p, texto: H[p.t][p.i].texto, k: H[p.t][p.i].k, x: H[p.t][p.i].x, fueraDeOrden: false })) });
      } else if (!avanza && !bloqueo) bloqueo = camino.map(p => ({ ...p, texto: H[p.t][p.i].texto, k: H[p.t][p.i].k, x: H[p.t][p.i].x }));
    })();

    // marca las operaciones que se han adelantado a otra anterior de su hilo
    const marca = traza => { const vistas = H.map(() => 0); traza.forEach(p => { p.fueraDeOrden = (~vistas[p.t] & ((1 << p.i) - 1)) !== 0; vistas[p.t] |= 1 << p.i; }); };
    const resultados = [...res.values()].sort((a, b) => { for (let i = 0; i < a.valores.length; i++) if (a.valores[i] !== b.valores[i]) return a.valores[i] - b.valores[i]; return 0; });
    resultados.forEach(r => marca(r.traza));
    return { hilos: H, vars, claves, resultados, bloqueo, estados, ini };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
