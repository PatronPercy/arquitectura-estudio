/* Pruebas de los motores del tema 05: resultados oficiales y comprobaciones independientes.
   Ejecutar con: node --test pruebas/motores-05.test.js */
const test = require('node:test'), A = require('node:assert/strict'), path = require('node:path');
const raiz = path.join(__dirname, '..');
require(raiz + '/comun/js/nucleo.js');
for (const f of ['espionaje', 'directorio', 'trafico', 'consistencia', 'cerrojos', 'barreras', 'ocurre']) require(`${raiz}/temas/05-multiprocesadores/motores/${f}.js`);
const AE = globalThis.AE, mp = AE.m.mp;
const azar = AE.azar(20261222), ent = n => Math.floor(azar() * n), de = a => a[ent(a.length)];

/* ── Espionaje ── */
const MSI = (vt, t, o = {}) => { const vars = mp.variables(vt); return mp.espionaje({ vars, ops: mp.accesos(t, o.procesos || 2, vars), ...o }); };
const ver = r => r.pasos.map(p => [...p.caches.map(c => c.map(l => l.estado + (l.datos ? Object.values(l.datos).join('/') : '')).join(',')), Object.values(p.mem).join('/'), p.clave].join(' '));

test('Enero 2024 (E5_2): la tabla del boletín', () => {
  const r = MSI('A 0x10000000 10\nB 0x10000008 20\nC 0x10000010 30', 'P1: lw t1, A\nP2: lw t2, B\nP1: sw t1, B\nP2: sw t2, C\nP1: lw t1, B');
  A.deepEqual(ver(r), ['S10/20/30 I 10/20/30 Fallo de lectura', 'S10/20/30 S10/20/30 10/20/30 Fallo de lectura', 'M10/10/30 I 10/20/30 Invalidación',
    'I M10/10/20 10/10/30 Fallo de escritura + escribir bloque', 'S10/10/20 S10/10/20 10/10/20 Fallo de lectura + escribir bloque']);
});
const E25V = 'X 0x40000000 1\nZ 0x40000008 10', E25 = 'P1: lw t1, X\nP2: lw t2, X\nP1: sw t1, X\nP2: sw t2, X\nP1: sw t1, Z\nP2: sw t2, Z\nP1: lw t1, Z\nP2: lw t2, X\nP2: sw t2, Z';
test('Enero 2025 P3: estados, valores, memoria y mensajes', () => {
  A.deepEqual(ver(MSI(E25V, E25)), [
    'S1/10 I 1/10 Fallo de lectura', 'S1/10 S1/10 1/10 Fallo de lectura',
    'M1/10 I 1/10 Invalidación', // la oficial pone «Acierto escritura»: ver Avisos
    'I M1/10 1/10 Fallo de escritura + escribir bloque', 'M1/1 I 1/10 Fallo de escritura + escribir bloque', 'I M1/1 1/1 Fallo de escritura + escribir bloque',
    'S1/1 S1/1 1/1 Fallo de lectura + escribir bloque', 'S1/1 S1/1 1/1 —', 'I M1/1 1/1 Invalidación']);
});
test('Enero 2026 C11: dos enteros en el bloque 0x4000', () => {
  const r = MSI('v0 0x4000 0\nv1 0x4004 0', 'P1: lw v0\nP2: lw v1\nP1: sw 1, v0\nP2: sw 2, v1');
  A.deepEqual(ver(r), ['S0/0 I 0/0 Fallo de lectura', 'S0/0 S0/0 0/0 Fallo de lectura', 'M1/0 I 0/0 Invalidación', 'I M1/2 1/0 Fallo de escritura + escribir bloque']);
  A.equal(r.pasos[3].coh, 'falsa');
});
test('Compartición falsa: desaparece al separar los bloques', () => {
  const t = 'P1: sw 1, x\nP2: sw 2, y\nP1: sw 3, x\nP2: sw 4, y\nP1: sw 5, x\nP2: sw 6, y';
  const juntos = MSI('x 0x100 0\ny 0x104 0', t).cuenta, aparte = MSI('x 0x100 0\ny 0x140 0', t).cuenta;
  A.equal(juntos.falsa, 4); A.equal(juntos.escriturasBloque, 5); A.equal(aparte.falsa, 0); A.equal(aparte.fallosEscritura, 2); A.equal(aparte.escriturasBloque, 0);
});
test('Reemplazo en correspondencia directa: el bloque modificado se escribe', () => {
  const r = MSI('a 0x0 1\nb 0x8000 2', 'P1: sw 7, a\nP1: lw t1, b\nP1: sw 9, b\nP1: lw t1, a');
  A.deepEqual(r.pasos[1].msgs, ['Escribir bloque (reemplazo)', 'Fallo de lectura']); A.equal(r.pasos[1].mem.a, 7);
  A.deepEqual(r.pasos[3].msgs, ['Escribir bloque (reemplazo)', 'Fallo de lectura']); A.equal(r.pasos[3].regs[0].t1, 7);
  A.ok(r.pasos[1].trans.some(x => x.de === 'M' && x.a === 'S' && x.ev === 'rm'));
});
test('MESI: E y escritura sin mensaje; MOESI: O no escribe en memoria', () => {
  const e = MSI('x 0 5', 'P1: lw t1, x\nP1: sw 6, x\nP2: lw t2, x', { protocolo: 'MESI' });
  A.deepEqual(ver(e), ['E5 I 5 Fallo de lectura', 'M6 I 5 —', 'S6 S6 6 Fallo de lectura + escribir bloque']);
  const o = MSI('x 0 5', 'P1: sw 6, x\nP2: lw t2, x\nP1: sw 7, x', { protocolo: 'MOESI' });
  A.deepEqual(ver(o), ['M6 I 5 Fallo de escritura', 'O6 S6 5 Fallo de lectura + transferir bloque', 'M7 I 5 Invalidación']);
});

