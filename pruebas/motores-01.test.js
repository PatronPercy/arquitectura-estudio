/* Pruebas de los motores, ejercicios y contenido del tema 01.
   Ejecutar con: node --test pruebas/motores-01.test.js                                    */
const test = require('node:test'), A = require('node:assert/strict'), path = require('node:path');
const raiz = path.join(__dirname, '..'), web = raiz + '/temas/01-introduccion/';
require(raiz + '/comun/js/nucleo.js');
for (const f of ['motores/flynn', 'motores/tareas', 'motores/revoluciones', 'motores/clases', 'teoria', 'preguntas', 'ejercicios']) require(web + f + '.js');
const AE = globalThis.AE, m = AE.m;
const cerca = (a, b, t = 1e-9) => A.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const azar = AE.azar(2026), ent = (a, b) => a + Math.floor(azar() * (b - a + 1));

test('Flynn: casos pequeños a mano', () => {
  const v = (n, U, ops = '+', extra = {}) => m.flynnEjecuta({ a: Array(n).fill(3), b: Array(n).fill(2), ops: m.flynnOps(ops, n), unidades: U, ...extra });
  const c = r => r.maquinas.map(x => x.ciclos);
  A.deepEqual(c(v(8, 4)), [8, 2, 2]); A.deepEqual(c(v(10, 4)), [10, 3, 3]); A.deepEqual(c(v(8, 4, '++++**--')), [8, 3, 2]);
  A.deepEqual(c(v(3, 3, '+-*')), [3, 3, 1]); A.deepEqual(c(v(6, 4, '+', { cadena: true })), [6, 6, 6]); A.deepEqual(c(v(4, 4, '+', { coord: 6 })), [4, 1, 7]);
  A.deepEqual(v(3, 2, '+-*').resultados, [5, 1, 6]);
  A.deepEqual(m.flynnEjecuta({ a: [10, 0, 0], b: [1, 2, 3], ops: ['+', '×', '−'], unidades: 2, cadena: true }).resultados, [11, 22, 19]);
});

test('Flynn: 3000 casos al azar contra un cálculo independiente', () => {
  for (let k = 0; k < 3000; k++) {
    const n = ent(1, 24), U = ent(1, 9), kMul = ent(1, 4), coord = ent(0, 4), cadena = azar() < 0.2;
    const a = Array.from({ length: n }, () => ent(-9, 9)), b = Array.from({ length: n }, () => ent(-9, 9)), ops = Array.from({ length: n }, () => '+−×'[ent(0, azar() < 0.5 ? 0 : 2)]);
    const r = m.flynnEjecuta({ a, b, ops, unidades: U, ciclosMul: kMul, coord, cadena });
    const dur = o => o === '×' ? kMul : 1, W = ops.reduce((s, o) => s + dur(o), 0);
    let ac = a[0];
    ops.forEach((o, i) => { const x = cadena ? ac : a[i]; ac = o === '+' ? x + b[i] : o === '−' ? x - b[i] : x * b[i]; cerca(r.resultados[i], ac); });
    const [s, v, mi] = r.maquinas;
    A.equal(s.ciclos, W);
    A.equal(v.ciclos, cadena ? W : ['+', '−', '×'].reduce((t, o) => t + Math.ceil(ops.filter(x => x === o).length / U) * dur(o), 0));
    // MIMD: reloj ciclo a ciclo, las unidades libres cogen el siguiente elemento
    const queda = Array(U).fill(0); let sig = 0, t = 0;
    while (sig < n || queda.some(x => x > 0)) {
      for (let u = 0; u < U && sig < n; u++) if (!queda[u] && !(cadena && queda.some(x => x > 0))) queda[u] = dur(ops[sig++]);
      t++; for (let u = 0; u < U; u++) if (queda[u]) queda[u]--;
    }
    A.equal(mi.ciclos, t + coord, JSON.stringify({ ops, U, kMul, coord, cadena }));
    for (const maq of r.maquinas) {
      const usadas = new Set(), veces = Array(n).fill(0);
      for (const x of maq.tramos) { veces[x.i]++; A.ok(x.u < maq.unidades && x.fin <= maq.ciclos && x.fin - x.ini + 1 === dur(ops[x.i])); for (let c = x.ini; c <= x.fin; c++) { A.ok(!usadas.has(x.u + ':' + c)); usadas.add(x.u + ':' + c); } }
      A.ok(veces.every(x => x === 1));
      cerca(maq.ocupacion, usadas.size / (maq.unidades * maq.ciclos));
    }
    for (const l of v.lotes) A.ok(l.length <= U && new Set(l.map(i => ops[i])).size === 1);
  }
});

