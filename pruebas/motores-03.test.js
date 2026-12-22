/* Pruebas de los motores del tema 03 contra los cronogramas y resultados oficiales.
   Ejecutar con: node --test pruebas/*.test.js                                                    */
const test = require('node:test'), A = require('node:assert/strict'), path = require('node:path');
const raiz = path.join(__dirname, '..');
require(raiz + '/comun/js/nucleo.js');
for (const f of ['lenguaje', 'segmentado', 'dinamico', 'predictores', 'planificador', 'rendimiento']) require(`${raiz}/temas/03-cpu/motores/${f}.js`);
const m = globalThis.AE.m, P = t => m.programa(t.trim());
/** «1:IF 2:ID 3:-» por fila, sin las filas canceladas salvo que se pida */
const ver = (r, malas) => r.filas.filter(f => malas || !f.mala).map(f => Object.keys(f.celdas).map(Number).sort((a, b) => a - b).map(c => `${c}:${f.celdas[c].x}`).join(' '));
const iguala = (r, txt, malas) => A.deepEqual(ver(r, malas), txt.trim().split('\n').map(s => s.trim()));

test('E3_1: cuatro instrucciones independientes, 8 ciclos', () => {
  A.equal(m.segmentado(P('lw r1 addr1\nlw r2 addr2\naddr r8 r9 r9\nsubr r1 r1 r6'), { adelanto: false }).n, 8);
});
test('L3_2 d. 5: memoria única', () => {
  const r = m.segmentado(P('lw r1 addr1\nlw r2 addr2\nlw r3 addr3\naddr r4 r4 r6\naddr r5 r5 r6'), { adelanto: false, unica: true });
  A.equal(ver(r)[3], '4:- 5:- 6:- 7:IF 8:ID 9:EX 10:M 11:WB'); A.match(ver(r)[4], /^8:IF 9:ID/);
});
const E32 = 'lw R2, 5000(R1)\nsw R3, 7000(R1)\naddi R2, R2, 1\nmult R3, R2, x2\naddi R1, R1, 4';
test('E3_2 ej. 1: sin adelantamiento, 14 ciclos', () => iguala(m.segmentado(P(E32), { adelanto: false, memL: 2, memE: 3 }), `
  1:IF 2:ID 3:EX 4:M 5:M 6:WB
  2:IF 3:ID 4:EX 5:- 6:M 7:M 8:M 9:WB
  3:IF 4:ID 5:- 6:- 7:EX 8:- 9:M 10:WB
  4:IF 5:- 6:- 7:ID 8:- 9:- 10:- 11:EX 12:M 13:WB
  7:IF 8:- 9:- 10:- 11:ID 12:EX 13:M 14:WB`));
test('E3_2 ej. 2: con adelantamiento, 12 ciclos', () => iguala(m.segmentado(P(E32), { adelanto: true, memL: 2, memE: 3 }), `
  1:IF 2:ID 3:EX 4:M 5:M 6:WB
  2:IF 3:ID 4:EX 5:- 6:M 7:M 8:M 9:WB
  3:IF 4:ID 5:- 6:EX 7:- 8:- 9:M 10:WB
  4:IF 5:- 6:ID 7:- 8:- 9:EX 10:M 11:WB
  6:IF 7:- 8:- 9:ID 10:EX 11:M 12:WB`));