/* Segunda implementación: solo estados MSI, sin valores, con caché infinita */
function msiSimple(n, ops) {
  const st = {};
  return ops.map(({ p, op, x }) => {
    const s = st[x] || (st[x] = Array(n).fill('I'));
    if (op === 'lw') { if (s[p] === 'I') { for (let q = 0; q < n; q++) if (s[q] === 'M') s[q] = 'S'; s[p] = 'S'; } }
    else { s.fill('I'); s[p] = 'M'; }
    return s.slice();
  });
}
const opsAzar = (n, vars, k) => Array.from({ length: k }, () => { const p = ent(n), x = de(vars), w = azar() < 0.5; return { p, x, op: w ? 'sw' : 'lw', ...(w ? { val: ent(100) } : { reg: 't1' }) }; }).map(o => ({ ...o, texto: `P${o.p + 1} ${o.op} ${o.x}` }));

test('MSI, MESI y MOESI al azar: cada lectura ve la última escritura, un solo dueño y transiciones del diagrama', () => {
  for (let k = 0; k < 4000; k++) {
    const protocolo = de(['MSI', 'MESI', 'MOESI']), n = 2 + ent(3), linea = de([16, 64]), cache = linea * de([1, 2, 512]);
    const nombres = ['a', 'b', 'c', 'd'].slice(0, 1 + ent(4)), dirs = [0, 4, 16, 64, 128, 256].sort(() => azar() - 0.5);
    const vars = nombres.map((v, i) => ({ n: v, dir: dirs[i], ini: ent(9) })), ops = opsAzar(n, nombres, 25);
    const r = mp.espionaje({ protocolo, procesos: n, linea, cache, vars, ops }), ult = Object.fromEntries(vars.map(v => [v.n, v.ini])), dg = mp.diagrama(protocolo);
    r.pasos.forEach((p, i) => {
      const o = ops[i];
      if (o.op === 'sw') ult[o.x] = o.val; else A.equal(p.regs[o.p].t1, ult[o.x], `${protocolo} paso ${i}`);
      r.bloques.forEach((b, j) => {
        const est = p.caches.map(c => c[j].estado), dueños = est.filter(s => s === 'M' || s === 'E'), o_ = est.filter(s => s === 'O').length;
        A.ok(dueños.length <= 1 && o_ <= 1); if (dueños.length) A.equal(est.filter(s => s !== 'I').length, 1, est.join());
        if (protocolo === 'MSI') A.ok(!est.includes('E') && !est.includes('O'));
        p.caches.forEach(c => { if (c[j].datos) for (const v of b.vars) A.equal(c[j].datos[v], ult[v], 'copia válida desfasada'); });
        if (!est.includes('M') && !est.includes('O')) for (const v of b.vars) A.equal(p.mem[v], ult[v], 'memoria desfasada sin dueño');
      });
      for (const t of p.trans) A.ok(dg[t.lado].some(e => e.de === t.de && e.a === t.a && e.ev === t.ev), `${protocolo}: falta ${t.lado} ${t.de}>${t.a} ${t.ev}`);
    });
  }
});
test('MSI contra una segunda implementación (caché sin reemplazos)', () => {
  for (let k = 0; k < 1500; k++) {
    const n = 2 + ent(3), vars = [{ n: 'a', dir: 0, ini: 0 }, { n: 'b', dir: 64, ini: 0 }], ops = opsAzar(n, ['a', 'b'], 20);
    const r = mp.espionaje({ procesos: n, vars, ops }), s = msiSimple(n, ops);
    r.pasos.forEach((p, i) => A.deepEqual(p.caches.map(c => c[ops[i].x === 'a' ? 0 : 1].estado), s[i]));
  }
});

/* ── Directorio ── */
const dirVer = r => r.pasos.map(p => [p.nodos.map(n => n.estado).join(''), p.dir.estado, '{' + p.dir.lista.map(q => q + 1).join(',') + '}', p.dir.acciones.join('+'), p.nodos.map(n => n.envia.join('+') || '-').join('|')].join(' '));
test('Junio 2026 C12 y diciembre 2022 (E5_2): la misma secuencia', () => {
  A.deepEqual(dirVer(mp.directorio({ texto: 'P1: lw t1, a\nP3: lw t2, a\nP2: sw t2, a\nP4: lw t1, a' })), [
    'SIII S {1} Data value reply Read miss|-|-|-',
    'SISI S {1,3} Data value reply -|-|Read miss|-', // la oficial deja la acción en blanco
    'IMII E {2} Invalidate+Data value reply -|Write miss|-|-',
    'ISIS S {2,4} Fetch+Data value reply -|Write back|-|Read miss']);
});
test('Directorio al azar: mismos estados de caché que el espionaje y directorio coherente', () => {
  for (let k = 0; k < 2000; k++) {
    const n = 2 + ent(5), ops = opsAzar(n, ['a', 'b'], 18);
    const texto = ops.map(o => `P${o.p + 1}: ${o.op === 'sw' ? `sw ${o.val}, ` : 'lw t1, '}${o.x}`).join('\n');
    const r = mp.directorio({ nodos: n, texto }), s = msiSimple(n, ops);
    r.pasos.forEach((p, i) => {
      const est = p.nodos.map(x => x.estado);
      A.deepEqual(est, s[i]);
      const con = est.map((e, q) => e !== 'I' ? q : -1).filter(q => q >= 0);
      A.deepEqual(p.dir.lista, con);
      A.equal(p.dir.estado, est.includes('M') ? 'E' : con.length ? 'S' : 'U');
      for (const t of p.trans) A.ok(mp.diagramaDir[t.lado].aristas.some(e => e.de === t.de && e.a === t.a && e.ev === t.ev), `falta ${t.lado} ${t.de}>${t.a} ${t.ev}`);
    });
  }
});
test('Directorio: post-escritura y copia compartida desalojada en silencio', () => {
  const r = mp.directorio({ nodos: 2, texto: 'P1: sw 1, x\nP1: desalojar x\nP2: lw t1, x\nP2: desalojar x\nP1: sw 2, x' });
  A.equal(r.pasos[1].dir.estado, 'U'); A.deepEqual(r.pasos[1].nodos[0].envia, ['Write back']);
  A.equal(r.pasos[3].dir.estado, 'S'); A.deepEqual(r.pasos[3].dir.lista, [1]);
  A.deepEqual(r.pasos[4].dir.acciones, ['Invalidate', 'Data value reply']);
});