test('Flynn: entradas malas con mensaje', () => {
  A.deepEqual(m.flynnLista('1,5 2; -3, 4', 'A'), [1.5, 2, -3, 4]);
  A.throws(() => m.flynnLista('', 'Vector A'), /vacío/); A.throws(() => m.flynnLista('1 dos', 'Vector A'), /no es un número/);
  A.throws(() => m.flynnOps('+/', 2), /no es una operación/); A.throws(() => m.flynnOps('++', 3), /2 operaciones para 3/);
  A.throws(() => m.flynnEjecuta({ a: [1], b: [1, 2], ops: ['+'] }), /medir lo mismo/); A.throws(() => m.flynnEjecuta({ a: Array(33).fill(1), b: Array(33).fill(1), ops: Array(33).fill('+') }), /entre 1 y 32/);
});

const plan = (t, o) => m.tareasPlan(m.tareasLee(t), o);
test('Tareas: casos a mano', () => {
  const g = plan('A 4\nB 3 A\nC 6 A\nD 2 B C', { nucleos: 2 });
  A.equal(g.total, 12); A.equal(g.critico, 12); A.deepEqual(g.camino, ['A', 'C', 'D']); cerca(g.aceleracion, 1.25);
  const pr = 'A 2\nB 2\nC 6\nD 1 C';
  A.equal(plan(pr, { nucleos: 2, prioridad: 'lista' }).total, 9); A.equal(plan(pr, { nucleos: 2 }).total, 7);
});

test('Tareas: cada caso del simulador da lo que dice su nota', () => {
  require(web + 'simuladores.js');
  const esperado = { 'Datos: 8 trozos iguales': 6, 'Datos: un trozo más grande': 9, 'Tareas distintas': 12, 'Etapas en cadena': 18, 'Datos y tareas': 10, 'La prioridad importa': 9, 'Grano muy fino': 12 };
  for (const c of AE.sims01.tareasCasos) A.equal(plan(c.tx, { nucleos: c.n, coste: c.c || 0, prioridad: c.pr || 'critica' }).total, esperado[c.t], c.t);
  for (const c of AE.sims01.clasesCasos) { const r = m.clsEvalua({ sistema: c.s, micro: c.mi, factores: c.fs }); if (c.r) A.deepEqual(r.ganadoras, [c.r], c.t); else A.deepEqual(r.ganadoras, ['pmd', 'pc', 'iot']); }
  for (const c of AE.sims01.flynnCasos) { const a = m.flynnLista(c.a, 'A'); m.flynnEjecuta({ a, b: m.flynnLista(c.b, 'B'), ops: m.flynnOps(c.ops, a.length), unidades: c.U, coord: c.coord, cadena: c.cadena }); }
});