test('E3_2 ej. 3 y 4: salto que depende de una suma o de una carga', () => {
  const f = (t, a) => ver(m.segmentado(P(t), { adelanto: a }))[1];
  A.equal(f('add r1 r2 r3\nbnez r1 bucle', false), '2:IF 3:ID 4:- 5:- 6:EX 7:M 8:WB');
  A.equal(f('add r1 r2 r3\nbnez r1 bucle', true), '2:IF 3:ID 4:- 5:EX 6:M 7:WB');
  A.equal(f('ld r1 addr\nbnez r1 bucle', true), '2:IF 3:ID 4:- 5:- 6:EX 7:M 8:WB');
});
const J25 = 'li x1, 0\nloop: lw x2, 1000(x1)\nlw x3, 2000(x1)\nadd x3, x2, x3\nlw x4, 3000(x1)\nmul x4, x3, x4\nsw x4, 4000(x1)\naddi x1, x1, 4\nbne x1, 800, loop\nnop';
test('Junio 2025 P3: las dos versiones', () => {
  const c = { memL: 2, memE: 2, exSalto: 2, politica: 'si', vueltas: 2 };
  const a = ver(m.segmentado(P(J25), { ...c, adelanto: false }), true), b = ver(m.segmentado(P(J25), { ...c, adelanto: true }), true);
  A.equal(a[6], '13:IF 14:- 15:- 16:- 17:ID 18:- 19:- 20:EX 21:M 22:M 23:WB'); A.equal(a[8], '20:IF 21:ID 22:- 23:- 24:- 25:EX 26:EX 27:M 28:WB'); A.match(a[10], /^25:IF/);
  A.equal(b[7], '13:IF 14:ID 15:EX 16:- 17:M 18:WB'); A.equal(b[8], '14:IF 15:ID 16:- 17:- 18:EX 19:EX 20:M 21:WB'); A.match(b[10], /^18:IF/);
});
const E26 = 'add x10, x5, x6\nld x11, 0(x10)\nsub x12, x11, x7\nbeq x12, x0, final\nor x13, x10, x11\nfinal: addi x14, x0, 1';
test('Enero 2026 C10: salto no tomado y tomado', () => {
  iguala(m.segmentado(P(E26), { memL: 2, memE: 2, salto: 'no' }), `
    1:IF 2:ID 3:EX 4:M 5:WB
    2:IF 3:ID 4:EX 5:M 6:M 7:WB
    3:IF 4:ID 5:- 6:- 7:EX 8:M 9:WB
    4:IF 5:- 6:- 7:ID 8:- 9:EX 10:M 11:WB
    7:IF 8:- 9:ID 10:EX 11:M 12:WB
    9:IF 10:ID 11:EX 12:M 13:WB`);
  const r = ver(m.segmentado(P(E26), { memL: 2, memE: 2, salto: 'si' }), true);
  A.equal(r[4], '7:IF 8:- 9:Cancel'); A.equal(r[5], '9:IF 10:ID 11:EX 12:M 13:WB');
});
const E34 = 'salto: lw r2 1000(r1)\nlw r3 2000(r5)\nmove r1 zero\nbeqz r1 salto\nmult r4 r2 r3\nsw r3 3000(r1)\nsw r4 5000(r1)', PR = ['IF', 'ID1', 'ID2', 'ID3', 'EX', 'MEM', 'WB'];
test('E3_4: congelación 15, no tomada 15, tomada 13, retrasada 14', () => {
  const f = (t, politica) => { const r = m.profundo(P(t), { etapas: PR, iD: 1, iC: 3, politica, vueltas: 2 }); const b = r.filas.filter(x => !x.mala); return b; };
  const fin = (b, k) => b[k].IF + 6;
  A.equal(fin(f(E34, 'congelar'), 5), 15); A.equal(fin(f(E34, 'no'), 5), 15); A.equal(fin(f(E34, 'si'), 5), 13);
  // la tabla oficial de la bifurcación retrasada acaba en el ciclo 14, aunque el texto diga 13
  A.equal(fin(f('salto: lw r2 1000(r1)\nmove r1 zero\nbeqz r1 salto\nlw r3 2000(r5)\nnop\nnop\nmult r4 r2 r3', 'retardada'), 7), 14);
});
test('L3_4 d. 20: MIPS R4000', () => {
  const p = m.penalizaciones(2, 3), f = { inc: .04, nt: .06, t: .10 };
  for (const [k, v] of [['vaciar', .56], ['si', .46], ['no', .38]]) A.ok(Math.abs(m.cpiSaltos(f, p[k]) - v) < 1e-9, k);
});
const L36 = 'LD F6,34(R2)\nLD F2,45(R3)\nMULD F0,F2,F4\nSUBD F8,F6,F8\nDIVD F10,F0,F6\nADDD F6,F8,F2';
test('L3_6 d. 16: Marcador, 16 ciclos', () => iguala(m.marcador(P(L36), {}), `
  1:IF 2:IS 3:RO 4:EX 5:M 6:WB
  2:IF 3:IS 4:RO 5:EX 6:M 7:WB
  3:IF 4:IS 5:RO 6:- 7:- 8:EX 9:EX 10:EX 11:WB
  4:IF 5:IS 6:RO 7:EX 8:EX 9:WB
  5:IF 6:IS 7:RO 8:- 9:- 10:- 11:- 12:EX 13:EX 14:EX 15:EX 16:WB
  6:IF 7:IS 8:RO 9:- 10:EX 11:EX 12:WB`));