/* ── Invalidación frente a actualización ── */
test('Boletín Coherencia 1: 20 y 25 bytes; 20 y 5 bytes', () => {
  const a = mp.trafico({ patron: 'P → C → P → C → P → C → P → C → P → C' }), b = mp.trafico({ patron: 'PPPPPCCCCC' });
  A.deepEqual([a.actualizacion, a.invalidacion, b.actualizacion, b.invalidacion], [20, 25, 20, 5]);
});
test('Tráfico al azar contra la fórmula por rachas', () => {
  for (let k = 0; k < 2000; k++) {
    const xs = Array.from({ length: 1 + ent(30) }, () => de(['P', 'P', 'C', 'C2'])), U = 1 + ent(9), I = 1 + ent(9), F = 1 + ent(70);
    const r = mp.trafico({ patron: xs.join(' '), actualizacion: U, invalidacion: I, fallo: F });
    const s = xs.join(' ').replace(/C2/g, 'D').replace(/ /g, '');
    const escrituras = [...s].filter(c => c === 'P').length;
    let inv = 0, fallos = 0, copias = new Set(['C', 'D']);
    for (const c of s) { if (c === 'P') { if (s.includes('C') || s.includes('D')) { const hay = [...copias].some(q => s.includes(q)); if (hay) inv++; } copias = new Set(); } else if (!copias.has(c)) { fallos++; copias.add(c); } }
    A.equal(r.actualizacion, escrituras * U); A.equal(r.invalidacion, inv * I + fallos * F, s);
  }
});

/* ── Consistencia ── */
const C = (hilos, modelo, iniciales) => mp.consistencia({ hilos, modelo, iniciales }).resultados.map(r => r.clave);
const EJ3 = ['A = 1\nflag = 1', 'r1 = flag\nr2 = A'];
test('L5_3 · 11 y 12: (1,0) no sale con consistencia secuencial', () => {
  A.deepEqual(C(EJ3, 'sc'), ['0,0', '0,1', '1,1']); A.deepEqual(C(EJ3, 'pc'), ['0,0', '0,1', '1,1']); A.deepEqual(C(EJ3, 'weak'), ['0,0', '0,1', '1,0', '1,1']);
});
test('L5_3 · 17 a 20: processor consistency', () => {
  const s17 = ['addr1 = r1\nr2 = addr2', 'addr2 = r3\nr4 = addr1'];
  A.deepEqual(C(s17, 'sc', 'r1=1 r3=1'), ['0,1', '1,0', '1,1']); A.deepEqual(C(s17, 'pc', 'r1=1 r3=1'), ['0,0', '0,1', '1,0', '1,1']);
  A.deepEqual(C(['addr1 = r1\nr2 = addr1', 'addr1 = r3\nr4 = addr1'], 'pc', 'r1=1 r3=1'), ['1,1']);
  A.deepEqual(C(['addr1 = r1\nr2 = addr1', 'addr2 = r3\nr4 = addr2'], 'weak', 'r1=1 r3=1'), ['1,1']);
});
test('L5_3 · 9 y 10: el ejemplo de flag y el de tres procesadores', () => {
  const f = ['A = 66\nflag = 1', 'espera flag == 1\nr1 = A'];
  A.deepEqual(C(f, 'sc'), ['66']); A.deepEqual(C(f, 'pc'), ['66']); A.deepEqual(C(f, 'weak'), ['0', '66']);
  A.deepEqual(C(['A = 66\nRELEASE flag = 1', 'espera ACQUIRE flag == 1\nr1 = A'], 'rc'), ['66']);
  const t = ['A = 1', 'espera A == 1\nB = 1', 'espera B == 1\nr1 = A'];
  A.deepEqual(C(t, 'sc'), ['1']); A.deepEqual(C(t, 'weak'), ['0', '1']);
});
test('E5_3 ej. 2: (r2, r4) = (0,0) solo sin consistencia secuencial; los SYNC no fuerzan (1,1)', () => {
  const p = ['x = 1\nr1 = x\nr2 = y', 'y = 1\nr3 = y\nr4 = x'], s = ['x = 1\nr1 = x\nSYNC\nr2 = y', 'y = 1\nr3 = y\nSYNC\nr4 = x'];
  const par = xs => [...new Set(xs.map(c => c.split(',')).map(v => v[1] + v[3]))].sort();
  A.deepEqual(par(C(p, 'sc')), ['01', '10', '11']); A.deepEqual(par(C(p, 'pc')), ['00', '01', '10', '11']); A.deepEqual(par(C(p, 'weak')), ['00', '01', '10', '11']);
  for (const m of ['pc', 'weak', 'rc']) A.deepEqual(par(C(s, m)), ['01', '10', '11']);
});
test('Cada resultado trae un orden que de verdad lo produce', () => {
  const r = mp.consistencia({ hilos: ['x = 1\nr1 = x\nr2 = y', 'y = 1\nr3 = y\nr4 = x'], modelo: 'pc' });
  for (const x of r.resultados) { A.equal(x.traza.length, 6); const mem = {}, reg = {}; for (const p of x.traza) { if (p.k === 'st') mem[p.x] = p.val; else { if (!p.bufer) A.equal(p.val, mem[p.x] || 0); reg[p.texto.split(' ')[0]] = p.val; } } A.equal([reg.r1, reg.r2, reg.r3, reg.r4].join(), x.clave); }
  A.ok(r.resultados.find(x => x.clave === '1,0,1,0').traza.some(p => p.bufer));
});