test('Tareas: 3000 grafos al azar', () => {
  for (let k = 0; k < 3000; k++) {
    const n = ent(1, 12), p = ent(1, 6), coste = ent(0, 3), prioridad = azar() < 0.5 ? 'lista' : 'critica';
    const ts = Array.from({ length: n }, (_, i) => ({ id: 't' + i, dur: ent(1, 7), deps: Array.from({ length: i }, (_, j) => 't' + j).filter(() => azar() < 0.2) }));
    if (azar() < 0.5) ts.reverse(); // el orden de la lista no tiene por qué respetar las dependencias
    const r = m.tareasPlan(ts, { nucleos: p, coste, prioridad }), por = Object.fromEntries(ts.map(t => [t.id, t])), memo = {};
    const llega = id => memo[id] ??= por[id].dur + coste + Math.max(0, ...por[id].deps.map(llega));
    const L = Math.max(...ts.map(t => llega(t.id))), W = ts.reduce((s, t) => s + t.dur + coste, 0), fin = {};
    A.equal(r.critico, L); A.equal(r.trabajo, W); A.equal(r.serie, W - coste * n); A.equal(r.plan.length, n);
    r.plan.forEach(x => fin[x.id] = x.fin);
    const usado = new Set();
    for (const x of r.plan) {
      A.equal(x.fin - x.ini + 1, por[x.id].dur + coste);
      for (const d of por[x.id].deps) A.ok(x.ini > fin[d], 'dependencia rota');
      for (let c = x.ini; c <= x.fin; c++) { A.ok(!usado.has(x.nucleo + ':' + c)); usado.add(x.nucleo + ':' + c); }
    }
    // ningún núcleo parado habiendo una tarea lista
    for (let t = 1; t <= r.total; t++) if (r.plan.filter(x => x.ini <= t && t <= x.fin).length < p) A.ok(!r.plan.some(x => x.ini > t && por[x.id].deps.every(d => fin[d] < t)));
    A.ok(r.total >= Math.max(L, Math.ceil(W / p))); A.ok(r.total <= W / p + L * (1 - 1 / p) + 1e-9, 'cota de Graham');
    if (p === 1) A.equal(r.total, W);
    let suma = 0; r.camino.forEach((id, i) => { suma += por[id].dur + coste; if (i) A.ok(por[id].deps.includes(r.camino[i - 1])); }); A.equal(suma, L);
  }
});

test('Tareas: entradas malas con mensaje', () => {
  for (const [t, re] of [['', /No hay tareas/], ['A', /duración/], ['A 0', /duración/], ['A 1,5', /nombre|duración|depende/], ['A 1\nA 2', /repetida/], ['A 1 Z', /no existe/], ['A 1 B\nB 1 A', /ciclo/], ['A 1 A', /ciclo/]]) A.throws(() => m.tareasLee && m.tareasPlan(m.tareasLee(t)), re, t);
});

test('Revoluciones: modelo y curva', () => {
  const r = m.revRendimiento([{ ghz: 3.4, ipc: 1, nucleos: 1 }, { ghz: 3.2, ipc: 1.5, nucleos: 4 }], 0.8);
  cerca(r[0].total, 1); cerca(r[1].total, 3.2 / 3.4 * 1.5 * 2.5);
  cerca(m.revRendimiento([{ ghz: 1, ipc: 1, nucleos: 1 }, { ghz: 1, ipc: 1, nucleos: 8 }], 0)[1].total, 1);
  cerca(m.revRendimiento([{ ghz: 1, ipc: 1, nucleos: 1 }, { ghz: 1, ipc: 1, nucleos: 8 }], 1)[1].total, 8);
  A.throws(() => m.revRendimiento([{ ghz: 1, ipc: 1, nucleos: 1 }], 1.2), /entre 0 y 100/);
  cerca(m.revCurva(1986, 2003).factor, Math.pow(1.52, 17));
  cerca(m.revCurva(1978, 2018).factor, 1.25 ** 8 * 1.52 ** 17 * 1.23 ** 8 * 1.12 ** 4 * 1.035 ** 3);
  // contraste con los puntos de la gráfica de L1_1 · 5
  cerca(m.revCurva(1986, 2003).factor, 6043 / 5, 0.03); cerca(m.revCurva(2003, 2011).factor, 31999 / 6043, 0.03);
  for (let d = 1978; d < 2018; d++) for (let a = d + 1; a <= 2018; a++) { const c = m.revCurva(d, a); A.equal(c.filas.length, a - d); A.ok(c.factor > 1); }
  cerca(Math.pow(1.52, m.revDoblar(0.52)), 2);
  A.throws(() => m.revCurva(2000, 2000), /posterior/); A.throws(() => m.revCurva(1970, 2000), /entre 1978 y 2018/);
});

