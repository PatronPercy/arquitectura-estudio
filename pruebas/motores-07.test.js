/* Pruebas de los motores y del contenido del tema 07.
   Ejecutar con: node --test pruebas/motores-07.test.js                                             */
const test = require('node:test'), A = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const raiz = path.join(__dirname, '..'), mia = `${raiz}/temas/07-laboratorios`;
require(raiz + '/comun/js/nucleo.js');
for (const f of ['lenguaje', 'segmentado']) require(`${raiz}/temas/03-cpu/motores/${f}.js`);
for (const f of ['omp', 'csc', 'sistema', 'ripes']) require(`${mia}/motores/${f}.js`);
for (const f of ['teoria', 'preguntas', 'ejercicios']) require(`${mia}/${f}.js`);
const { AE } = globalThis, m = AE.m;
const azar = AE.azar(20261222), ent = (a, b) => a + Math.floor(azar() * (b - a + 1)), de = l => l[ent(0, l.length - 1)];
const suma = a => a.reduce((s, x) => s + x, 0), cerca = (a, b, t = 1e-9) => A.ok(Math.abs(a - b) <= t, `${a} ≠ ${b}`);

/* ── Planificaciones: segunda implementación, tic a tic, con costes enteros ── */
function tics(costes, p, tipo, chunk, sobre) {
  const n = costes.length, quien = Array(n), libre = Array(p).fill(0);
  if (tipo === 'static') {
    const q = Math.floor(n / p), r = n % p;
    for (let i = 0; i < n; i++) quien[i] = chunk ? Math.floor(i / chunk) % p : i < r * (q + 1) ? Math.floor(i / (q + 1)) : r + Math.floor((i - r * (q + 1)) / q);
    for (let i = 0; i < n; i++) libre[quien[i]] += costes[i];
    return { quien, total: Math.max(...libre) };
  }
  let sig = 0, t = 0; const resta = Array(p).fill(0);
  while (sig < n || resta.some(x => x > 0)) {
    for (let h = 0; h < p; h++) if (resta[h] === 0 && sig < n) {
      const k = tipo === 'dynamic' ? (chunk || 1) : Math.max(chunk || 1, Math.floor((n - sig + p - 1) / p)), fin = Math.min(n, sig + k);
      let c = sobre; for (; sig < fin; sig++) { quien[sig] = h; c += costes[sig]; }
      resta[h] = c;
    }
    for (let h = 0; h < p; h++) if (resta[h] > 0) resta[h]--;
    t++;
  }
  return { quien, total: t };
}
test('planificaciones: igual que una simulación tic a tic en 3000 casos', () => {
  for (let k = 0; k < 3000; k++) {
    const costes = Array.from({ length: ent(1, 60) }, () => ent(1, 9)), p = ent(1, 8), tipo = de(['static', 'dynamic', 'guided']), chunk = ent(0, 7), sobre = tipo === 'static' ? 0 : ent(0, 3);
    const r = m.ompPlan({ costes, p, tipo, chunk, sobrecarga: sobre }), o = tics(costes, p, tipo, chunk, sobre), caso = JSON.stringify({ costes, p, tipo, chunk, sobre });
    A.deepEqual(r.porIter, o.quien, caso); A.equal(r.total, o.total, caso);
    A.equal(suma(r.hilos.map(x => x.iter)), costes.length); A.equal(suma(r.hilos.map(x => x.trabajo)), suma(costes));
    A.ok(r.total >= suma(costes) / p - 1e-9 && r.total >= Math.max(...costes)); A.ok(r.speedup <= p + 1e-9 && r.desequilibrio >= -1e-9);
  }
});
/* Comprobado además compilando con GCC 13 (libgomp): mismos tamaños de bloque */
test('guided sigue la regla de GCC y static reparte el resto a los primeros', () => {
  const tam = (n, p, chunk) => m.ompPlan({ costes: Array(n).fill(1), p, tipo: 'guided', chunk }).bloques.sort((a, b) => a.desde - b.desde).map(b => b.hasta - b.desde);
  A.deepEqual(tam(40, 4, 1), [10, 8, 6, 4, 3, 3, 2, 1, 1, 1, 1]); A.deepEqual(tam(50, 4, 4), [13, 10, 7, 5, 4, 4, 4, 3]); A.deepEqual(tam(60, 4, 8), [15, 12, 9, 8, 8, 8]);
  A.equal(m.ompPlan({ costes: Array(10).fill(1), p: 4 }).porIter.join(''), '0001112233');
  A.equal(m.ompPlan({ costes: Array(20).fill(1), p: 4, chunk: 2 }).porIter.join(''), '00112233001122330011');
});
test('costes y entradas absurdas', () => {
  A.deepEqual(m.ompCostes({ n: 5, perfil: 'densa', ini: 1, largo: 2, factor: 4 }), [1, 4, 4, 1, 1]); A.deepEqual(m.ompCostes({ n: 3, perfil: 'decreciente' }), [3, 2, 1]);
  A.deepEqual(m.ompCostes({ perfil: 'mano', lista: '2 1,5 3' }), [2, 1.5, 3]);
  for (const f of [() => m.ompCostes({ n: 0 }), () => m.ompCostes({ n: 500 }), () => m.ompLista('a b'), () => m.ompLista(''), () => m.ompPlan({ costes: [1], p: 0 }), () => m.ompPlan({ costes: [1], p: 2, sobrecarga: -1 }), () => m.ompPlan({ costes: [1], p: 2, tipo: 'x' })]) A.throws(f, Error);
});