/* Segundas implementaciones */
function fuerzaBruta(H, modelo) { // permuta cada hilo según las reglas y entrelaza
  const ordenado = (a, b) => {
    if (modelo === 'sc' || a.k === 'sync' || b.k === 'sync') return true;
    if (modelo === 'weak' && (a.acq || a.rel || b.acq || b.rel)) return true;
    if (a.k === 'ld' && (b.k === 'ld' ? a.r === b.r : b.src === a.r)) return true;
    if (a.src && b.k === 'ld' && b.r === a.src) return true;
    if (a.x === b.x) return !(a.k === 'st' && b.k === 'ld');
    if (modelo === 'pc') return !(a.k === 'st' && b.k === 'ld') || !!(a.acq || a.rel || b.acq || b.rel);
    if (modelo === 'weak') return false;
    return !!(a.acq || b.rel);
  };
  const perms = h => { const out = []; (function p(hecho, resto) { if (!resto.length) return out.push(hecho); for (const i of resto) if (!resto.some(j => j < i && ordenado(h[j], h[i]))) p([...hecho, i], resto.filter(j => j !== i)); })([], h.map((_, i) => i)); return out; };
  const res = new Set(), P = H.map(perms);
  (function elige(t, ps) {
    if (t < H.length) return P[t].forEach(p => elige(t + 1, [...ps, p]));
    (function mezcla(pos, mem, reg, hechas) {
      let fin = true;
      ps.forEach((p, t) => {
        if (pos[t] >= p.length) return; fin = false;
        const i = p[pos[t]], o = H[t][i], m = { ...mem }, r = { ...reg };
        if (o.k === 'st') m[o.x] = o.src ? r[o.src + t] : o.v;
        if (o.k === 'ld') { let v = m[o.x] || 0; for (let j = 0; j < i; j++) if (H[t][j].k === 'st' && H[t][j].x === o.x && !hechas.has(t + ':' + j)) v = H[t][j].src ? r[H[t][j].src + t] : H[t][j].v; if (v === undefined) return; r[o.r + t] = v; }
        mezcla(pos.map((x, u) => u === t ? x + 1 : x), m, r, new Set([...hechas, t + ':' + i]));
      });
      if (fin) res.add(H.flatMap((h, t) => [...new Set(h.filter(o => o.r || o.src).map(o => o.r || o.src))].filter(n => h.some(o => o.k === 'ld' && o.r === n)).map(n => reg[n + t])).join(','));
    })(ps.map(() => 0), {}, {}, new Set());
  })(0, []);
  return [...res].sort();
}
function tso(H) { // máquina con un búfer FIFO de escritura por hilo
  const res = new Set(), vistos = new Set();
  (function paso(pc, buf, mem, reg) {
    const k = JSON.stringify([pc, buf, mem, reg]); if (vistos.has(k)) return; vistos.add(k);
    let fin = true;
    H.forEach((h, t) => {
      if (buf[t].length) { fin = false; const [x, v] = buf[t][0]; paso(pc, buf.map((b, u) => u === t ? b.slice(1) : b), { ...mem, [x]: v }, reg); }
      if (pc[t] >= h.length) return; fin = false;
      const o = h[pc[t]], sig = pc.map((x, u) => u === t ? x + 1 : x);
      if (o.k === 'sync') { if (!buf[t].length) paso(sig, buf, mem, reg); }
      else if (o.k === 'st') paso(sig, buf.map((b, u) => u === t ? [...b, [o.x, o.v]] : b), mem, reg);
      else { const pend = buf[t].filter(e => e[0] === o.x).pop(); paso(sig, buf, mem, { ...reg, [o.r + t]: pend ? pend[1] : mem[o.x] || 0 }); }
    });
    if (fin) res.add(H.flatMap((h, t) => [...new Set(h.filter(o => o.k === 'ld').map(o => o.r))].map(r => reg[r + t])).join(','));
  })(H.map(() => 0), H.map(() => []), {}, {});
  return [...res].sort();
}
const hiloAzar = (sinc, sinSrc) => { const n = 1 + ent(4), out = []; let cargados = []; for (let i = 0; i < n; i++) { const x = de(['x', 'y', 'z']), k = ent(sinc ? 10 : 8); if (k < 3) out.push(`${x} = ${1 + ent(2)}`); else if (k < 7) { const r = 'r' + (1 + ent(3)); out.push(`${r} = ${x}`); cargados.push(r); } else if (k < 8) out.push(cargados.length && !sinSrc ? `${x} = ${de(cargados)}` : `${x} = 3`); else if (k < 9) out.push('SYNC'); else out.push(azar() < 0.5 ? `r4 = ACQUIRE ${x}` : `RELEASE ${x} = 2`); } return out.join('\n'); };
const orden = xs => xs.slice().sort();

