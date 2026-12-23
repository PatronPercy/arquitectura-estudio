/* Ocurre-antes: ejecuciones posibles de un programa pequeño con atómicos de C11/C++.
   Reglas: ordenado-antes, sincroniza-con (con secuencias de liberación), coherencia por variable, ningún valor que dependa de sí mismo,
   orden total de las seq_cst y carrera de datos sobre variables no atómicas. Sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {};
  AE.m = AE.m || {};
  const mp = AE.m.mp = AE.m.mp || {};

  mp.ORDENES = { carga: ['relaxed', 'acquire', 'seq_cst'], escritura: ['relaxed', 'release', 'seq_cst'], rmw: ['relaxed', 'acquire', 'release', 'acq_rel', 'seq_cst'] };
  const CMP = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b };
  const NO = { '==': '!=', '!=': '==', '<': '>=', '>=': '<', '>': '<=', '<=': '>' };
  const esReg = s => /^r\d+$/i.test(s);
  const ID = '[A-Za-z_]\\w*';

  /** Lee un hilo. atomicas: Set de nombres */
  mp.sentencias = function (texto, atomicas, nombre) {
    const out = [];
    String(texto).split('\n').forEach((l0, i) => {
      const l = l0.replace(/\/\/.*$/, '').replace(/std::/g, '').replace(/memory_order_/g, '').trim().replace(/;$/, '').trim();
      if (!l) return;
      const mal = m => new Error(`${nombre}, línea ${i + 1}: ${m}`);
      const orden = (o, tipo, x) => {
        if (!atomicas.has(x)) { if (o) throw mal(`«${x}» no es atómica: no admite orden de memoria.`); return null; }
        const v = o || 'seq_cst';
        if (!mp.ORDENES[tipo].includes(v)) throw mal(`el orden «${v}» no vale para una ${tipo === 'rmw' ? 'operación de leer y modificar' : tipo}.`);
        return v;
      };
      const atom = x => { if (!atomicas.has(x)) throw mal(`«${x}» no está en la lista de atómicas.`); };
      const simple = s => {
        let m;
        if ((m = s.match(new RegExp(`^(${ID})\\.store\\s*\\(\\s*(-?\\d+|true|false|r\\d+)\\s*(?:,\\s*(\\w+)\\s*)?\\)$`)))) { atom(m[1]); return { k: 'st', x: m[1], ...valor(m[2]), o: orden(m[3], 'escritura', m[1]) }; }
        if ((m = s.match(new RegExp(`^(${ID})\\.fetch_add\\s*\\(\\s*1\\s*(?:,\\s*(\\w+)\\s*)?\\)$`)))) { atom(m[1]); return { k: 'rmw', x: m[1], o: orden(m[2], 'rmw', m[1]) }; }
        if ((m = s.match(new RegExp(`^(?:\\+\\+\\s*(${ID})|(${ID})\\s*\\+\\+)$`)))) { const x = m[1] || m[2]; atom(x); return { k: 'rmw', x, o: 'seq_cst' }; }
        if ((m = s.match(new RegExp(`^(${ID})\\s*=\\s*(${ID})\\.load\\s*\\(\\s*(\\w*)\\s*\\)$`)))) { if (!esReg(m[1])) throw mal('el resultado de una lectura va a un registro (r1, r2…).'); atom(m[2]); return { k: 'ld', r: m[1], x: m[2], o: orden(m[3], 'carga', m[2]) }; }
        if ((m = s.match(new RegExp(`^(${ID})\\s*=\\s*(-?\\d+|true|false|${ID})$`)))) {
          const [, a, b] = m;
          if (esReg(a)) { if (/^(-?\d+|true|false|r\d+)$/.test(b)) throw mal('a un registro solo se le asigna una lectura.'); return { k: 'ld', r: a, x: b, o: orden('', 'carga', b) }; }
          if (!/^(-?\d+|true|false|r\d+)$/.test(b)) throw mal('no se puede copiar de memoria a memoria; lee antes a un registro.');
          return { k: 'st', x: a, ...valor(b), o: orden('', 'escritura', a), asigna: true };
        }
        throw mal(`no entiendo «${s}».`);
      };
      const valor = v => esReg(v) ? { src: v } : { v: v === 'true' ? 1 : v === 'false' ? 0 : +v };
      const cond = c => {
        let m = c.match(new RegExp(`^(${ID})\\.load\\s*\\(\\s*(\\w*)\\s*\\)\\s*(?:(==|!=|<=|>=|<|>)\\s*(-?\\d+|true|false))?$`));
        if (m) { atom(m[1]); return { x: m[1], o: orden(m[2], 'carga', m[1]), op: m[3] || '!=', v: m[3] ? valor(m[4]).v : 0, neg: false }; }
        m = c.match(new RegExp(`^!\\s*(${ID})(?:\\.load\\s*\\(\\s*(\\w*)\\s*\\))?$`));
        if (m) return { x: m[1], o: orden(m[2], 'carga', m[1]), op: '==', v: 0 };
        m = c.match(new RegExp(`^(${ID})\\s*(?:(==|!=|<=|>=|<|>)\\s*(-?\\d+|true|false))?$`));
        if (m) return { x: m[1], o: orden('', 'carga', m[1]), op: m[2] || '!=', v: m[2] ? valor(m[3]).v : 0 };
        throw mal(`no entiendo la condición «${c}».`);
      };
      let m, s;
      if ((m = l.match(/^while\s*\((.*)\)\s*(\{\s*\})?$/))) { const c = cond(m[1].trim()); s = { k: 'wait', x: c.x, o: c.o, op: NO[c.op], v: c.v }; }
      else if ((m = l.match(new RegExp(`^(?:espera|wait)\\s+(${ID})\\s*(==|!=|<=|>=|<|>)\\s*(-?\\d+)(?:\\s+(\\w+))?$`)))) s = { k: 'wait', x: m[1], op: m[2], v: +m[3], o: orden(m[4], 'carga', m[1]) };
      else if (/^if\s*\(/.test(l)) {
        let n = 0, i = l.indexOf('('), j = i;
        for (; j < l.length; j++) { if (l[j] === '(') n++; else if (l[j] === ')' && !--n) break; }
        const resto = l.slice(j + 1).trim().replace(/^\{/, '').replace(/\}$/, '').trim().replace(/;$/, '').trim();
        if (n || !resto) throw mal(`no entiendo «${l}». Escribe «if (x.load()) ++cuenta;».`);
        s = { k: 'if', cond: cond(l.slice(i + 1, j).trim()), cuerpo: simple(resto) };
        if (s.cuerpo.k === 'ld') throw mal('dentro del if solo vale una escritura o un incremento.');
      }
      else if ((m = l.match(/^(?:print|imprime|cout\s*<<)\s*(.+)$/))) { const xs = m[1].split(/\s*(?:,|<<)\s*/).filter(Boolean); if (xs.some(x => !new RegExp(`^${ID}$`).test(x))) throw mal('print solo admite nombres de variables separados por comas.'); s = { k: 'print', xs }; }
      else s = simple(l);
      out.push(s);
    });
    return out;
  };

  /** Escribe una sentencia en forma canónica */
  mp.formato = function (s, atomicas) {
    const v = s => s.src != null ? s.src : String(s.v);
    const carga = (x, o) => atomicas.has(x) ? `${x}.load(${o})` : x;
    if (s.k === 'st') return atomicas.has(s.x) ? `${s.x}.store(${v(s)}, ${s.o});` : `${s.x} = ${v(s)};`;
    if (s.k === 'rmw') return `${s.x}.fetch_add(1, ${s.o});`;
    if (s.k === 'ld') return `${s.r} = ${carga(s.x, s.o)};`;
    if (s.k === 'wait') return `while (${carga(s.x, s.o)} ${NO[s.op]} ${s.v}) {}`;
    if (s.k === 'if') { const c = s.cond; return `if (${carga(c.x, c.o)}${c.op === '!=' && c.v === 0 ? '' : ` ${c.op} ${c.v}`}) ${mp.formato(s.cuerpo, atomicas)}`; }
    return `print ${s.xs.join(', ')};`;
  };

  const ACQ = o => o === 'acquire' || o === 'acq_rel' || o === 'seq_cst';
  const REL = o => o === 'release' || o === 'acq_rel' || o === 'seq_cst';

  /** mp.ocurre({atomicas:'a b', iniciales:'x=0', hilos:[texto], despues:texto}) */
  mp.ocurre = function ({ atomicas = '', iniciales = '', hilos, despues = '' }) {
    const A = new Set(String(atomicas).split(/[\s,;]+/).filter(Boolean));
    const ini = typeof iniciales === 'string' ? mp.iniciales(iniciales) : iniciales;
    const H = hilos.map((t, i) => mp.sentencias(t, A, `Hilo ${i + 1}`)).filter(h => h.length);
    if (H.length < 1 || H.length > 4) throw new Error('Escribe entre 1 y 4 hilos.');
    const M = mp.sentencias(despues, A, 'Después de join');
    const todas = [...H, M], planas = todas.flat();
    if (planas.length > 20) throw new Error('Como mucho 20 sentencias.');
    // variables y valores posibles de cada una
    const vars = [];
    const usa = x => { if (x && !vars.includes(x)) vars.push(x); };
    const hojas = [];
    planas.forEach(s => { if (s.k === 'if') { usa(s.cond.x); usa(s.cuerpo.x); hojas.push(s.cuerpo); } else if (s.k === 'print') s.xs.forEach(usa); else { usa(s.x); hojas.push(s); } });
    const V = {}; vars.forEach(x => { V[x] = new Set([ini[x] || 0]); });
    for (let it = 0; it < 3; it++) {
      hojas.filter(s => s.k === 'st').forEach(s => { if (s.src == null) V[s.x].add(s.v); else vars.forEach(y => V[y].forEach(v => V[s.x].add(v))); });
      const n = {}; hojas.filter(s => s.k === 'rmw').forEach(s => { n[s.x] = (n[s.x] || 0) + 1; });
      for (const x in n) [...V[x]].forEach(v => { for (let k = 1; k <= n[x]; k++) V[x].add(v + k); });
      if (vars.some(x => V[x].size > 12)) throw new Error('Demasiados valores posibles. Simplifica el programa.');
    }
    // trazas posibles de cada hilo
    const imprime = planas.some(s => s.k === 'print');
    const registros = todas.map(sents => [...new Set(sents.filter(s => s.k === 'ld').map(s => s.r))]);
    const claves = imprime ? planas.filter(s => s.k === 'print').flatMap(s => s.xs) : registros.flatMap((rs, t) => rs.map(r => registros.some((o, u) => u !== t && o.includes(r)) ? `P${t + 1}.${r}` : r));
    const trazas = (sents, t) => {
      const out = [];
      // de: suceso que leyó cada registro; ctrl: lecturas de los bucles ya superados. Una escritura no puede adelantarse a ellos.
      (function sigue(i, evs, regs, sal, de = {}, ctrl = []) {
        if (out.length > 3000) throw new Error('Demasiadas combinaciones. Simplifica el programa.');
        if (i === sents.length) { out.push({ evs, sal: imprime ? sal : registros[t].map(r => regs[r]) }); return; }
        const s = sents[i];
        const ev = (k, x, o, rv, wv, txt) => ({ t, k, x, o: A.has(x) ? o : null, rv, wv, s: i, txt });
        const nom = (x, o) => A.has(x) ? `${x}.load(${o})` : `lee ${x}`;
        const hoja = (h, evs, sigueCon, extra = []) => {
          const con = e => { e.dep = [...ctrl, ...extra, ...(h.src != null && de[h.src] ? [de[h.src]] : [])]; return e; };
          if (h.k === 'st') { const v = h.src != null ? regs[h.src] : h.v; if (v == null) throw new Error(`«${h.src}» se usa antes de leerlo.`); sigueCon([...evs, con(ev('W', h.x, h.o, null, v, A.has(h.x) ? `${h.x}.store(${v}, ${h.o})` : `${h.x} = ${v}`))]); }
          else V[h.x].forEach(v => sigueCon([...evs, con(ev('U', h.x, h.o, v, v + 1, `${h.x}.fetch_add(1, ${h.o}): ${v}→${v + 1}`))]));
        };
        if (s.k === 'st' || s.k === 'rmw') hoja(s, evs, e => sigue(i + 1, e, regs, sal, de, ctrl));
        else if (s.k === 'ld') V[s.x].forEach(v => { const r = ev('R', s.x, s.o, v, null, `${s.r} = ${nom(s.x, s.o)} → ${v}`); sigue(i + 1, [...evs, r], { ...regs, [s.r]: v }, sal, { ...de, [s.r]: r }, ctrl); });
        else if (s.k === 'wait') V[s.x].forEach(v => { if (!CMP[s.op](v, s.v)) return; const r = ev('R', s.x, s.o, v, null, `${nom(s.x, s.o)} → ${v} (sale del while)`); sigue(i + 1, [...evs, r], regs, sal, de, [...ctrl, r]); });
        else if (s.k === 'if') V[s.cond.x].forEach(v => {
          const r = ev('R', s.cond.x, s.cond.o, v, null, `if: ${nom(s.cond.x, s.cond.o)} → ${v}`), e = [...evs, r];
          if (CMP[s.cond.op](v, s.cond.v)) hoja(s.cuerpo, e, e2 => sigue(i + 1, e2, regs, sal, de, ctrl), [r]); else sigue(i + 1, e, regs, sal, de, ctrl);
        });
        else (function item(k, e, vals) {
          if (k === s.xs.length) return sigue(i + 1, e, regs, [...sal, ...vals], de, ctrl);
          const x = s.xs[k], o = A.has(x) ? 'seq_cst' : null;
          V[x].forEach(v => item(k + 1, [...e, ev('R', x, o, v, null, `print: ${x} → ${v}`)], [...vals, v]));
        })(0, evs, []);
      })(0, [], {}, []);
      return out;
    };
    const T = H.map((s, i) => trazas(s, i)).concat([trazas(M, H.length)]);
    const combos = T.reduce((p, l) => p * l.length, 1);
    if (combos > 60000) throw new Error('Demasiadas combinaciones. Simplifica el programa.');

    const salidas = new Map(), carreras = new Map();
    let ejecCarrera = null, trabajo = 0;
    const elige = [];
    (function combo(i) {
      if (i === T.length) return examina(elige.map(x => x.evs), elige.flatMap(x => x.sal));
      for (const tr of T[i]) { elige[i] = tr; combo(i + 1); }
    })(0);

    function examina(porHilo, sal) {
      const E = vars.map(x => ({ t: -1, k: 'W', x, o: null, wv: ini[x] || 0, txt: `${x} = ${ini[x] || 0} (inicial)`, init: true })).concat(porHilo.flat());
      const n = E.length, esW = e => e.k === 'W' || e.k === 'U', esR = e => e.k === 'R' || e.k === 'U';
      const sb = (a, b) => !E[a].init && E[a].t === E[b].t && a < b;
      // rf posibles
      const lect = E.map((e, i) => esR(e) ? i : -1).filter(i => i >= 0);
      const cand = lect.map(r => E.map((w, j) => j !== r && esW(w) && w.x === E[r].x && w.wv === E[r].rv && !sb(r, j) && !(w.t === H.length && E[r].t !== H.length) ? j : -1).filter(j => j >= 0));
      if (cand.some(c => !c.length)) return;
      // órdenes de modificación de cada atómica
      const atom = vars.filter(x => A.has(x));
      const perms = atom.map(x => {
        const ws = E.map((e, i) => !e.init && esW(e) && e.x === x ? i : -1).filter(i => i >= 0), inicial = vars.indexOf(x), out = [];
        (function p(hecho, resto) {
          if (!resto.length) return out.push([inicial, ...hecho]);
          resto.forEach(w => { if (!resto.some(q => q !== w && (sb(q, w) || (E[w].t === H.length && E[q].t !== H.length)))) p([...hecho, w], resto.filter(q => q !== w)); });
        })([], ws);
        return out;
      });
      const rf = {}, mo = {};
      (function conRf(k) {
        if (k === lect.length) return conMo(0);
        for (const w of cand[k]) { rf[lect[k]] = w; conRf(k + 1); }
      })(0);
      function conMo(k) {
        if (k === atom.length) return comprueba();
        for (const p of perms[k]) { p.forEach((w, pos) => { mo[w] = pos; }); mo['@' + atom[k]] = p; conMo(k + 1); }
      }
      function comprueba() {
        if (++trabajo > 400000) throw new Error('Demasiadas combinaciones. Simplifica el programa.');
        // atomicidad de leer-modificar-escribir
        for (const i of lect) if (E[i].k === 'U' && mo[rf[i]] !== mo[i] - 1) return;
        // sincroniza-con
        const sw = [];
        for (const r of lect) {
          if (!E[r].o || !ACQ(E[r].o)) continue;
          const p = mo['@' + E[r].x], pos = mo[rf[r]];
          for (let h = pos; h >= 0; h--) {
            const w = E[p[h]];
            if (w.init || !w.o || !REL(w.o) || w.t === E[r].t) continue;
            let seguida = true; // secuencia de liberación: mismo hilo o leer-modificar-escribir, sin huecos
            for (let j = h + 1; j <= pos; j++) if (E[p[j]].t !== w.t && E[p[j]].k !== 'U') { seguida = false; break; }
            if (seguida) sw.push([p[h], r]);
          }
        }
        const hb = Array.from({ length: n }, () => new Uint8Array(n));
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b && ((E[a].init && !E[b].init) || sb(a, b) || (!E[a].init && E[b].t === H.length && E[a].t !== H.length))) hb[a][b] = 1;
        sw.forEach(([a, b]) => { hb[a][b] = 1; });
        cierra(hb);
        for (let a = 0; a < n; a++) if (hb[a][a]) return;
        // coherencia por variable
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
          if (!hb[a][b] || E[a].x !== E[b].x || !A.has(E[a].x)) continue;
          const va = esW(E[a]) ? mo[a] : mo[rf[a]];
          if (esW(E[b])) { if (!(va < mo[b])) return; } else if (mo[rf[b]] < va) return;
        }
        // nada sale del aire
        const causal = Array.from({ length: n }, () => new Uint8Array(n));
        const lee = e => e.k === 'R' || e.k === 'U', escribe = e => e.k === 'W' || e.k === 'U';
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (sb(a, b) && lee(E[a]) && escribe(E[b]) && ((E[b].dep || []).includes(E[a]) || (E[a].o && ACQ(E[a].o)) || (E[b].o && REL(E[b].o)))) causal[a][b] = 1;
        lect.forEach(r => { causal[rf[r]][r] = 1; });
        cierra(causal);
        for (let a = 0; a < n; a++) if (causal[a][a]) return;
        // orden total de las seq_cst
        const sc = E.map((e, i) => e.o === 'seq_cst' ? i : -1).filter(i => i >= 0);
        if (sc.length > 1) {
          const R = Array.from({ length: n }, () => new Uint8Array(n));
          const neq = (a, b) => sb(a, b) && E[a].x !== E[b].x;
          for (const a of sc) for (const b of sc) {
            if (a === b) continue;
            let si = sb(a, b) || (hb[a][b] && E[a].x === E[b].x);
            if (!si && E[a].x === E[b].x && A.has(E[a].x)) {
              if (esW(E[a]) && esW(E[b]) && mo[a] < mo[b]) si = true;
              if (esR(E[a]) && esW(E[b]) && mo[rf[a]] < mo[b]) si = true;
            }
            for (let c = 0; c < n && !si; c++) if (neq(a, c)) for (let d = 0; d < n; d++) if (hb[c][d] && neq(d, b)) { si = true; break; }
            if (si) R[a][b] = 1;
          }
          cierra(R);
          for (const a of sc) if (R[a][a]) return;
        }
        // una lectura normal ve la última escritura que ocurre antes, o una que compite con ella (y entonces hay carrera)
        for (const r of lect) {
          if (A.has(E[r].x)) continue;
          const w = rf[r];
          if (hb[r][w]) return;
          if (hb[w][r]) for (let q = 0; q < n; q++) if (q !== w && esW(E[q]) && E[q].x === E[r].x && hb[w][q] && hb[q][r]) return;
        }
        // carreras de datos
        const malas = [];
        for (let a = vars.length; a < n; a++) for (let b = a + 1; b < n; b++) if (E[a].x === E[b].x && !A.has(E[a].x) && E[a].t !== E[b].t && (esW(E[a]) || esW(E[b])) && !hb[a][b] && !hb[b][a]) malas.push([a, b]);
        const foto = () => ({ eventos: E.map(e => ({ t: e.t, k: e.k, x: e.x, o: e.o, s: e.s, rv: e.rv, wv: e.wv, txt: e.txt, init: !!e.init })), rf: lect.map(r => [rf[r], r]), sw: sw.map(p => p.slice()), carreras: malas, hb: hb.map(f => Array.from(f)), salida: sal.slice() });
        if (malas.length) {
          for (const [a, b] of malas) {
            const k = [a, b].map(i => `${E[i].t}:${E[i].s}:${E[i].k}`).join('|') + E[a].x;
            if (!carreras.has(k)) carreras.set(k, { x: E[a].x, a: { t: E[a].t, s: E[a].s, k: E[a].k }, b: { t: E[b].t, s: E[b].s, k: E[b].k } });
          }
          if (!ejecCarrera) ejecCarrera = foto();
          return;
        }
        const clave = sal.join(', ');
        if (!salidas.has(clave)) salidas.set(clave, { clave, valores: sal.slice(), ejec: foto() });
      }
    }
    function cierra(m) { const n = m.length; for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (m[i][k]) for (let j = 0; j < n; j++) if (m[k][j]) m[i][j] = 1; }

    const ub = carreras.size > 0;
    const lista = [...salidas.values()].sort((a, b) => a.clave.localeCompare(b.clave, 'es', { numeric: true }));
    return { atomicas: A, hilos: H, despues: M, vars, claves, ub, carreras: [...carreras.values()], ejecCarrera, salidas: lista, sinFin: !ub && !lista.length, imprime };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