/* ── Ámbito ── */
test('ámbito: los ejemplos 6 y 9', () => {
  const r = o => m.ompAmbito({ p: 4, desde: 1, hasta: 4, cuerpo: 'suma', ...o });
  A.equal(r({ clausula: 'reduction', inicial: 3 }).fuera, 13); A.equal(r({ clausula: 'firstprivate', inicial: 44 }).fuera, 44);
  A.equal(r({ clausula: 'ambas', inicial: 22 }).fuera, 26); A.equal(r({ clausula: 'lastprivate', inicial: 11 }).fuera, null);
  A.equal(r({ clausula: 'private', inicial: 44, hasta: 999 }).fuera, 44);
  A.equal(r({ clausula: 'reduction', inicial: 0, hasta: 100 }).fuera, 5050);
  A.equal(r({ clausula: 'shared', inicial: 3 }).fuera, null); A.equal(r({ clausula: 'shared', inicial: 3, p: 1 }).fuera, 13);
  A.deepEqual(r({ clausula: 'shared', cuerpo: 'asigna' }).posibles, [10, 20, 30, 40]);
});
test('ámbito: segunda implementación en 2000 casos', () => {
  for (let k = 0; k < 2000; k++) {
    const desde = ent(-5, 5), hasta = desde + ent(0, 30), p = ent(1, 8), inicial = ent(-20, 20), cuerpo = de(['suma', 'max']), clausula = de(['firstprivate', 'ambas', 'reduction', 'lastprivate', 'private']);
    const r = m.ompAmbito({ clausula, cuerpo, inicial, desde, hasta, p });
    const is = Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i), q = Math.floor(is.length / p), resto = is.length % p;
    let a = 0; const partes = Array.from({ length: p }, (_, h) => is.slice(a, a += q + (h < resto ? 1 : 0))).filter(x => x.length);
    const op = cuerpo === 'suma' ? (x, i) => x + i : (x, i) => Math.max(x, i);
    const esp = clausula === 'private' || clausula === 'firstprivate' ? inicial : clausula === 'lastprivate' ? null : clausula === 'ambas' ? partes[partes.length - 1].reduce(op, inicial) : is.reduce(op, inicial);
    A.equal(r.fuera, esp, JSON.stringify({ desde, hasta, p, inicial, cuerpo, clausula }));
  }
});

/* ── Carreras: fuerza bruta de todos los órdenes ── */
function bruta({ hilos, veces, inicial, suma: s, protege }) {
  const prog = m.ompPrograma(protege, veces), cuenta = new Map(), quedan = Array(hilos).fill(prog.length), orden = [];
  const corre = () => { let x = inicial, dueno = -1; const pc = Array(hilos).fill(0), reg = [], loc = Array(hilos).fill(0);
    for (const t of orden) { const o = prog[pc[t]++];
      if (o === 'entra') { if (dueno >= 0) return null; dueno = t; } else if (o === 'sale') dueno = -1; else if (o === 'lee') reg[t] = x; else if (o === 'suma') reg[t] += s; else if (o === 'escribe') x = reg[t]; else if (o === 'atomico') x += s; else if (o === 'local') loc[t] += s; else x += loc[t]; }
    return x; };
  (function rec() { if (quedan.every(q => !q)) { const v = corre(); if (v !== null) cuenta.set(v, (cuenta.get(v) || 0) + 1); return; } for (let t = 0; t < hilos; t++) if (quedan[t]) { quedan[t]--; orden.push(t); rec(); orden.pop(); quedan[t]++; } })();
  return [...cuenta].sort((a, b) => a[0] - b[0]);
}
test('carrera: mismos resultados y recuentos que enumerando todos los órdenes', () => {
  for (const protege of ['nada', 'atomic', 'critical', 'reduction']) for (const [hilos, veces] of [[2, 1], [2, 2], [3, 1], [2, 3], [4, 1]]) {
    const n = m.ompPrograma(protege, veces).length, fact = k => k < 2 ? 1 : k * fact(k - 1);
    if (fact(n * hilos) / fact(n) ** hilos > 3e5) continue;           // la enumeración sería demasiado larga
    const cfg = { protege, hilos, veces, inicial: ent(-3, 3), suma: de([1, 2, -1]) }, r = m.ompCarrera(cfg);
    A.deepEqual(r.resultados.map(x => [x.valor, x.casos]), bruta(cfg), JSON.stringify(cfg));
    for (const x of r.resultados) A.equal(m.ompIntercalado(cfg, x.orden).final, x.valor, 'el orden testigo produce el valor');
    if (protege !== 'nada') A.deepEqual(r.resultados.map(x => x.valor), [r.correcto]);
  }
});
test('carrera: el clásico 2 hilos × 2 sumas da 2, 3 o 4', () => {
  const r = m.ompCarrera({ hilos: 2, veces: 2, inicial: 0, suma: 1, protege: 'nada' });
  A.deepEqual(r.resultados.map(x => x.valor), [2, 3, 4]); A.equal(r.total, 924);
  A.equal(m.ompIntercalado({ hilos: 2, veces: 2, inicial: 0, suma: 1, protege: 'nada' }, [0, 1, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1]).final, 2);
  A.equal(m.ompIntercalado({ hilos: 2, veces: 1, inicial: 0, suma: 1, protege: 'nada' }, [0, 1, 0, 1, 0, 1]).final, 1);
});
test('carrera: órdenes imposibles y límites', () => {
  const c = { hilos: 2, veces: 1, inicial: 0, suma: 1, protege: 'critical' };
  A.throws(() => m.ompIntercalado(c, [0, 1]), /sección crítica/); A.throws(() => m.ompIntercalado(c, [2]), /no existe/); A.throws(() => m.ompIntercalado({ ...c, protege: 'atomic' }, [0, 0]), /terminado/);
  A.throws(() => m.ompCarrera({ ...c, hilos: 4, veces: 3 }), /demasiados/); A.throws(() => m.ompCarrera({ ...c, hilos: 1 }), Error);
});