test('Consistencia al azar contra la fuerza bruta, en los cuatro modelos', () => {
  for (let k = 0; k < 700; k++) {
    const txt = Array.from({ length: k % 5 ? 2 : 3 }, () => hiloAzar(true));
    if (txt.join('\n').split('\n').length > 9) continue;
    const H = txt.map((t, i) => mp.hilo(t, 'h' + i));
    if (!H.flat().some(o => o.k === 'ld')) continue;
    for (const m of ['sc', 'pc', 'weak', 'rc']) A.deepEqual(orden(C(txt, m)), fuerzaBruta(H, m), m + '\n' + txt.join('\n---\n'));
  }
});
test('Processor consistency contra una máquina con búfer de escritura; los modelos se contienen', () => {
  for (let k = 0; k < 1500; k++) {
    const txt = [hiloAzar(false, true), hiloAzar(false, true)].map(t => t.replace(/^r4 = ACQUIRE (\w)$/gm, 'r4 = $1').replace(/RELEASE /g, ''));
    const H = txt.map((t, i) => mp.hilo(t, 'h' + i));
    if (!H.flat().some(o => o.k === 'ld')) continue;
    const sc = C(txt, 'sc'), pc = C(txt, 'pc'), we = C(txt, 'weak'), rc = C(txt, 'rc');
    A.deepEqual(orden(pc), tso(H), txt.join('\n---\n'));
    A.ok(sc.every(x => pc.includes(x)) && pc.every(x => we.includes(x)) && we.every(x => rc.includes(x)));
  }
});
test('Un bucle que nadie satisface se detecta', () => {
  A.ok(mp.consistencia({ hilos: ['espera x == 1\nr1 = x', 'y = 1'] }).bloqueo);
});

/* ── Cerrojos ── */
const L = o => mp.cerrojos(o);
test('E5_4 ej. 1: T&S con invalidación (280 B) y con actualización', () => {
  const i = L({ tipo: 'ts', hilos: 2 });
  A.deepEqual(i.eventos.filter(e => e.coste).map(e => e.coste), [70, 70, 70, 70]); A.equal(i.total, 280);
  const a = L({ tipo: 'ts', hilos: 2, protocolo: 'actu' });
  A.deepEqual(a.eventos.slice(0, 2).map(e => e.coste), [130, 130]); A.equal(a.eventos.find(e => e.t === 1).coste, 64);
  A.equal(a.total, 130 + 130 + 64 * 1e6 + 64 + 64 + 64);
});
test('E5_4 ej. 1.3: con tres hilos, 2 × 70 B por vuelta', () => {
  const r = L({ tipo: 'ts', hilos: 3 });
  A.equal(r.total, 3 * 70 + 2 * 70 * 1e6 + 5 * 70); // llegada, primera sección y el resto
});
test('E5_4 ej. 2: T&T&S, 66 B la carga, 4 B el t&s en S, 0 B la espera', () => {
  const r = L({ tipo: 'tts', hilos: 3 }), ev = r.eventos;
  A.deepEqual(ev.slice(0, 4).map(e => e.coste), [66, 66, 66, 4]);
  A.equal(ev.find(e => e.t === 3).coste, 0); A.equal(ev.find(e => e.res === 'sale').coste, 70);
  A.ok(r.total < 1000);
});
test('Fetch-and-add con == 1 deja entrar a dos hilos; con ≠ 0 no', () => {
  A.equal(L({ tipo: 'famal', hilos: 2 }).maxDentro, 2); A.ok(L({ tipo: 'famal', hilos: 2 }).violacion); A.equal(L({ tipo: 'fa', hilos: 5 }).maxDentro, 1);
});
test('Cerrojos al azar: exclusión mutua, todos entran, etiquetas en orden y el atajo cuenta igual', () => {
  for (let k = 0; k < 1200; k++) {
    const o = { tipo: de(['ts', 'tts', 'llsc', 'swap', 'fa', 'ticket']), protocolo: de(['inval', 'actu']), hilos: 2 + ent(5), intentos: 1 + ent(60), espera: de(['no', 'cte', 'exp']), d: 1 + ent(7), llegada: de(['junta', 'una']), mismoBloque: azar() < 0.5, fallo: 1 + ent(5), bloque: 1 + ent(80), invalidacion: 1 + ent(5), actualizacion: 1 + ent(70) };
    const r = L(o), lento = L({ ...o, ver: 1e9 }), txt = JSON.stringify(o);
    A.equal(r.total, lento.total, txt); A.deepEqual(r.porHilo, lento.porHilo, txt); A.deepEqual(r.orden, lento.orden, txt);
    A.equal(r.total, r.porHilo.reduce((a, b) => a + b, 0)); A.equal(r.maxDentro, 1, txt);
    A.deepEqual(r.orden.slice().sort(), Array.from({ length: o.hilos }, (_, i) => i));
    if (o.tipo === 'ticket') A.deepEqual(r.orden, Array.from({ length: o.hilos }, (_, i) => i));
    lento.eventos.forEach(e => Object.values(e.estados).forEach(s => A.ok(s.filter(x => x === 'M').length <= 1 && (!s.includes('M') || s.every(x => x !== 'S')))));
  }
});
test('El coste de T&S coincide con los estados del motor de espionaje', () => {
  for (const n of [2, 3, 4]) {
    const r = L({ tipo: 'ts', hilos: n, intentos: 3, ver: 1e9 });
    const ops = r.eventos.map(e => ({ p: e.p, op: 'sw', x: 'k', val: 1, texto: '' }));
    const s = mp.espionaje({ procesos: Math.max(2, n), vars: [{ n: 'k', dir: 0, ini: 0 }], ops });
    r.eventos.forEach((e, i) => { A.deepEqual(e.estados.cerrojo, s.pasos[i].caches.map(c => c[0].estado)); A.equal(e.coste, s.pasos[i].acierto ? 0 : 70); });
  }
});
test('Con retardo hay mucho menos tráfico', () => {
  const b = o => L({ tipo: 'ts', hilos: 3, ...o }).total;
  A.ok(b({ espera: 'cte', d: 100 }) < b({}) / 90); A.ok(b({ espera: 'exp' }) < 10000);
});