test('L3_6 d. 19 y 20: WAR en WB y WAW en IS', () => {
  A.equal(ver(m.marcador(P('DIVD F0,F2,F4\nADDD F10,F0,F8\nSUBD F8,F8,F14'), { res: 1 }))[2], '3:IF 4:IS 5:RO 6:EX 7:WB 8:- 9:-');
  A.equal(ver(m.marcador(P('DIVD F0,F2,F4\nADDD F10,F0,F8\nSUBD F10,F12,F14'), { res: 1 }))[2], '3:IF 4:IS 5:- 6:- 7:- 8:- 9:- 10:- 11:- 12:RO 13:EX 14:WB');
});
const E36 = 'DIVD F0,F2,F4\nADDD F10,F2,F8\nSUBD F10,F8,F14\nMULD F16,F2,F4\nADDD F2,F2,F8\nSD F2,1000(R1)', LC = { mul: 2, div: 3, sum: 1, res: 1 };
test('E3_6: Marcador, 14 ciclos', () => iguala(m.marcador(P(E36), LC), `
  1:IF 2:IS 3:RO 4:EX 5:EX 6:EX 7:WB
  2:IF 3:IS 4:RO 5:EX 6:WB
  3:IF 4:IS 5:- 6:- 7:RO 8:EX 9:WB
  4:IF 5:- 6:- 7:IS 8:RO 9:EX 10:EX 11:WB
  7:IF 8:IS 9:RO 10:EX 11:WB
  8:IF 9:IS 10:RO 11:- 12:EX 13:M 14:WB`));
test('L3_7 d. 15: Tomasulo, 13 ciclos', () => iguala(m.tomasulo(P(L36), {}), `
  1:IF 2:IS 3:EX 4:M 5:WB
  2:IF 3:IS 4:EX 5:M 6:WB
  3:IF 4:IS 5:- 6:EX 7:EX 8:EX 9:WB
  4:IF 5:IS 6:EX 7:EX 8:WB
  5:IF 6:IS 7:- 8:- 9:EX 10:EX 11:EX 12:EX 13:WB
  6:IF 7:IS 8:EX 9:EX 10:WB`));