/* ── Región paralela ── */
const reg = (t, p = 4) => m.ompRegion(m.ompLeeRegion(t), p);
test('región: single, nowait, master y critical', () => {
  const a = reg('todos 3 5 2 4\nsingle 4\ntodos 4 2 1 3');
  A.deepEqual(a.seg.filter(s => s.tipo === 'single').map(s => [s.hilo, s.ini, s.fin]), [[2, 2, 6]]); A.equal(a.total, 10);
  const b = reg('todos 3 5 2 4\nsingle 4 nowait\ntodos 4 2 1 3'); A.equal(b.seg.filter(s => s.tipo === 'espera').length, 0); A.equal(b.total, 7);
  const c = reg('todos 3 5 2 4\nmaster 4\ntodos 2'); A.deepEqual(c.seg.filter(s => s.tipo === 'master').map(s => s.hilo), [0]); A.equal(c.total, 9);
  A.equal(reg('todos 1 2 3 4\ncritical 2').total, 9);
  A.equal(reg('for 1 1 1 1 4 4 4 4 nowait\nfor 4 4 4 4 1 1 1 1').total, 10); A.equal(reg('for 1 1 1 1 4 4 4 4\nfor 4 4 4 4 1 1 1 1').total, 16);
  A.equal(reg('sections 6 2 3\ntodos 1').total, 7);
});
test('región: propiedades en 2000 programas al azar', () => {
  for (let k = 0; k < 2000; k++) {
    const p = ent(1, 6), lineas = Array.from({ length: ent(1, 6) }, () => { const t = de(['todos', 'single', 'master', 'critical', 'barrier', 'for', 'sections']), nw = ['single', 'for', 'sections'].includes(t) && azar() < 0.4 ? ' nowait' : '';
      return t === 'barrier' ? t : t === 'for' || t === 'sections' ? `${t} ${Array.from({ length: ent(1, 7) }, () => ent(1, 5)).join(' ')}${nw}` : `${t} ${ent(1, 5)}${nw}`; });
    const r = reg(lineas.join('\n'), p), caso = p + ': ' + lineas.join(' | ');
    for (let h = 0; h < p; h++) { const s = r.seg.filter(x => x.hilo === h).sort((a, b) => a.ini - b.ini); for (let i = 1; i < s.length; i++) A.ok(s[i].ini >= s[i - 1].fin - 1e-9, caso); A.equal(suma(s.map(x => x.fin - x.ini)), r.total, 'cada hilo llega al final: ' + caso); }
    const cr = r.seg.filter(x => x.tipo === 'critical').sort((a, b) => a.ini - b.ini); for (let i = 1; i < cr.length; i++) A.ok(cr[i].ini >= cr[i - 1].fin, 'exclusión mutua: ' + caso);
    lineas.forEach((l, i) => { const s = r.seg.filter(x => x.k === i && x.tipo !== 'espera'); const t = l.split(' ')[0];
      if (t === 'single' || t === 'master') A.equal(s.length, 1, caso); if (t === 'critical') A.equal(s.length, p, caso); if (t === 'sections') A.equal(s.length, l.replace(' nowait', '').split(' ').length - 1, caso); });
  }
});
/* Segunda implementación: reloj que avanza de tic en tic, con cola para el cerrojo. Duraciones enteras */
function regionTics(B, p) {
  const FIN = B.length, va = Array(p).fill(0), st = Array(p).fill('libre'), fin = Array(p).fill(0), tras = Array(p).fill(null), llego = Array(p).fill(0);
  const tomado = B.map(() => false), dadas = B.map(() => 0);
  let t = 0, dueno = -1;
  const corre = (h, d, despues) => { st[h] = 'corre'; fin[h] = t + d; tras[h] = despues; };
  const sale = h => { const b = B[va[h]]; if (b.nowait) { va[h]++; st[h] = 'libre'; } else st[h] = 'barrera'; };
  const avanza = h => {
    if (st[h] === 'corre') { if (fin[h] > t) return false; st[h] = 'libre'; tras[h](); return true; }
    if (st[h] === 'cola') {
      const primero = st.map((x, i) => i).filter(i => st[i] === 'cola').sort((a, b) => llego[a] - llego[b] || a - b)[0];
      if (dueno >= 0 || primero !== h) return false;
      dueno = h; corre(h, B[va[h]].d[0], () => { dueno = -1; va[h]++; }); return true;
    }
    if (st[h] !== 'libre' || va[h] > FIN) return false;
    const k = va[h], b = B[k];
    if (k === FIN || b.tipo === 'barrier') st[h] = 'barrera';
    else if (b.tipo === 'todos') corre(h, b.d.length > 1 ? b.d[h] : b.d[0], () => va[h]++);
    else if (b.tipo === 'single') { if (tomado[k]) sale(h); else { tomado[k] = true; corre(h, b.d[0], () => sale(h)); } }
    else if (b.tipo === 'master') { if (h) va[h]++; else corre(h, b.d[0], () => va[h]++); }
    else if (b.tipo === 'critical') { st[h] = 'cola'; llego[h] = t; }
    else if (b.tipo === 'for') { const q = Math.floor(b.d.length / p), r = b.d.length % p, a = h * q + Math.min(h, r); corre(h, suma(b.d.slice(a, a + q + (h < r ? 1 : 0))), () => sale(h)); }
    else if (dadas[k] < b.d.length) corre(h, b.d[dadas[k]++], () => {});
    else sale(h);
    return true;
  };
  for (; va.some(x => x <= FIN); t++) {
    for (let cambia = true; cambia;) {
      cambia = false;
      for (let h = 0; h < p; h++) if (avanza(h)) { cambia = true; break; }      // empate: siempre el de menor número
      if (st.every(x => x === 'barrera')) { for (let h = 0; h < p; h++) { va[h]++; st[h] = 'libre'; } cambia = true; if (va[0] > FIN) return t; }
    }
    A.ok(t < 5000, 'no termina');
  }
  return t - 1;
}
test('región: dos critical seguidos sin barrera no crean esperas falsas', () => {
  const r = reg('todos 0 100\ncritical 2\ncritical 2', 2); A.equal(r.total, 104); A.equal(r.espera, 100);   // el hilo 0 solo espera al final
  A.deepEqual(r.seg.filter(s => s.tipo === 'critical').map(s => [s.hilo, s.ini, s.fin]), [[0, 0, 2], [0, 2, 4], [1, 100, 102], [1, 102, 104]]);
});
test('región: mismo tiempo que una simulación tic a tic en 4000 programas', () => {
  for (let k = 0; k < 4000; k++) {
    const p = ent(1, 5), lineas = Array.from({ length: ent(1, 7) }, () => { const t = de(['todos', 'todos', 'single', 'master', 'critical', 'critical', 'barrier', 'for', 'sections']), nw = ['single', 'for', 'sections'].includes(t) && azar() < 0.6 ? ' nowait' : '';
      return t === 'barrier' ? t : t === 'todos' && azar() < 0.7 ? `todos ${Array.from({ length: p }, () => ent(0, 6)).join(' ')}` : t === 'for' || t === 'sections' ? `${t} ${Array.from({ length: ent(1, 7) }, () => ent(0, 4)).join(' ')}${nw}` : `${t} ${t === 'critical' ? ent(1, 4) : ent(0, 4)}${nw}`; });     // critical 0 solo daría empates arbitrarios
    A.equal(reg(lineas.join('\n'), p).total, regionTics(m.ompLeeRegion(lineas.join('\n')), p), p + ': ' + lineas.join(' | '));
  }
});
test('región: líneas mal escritas', () => {
  for (const t of ['', 'hola 2', 'single', 'master 2 nowait', 'barrier 3', 'single 1 2', 'todos -1']) A.throws(() => m.ompLeeRegion(t), Error, t);
  A.throws(() => reg('todos 1 2'), /4 hilos|hay 4/);
});