/* ── Barreras ── */
const B = o => mp.barrera(o);
test('L5_5 · 4 y 5: comparando con np nadie sale', () => {
  for (const tipo of ['simple', 'inversion']) for (const np of [2, 3, 4]) { const r = B({ tipo, compara: 'np', np }); A.equal(r.fin, 'bloqueo'); A.deepEqual(r.rondasHechas, Array(np).fill(0)); }
});
test('Corregida con np − 1: la simple falla al reutilizarse si un hilo va lento; la de inversión no', () => {
  for (const np of [2, 3, 4]) for (let lento = 1; lento <= np; lento++) {
    A.equal(B({ tipo: 'simple', np, plan: 'lento', lento, rondas: 1 }).fin, 'fin');
    A.equal(B({ tipo: 'inversion', np, plan: 'lento', lento, rondas: 3 }).fin, 'fin');
  }
  for (const np of [2, 3, 4]) A.equal(B({ tipo: 'simple', np, plan: 'lento', lento: 1, rondas: 2 }).fin, 'bloqueo');
});
test('Barreras con órdenes al azar', () => {
  let falla = 0;
  for (let k = 0; k < 3000; k++) {
    const np = 2 + ent(3), rondas = 1 + ent(3);
    const i = B({ tipo: 'inversion', np, rondas, plan: 'azar', semilla: k }); A.equal(i.fin, 'fin'); A.equal(i.violaciones.length, 0);
    const s = B({ tipo: 'simple', np, rondas, plan: 'azar', semilla: k }); A.equal(s.violaciones.length, 0); A.ok(rondas > 1 || s.fin === 'fin'); if (s.fin === 'bloqueo') falla++;
  }
  A.ok(falla > 0);
});
test('Exploración exhaustiva con dos hilos (segunda implementación)', () => {
  const explora = (inv, rondas) => {
    const vistos = new Set(); let bloqueos = 0;
    (function v(s) {
      const k = JSON.stringify(s); if (vistos.has(k)) return; vistos.add(k);
      let alguno = false;
      s.h.forEach((h, i) => {
        if (h.r >= rondas) return;
        const n = JSON.parse(k), x = n.h[i];
        if (h.pc === 0) { if (s.duena >= 0) return; n.duena = i; if (inv) x.f ^= 1; else if (s.c === 0) n.flag = 0; x.l = n.c++; n.duena = -1; x.pc = 1; }
        else if (h.pc === 1) { if (h.l === 1) { n.c = 0; x.pc = 2; } else x.pc = 3; }
        else if (h.pc === 2) { n.flag = inv ? h.f : 1; x.pc = 0; x.r++; x.l = 0; }
        else { if (inv ? s.flag !== h.f : s.flag === 0) return; x.pc = 0; x.r++; x.l = 0; }
        alguno = true; v(n);
      });
      if (!alguno && s.h.some(h => h.r < rondas)) bloqueos++;
    })({ c: 0, flag: 0, duena: -1, h: [0, 1].map(() => ({ pc: 0, r: 0, f: 0, l: 0 })) });
    return bloqueos;
  };
  A.equal(explora(false, 1), 0); A.ok(explora(false, 2) > 0); A.equal(explora(true, 2), 0); A.equal(explora(true, 3), 0);
});