test('L3_7 d. 17 y 18: sin esperas por WAR ni WAW', () => {
  for (const s of ['SUBD F8,F8,F14', 'SUBD F10,F12,F14']) A.equal(ver(m.tomasulo(P('DIVD F0,F2,F4\nADDD F10,F0,F8\n' + s), {}))[2], '3:IF 4:IS 5:EX 6:EX 7:WB');
});
const L38 = 'LOOP: LW R5,34(R2)\nLW R6,34(R2)\nBNEQ R5 R6 LOOP\nADD R7 R5 R5\nSUB R8 R7 R5', S8 = { sum: 1, res: 1, salto: 3, especula: true };
test('L3_8 d. 13: ROB. El salto empieza en el 6, cuando R6 llega por el bus (la tabla oficial lo empieza en el 5)', () => {
  const r = ver(m.tomasulo(P(L38), S8));
  A.equal(r[2], '3:IF 4:IS 5:- 6:EX 7:EX 8:EX 9:WB 10:C'); A.equal(r[3], '4:IF 5:IS 6:EX 7:WB 8:- 9:- 10:- 11:C'); A.equal(r[4], '5:IF 6:IS 7:EX 8:WB 9:- 10:- 11:C');
});
test('L3_8: si R6 estuviera listo a tiempo, sale la tabla oficial', () => {
  const r = ver(m.tomasulo(P(L38.replace('BNEQ R5 R6', 'BNEQ R5 R5')), S8));
  A.equal(r[2], '3:IF 4:IS 5:EX 6:EX 7:EX 8:WB 9:C'); A.equal(r[3], '4:IF 5:IS 6:EX 7:WB 8:- 9:- 10:C'); A.equal(r[4], '5:IF 6:IS 7:EX 8:WB 9:- 10:C');
});
test('Tomasulo: estaciones, bus y ROB limitados', () => {
  const sum = Array.from({ length: 4 }, (_, i) => `add x${i + 1}, x10, x11`).join('\n');
  A.ok(m.tomasulo(P(sum), { rSum: 1 }).n > m.tomasulo(P(sum), { rSum: 4 }).n);
  A.ok(m.tomasulo(P('add x1,x5,x6\nsub x2,x5,x6\nmul x3,x5,x6'), { sum: 3, res: 2, mul: 1, cdb: 1 }).n > m.tomasulo(P('add x1,x5,x6\nsub x2,x5,x6\nmul x3,x5,x6'), { sum: 3, res: 2, mul: 1 }).n);
  const r = m.tomasulo(P(sum), { especula: true, rob: 2 }); A.ok(r.motivos.some(x => /ROB está lleno/.test(x.txt)));
});
test('Invariantes con programas al azar', () => {
  const az = globalThis.AE.azar(7), R = k => 'x' + (1 + Math.floor(az() * k)), op = ['add', 'sub', 'mul', 'div'];
  for (let q = 0; q < 300; q++) {
    const t = Array.from({ length: 8 }, () => { const z = az(); return z < .2 ? `lw ${R(6)}, 8(${R(6)})` : z < .35 ? `sw ${R(6)}, 8(${R(6)})` : `${op[Math.floor(az() * 4)]} ${R(6)}, ${R(6)}, ${R(6)}`; }).join('\n'), p = P(t);
    const a = m.segmentado(p, { adelanto: false, memL: 2 }), b = m.segmentado(p, { adelanto: true, memL: 2 }); A.ok(b.n <= a.n);
    for (const r of [a, b]) for (let c = 1; c <= r.n; c++) { const e = r.filas.map(f => f.celdas[c] && f.celdas[c].e).filter(Boolean); A.equal(new Set(e).size, e.length, `dos instrucciones en la misma etapa\n${t}`); }
    const s = m.marcador(p, {}), o = m.tomasulo(p, {}), x = m.tomasulo(p, { especula: true }); A.ok(!o.agotado && !x.agotado);
    for (const d of m.dependencias(p.instr)) { const T = s.filas.map(f => f.T), U = o.filas.map(f => f.T), V = x.filas.map(f => f.T);
      if (d.tipo === 'RAW') { A.ok(T[d.a].ROf >= T[d.de].WBf); A.ok(U[d.a].EX >= U[d.de].WB); A.ok(V[d.a].EX >= V[d.de].WB); }
      if (d.tipo === 'WAR') A.ok(T[d.a].WBf > T[d.de].ROf); if (d.tipo === 'WAW') A.ok(T[d.a].WBf > T[d.de].WBf); }
    const C = x.filas.map(f => f.T.C); A.deepEqual(C, C.slice().sort((i, j) => i - j), 'confirmación en orden');
  }
});
test('Predictores: L3_5 d. 6 y 8', () => {
  const s = m.secuencia('TTTN', 10);
  A.equal(m.predictor(s, { tipo: 1 }).fallos, 19); A.equal(m.predictor(s, { tipo: 2 }).fallos, 10);
  const e = m.predictor(m.secuencia('NNTT'), { tipo: 2 }); A.deepEqual(e.pasos.map(p => p.desp), ['10', '00', '01', '11']);
});
test('Predictores: el (2,1) acierta el tercer salto cuando los dos primeros no se toman', () => {
  const p = m.predictor(m.saltosEjemplo([[10, 20], [10, 20], [3, 4], [10, 20], [10, 20]]), { tipo: 1, hist: 2, ini: '0' }).pasos.filter(x => x.pc === '3' && x.hist === 'NN'); A.ok(p.length === 4 && p.every(x => x.ok));
});
test('Coste de los predictores: L3_5 d. 13', () => { A.equal(m.costePredictor(0, 2, 4096), 8192); A.equal(m.costePredictor(1, 2, 4096), 16384); A.equal(m.costePredictor(2, 2, 4096), 32768); A.equal(m.costePredictor(2, 2, 1024), 8192); });