/* ── CSC ── */
test('CSC: reconstruye la matriz y multiplica como la densa, 1500 casos', () => {
  for (let k = 0; k < 1500; k++) {
    const M = ent(1, 9), N = ent(1, 9), D = Array.from({ length: M }, () => Array.from({ length: N }, () => azar() < 0.35 ? ent(-9, 9) : 0)), c = m.cscDe(D), x = Array.from({ length: N }, () => ent(-5, 5));
    const R = Array.from({ length: M }, () => Array(N).fill(0)); for (let j = 0; j < N; j++) for (let q = c.colPtr[j]; q < c.colPtr[j + 1]; q++) R[c.rowInd[q]][j] = c.values[q];
    A.deepEqual(R, D); A.equal(c.colPtr.length, N + 1); A.equal(c.nnz, c.values.length);
    A.deepEqual(m.cscProducto(c, x).y, D.map(f => suma(f.map((v, j) => v * x[j])) + 0));
  }
});
const acum = cols => cols.reduce((a, x) => a.concat(a[a.length - 1] + x), [0]);
test('corte por no nulos: contiguo, completo y cerca del objetivo', () => {
  for (let k = 0; k < 3000; k++) {
    const cols = Array.from({ length: ent(1, 40) }, () => azar() < 0.2 ? 0 : azar() < 0.1 ? ent(20, 90) : ent(1, 8)), p = ent(1, 8), cp = acum(cols), b = m.cscCortes(cp, p);
    A.equal(b.length, p); A.equal(b[0].desde, 0); A.equal(b[p - 1].hasta, cols.length); for (let i = 1; i < p; i++) A.equal(b[i].desde, b[i - 1].hasta);
    for (let i = 0; i < p - 1; i++) A.ok(Math.abs(cp[b[i].hasta] - cp[cols.length] * (i + 1) / p) <= Math.max(...cols) / 2 + 1e-9, JSON.stringify({ cols, p }));
  }
});
test('reparto en casos límite: zona densa y columnas uniformes', () => {
  const densa = acum(Array.from({ length: 20000 }, (_, j) => j < 200 ? 1000 : 5));
  const b = m.cscCortes(densa, 16); for (let i = 0; i < 10; i++) A.ok([18, 19].includes(b[i].hasta - b[i].desde), `bloque ${i}: ${b[i].hasta - b[i].desde}`);
  cerca((densa[1250]) / densa[20000], 2 / 3, 0.03);
  const uni = m.cscCortes(acum(Array(20000).fill(10)), 16); A.ok(uni.every(x => x.hasta - x.desde === 1250));
});
test('reparto: ejercicio de balanceo', () => {
  const cp = acum([6, 8, 46, 40, 5, 5, 5, 5]), r = k => m.cscReparto({ colPtr: cp, p: 2, modo: k });
  A.equal(r('columnas').total, 100); A.equal(r('nnz').total, 60); A.equal(r('nnz').bloques[0].hasta, 3); A.equal(r('dynamic').total, 62); A.equal(r('columnas').speedup, 1.2);
  A.throws(() => m.cscReparto({ colPtr: cp, p: 0, modo: 'nnz' }), Error); A.throws(() => m.cscLee('1 2\n3'), Error); A.throws(() => m.cscLee('a'), Error); A.throws(() => m.cscProducto(m.cscDe([[1, 2]]), [1]), Error);
});