/* ── Ocurre-antes ── */
const O = c => mp.ocurre(c), sal = c => { const r = O(c); return r.ub ? 'UB:' + [...new Set(r.carreras.map(x => x.x))].join() : r.salidas.map(s => s.clave).join(' | '); };
const P5 = (e, l) => ({ atomicas: 'a b', hilos: [`c = 1\na.store(1, ${e})\nb.store(2, ${e})`, `while (b.load(${l}) != 2) {}\nc = 2\nwhile (a.load(${l}) != 1) {}\nb.store(3, ${e})`, `while (b.load(${l}) != 3) {}\nprint a, b, c`] });
test('Enero 2025 P5: relajadas, secuencial y adquisición-liberación', () => {
  A.equal(sal(P5('relaxed', 'relaxed')), 'UB:c'); A.equal(sal(P5('seq_cst', 'seq_cst')), '1, 3, 2'); A.equal(sal(P5('release', 'acquire')), '1, 3, 2');
  A.equal(sal(P5('release', 'relaxed')), 'UB:c'); A.equal(sal(P5('relaxed', 'acquire')), 'UB:c');
});
const J4 = (e1, e2, l2, l1, c) => ({ atomicas: 'val1 val2 count', hilos: [`val1.store(true, ${e1})\nval2.store(true, ${e2})`, `while (!val2.load(${l2})) {}\nif (val1.load(${l1})) count.fetch_add(1, ${c})`], despues: 'print count' });
test('Junio 2025 P4 y E5_5 ej. 1: imprime 1; todo relajado puede imprimir 0', () => {
  A.equal(sal(J4('seq_cst', 'seq_cst', 'seq_cst', 'seq_cst', 'seq_cst')), '1');
  A.equal(sal(J4('relaxed', 'release', 'acquire', 'relaxed', 'relaxed')), '1');
  A.equal(sal(J4('relaxed', 'relaxed', 'acquire', 'relaxed', 'relaxed')), '0 | 1');
  A.equal(sal(J4('relaxed', 'release', 'relaxed', 'relaxed', 'relaxed')), '0 | 1');
});
const C13 = (e, l) => ({ atomicas: 'n', hilos: [`x = 42\nn.store(1, ${e})\nz = 21`, `while (n.load(${l}) < 1) {}\nprint z, x`] });
test('Enero 2026 C13 y E5_3 ej. 1: carrera sobre z, también con seq_cst', () => {
  A.equal(sal(C13('release', 'acquire')), 'UB:z'); A.equal(sal(C13('seq_cst', 'seq_cst')), 'UB:z');
  A.equal(sal({ atomicas: 'n', hilos: ['x = 42\nn.store(1)\nz = 21', 'while (n < 1) {}\nprint z, x'] }), 'UB:z');
  A.equal(sal({ atomicas: 'n', hilos: ['x = 42\nz = 21\nn.store(1)', 'while (n.load() < 1) {}\nprint z, x'] }), '21, 42');
});
test('E5_5 ej. 2 y E5_3 ej. 3: las funciones sin orden explícito son seq_cst', () => {
  A.equal(sal({ atomicas: 'a b', hilos: ['a.store(1)\nb.store(2)', 'while (b.load() != 2) {}\nwhile (a.load() != 1) {}\nb.store(3)', 'while (b.load() != 3) {}\nprint a, b'] }), '1, 3');
  A.equal(sal({ atomicas: 'a b', hilos: ['c = 1\na.store(1)\nb.store(2)', 'while (b.load() != 2) {}\nc = 2\nwhile (a.load() != 1) {}\nb.store(3)', 'while (b.load() != 3) {}\nprint a, b, c'] }), '1, 3, 2');
});
test('L5_5 · 12: el escritor y el lector', () => {
  A.equal(sal({ atomicas: 'f', hilos: ['v = 10\nf.store(true)', 'while (!f.load()) {}\nprint v'] }), '10');
});
const lit = (hilos, extra) => O({ atomicas: 'x y', hilos, ...extra }).salidas.map(s => s.valores.join('')).sort();
test('Pruebas clásicas del modelo de C11', () => {
  const MP = (e, l) => lit([`x.store(1, relaxed)\ny.store(1, ${e})`, `r1 = y.load(${l})\nr2 = x.load(relaxed)`]);
  A.deepEqual(MP('relaxed', 'relaxed'), ['00', '01', '10', '11']); A.deepEqual(MP('release', 'acquire'), ['00', '01', '11']);
  const SB = (e, l) => lit([`x.store(1, ${e})\nr1 = y.load(${l})`, `y.store(1, ${e})\nr2 = x.load(${l})`]);
  A.deepEqual(SB('release', 'acquire'), ['00', '01', '10', '11']); A.deepEqual(SB('seq_cst', 'seq_cst'), ['01', '10', '11']);
  A.deepEqual(lit(['r1 = x.load(relaxed)\ny.store(1, relaxed)', 'r2 = y.load(relaxed)\nx.store(1, relaxed)']), ['00', '01', '10', '11'], 'con relaxed y sin dependencia la escritura puede adelantarse');
  A.deepEqual(lit(['x.store(1, relaxed)\nx.store(2, relaxed)', 'r1 = x.load(relaxed)\nr2 = x.load(relaxed)']), ['00', '01', '02', '11', '12', '22'], 'lecturas coherentes');
  // secuencia de liberación a través de un fetch_add relajado de otro hilo
  A.deepEqual(lit(['x.store(1, relaxed)\ny.store(1, release)', 'y.fetch_add(1, relaxed)', 'r1 = y.load(acquire)\nr2 = x.load(relaxed)']).filter(s => s === '20'), []);
});
/* Regresiones de la revisión independiente */
test('Con relaxed el orden lectura→escritura solo se exige si hay dependencia, acquire o release', () => {
  const lb = (l, e, s1 = 'y.store(1, E)', s2 = 'x.store(1, E)') => lit([`r1 = x.load(${l})\n${s1.replace('E', e)}`, `r2 = y.load(${l})\n${s2.replace('E', e)}`]);
  A.ok(lb('relaxed', 'relaxed').includes('11'));
  A.deepEqual(lb('relaxed', 'relaxed', 'y.store(r1, E)', 'x.store(r2, E)'), ['00'], 'dependencia de datos');
  A.ok(lb('relaxed', 'relaxed', 'y.store(1, E)', 'x.store(r2, E)').includes('11'), 'con una sola dependencia no se cierra el ciclo');
  A.ok(!lb('acquire', 'relaxed').includes('11')); A.ok(!lb('relaxed', 'release').includes('11'));
  const ctrl = O({ atomicas: 'x y', hilos: ['while (x.load(relaxed) != 1) {}\ny.store(1, relaxed)', 'while (y.load(relaxed) != 1) {}\nx.store(1, relaxed)'] });
  A.ok(ctrl.sinFin, 'dependencia de control: ninguno puede empezar');
  const si = O({ atomicas: 'x y', hilos: ['if (x.load(relaxed)) y.store(1, relaxed)', 'if (y.load(relaxed)) x.store(1, relaxed)'], despues: 'print x, y' });
  A.deepEqual(si.salidas.map(s => s.clave), ['0, 0']);
});
test('Una rama que nunca se toma no inventa una carrera', () => {
  const c = e => ({ atomicas: 'listo', hilos: [`dato = 5\nlisto.store(1, ${e})\nextra = 1`, 'while (listo.load(acquire) != 1) {}\nif (dato == 0) extra = 2'], despues: 'print extra' });
  A.equal(sal(c('release')), '1');
  A.match(sal(c('relaxed')), /^UB:/);
  A.match(sal({ atomicas: '', hilos: ['bandera = 1', 'while (bandera != 1) {}'] }), /^UB:bandera/, 'esperar sobre una variable normal es carrera');
});
test('Relajado contra el modelo weak cuando cada hilo toca cada variable una vez (dos motores)', () => {
  let casos = 0;
  for (let k = 0; k < 600; k++) {
    let n = 0;
    const hilos = [0, 1].map(() => {
      const xs = ['x', 'y', 'z'].sort(() => azar() - 0.5).slice(0, 1 + ent(3)), o = [], c = []; let ult = null;
      for (const x of xs) {
        const t = ent(10);
        if (t < 3) { const v = 1 + ent(2); o.push(`${x}.store(${v}, relaxed)`); c.push(`${x} = ${v}`); }
        else if (t < 4) { o.push(`${x}.store(1, release)`); c.push(`RELEASE ${x} = 1`); }
        else if (t < 7) { const r = `r${++n}`; o.push(`${r} = ${x}.load(relaxed)`); c.push(`${r} = ${x}`); ult = r; }
        else if (t < 8) { const r = `r${++n}`; o.push(`${r} = ${x}.load(acquire)`); c.push(`${r} = ACQUIRE ${x}`); ult = r; }
        else if (ult) { o.push(`${x}.store(${ult}, relaxed)`); c.push(`${x} = ${ult}`); }
        else { o.push(`${x}.store(2, relaxed)`); c.push(`${x} = 2`); }
      }
      return [o.join('\n'), c.join('\n')];
    });
    if (!n) continue;
    casos++;
    const a = O({ atomicas: 'x y z', hilos: hilos.map(h => h[0]) }).salidas.map(s => s.valores.join('')).sort();
    const b = mp.consistencia({ hilos: hilos.map(h => h[1]), modelo: 'rc' }).resultados.map(r => r.valores.join('')).sort();
    A.deepEqual(a, b, hilos.map(h => h[1]).join('\n---\n'));
  }
  A.ok(casos > 400);
});
test('En weak, ACQUIRE actúa como SYNC también sobre su propia dirección', () => {
  const p = ['x = 1\nr1 = ACQUIRE x\nr2 = y', 'y = 1\nr3 = ACQUIRE y\nr4 = x'];
  const cero = m => C(p, m).some(c => { const v = c.split(','); return v[1] === '0' && v[3] === '0'; });
  A.ok(!cero('weak')); A.ok(!cero('sc')); A.ok(cero('rc'), 'en release el ACQUIRE puede leer del búfer');
});
test('E5_3 ej. 3 como accesos normales de una máquina weak: seis salidas', () => {
  const r = C(['dato = 1\nx = 1\npaso = 2', 'espera paso == 2\ndato = 2\nespera x == 1\npaso = 3', 'espera paso == 3\nr1 = x\nr2 = paso\nr3 = dato'], 'weak');
  A.deepEqual(r, ['0,3,0', '0,3,1', '0,3,2', '1,3,0', '1,3,1', '1,3,2']);
});
test('Directorio: «lw t1» sin variable da un mensaje, como en espionaje', () => {
  A.throws(() => mp.directorio({ texto: 'P1: lw t1' }), /falta la variable/);
  A.throws(() => mp.directorio({ texto: 'P1: lw x\nP2: lw $t2' }), /línea 2: .*falta la variable/);
  A.doesNotThrow(() => mp.directorio({ texto: 'P1: lw x\nP1: desalojar x' }));
});
test('seq_cst sin variables normales da lo mismo que la consistencia secuencial', () => {
  for (let k = 0; k < 500; k++) {
    let n = 0;
    const hilos = [0, 1].map(() => Array.from({ length: 1 + ent(3) }, () => { const x = de(['x', 'y']); return azar() < 0.5 ? `${x} = ${1 + ent(2)}` : `r${++n} = ${x}`; }).join('\n'));
    if (!n) continue;
    const a = lit(hilos), b = mp.consistencia({ hilos, modelo: 'sc' }).resultados.map(r => r.valores.join('')).sort();
    A.deepEqual(a, b, hilos.join('\n---\n'));
  }
});
test('Errores de entrada con mensaje claro', () => {
  A.throws(() => mp.accesos('P1: cargar X', 2, [{ n: 'X', dir: 0 }]), /línea 1/);
  A.throws(() => mp.accesos('P3: lw X', 2, [{ n: 'X', dir: 0 }]), /no existe/);
  A.throws(() => mp.variables('X zz 1'), /dirección/);
  A.throws(() => MSI('X 0 1', 'P1: sw t1, X'), /todavía no tiene valor/);
  A.throws(() => mp.hilo('x = y', 'Hilo 1'), /memoria a memoria/);
  A.throws(() => mp.patron('P Q'), /no entiendo/);
  A.throws(() => O({ atomicas: 'a', hilos: ['r1 = a.load(release)'] }), /no vale/);
  A.throws(() => O({ atomicas: '', hilos: ['a.store(1)'] }), /atómicas/);
  A.throws(() => L({ hilos: 9 }), /2 a 6/);
});