const S1 = 'bucle: ld f3, 0(t2)\naddd f3, f3, 1\nsd f3, 0(t1)\naddi t1, t1, 8\naddi t2, t2, 8\naddi t0, t0, -1\nbneq t0, zero, bucle', LS = { cargaOp: 1, cargaAlm: 1, opOp: 3, opAlm: 3, ent: 0 };
const E25 = 'li x1, 0\nloop: fld f0, 1000(x1)\nfld f2, 2000(x1)\nfadd.d f2, f0, f2\nfld f4, 3000(x1)\nfmul.d f4, f2, f4\nfsd f4, 4000(x1)\naddi x1, x1, 8\nbne x1, 800, loop', LE = { cargaOp: 4, cargaAlm: 4, opOp: 8, opAlm: 6, ent: 0 };
const J26 = 'loop: lw t2, 1000(t1)\nlw t3, 2000(t1)\nmul t2, t3, t2\nadd t4, t2, t4\nsw t4, 3000(t1)\naddi t1, t1, 4\nbne t1, s0, loop', LJ = { cargaOp: 5, cargaAlm: 5, opOp: 4, opAlm: 4, ent: 4 };
const tot = (t, L, ran, k, op) => { const x = m.desenrolla(m.bucle(t), k, op); return { xs: x, base: m.costeOrden(x, x.map(y => y.id), L, ran), mejor: m.optimiza(x, L, ran) }; };
test('Planificación: totales oficiales', () => {
  A.equal(tot(S1, LS, true, 1).base.total, 12); A.equal(tot(S1, LS, true, 2).base.total, 19); A.equal(tot(S1, LS, true, 2).mejor.total, 10);
  A.equal(tot(E25, LE, false, 1).base.total, 25); A.equal(tot(E25, LE, false, 2, { dobles: true }).mejor.total, 26); A.equal(tot(J26, LJ, false, 1).base.total, 24);
});
test('Planificación: el orden de L3_5 d. 22 cuesta 9 ciclos', () => { const x = m.desenrolla(m.bucle(S1), 1); A.equal(m.costeOrden(x, [0, 3, 1, 4, 5, 2, 6], LS, true).total, 9); });
test('Planificación: exhaustiva con una copia', () => {
  const perm = function* (a, n = a.length) { if (n <= 1) yield a.slice(); else for (let i = 0; i < n; i++) { yield* perm(a, n - 1); const j = n % 2 ? 0 : i; [a[n - 1], a[j]] = [a[j], a[n - 1]]; } };
  for (const [t, L, r] of [[S1, LS, true], [E25, LE, false], [J26, LJ, false]]) { const { xs, mejor } = tot(t, L, r, 1); let b = Infinity; for (const o of perm(xs.map(x => x.id))) { const c = m.costeOrden(xs, o, L, r); if (!c.errores.length) b = Math.min(b, c.total); } A.equal(mejor.total, b); }
});
test('Desenrollado: el código transformado calcula lo mismo', () => {
  for (const [t, op, ini] of [[S1, {}, { t1: 5000, t2: 1000, t0: 8 }], [E25, { dobles: true }, { x1: 736 }], [J26, {}, { t1: 0, s0: 32, t4: 3 }]]) for (const k of [1, 2, 4]) {
    const b = m.bucle(t), xs = m.desenrolla(b, k, op), L = t === S1 ? LS : t === E25 ? LE : LJ, o = m.optimiza(xs, L, false, 40);
    const corre = (lineas, cola) => { const s = `z: ${lineas.join('\n')}`; const pr = m.programa(s); const r = m.ejecutar(pr, { valores: { regs: { ...ini } }, vueltas: 99, max: 400 }); const M = {}; r.traza.filter(d => d.clase === 'alm').forEach(d => { M[d.dir] = d.valor; }); return M; };
    const lin = xs1 => xs1.filter(l => l.id != null).map(l => l.texto.replace(/, \w+$/, s => l.x.clase === 'salto' ? ', z' : s));
    A.deepEqual(corre(lin(o.lineas)), corre([...b.cuerpo, b.salto].map(x => x.clase === 'salto' ? x.texto.replace(/\w+$/, 'z') : m.textoInstr(x))));
  }
});
test('Rendimiento', () => {
  A.ok(Math.abs(m.cpi([{ p: .25, cpi: 4 }, { p: .75, cpi: 1.33 }]) - 1.9975) < 1e-9); A.equal(m.speedupProf(20, 1), 10);
  A.ok(Math.abs(m.amdahl(.88, 1.8 * 9.6 / 10.26) - 1.556) < 1e-3);
});
test('Multihilo: se emite todo y nadie adelanta su propio orden', () => {
  const H = ['2 1:3 4 2', '1 1:2 3', '4:5 1'].map(m.hilo), tt = 19;
  for (const modo of ['uno', 'fino', 'grueso', 'smt']) { const r = m.multihilo(H, { modo }); A.equal(r.usados, tt, modo); }
  A.ok(m.multihilo(H, { modo: 'smt' }).ciclos.length <= m.multihilo(H, { modo: 'uno' }).ciclos.length);
});
test('Errores de sintaxis con mensaje claro', () => { A.throws(() => P('ad x1, x2, x3'), /Línea 1: no conozco/); A.throws(() => P('add x1, x2'), /falta un operando/); A.throws(() => P('lw x1'), /Línea 1/); A.throws(() => m.valores('x5'), /Valores iniciales/); });