/* ── perf, Amdahl y Slurm ── */
test('perf: potencia = energía / tiempo', () => {
  const f = m.perfCalcula(m.perfLee('1; 6,4; 1200\n16; 2,5; 500'), 75);
  cerca(f[0].P, 187.5); cerca(f[1].P, 200); cerca(f[1].speedup, 2.56); cerca(f[1].ahorro, 2.4); cerca(f[1].extra, 500 - 75 * 2.5);
  cerca(m.perfCalcula(m.perfLee('x; 2; 10; 7'))[0].cpus, 3.5);
  for (const t of ['', 'a; 1', 'a; 0; 5', 'a; b; 5', 'a; 1; 1,152.5']) A.throws(() => m.perfLee(t), Error, t);
});
test('perf: el punto de millares no se lee como decimal sin avisar', () => {
  const r = m.perfLee('a; 1; 1.152\nb; 1; 1.152,5\nc; 0.605; 2.5');
  A.deepEqual(r.map(x => [x.t, x.E]), [[1, 1152], [1, 1152.5], [0.605, 2.5]]);
  A.equal(r.avisos.length, 1); A.match(r.avisos[0], /«1\.152» se ha leído como 1152/); A.match(r.avisos[0], /1,152/);
  A.equal(m.perfNum('1.000').x, 1000); A.ok(m.perfNum('1.000').aviso); A.equal(m.perfNum('76,6').aviso, null);
});
test('Amdahl del benchmark', () => {
  const r = m.amdahlLab(20, 0.1, 4); A.equal(r.sec, 2); A.equal(r.par, 4.5); cerca(r.speedup, 1 / (0.1 + 0.9 / 4)); A.equal(r.user, 20);
  A.deepEqual(m.amdahlLab(20, 0.1, 8, 4), m.amdahlLab(20, 0.1, 4, 4));
});
const scr = (extra, cmd = './prog') => `#!/bin/bash\n#SBATCH --partition=avignon\n#SBATCH --ntasks=1\n${extra}\n${cmd}`;
const juzga = (t, o) => m.slurmJuzga(m.slurmLee(t), o), hay = (j, re) => j.avisos.some(a => re.test(a.texto));
test('Slurm: directivas, límite, hilos y salidas', () => {
  const j = juzga(scr('#SBATCH --cpus-per-task=4\n#SBATCH --time=00:02:00\n#SBATCH --output=res_%j.out', 'export OMP_NUM_THREADS=8\n./programa'), { dur: 150, job: 5120 });
  A.equal(j.cpus, 4); A.equal(j.hilos, 8); A.equal(j.salida, 'res_5120.out'); A.equal(j.errores, 'res_5120.out'); A.equal(j.lim, 120); A.ok(j.falla && hay(j, /lo cancela/) && hay(j, /compartiendo/));
  A.equal(juzga(scr('#SBATCH --time=00:05:00'), { dur: 20 }).falla, false);
  A.ok(hay(juzga(scr('#SBATCH --nodes=9')), /tiene 8 nodo/)); A.ok(hay(juzga(scr('').replace('avignon', 'paris')), /no existe/));
  A.equal(juzga('echo hola').salida, 'slurm-1234.out'); A.ok(hay(juzga('echo hola'), /#!/));
  const tarde = m.slurmLee('#!/bin/bash\necho a\n#SBATCH --partition=stan'); A.equal(tarde.dir.partition, undefined); A.equal(tarde.lineas[2].tipo, 'ignorada');
});
test('Slurm: varias opciones por línea, formatos de tiempo y variable delante de la orden', () => {
  const j = juzga('#!/bin/bash\n#SBATCH -p stan -N 1 -c 4\n#SBATCH --time=1-00:00:00\nOMP_NUM_THREADS=8 ./p', { dur: 200 });
  A.deepEqual([j.part, j.nodos, j.cpus, j.lim, j.hilos, j.falla], ['stan', 1, 4, 86400, 8, false]); A.ok(hay(j, /8 hilos y se reservan 4/));
  for (const [t, s] of [['90', 5400], ['10:30', 630], ['02:00:00', 7200], ['1-12', 129600], ['1-0:30', 88200], ['2-00:00:05', 172805]]) A.equal(juzga(`#!/bin/bash\n#SBATCH -t ${t}\n./p`).lim, s, t);
  const sin = juzga('#!/bin/bash\n#SBATCH --time=0\n./p', { dur: 99999 }); A.ok(sin.sinLimite && !sin.falla && sin.lim === null);
  for (const t of ['abc', '1:2:3:4', '1-']) A.ok(juzga(`#!/bin/bash\n#SBATCH --time=${t}\n./p`).falla, t);
  A.equal(m.slurmLee('#!/bin/bash\n#SBATCH -c4 --ntasks 2 # -N 9\n./p').dir.nodes, undefined);
  A.equal(juzga('#!/bin/bash\n#SBATCH -c 8\nexport OMP_NUM_THREADS=2\nOMP_NUM_THREADS=8 ./p').hilos, 8);
});
test('Slurm: cambiar una directiva no toca las demás de su línea', () => {
  const base = '#!/bin/bash\n#SBATCH -N 1 -c 4\n./p';
  A.equal(m.slurmPon(base, 'cpus-per-task', '8'), '#!/bin/bash\n#SBATCH -N 1 --cpus-per-task=8\n./p');
  A.equal(m.slurmPon(base, 'nodes', ''), '#!/bin/bash\n#SBATCH -c 4\n./p');
  A.equal(m.slurmPon('#!/bin/bash\n./p', 'time', '00:01:00'), '#!/bin/bash\n#SBATCH --time=00:01:00\n./p');
  A.equal(m.slurmPon('#!/bin/bash\n#SBATCH -n 1\n#SBATCH --ntasks=2\n./p', 'ntasks', '3'), '#!/bin/bash\n#SBATCH --ntasks=3\n./p');
  const claves = ['partition', 'nodes', 'ntasks', 'cpus-per-task', 'time'];
  for (let k = 0; k < 2000; k++) {
    const t = '#!/bin/bash\n' + Array.from({ length: ent(0, 3) }, () => '#SBATCH ' + Array.from({ length: ent(1, 3) }, () => de([`-p ${de(['avignon', 'stan'])}`, `--nodes=${ent(1, 3)}`, `-n${ent(1, 3)}`, `-c ${ent(1, 8)}`, `--time 00:0${ent(1, 9)}:00`])).join(' ')).join('\n') + '\n./p';
    const c = de(claves), v = de(['', '2']), antes = m.slurmLee(t).dir, despues = m.slurmLee(m.slurmPon(t, c, v)).dir;
    A.deepEqual(despues, Object.fromEntries(Object.entries({ ...antes, [c]: v }).filter(([, x]) => x !== '')), `${t} → ${c}=${v}`);
  }
});
test('Slurm: energía con salloc, con y sin srun', () => {
  const s = srun => `#!/bin/bash\nsalloc -p avignon -N 1 ${srun}perf stat -a -e power/energy-pkg/ ./benchmark 2000 100 0.1 8`;
  const mal = juzga(s(''), { modo: 'bash' }), bien = juzga(s('srun '), { modo: 'bash' });
  A.ok(mal.falla && /acceso/.test(mal.donde)); A.ok(!bien.falla && /reservado/.test(bien.donde)); A.equal(mal.hilos, 8);
  A.ok(hay(juzga(s('srun '), { modo: 'sbatch' }), /permiso/));
});

/* ── Lab 2: segunda implementación del procesador de 5 etapas, ciclo a ciclo, con la unidad de riesgos como en Ripes ── */
function ripes(prog, fw) {
  const reg = {}, mem = {}, v = r => r === 'x0' ? 0 : reg[r] || 0, traza = [];
  for (let pc = 0; pc < prog.instr.length && traza.length < 400;) {
    const s = prog.instr[pc], val = o => o.r ? v(o.r) : o.v; let sig = pc + 1, tomado = false;
    if (s.clase === 'carga') reg[s.dest] = mem[v(s.base) + s.desp] || 0; else if (s.clase === 'alm') mem[v(s.base) + s.desp] = v(s.dato);
    else if (s.clase === 'salto') { tomado = s.cond(val(s.o1), val(s.o2)); if (tomado) sig = prog.etiquetas[s.destino]; }
    else if (s.dest) reg[s.dest] = s.fn(val(s.o1), val(s.o2));
    traza.push({ s, pc, tomado }); pc = sig;
  }
  let IF = null, ID = null, EX = null, MEM = null, WB = null, sigT = 0, falso = null, ciclo = 0, anuladas = 0;
  const busca = () => { if (falso !== null) return falso < prog.instr.length ? { s: prog.instr[falso++], mala: true } : null; const x = traza[sigT]; if (!x) return null; sigT++; if (x.tomado) falso = x.pc + 1; return x; };
  IF = busca();
  for (;;) {
    ciclo++;
    if (WB && WB === traza[traza.length - 1]) return { ciclos: ciclo, anuladas };
    const usa = d => d && d.s.dest && ID && ID.s.fuentes.includes(d.s.dest);
    const vacia = EX && !EX.mala && EX.tomado, para = !vacia && (fw ? usa(EX) && EX.s.clase === 'carga' : usa(EX) || usa(MEM));
    WB = MEM; MEM = EX;
    if (vacia) { anuladas += (ID ? 1 : 0) + (IF ? 1 : 0); EX = ID = null; falso = null; IF = busca(); }
    else if (para) EX = null;
    else { EX = ID; ID = IF; if (ID && ID.tomado) falso = ID.pc + 1; IF = busca(); }
    A.ok(ciclo < 3000);
  }
}
test('Lab 2: los tres programas y sus alternativas', () => {
  const P = m.lab2Programas, r = k => m.lab2Corre(P[k]), tres = k => [r(k).mono.ciclos, r(k).sin.ciclos, r(k).con.ciclos];
  A.deepEqual(tres('c1'), [5, 13, 9]); A.deepEqual(tres('c2'), [10, 25, 18]); A.deepEqual(tres('c2b'), [7, 18, 11]); A.deepEqual(tres('c3'), [6, 16, 11]); A.deepEqual(tres('c3b'), [6, 14, 10]);
  A.equal(r('c2').con.porSaltos, 4); A.equal(r('c3').sin.detenciones, 6); A.equal(r('c3').con.detenciones, 1); A.equal(r('c3b').con.detenciones, 0);
  A.equal(Object.fromEntries(r('c3').regs).t0, 25); A.equal(Object.fromEntries(r('c3').regs).t1, 25); A.equal(Object.fromEntries(r('c2').regs).t2, 10); A.equal(Object.fromEntries(r('c1').regs).t4, 189);
  A.match(m.lab2Expande(P.c3), /lui a0, 0x10000\naddi a0, a0, 0/);
});
test('Lab 2: el motor de la 03 coincide con la segunda implementación en 4000 programas', () => {
  const R = () => 't' + ent(0, 4);
  for (let k = 0; k < 4000; k++) {
    const lin = []; const n = ent(2, 9);
    for (let i = 0; i < n; i++) lin.push(de([() => `add ${R()}, ${R()}, ${R()}`, () => `sub ${R()}, ${R()}, ${R()}`, () => `addi ${R()}, ${R()}, ${ent(0, 3)}`, () => `li ${R()}, ${ent(0, 3)}`, () => `lw ${R()}, 0(${R()})`, () => `sw ${R()}, 4(${R()})`, () => `mul ${R()}, ${R()}, ${R()}`])());
    if (k % 2) lin.splice(ent(0, lin.length - 1), 0, `${de(['beq', 'bne'])} ${R()}, ${R()}, fin`), lin.push(`fin: add ${R()}, ${R()}, ${R()}`);
    if (k % 3 === 0) lin.unshift('li s0, 0', 'li s1, ' + ent(1, 3), 'vuelta: addi s0, s0, 1'), lin.push('bne s0, s1, vuelta', `add ${R()}, s0, s1`);
    const txt = lin.join('\n'), prog = m.programa(txt), o = m.lab2Corre(txt);
    for (const [fw, x] of [[false, o.sin], [true, o.con]]) { const e = ripes(prog, fw); A.equal(x.ciclos, e.ciclos, `${fw ? 'con' : 'sin'} forwarding\n${txt}`); A.equal(x.anuladas, e.anuladas, `anuladas ${fw}\n${txt}`); }
  }
});
test('Lab 2: errores claros', () => {
  A.throws(() => m.lab2Corre('sumar t0'), /Línea 1/); A.throws(() => m.lab2Corre('li t0, 0\nli t1, 100\nv: addi t0, t0, 1\nbne t0, t1, v'), /80/);
});

/* ── Contenido ── */
const SIN_EXAMEN = 'no ha salido en los exámenes vistos';
test('teoría: 12 o 13 unidades, unos 170 huecos, cada frase con fuente y orden por utilidad', () => {
  const U = AE.teoria07, de1 = u => u.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])]), frases = U.flatMap(de1), huecos = l => l.reduce((s, f) => s + (f[0].match(/\[\[/g) || []).length, 0);
  A.ok(U.length === 12 || U.length === 13); A.ok(huecos(frases) >= 160 && huecos(frases) <= 180, String(huecos(frases)));
  A.deepEqual(frases.filter(f => !/ · |^Comprobado|^Añadido propio$/.test(f[1])).map(f => f[0]), []);
  A.match(U[0].t, /^perf/); A.equal(U[1].t, 'cachegrind'); A.equal(U.findIndex(u => u.t === 'oneTBB'), 8);
  const fuera = U.map((u, i) => u.pdf.includes(SIN_EXAMEN) ? i : -1).filter(i => i >= 0); A.deepEqual(fuera, [9, 10, 11]); for (const i of fuera) A.ok(U[i].idea.includes(SIN_EXAMEN));
  A.equal(huecos(de1(U[9])), 10); A.equal(huecos(de1(U[11])), 20);
  // solo las unidades que no han salido llevan frases sin hueco
  A.deepEqual(U.slice(0, 8).flatMap(de1).filter(f => !/\[\[[^\]]/.test(f[0])).map(f => f[0]), []);
  // las cifras medidas en la práctica no son huecos
  for (const [t] of frases) if (/speedup de|veces más/.test(t)) A.doesNotMatch(t, /\[\[/, t);
  const todo = frases.map(f => f[0]).join(' '); for (const x of ['cores', 'ram', 'gpu', 'affinity_partitioner', 'combina lo que hacen', 'mismo']) A.ok(todo.includes(x), x);
  // las marcas de código y negrita no pueden quedar partidas por un hueco
  for (const [t] of frases) { A.doesNotMatch(t, /\[\[\[|\]\]\]/, t); for (const p of t.split(/(\[\[.+?\]\])/)) if (!p.startsWith('[[')) A.ok((p.match(/`/g) || []).length % 2 === 0 && (p.match(/\*\*/g) || []).length % 2 === 0, t); }
});
test('15 preguntas, con 4 opciones distintas y la correcta no siempre la más larga', () => {
  const q = AE.preguntas07; A.equal(q.length, 15);
  for (const x of q) { A.equal(new Set(x.o).size, 4, x.p); A.ok(x.e && / · /.test(x.f)); }
  A.ok(q.filter(x => x.o.every((o, i) => i === x.c || o.length < x.o[x.c].length)).length <= 6);
  A.match(q[14].e, /el examen no pide esa opción/);
});
test('ejercicios: casillas válidas y resultados de examen', () => {
  const E = AE.ejercicios07(), por = Object.fromEntries(E.map(e => [e.id, e.campos.map(c => c.r)]));
  A.ok(E.length >= 18 && E.length <= 24, String(E.length)); A.equal(new Set(E.map(e => e.id)).size, E.length);
  for (const e of E) { A.ok(e.sol.length && e.fte && /^[a-z0-9]+$/.test(e.id)); for (const c of e.campos) c.op ? A.ok(c.op.some(o => o[0] === c.r) && new Set(c.op.map(o => o[0])).size === c.op.length, `${e.id}: ${c.t}`) : A.ok(Number.isFinite(c.r), `${e.id}: ${c.t}`); }
  for (const id of ['ene25c2', 'ene25c4', 'ene25p4', 'ene26c1', 'ene26c4', 'ene26c6', 'jun26c1', 'jun26c2', 'jun26c3', 'jun26c7']) A.ok(por[id], id);
  A.deepEqual(por.ene26c1, [56, 112, 12, 30]); A.equal(por.jun26c7[3], 6); A.equal(por.ene26c6[4], 5); A.equal(por.jun26c2[3], 64); cerca(por.jun26c1[3], 128.2);
  A.deepEqual(por.clausulas.slice(1), [70, 17, 50, 34, 'indeterminado', 37]); A.deepEqual(por.reparto, [0, 6, 3, 12, 15, 9, 6, 8]); A.deepEqual(por.tiempos, [26, 20, 20, 1.385, 1.8]);
  A.deepEqual(por.carrera.slice(0, 4), [4, 2, 3, 4]); A.deepEqual(por.csc.slice(0, 5), [7, 4, 3, 6, 24]);   // col_ptr = 0 2 4 5 7
});
test('desplegables: la longitud de las opciones no delata la correcta', () => {
  const cs = AE.ejercicios07().flatMap(e => e.campos).filter(c => c.op), solo = (c, f) => c.op.filter(o => f(o[0].length, c.r.length)).length === 1;
  const larga = cs.filter(c => solo(c, (a, b) => a >= b)).length, corta = cs.filter(c => solo(c, (a, b) => a <= b)).length;
  A.ok(larga <= cs.length / 4 && corta <= cs.length / 4, `más larga ${larga}, más corta ${corta}, de ${cs.length}`);
});
test('orden de ejercicios y avisos de solución oficial', () => {
  const E = AE.ejercicios07();
  A.deepEqual(E.slice(0, 5).map(e => e.id), ['ene25c2', 'jun26c1', 'ene26c1', 'ene26c4', 'jun26c2']);
  A.deepEqual(E.filter(e => e.aviso).map(e => e.id), ['ene26c6']);   // solo lo que de verdad está mal
  for (const id of ['ene25c2', 'jun26c1']) A.match(E.find(e => e.id === id).sol.filter(x => typeof x === 'string').join(' '), /Valen las dos formas/, id);
});
test('sin datos personales en los ficheros del tema', () => {
  const lista = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? lista(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of lista(mia)) { const t = fs.readFileSync(f, 'utf8'); for (const re of [/\b\d{9}\b/, /\bNIA\b/, /\b[Gg]rupo[ -_]?\d/, /\b[Ee]quipo[ -_]?\d/, /[\w.]+@[\w-]+\.\w{2,}/]) A.doesNotMatch(t, re, `${f}: ${re}`); }
});