test('Clases: la tabla de la diapositiva 16 y 3000 requisitos al azar', () => {
  A.deepEqual(m.CLS_LISTA.map(c => c.sistema), [[100, 1000], [300, 2500], [5000, 1e7], [1e5, 2e8], [10, 1e5]]);
  A.deepEqual(m.CLS_LISTA.map(c => c.micro), [[10, 100], [50, 500], [200, 2000], [50, 250], [0.01, 100]]);
  const ids = m.CLS_FACTORES.map(x => x[0]);
  A.ok(m.CLS_LISTA.every(c => c.factores.every(x => ids.includes(x))));
  for (let k = 0; k < 3000; k++) {
    const req = { sistema: azar() < 0.3 ? null : Math.round(10 ** (azar() * 8.5)), micro: azar() < 0.3 ? null : Math.round(10 ** (azar() * 3.5)), factores: ids.filter(() => azar() < 0.15) };
    const r = m.clsEvalua(req), ok = m.CLS_LISTA.filter(c => [[req.sistema, c.sistema], [req.micro, c.micro]].every(([x, [lo, hi]]) => x == null || (x >= lo && x <= hi)));
    A.deepEqual(r.aptas, ok.map(c => c.id));
    const n = c => req.factores.filter(x => c.factores.includes(x)).length, max = Math.max(0, ...ok.map(n));
    A.deepEqual(r.ganadoras, ok.filter(c => n(c) === max).map(c => c.id));
  }
});

test('Ejercicios: resultados calculados a mano', () => {
  const E = AE.ejercicios01(), R = Object.fromEntries(E.map(e => [e.id, e.campos.map(c => c.r)]));
  A.ok(E.length >= 10 && E.length <= 14);
  A.ok(E.every(e => e.puntos === 0.5 && e.fte.startsWith('Propio, según L1_1') && e.sol.length && e.campos.length));
  A.ok(E.every(e => e.campos.every(c => !c.op || c.op.some(o => String(o[0]) === String(c.r)))), 'toda respuesta está entre las opciones');
  A.deepEqual(R.flynn, ['SISD', 'SIMD', 'MIMD', 'MIMD']); A.deepEqual(R.tipos, ['instr', 'datos', 'tareas', 'peticiones']);
  A.deepEqual(R.vector, [16, 4, 5, 90]); A.deepEqual(R.mezcla, [8, 3, 2]); A.deepEqual(R.dag, [12, 12, 1.25]);
  A.equal(R.carga[0], 9); cerca(R.carga[1], 24 / 9); A.equal(R.carga[2], 4);
  A.deepEqual(R.grano, [8, 1, 'gordo']);
  cerca(R.curva[0], 1234, 0.001); cerca(R.curva[1], 1.6553, 0.001); cerca(R.curva[2], 20.149, 0.001);
  cerca(R.chips[0], 15.48); cerca(R.chips[1], 31481.48, 1e-6);
  cerca(R.modelo[0], 2.5); cerca(R.modelo[1], 3.5294, 1e-4);
  cerca(R.top[0], 64.124, 1e-4); cerca(R.top[1], 81.547, 1e-4); cerca(R.top[2], 60.94, 1e-3);
  A.deepEqual(R.clases, ['iot', 'srv', 'wsc', 'pc']); A.deepEqual(R.falsas, ['b', 'a', 'c', 'b']); A.deepEqual(R.etapas, ['1', '2', '3', '3']);
});

test('Contenido: teoría con fuente y hueco; 15 preguntas', () => {
  const T = AE.teoria01, fs = T.flatMap(u => u.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])]));
  A.ok(T.length >= 5 && T.length <= 6);
  A.ok(fs.every(f => /^L1_1 · \d+$/.test(f[1]) && /\[\[.+?\]\]/.test(f[0])));
  const citadas = new Set(fs.map(f => +f[1].split('· ')[1]));
  for (let d = 2; d <= 21; d++) if (![9, 12].includes(d)) A.ok(citadas.has(d), 'sin citar la diapositiva ' + d); // 9 y 12 son solo la gráfica
  const P = AE.preguntas01;
  A.equal(P.length, 15);
  A.ok(P.every(q => q.o.length === 4 && new Set(q.o).size === 4 && q.c === 0 && q.e && /^L1_1 · \d+$/.test(q.f)));
  A.ok(P.filter(q => q.o[0].length === Math.max(...q.o.map(x => x.length))).length <= 4, 'la correcta no debe ser casi siempre la más larga');
});