// ── Fallos encontrados en la revisión independiente ──
test('Desenrollado: índice actualizado en medio del bucle', () => {
  const y = 'bucle: ld f3, 0(t2)\naddi t1, t1, 8\naddd f3, f3, 1\naddi t2, t2, 8\naddi t0, t0, -1\nsd f3, -8(t1)\nbneq t0, zero, bucle';
  const b = m.bucle(y), x = m.desenrolla(b, 1), r = m.costeOrden(x, m.ordenInicial(x, 1), LS, true);
  A.equal(r.total, 9); A.deepEqual(r.lineas.filter(l => l.id != null).map(l => l.texto), y.replace('bucle: ', '').split('\n'));
  const c = m.bucle('z: lw x5, 0(x1)\naddi x1, x1, 4\nsw x5, 0(x1)\nbne x1, x9, z'), mem = lin => { const q = m.ejecutar(m.programa(lin), { valores: { regs: { x1: 100, x9: 116 } }, vueltas: 9 }), M = {}; q.traza.filter(d => d.clase === 'alm').forEach(d => { M[d.dir] = d.valor; }); return M; };
  const orig = mem('z: lw x5, 0(x1)\naddi x1, x1, 4\nsw x5, 0(x1)\nbne x1, x9, z');
  for (const k of [1, 2]) { const xs = m.desenrolla(c, k), o = m.optimiza(xs, LS, false, 60); A.deepEqual(mem('z: ' + o.lineas.filter(l => l.id != null).map(l => l.texto).join('\n').replace(/^bne.*$/m, 'bne x1, x9, z')), orig, 'factor ' + k); }
  A.throws(() => m.bucle('z: sw x1, 0(x2)\naddi x1, x1, 4\naddi x2, x2, 4\nbne x1, x9, z'), /guarda el índice/);
});
test('Ranura de retraso sin instrucciones detrás: mensaje', () => { A.throws(() => m.profundo(P('s: lw r2 0(r1)\nmove r1 zero\nbeqz r1 s\nmult r4 r2 r3'), { etapas: PR, iD: 1, iC: 3, politica: 'retardada', vueltas: 2 }), /hacen falta 3/); });
test('Operandos repetidos y x0 en las tablas', () => {
  const r = m.tomasulo(P(L38), S8), e = m.estadoTomasulo(r, 5, true).est.find(x => x.op === 'add'); A.equal(e.Vj, e.Vk); A.ok(e.Vk);
  const s = m.estadoTomasulo(m.tomasulo(P('sub x1, x0, x2'), {}), 2).est[0]; A.deepEqual([s.Vj, s.Vk], ['x0', 'x2']);
});
test('nop no ocupa el sumador', () => { for (const F of [m.marcador, m.tomasulo]) A.ok(!F(P('nop\nadd x1, x2, x3'), {}).motivos.some(x => /estructural/.test(x.txt))); });
test('Marcador: un almacenamiento no adelanta a una carga de la misma dirección', () => { const T = m.marcador(P('mul x1, x2, x3\nlw x4, 0(x1)\nsw x5, 0(x6)'), {}).filas.map(f => f.T); A.equal(T[1].s.dir, T[2].s.dir); A.ok(T[2].M > T[1].Mf); });
test('Torneo: igual que una cuenta hecha aparte', () => {
  const az = globalThis.AE.azar(3), S2 = { 11: ['11', '10'], 10: ['11', '00'], '01': ['11', '00'], '00': ['01', '00'] };
  for (let q = 0; q < 200; q++) {
    const ev = Array.from({ length: 40 }, () => ({ pc: String(1 + Math.floor(az() * 3)), t: az() < .6 })), hist = 1 + q % 3, ini = q % 2 ? '11' : '00', L = {}, G = {}, sel = {}; let h = 'N'.repeat(hist), mal = 0;
    for (const { pc, t } of ev) { const l = L[pc] || ini, k = pc + h, y = G[k] || ini, ol = (l[0] === '1') === t, og = (y[0] === '1') === t, s = sel[pc] || 0; if (!(s >= 2 ? og : ol)) mal++; if (ol !== og) sel[pc] = Math.min(3, Math.max(0, s + (og ? 1 : -1))); L[pc] = S2[l][t ? 0 : 1]; G[k] = S2[y][t ? 0 : 1]; h = (h + (t ? 'T' : 'N')).slice(-hist); }
    A.equal(m.torneo(ev, { hist, ini }).fallos, mal);
  }
});
