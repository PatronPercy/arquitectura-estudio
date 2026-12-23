// node --test pruebas/motores-08.test.js
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const T = path.join(__dirname, '..', 'temas');
require('../comun/js/nucleo.js');
const AE = globalThis.AE;
const carga = (web, xs) => xs.forEach(x => require(path.join(T, web, x + '.js')));
carga('03-cpu', ['lenguaje', 'segmentado', 'dinamico', 'predictores', 'planificador', 'rendimiento'].map(x => 'motores/' + x));
carga('02-rendimiento', ['base', 'amdahl', 'cpi', 'energia', 'fiabilidad', 'tendencias', 'roofline'].map(x => 'motores/' + x));
carga('04-cache', ['cache', 'bucles', 'casos', 'rendimiento', 'bufer'].map(x => 'motores/' + x));
carga('05-multiprocesadores', ['espionaje', 'directorio', 'trafico', 'consistencia', 'cerrojos', 'barreras', 'ocurre'].map(x => 'motores/' + x));
carga('06-infraestructuras', ['raid', 'disco', 'bus', 'calculo', 'energia', 'casos'].map(x => 'motores/' + x));
carga('07-laboratorios', ['omp', 'csc', 'sistema', 'ripes'].map(x => 'motores/' + x));
carga('03-cpu', ['simuladores']); carga('05-multiprocesadores', ['simuladores']);
['02-rendimiento', '03-cpu', '04-cache', '05-multiprocesadores', '06-infraestructuras', '07-laboratorios'].forEach(w => carga(w, ['ejercicios']));
carga('08-simulacro', ['motores/optimo', 'motores/califica', 'banco', 'variantes']);
const B = AE.banco08, E = AE.m.ex08, m = AE.m;
const cerca = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} ≠ ${b}`);

/* ── el reparto de los cuatro exámenes, copiado de los PDF: puntos de cada cuestión y de cada apartado ── */
const REPARTO = {
  ene25: [[.5], [.5], [.5], [.5], [.5], [.5], [1], [.5, 1, .25, .5], [1], [1], [.5, .5, .75]],
  jun25: [[.5], [.5], [.5], [.5], [.5], [.5], [1], [1], [1, 1], [.5, 1.5], [1]],
  ene26: [[.5], [.5], [.5], [.5], [.5], [1], [.5, .5], [1], [.5], [.5, .5], [1], [.5, .25, .25], [.5, .5]],
  jun26: [[.5], [.5], [.5], [.5], [.5], [.5], [1], [.5], [1], [.5], [1], [1, 1], [1]],
};

test('cada modelo suma 10 y cada apartado, sus puntos', () => {
  for (const [k, cuestiones] of Object.entries(REPARTO)) {
    const qs = B.modelo(k);
    assert.deepEqual(qs.map(q => q.partes.map(p => p.puntos)), cuestiones, k);
    assert.deepEqual(qs.map(q => q.puntos), cuestiones.map(x => x.reduce((a, b) => a + b, 0)), k);
    cerca(qs.reduce((s, q) => s + q.puntos, 0), 10);
  }
});

test('están las 48 cuestiones, en el orden del examen y sin sobrar ninguna', () => {
  const n = { ene25: 'c6 p5', jun25: 'c6 p5', ene26: 'c13', jun26: 'c13' };
  const ids = Object.entries(n).flatMap(([k, v]) => v.split(' ').flatMap(x => Array.from({ length: +x.slice(1) }, (_, i) => `${k}-${x[0]}${i + 1}`)));
  assert.equal(ids.length, 48);
  assert.deepEqual(Object.values(B.MODELOS).flatMap(x => x.qs), ids);
  assert.deepEqual([...B.IDS].sort(), [...ids].sort());
  assert.deepEqual(Object.values(B.MODELOS).map(x => x.min), [150, 120, 150, 150]);
});

test('todo bien da 10, en blanco 0 y con las respuestas oficiales 10', () => {
  for (const k in B.MODELOS) {
    const qs = B.modelo(k);
    for (const cual of ['r', 'oficial']) {
      const r = E.examen(qs, E.solucion(qs, cual));
      assert.equal(r.nota, 10, `${k} ${cual}: ` + r.qs.filter(x => x.max - x.puntos > 1e-9).map(x => x.q.id));
    }
    assert.equal(E.examen(qs, {}).nota, 0);
    assert.ok(E.examen(qs, {}).qs.every(x => x.estado === 'blanco'));
    assert.ok(E.examen(qs, E.solucion(qs)).qs.every(x => x.estado === 'hecha'), k);
  }
});

/* ── respuestas de las soluciones publicadas, tecleadas a mano (no salen del banco) ── */
const HECHO = {
  'ene25-c1': ['MTTF', 'MTTR', 'MTTF / (MTTF + MTTR)'],
  'ene25-c2': ['perf stat -a -e power/energy-pkg/ ./prog', 'julios', 'energía / tiempo', 'vatios'],
  'ene25-c3': ['1', '10'],
  'ene25-c4': ['el hilo principal (0)', 'un hilo cualquiera, solo uno', 'no hay ninguna', 'hay, implícita (salvo nowait)'],
  'ene25-c5': ['operaciones en coma flotante por byte accedido', 'FLOP/byte', 'las operaciones en coma flotante por unidad de tiempo', 'GFLOP/s'],
  'ene25-c6': ['memory_order_acq_rel', 'test(std::memory_order_relaxed)', 'memory_order_release'],
  'ene25-p1': ['4166,67', '0,99427', '28650 €'],
  'ene25-p3': null, // tabla, más abajo
  'ene25-p4': ['#pragma omp parallel for', 'reduction(+:r,g,b)', 'r, g y b'],
  'ene25-p5': ['no se puede asegurar nada', 'carrera de datos sobre dato', '1, 3, 2', 'release', 'acquire'],
  'jun25-c1': ['el rendimiento del proceso (yield)', 'el porcentaje de dispositivos que superan las pruebas'],
  'jun25-c2': ['en un fallo de lectura de instrucción', '2', 'a la caché de instrucciones', 'al búfer de instrucciones'],
  'jun25-c3': ['tipo de instrucción', 'destino (registro o dirección)', 'valor del resultado', 'si el resultado está listo'],
  'jun25-c4': ['las lecturas y escrituras de una misma posición', 'el orden entre los accesos a posiciones distintas'],
  'jun25-c5': ['una escritura con release', 'la lectura acquire que lee ese valor'],
  'jun25-c6': ['piden menos ancho de banda de memoria', 'añadirlas cuesta poco: una unidad aritmética estándar'],
  'jun25-p1': ['4', '2', '2,727'],
  'jun25-p2': ['std::vector<uint8_t> r, g, b;', 'a.r[i]', '1'],
  'jun25-p4': ['ocurre antes', 'sincroniza-con', 'ocurre antes', 'relaxed', 'release', 'acquire', 'relaxed', 'seq_cst'],
  'jun25-p5': ['while (k.fetch_add(1) == 1) {}', 'k.store(0);'],
  'ene26-c1': ['56', '112', '12', '30'],
  'ene26-c2': ['el estado al producirse no es el de una ejecución en orden', 'quedan sin terminar instrucciones anteriores a la que falla', 'ya han terminado instrucciones posteriores a la que falla'],
  'ene26-c3': ['2', 'toma su etiqueta del contador de adquisición, lo incrementa y espera a que el de liberación la iguale', 'incrementa el contador de liberación'],
  'ene26-c4': ['L1 y el último (LL)', 'solo L1', 'tamaño en bytes, vías y bytes por línea', 'cg_annotate cachegrind.out.txt --auto=yes'],
  'ene26-c5': ['tienen que haberse completado', 'esperan a que acabe la sincronización', 'se hacen en orden de programa', 'un contador: sube al emitir y baja al completar'],
  'ene26-c6': ['v.size() != w.size()', '0.0', 'acc += d * d;', 'std::plus<double>{}', 'std::sqrt(s)'],
  'ene26-c7': ['5,06', '1,143'],
  'ene26-c8': ['1/4', '1/2', '1/8'],
  'ene26-c9': ['A', '1/8'],
  'ene26-c12': ['acquire', 'release', 'notify_one', 'no habría sincroniza-con con el siguiente lock', 'sigue siendo correcto', 'seq_cst da todo lo de acquire y release, y además un orden total'],
  'ene26-c13': ['no se puede asegurar nada', 'hay una carrera de datos sobre extra', 'sigue sin poderse asegurar nada', 'nada ordena la escritura de extra con su lectura'],
  'jun26-c1': ['perf stat ./render', 'sí: perf stat -a -e power/energy-pkg/ ./render', 'no directamente: energía / tiempo'],
  'jun26-c2': ['16 KB, 4 vías, líneas de 64 B', 'la de la máquina (por defecto)', 'prog, como argumento'],
  'jun26-c3': ['decidir cómo se divide el rango en tareas', 'simple_partitioner', 'auto_partitioner', 'static_partitioner', 'affinity_partitioner'],
  'jun26-c4': ['1,5', '1,1', '0,4 ms'],
  'jun26-c5': ['una instrucción que produce un resultado y la que lo usa', 'dos emisiones de operaciones del mismo tipo de unidad'],
  'jun26-c6': ['objetos atómicos', 'Sí', 'No', 'Sí', 'No'],
  'jun26-c7': ['carrera de datos sobre s', '0.0', 'acc += static_cast<double>(v[i]);', 'std::plus<double>{}', 's / static_cast<double>(v.size())'],
  'jun26-c8': ['28', '24'],
  'jun26-c9': ['3/32', '1/4', '3/128'], // la oficial
  'jun26-c10': ['double muestra, ganancia, ajuste;', 'e[i].muestra = e[i].muestra * e[i].ganancia + e[i].ajuste;'],
  'jun26-c11': ['C', '24', '21', '2,28'], // la oficial: dos acumuladores
  'jun26-c13': ['m_.fetch_or(1)', 'm_.store(0);'],
};
/** Escribe en «resp» las respuestas en el orden de las casillas; en las de elegir se da el texto de la opción */
function teclea(q, textos, resp = {}) {
  const xs = q.partes.flatMap((p, n) => E.casillas(p, `${q.id}.${n}`));
  assert.equal(textos.length, xs.length, q.id + ': número de casillas');
  xs.forEach((x, i) => {
    if (!x.c.op) { resp[x.k] = textos[i]; return; }
    const o = x.c.op.find(([v, t]) => t === textos[i]);
    assert.ok(o, `${q.id}: no hay opción «${textos[i]}» entre ${x.c.op.map(y => y[1]).join(' | ')}`);
    resp[x.k] = String(o[0]);
  });
  return resp;
}
const completo = (id, resp) => { const q = B.cuestion(id), r = E.cuestion(q, resp); cerca(r.puntos, q.puntos, 1e-9); };

test('las respuestas publicadas, tecleadas a mano, sacan todos los puntos', () => {
  for (const [id, t] of Object.entries(HECHO)) if (t) {
    const q = B.cuestion(id);
    try { completo(id, teclea(q, t)); } catch (e) { e.message = id + ': ' + e.message; throw e; }
  }
});

test('las respuestas correctas donde la oficial difiere, también', () => {
  completo('ene25-p1', teclea(B.cuestion('ene25-p1'), ['4166,67', '99,43 %', '28.635']));
  completo('ene25-c6', teclea(B.cuestion('ene25-c6'), ['memory_order_acquire', 'test(std::memory_order_relaxed)', 'memory_order_release']));
  completo('jun25-p4', teclea(B.cuestion('jun25-p4'), ['ocurre antes', 'sincroniza-con', 'ocurre antes', 'relaxed', 'release', 'acquire', 'relaxed', 'relaxed']));
  completo('jun25-p5', teclea(B.cuestion('jun25-p5'), ['while (k.fetch_add(1) != 0) {}', 'k.store(0);']));
  completo('jun26-c9', teclea(B.cuestion('jun26-c9'), ['0,09375', '100 %', '9,4 %']));
  completo('jun26-c11', teclea(B.cuestion('jun26-c11'), ['B', '24', '24', '2']));
  completo('ene26-c9', teclea(B.cuestion('ene26-c9'), ['B', '0,125']));
});

test('cada opción que no es la buena puntúa mal, y los números cercanos también', () => {
  for (const id of B.IDS) {
    const q = B.cuestion(id);
    q.partes.forEach((p, n) => E.casillas(p, `${id}.${n}`).forEach(({ c }) => {
      if (c.neutra) return;
      if (c.op) {
        const vale = [].concat(c.r, c.oficial ?? [], c.alt ?? []).map(String);
        for (const [v] of c.op) assert.equal(E.acierta(E.valor(c, String(v))), vale.includes(String(v)), `${id} ${c.t} → ${v}`);
        assert.ok(vale.every(v => c.op.some(o => String(o[0]) === v)), `${id} ${c.t}: la buena no está entre las opciones`);
        assert.equal(new Set(c.op.map(o => o[1])).size, c.op.length, `${id} ${c.t}: opciones repetidas`);
      } else if (typeof c.r === 'number' && Number.isInteger(c.r)) {
        const otros = [].concat(c.oficial ?? [], c.alt ?? []);
        for (const v of [c.r + 1, c.r - 1]) if (!otros.some(o => Math.abs(o - v) < .5)) assert.equal(E.valor(c, String(v)), 'mal', `${id} ${c.t} acepta ${v}`);
      }
    }));
  }
});

test('la buena no es casi siempre la opción más larga', () => {
  let total = 0, larga = 0;
  for (const id of B.IDS) for (const [n, p] of B.cuestion(id).partes.entries()) for (const { c } of E.casillas(p, `${id}.${n}`)) {
    if (!c.op || c.orden || c.conj || c.op.length < 3) continue;
    const buena = c.op.find(o => String(o[0]) === String([].concat(c.r)[0]))[1].length;
    total++; if (c.op.every(o => o[1] === c.op.find(x => String(x[0]) === String([].concat(c.r)[0]))[1] || o[1].length < buena)) larga++;
  }
  assert.ok(total > 50 && larga / total < .45, `${larga} de ${total}`);
});

test('lectura de números: formatos que se escriben y confusiones que no valen', () => {
  const v = (c, t) => E.acierta(E.valor(c, t));
  const entero = { r: 2501 };
  for (const t of ['2501', '2.501', '2501 ciclos', ' 2501 ', 't = 2501']) assert.ok(v(entero, t), t);
  for (const t of ['2500', '2502', '2,501', '25,01', 'dos mil', '']) assert.ok(!v(entero, t), t);
  assert.ok(v({ r: 28635.06, tol: .0003, u: '€' }, '28.635 €'));
  assert.ok(!v({ r: 5 }, '5 mil') && !v({ r: 5 }, '5 millones'));
  const tasa = { r: 3 / 32, tasa: true };
  for (const t of ['3/32', '0,09375', '0.094', '9,4 %', '9,375%']) assert.ok(v(tasa, t), t);
  for (const t of ['0,09375 %', '3/128', '0,1', '32/3']) assert.ok(!v(tasa, t), t);
  const uno = { r: 1, tasa: true };
  for (const t of ['1', '100%', '100']) assert.ok(v(uno, t), t);
  for (const t of ['1%', '0,01']) assert.ok(!v(uno, t), t);
  assert.ok(!v({ r: .25, tasa: true }, '0,25 %') && v({ r: .25, tasa: true }, '25'));
  assert.ok(v({ r: 1.142857, tol: .005 }, '1,14') && !v({ r: 1.142857, tol: .005 }, '1,2'));
  assert.ok(v({ r: '1, 0', lista: 'par' }, '1,0') && v({ r: '1, 0', lista: 'par' }, '{1, 0}') && !v({ r: '1, 0', lista: 'par' }, '0, 1'));
  assert.ok(v({ r: 'P1, P3', lista: 'conj' }, 'p3 y p1') && v({ r: 'P1, P3', lista: 'conj' }, '{P1,P3}') && !v({ r: 'P1, P3', lista: 'conj' }, 'P1'));
});

test('«di dos razones»: repetir la misma no cuenta dos veces', () => {
  const q = B.cuestion('jun25-c6'), a = q.partes[0].campos[0].r[0];
  cerca(E.cuestion(q, { 'jun25-c6.0.0': a, 'jun25-c6.0.1': a }).puntos, .25);
});

/* ── cronogramas y tablas oficiales, copiados a mano ── */
const crono = (q, n, filas) => {
  const r = {};
  filas.forEach(([fila, txt]) => txt.trim().split(/\s+/).forEach(x => { const [c, e] = x.split(':'); r[`${q}.${n}/${fila},${c}`] = e; }));
  return r;
};
const E26A = [[1, '2:IF 3:ID 4:EX 5:M 6:M 7:WB'], [2, '3:IF 4:ID 5:- 6:- 7:EX 8:M 9:WB'], [3, '4:IF 5:- 6:- 7:ID 8:- 9:EX 10:M 11:WB'], [4, '7:IF 8:- 9:ID 10:EX 11:M 12:WB'], [5, '9:IF 10:ID 11:EX 12:M 13:WB']];
const E26B = [E26A[0], E26A[1], E26A[2], [4, '7:IF 8:-'], E26A[4]];
const J25A = [[1, '2:IF 3:ID 4:- 5:- 6:EX 7:M 8:M 9:WB'], [2, '3:IF 4:- 5:- 6:ID 7:EX 8:- 9:M 10:M 11:WB'], [3, '6:IF 7:ID 8:- 9:- 10:- 11:- 12:EX 13:M 14:WB'], [4, '7:IF 8:- 9:- 10:- 11:- 12:ID 13:EX 14:M 15:M 16:WB'], [5, '12:IF 13:ID 14:- 15:- 16:- 17:EX 18:M 19:WB'], [6, '13:IF 14:- 15:- 16:- 17:ID 18:- 19:- 20:EX 21:M 22:M 23:WB'], [7, '17:IF 18:- 19:- 20:ID 21:EX 22:- 23:M 24:WB'], [8, '20:IF 21:ID 22:- 23:- 24:- 25:EX 26:EX 27:M 28:WB']];
const J25B = [[1, '2:IF 3:ID 4:EX 5:M 6:M 7:WB'], [2, '3:IF 4:ID 5:EX 6:- 7:M 8:M 9:WB'], [3, '4:IF 5:ID 6:- 7:- 8:- 9:EX 10:M 11:WB'], [4, '5:IF 6:- 7:- 8:- 9:ID 10:EX 11:M 12:M 13:WB'], [5, '9:IF 10:ID 11:- 12:- 13:EX 14:M 15:WB'], [6, '10:IF 11:- 12:- 13:ID 14:EX 15:M 16:M 17:WB'], [7, '13:IF 14:ID 15:EX 16:- 17:M 18:WB'], [8, '14:IF 15:ID 16:- 17:- 18:EX 19:EX 20:M 21:WB']];

test('Enero 2026 · C10: los dos cronogramas publicados sacan 1 punto', () => {
  const q = B.cuestion('ene26-c10');
  cerca(E.cuestion(q, { ...crono(q.id, 0, E26A), ...crono(q.id, 1, E26B) }).puntos, 1);
  // la X en la anulada es opcional
  cerca(E.cuestion(q, { ...crono(q.id, 0, E26A), ...crono(q.id, 1, [...E26B, [4, '9:X']]) }).puntos, 1);
});

test('Junio 2025 · P3: valen la tabla publicada (segunda vuelta en 24) y la correcta (en 25)', () => {
  const q = B.cuestion('jun25-p3');
  const b = crono(q.id, 1, [...J25B, [9, '15:IF'], [10, '18:IF']]);
  for (const segunda of ['24:IF', '25:IF']) {
    const a = crono(q.id, 0, [...J25A, [9, '21:IF 22:- 23:-'], [10, segunda]]);
    cerca(E.cuestion(q, { ...a, ...b }).puntos, 2);
  }
  // sin la fila I9, que no puntúa, también
  cerca(E.cuestion(q, { ...crono(q.id, 0, [...J25A, [10, '25:IF']]), ...crono(q.id, 1, [...J25B, [10, '18:IF']]) }).puntos, 2);
  assert.ok(E.cuestion(q, { ...crono(q.id, 0, [...J25A, [10, '26:IF']]), ...b }).puntos < 2);
});

test('rellenar el cronograma entero con lo mismo no puntúa, y las celdas de más diluyen', () => {
  for (const id of ['ene26-c10', 'jun25-p3']) {
    const q = B.cuestion(id);
    for (const e of ['IF', 'ID', 'EX', 'M', 'WB', '-', '--', 'X', 'stall']) {
      const r = {};
      q.partes.forEach((p, n) => p.crono.filas.forEach((_, f) => { for (let c = 1; c <= p.crono.n; c++) r[`${id}.${n}/${f},${c}`] = e; }));
      cerca(E.cuestion(q, r).puntos, 0);
    }
    const todo = E.solucion([q]), p = q.partes[0].puntos, total = E.cuestion(q, todo).partes[0].crono.total;
    cerca(E.cuestion(q, { ...todo, [`${id}.0/1,19`]: 'WB', [`${id}.0/2,19`]: 'WB' }).partes[0].puntos, p * total / (total + 2));
  }
});

/** filas de tabla escritas como texto: «I:1:..» con | entre celdas; «.» = no escribo nada */
const tabla = (q, n, filas) => {
  const r = {}, t = B.cuestion(q).partes[n].tabla;
  filas.forEach(([i, txt]) => {
    const xs = txt.split('|').map(s => s.trim());
    assert.equal(xs.length, t.filas[i].celdas.length, `${q} fila ${i}`);
    xs.forEach((v, j) => { if (v !== '.') r[`${q}.${n}.${i}_${j}`] = v; });
  });
  return r;
};

test('Enero 2025 · P3: la tabla publicada saca 1 punto', () => {
  const FL = 'Fallo de lectura', FE = 'Fallo de escritura y escribir bloque';
  // P1 | X | Z | P2 | X | Z | memX | memZ | bus
  const r = tabla('ene25-p3', 0, [
    [1, `S|1|10|S|1|10|1|10|${FL}`],
    [2, 'M|1|10|I|.|.|1|10|Acierto de escritura'],
    [3, 'I|.|.|M|1|10|1|10|' + FE],
    [4, 'M|1|1|I|.|.|1|10|' + FE],
    [5, 'I|.|.|M|1|1|1|1|' + FE],
    [6, 'S|1|1|S|1|1|1|1|Fallo de lectura y escribir bloque'],
    [7, 'S|1|1|S|1|1|1|1|ninguno'],
    [8, 'I|.|.|M|1|1|1|1|Invalidación'],
  ]);
  cerca(E.cuestion(B.cuestion('ene25-p3'), r).puntos, 1);
  cerca(E.cuestion(B.cuestion('ene25-p3'), { ...r, 'ene25-p3.0.2_8': 'Invalidación' }).puntos, 1);
  assert.equal(E.estado(B.cuestion('ene25-p3'), r), 'hecha');
});

test('Enero 2026 · C11: la tabla publicada saca 1 punto, con o sin los valores de las copias inválidas', () => {
  const filas = [[0, '0, 0|S|0, 0|I|0, 0|Fallo de lectura'], [1, '0, 0|S|0, 0|S|0, 0|Fallo de lectura'], [2, '1, 0|M|0, 0|I|0, 0|Invalidación'], [3, '1, 0|I|1, 2|M|1, 0|Fallo de escritura y escribir bloque']];
  cerca(E.cuestion(B.cuestion('ene26-c11'), tabla('ene26-c11', 0, filas)).puntos, 1);
});

test('Junio 2026 · C12: las dos tablas publicadas sacan 2 puntos, y la correcta también', () => {
  const RM = 'Read miss';
  const nodos = tabla('jun26-c12', 0, [[0, `S|${RM}|I|.|I|.|I|.`], [1, `S|.|I|.|S|${RM}|I|.`], [2, 'I|.|M|Write miss|I|.|I|.'], [3, `I|.|S|Write back|I|.|S|${RM}`]]);
  for (const p3 of ['ninguna', 'Data value reply']) {
    const dir = tabla('jun26-c12', 1, [[0, 'S|{ P1 }|Data value reply'], [1, `S|{P1, P3}|${p3}`], [2, 'E|{P2}|Invalidate y Data value reply'], [3, 'S|{P2, P4}|Fetch y Data value reply']]);
    cerca(E.cuestion(B.cuestion('jun26-c12'), { ...nodos, ...dir }).puntos, 2);
  }
});

test('Enero 2025 · P2: ciclos publicados (25, 2501, 1301, 4, 826) y las demás respuestas válidas', () => {
  const q = B.cuestion('ene25-p2');
  const a = ['1', '2', '7', '8', '16', '23', '24', '25', '2501', '26', '1301'];
  completo('ene25-p2', teclea(q, [...a, '4', '3', '33', '826'])); // la publicada
  completo('ene25-p2', teclea(q, [...a, '5', '3', '33', '661']));
  completo('ene25-p2', teclea(q, [...a, '4', '3', '30', '751']));
  // entre la mejor y la publicada también son planificaciones válidas
  completo('ene25-p2', teclea(q, [...a, '4', '3', '31', '776']));
  completo('ene25-p2', teclea(q, [...a, '4', '3', '32', '801']));
  completo('ene25-p2', teclea(q, [...a, 'cinco', 'tres', '33 ciclos por vuelta', '661 ciclos de reloj']));
  for (const mal of [['3', '3', '33', '826'], ['6', '3', '33', '661'], ['4', '3', '29', '726'], ['4', '3', '34', '851']]) assert.ok(E.cuestion(q, teclea(q, [...a, ...mal])).puntos < 2.25, mal.join());
  // la respuesta correcta que se enseña y la solución dicen lo mismo, con las dos lecturas
  const factor = q.partes[2].campos[0];
  assert.deepEqual([factor.r, factor.oficial], [5, 4]);
  assert.ok(!/dividir/.test(q.partes[2].t), 'el examen real no lleva la condición de dividir');
  const sol = q.sol().filter(x => typeof x === 'string').join(' ');
  assert.match(sol, /dos lecturas.*el máximo es \*\*5\*\*.*potencias de 2.*\*\*4\*\*/);
});

test('Desenrollado en la mezcla: d pide el mínimo y el factor no admite dos lecturas', () => {
  for (const q of variantes('ene25-p2').slice(0, 20)) {
    assert.match(q.partes[3].t, /menor número de ciclos/); assert.match(q.partes[2].t, /dividir al número de vueltas/);
    const [f] = q.partes[2].campos, [porVuelta] = q.partes[3].campos;
    assert.equal(f.r, 4); assert.equal(f.alt, undefined); assert.equal(f.oficial, undefined);
    assert.equal(E.valor(porVuelta, String(porVuelta.r + 1)), 'mal');
  }
});

test('Enero 2025 · P2: con 5 copias no se puede bajar de 33 (búsqueda exacta, tarda medio minuto: LENTO=1)', { skip: !process.env.LENTO }, () => {
  const x = m.desenrolla(m.bucle(AE.sims03.prog.D25), 5, { dobles: true });
  assert.equal(E.optimo(x, { cargaOp: 4, cargaAlm: 4, opOp: 8, opAlm: 6, ent: 0 }, 6e6, 33), 33);
});

/* ── órdenes de memoria: se contrastan todas las combinaciones con el motor de ocurre-antes ── */
const corre = (atomicas, h, despues) => { try { const r = m.mp.ocurre({ atomicas, hilos: h, despues }); return r.ub ? 'UB' : r.salidas.map(s => s.texto ?? JSON.stringify(s.impreso ?? s.valores ?? s)).sort().join(' / '); } catch (e) { return 'ERROR'; } };

test('Enero 2025 · P5 y Junio 2025 · P4: los órdenes aceptados dan la salida pedida y los más débiles no', () => {
  const p5 = (e, l) => corre('x paso', [`dato = 1;\nx.store(1, ${e});\npaso.store(2, ${e});`, `while (paso.load(${l}) != 2) {}\ndato = 2;\nwhile (x.load(${l}) != 1) {}\npaso.store(3, ${e});`, `while (paso.load(${l}) != 3) {}\nprint x, paso, dato;`]);
  const sc = p5('seq_cst', 'seq_cst');
  assert.equal(p5('relaxed', 'relaxed'), 'UB');
  assert.equal(p5('release', 'acquire'), sc);
  assert.notEqual(p5('release', 'relaxed'), sc);
  assert.notEqual(p5('relaxed', 'acquire'), sc);
  const p4 = (ds, ls, ll, dl, inc) => corre('dato listo veces', [`dato.store(true, ${ds});\nlisto.store(true, ${ls});`, `while (!listo.load(${ll})) {}\nif (dato.load(${dl})) veces.fetch_add(1, ${inc});`], 'print veces;');
  const bueno = p4('relaxed', 'release', 'acquire', 'relaxed', 'relaxed');
  assert.ok(/1/.test(bueno) && bueno !== 'UB' && bueno !== 'ERROR', bueno);
  assert.equal(p4('seq_cst', 'seq_cst', 'seq_cst', 'seq_cst', 'seq_cst'), bueno);
  assert.notEqual(p4('relaxed', 'relaxed', 'acquire', 'relaxed', 'relaxed'), bueno);
  assert.notEqual(p4('relaxed', 'release', 'relaxed', 'relaxed', 'relaxed'), bueno);
});

/* ── mezcla ── */
const huella = x => JSON.stringify(x.cuestiones.map(q => [q.id, q.etq, q.params, q.partes.map(p => p.crono ? [p.crono.filas, p.crono.sol] : E.casillas(p, 'k').map(c => [c.c.t, c.c.r, c.c.op]))]));

test('500 mezclas: sin errores, suman 10, sin repetidas, respuestas finitas y 10 con todo bien', () => {
  const vistas = new Set(), usadas = new Set();
  for (let v = 1; v <= 500; v++) {
    const x = B.mezcla(v), molde = B.MODELOS[x.base].qs;
    assert.deepEqual(x.cuestiones.map(q => q.puntos), molde.map(id => B.cuestion(id).puntos), 'v' + v);
    assert.deepEqual(x.cuestiones.map(q => q.cat), molde.map(id => B.cuestion(id).cat), 'v' + v);
    cerca(x.cuestiones.reduce((s, q) => s + q.puntos, 0), 10);
    assert.equal(new Set(x.cuestiones.map(q => q.id)).size, x.cuestiones.length, 'repetida en v' + v);
    const grupos = x.cuestiones.flatMap(q => B.grupos(B.cuestion(q.id)));
    assert.equal(new Set(grupos).size, grupos.length, 'dos del mismo grupo en v' + v);
    for (const q of x.cuestiones) {
      assert.equal(!!q.variante, B.CALCULO.includes(q.id));
      cerca(q.partes.reduce((s, p) => s + p.puntos, 0), q.puntos);
      q.partes.forEach((p, n) => E.casillas(p, `${q.id}.${n}`).forEach(({ c }) => { if (typeof c.r === 'number') assert.ok(Number.isFinite(c.r) && c.r >= 0, `v${v} ${q.id} ${c.t} = ${c.r}`); else assert.ok(c.r != null && String(c.r) !== 'undefined' && !/undefined|NaN/.test(String(c.r)), `v${v} ${q.id} ${c.t}`); }));
      if (q.variante) usadas.add(q.id);
    }
    assert.equal(E.examen(x.cuestiones, E.solucion(x.cuestiones)).nota, 10, 'v' + v);
    assert.equal(E.examen(x.cuestiones, {}).nota, 0);
    vistas.add(x.base + x.cuestiones.map(q => q.id));
  }
  assert.ok(vistas.size > 300);
  assert.deepEqual([...usadas].sort(), [...B.CALCULO].sort(), 'alguna variante no sale nunca');
});

test('la misma versión da el mismo examen y otra versión, otro', () => {
  for (const v of [1, 7, 4242, 999999]) assert.equal(huella(B.mezcla(v)), huella(B.mezcla(v)));
  assert.notEqual(huella(B.mezcla(1)), huella(B.mezcla(2)));
  assert.equal(huella(B.mezcla(12345)), huella(B.mezcla(12345)));
});

const SEMILLAS = Array.from({ length: 120 }, (_, i) => i * 977 + 3);
const variantes = id => SEMILLAS.map(s => B.variante(id, s));
const valores = q => q.partes.flatMap((p, n) => E.casillas(p, `${q.id}.${n}`).map(x => x.c.r));

test('variantes de cálculo: segunda implementación de detenciones, ventas, Amdahl, CPI, ahorro, lscpu y etiquetas', () => {
  for (const q of variantes('ene25-c3')) { const { k, a, b } = q.params, pen = (2 * a + b) / 100; cerca(valores(q)[0], pen, 1e-8); cerca(valores(q)[1], k / (1 + pen), 1e-8); }
  for (const q of variantes('ene25-p1')) { const { fit, mttr, ventas } = q.params, mttf = 1e9 / fit, A = mttf / (mttf + mttr), [a, b, c] = valores(q); cerca(a, mttf, 1e-6); cerca(b, A, 1e-8); cerca(c, ventas * mttr / (mttf + mttr), 1e-5); }
  for (const q of variantes('jun25-p1')) { const { n0, n1, pp, den, vel } = q.params, k = n1 / n0, fp = pp / den, t = (100 - pp) + (pp - fp) / k + fp / (k * vel); cerca(valores(q)[2], 100 / t, 1e-8); }
  for (const q of variantes('ene26-c7')) { const { ic, t, ghz, p1, c1, p2, c2, nuevo } = q.params, cpi = t * ghz * 1e9 / ic, x = (cpi - p1 / 100 * c1 - p2 / 100 * c2) / (1 - (p1 + p2) / 100); cerca(valores(q)[0], x, 1e-8); cerca(valores(q)[1], cpi / (cpi - p2 / 100 * (c2 - nuevo)), 1e-8); assert.ok(x >= 1 - 1e-9); }
  for (const q of variantes('jun26-c4')) { const { ent, cpi, ghz, ic, k } = q.params, t = ic * cpi / ghz / 1e6, [a, b, c] = valores(q); cerca(a, t, 1e-8); cerca(c, t * ent / 100 * (1 - 1 / k), 1e-8); cerca(b, a - c, 1e-8); }
  for (const q of variantes('ene26-c1')) { const { socks, cores, l1, l2, conj, vias2, bits } = q.params; assert.deepEqual(valores(q), [socks * cores, 2 * socks * cores, l1 / (64 * conj), bits - Math.log2(l2 / (64 * vias2)) - 6]); assert.ok(valores(q).every(Number.isInteger)); }
  for (const q of variantes('jun26-c8')) { const { t1, v1, t2, v2, linea, bits } = q.params; assert.deepEqual(valores(q), [bits - Math.log2(t1 * 1024 / v1), bits - Math.log2(t2 * 1024 / v2)]); assert.ok(valores(q).every(Number.isInteger) && linea > 0); }
});

/** Caché LRU mínima, escrita aparte de la de la web 04 */
function lru(tam, vias, linea) {
  const conj = tam / vias / linea, c = Array.from({ length: conj }, () => []);
  return dir => { const b = Math.floor(dir / linea), s = c[b % conj], i = s.indexOf(b); if (i >= 0) s.splice(i, 1); s.push(b); if (s.length > vias) s.shift(); return i >= 0; };
}
function tasas(accesos, L1, L2) {
  const a = lru(...L1), b = lru(...L2); let n = 0, f1 = 0, f2 = 0;
  for (const d of accesos) { n++; if (!a(d)) { f1++; if (!b(d)) f2++; } }
  return [f1 / n, f2 / f1, f2 / n];
}

test('variantes de caché: coinciden con otra implementación de LRU', () => {
  for (const q of variantes('ene26-c8')) {
    const { N, campos, kb, kb2, l2, primeros, leidos } = q.params, paso = campos * 8, acc = [];
    const idx = campos === 2 ? 1 : 3, resto = [...Array(campos).keys()].filter(i => i !== idx);
    const uno = [idx, ...resto.slice(0, primeros - 1)], otros = resto.slice(primeros - 1).slice(0, leidos);
    assert.ok(uno.length === primeros && otros.length === leidos, 'los campos del enunciado existen');
    for (let i = 0; i < N; i++) for (const o of uno) acc.push(i * paso + o * 8);
    for (let i = 0; i < N; i++) for (const o of otros) acc.push(i * paso + o * 8);
    tasas(acc, [kb * 1024, 8, 64], [kb2 * 1024, 16, l2]).forEach((x, i) => cerca(valores(q)[i], x, 1e-12));
  }
  for (const q of variantes('jun26-c9')) {
    const { N, fuentes, elem, l1, l2 } = q.params, acc = [];
    for (let i = 0; i < N; i++) { for (let k = 0; k < fuentes; k++) acc.push((k + 1) * 0x1000000 + i * elem); acc.push(0x1000000 + i * elem); }
    tasas(acc, [32768, 8, l1], [1 << 20, 16, l2]).forEach((x, i) => cerca(valores(q)[i], x, 1e-12));
  }
});

/** Segmentado ciclo a ciclo, escrito aparte del de la web 03. prog: [{d, f:[fuentes], tipo:'alu'|'carga'|'alm'|'salto'}] */
function segmenta(prog, { adelanto, memL, exSalto = 1 }, orden, anula) {
  const celdas = orden.map(() => ({})), et = ['IF', 'ID', 'EX', 'M', 'WB'], info = orden.map(() => ({}));
  const en = [null, null, null, null, null]; // qué posición de «orden» ocupa cada etapa
  const productor = (k, r) => { for (let j = k - 1; j >= 0; j--) if (prog[orden[j]].d === r) return j; return null; };
  let sig = 0, bloquea = null, falsa = null;
  for (let c = 1; c < 80 && (sig < orden.length || en.some(x => x != null)); c++) {
    // avanzar de atrás hacia delante
    en[4] = null;
    if (en[3] != null && c - info[en[3]].M >= (/carga|alm/.test(prog[orden[en[3]]].tipo) ? memL : 1)) { info[en[3]].finM = c - 1; en[4] = en[3]; info[en[4]].WB = c; en[3] = null; }
    if (en[2] != null && en[3] == null && c - info[en[2]].EX >= (prog[orden[en[2]]].tipo === 'salto' ? exSalto : 1)) { info[en[2]].finEX = info[en[2]].EX + (prog[orden[en[2]]].tipo === 'salto' ? exSalto : 1) - 1; en[3] = en[2]; info[en[3]].M = c; en[2] = null; }
    if (en[1] != null && en[2] == null) {
      const k = en[1], x = prog[orden[k]], ultimoID = c - 1;
      const listo = x.f.every(r => {
        const j = productor(k, r); if (j == null) return true;
        const p = info[j], carga = prog[orden[j]].tipo === 'carga';
        if (!adelanto) return p.WB != null && p.WB <= ultimoID;
        if (x.tipo === 'salto') return carga ? p.finM != null && p.finM < ultimoID : p.M != null && p.M <= ultimoID;
        return carga ? p.finM != null && p.finM < c : p.finEX != null && p.finEX < c;
      });
      if (listo) { en[2] = k; info[k].EX = c; info[k].finID = ultimoID; en[1] = null; }
    }
    // el salto se conoce al acabar ID: hasta entonces, según el caso, no se capta (o se capta en balde)
    if (en[0] != null && en[1] == null) { en[1] = en[0]; info[en[1]].ID = c; en[0] = null; }
    if (bloquea != null && info[bloquea].finID != null && c > info[bloquea].finID) { bloquea = null; if (falsa != null) falsa = null; }
    if (en[0] == null && sig < orden.length && bloquea == null) { en[0] = sig; info[sig].IF = c; if (prog[orden[sig]].tipo === 'salto' && anula(sig)) bloquea = sig; sig++; }
    for (let s = 0; s < 5; s++) if (en[s] != null) { const k = en[s], primero = info[k][['IF', 'ID', 'EX', 'M', 'WB'][s]] === c; const dur = s === 2 ? (prog[orden[k]].tipo === 'salto' ? exSalto : 1) : s === 3 ? (/carga|alm/.test(prog[orden[k]].tipo) ? memL : 1) : 1; const desde = info[k][et[s]]; celdas[k][c] = c - desde < dur ? et[s] : '-'; if (primero) celdas[k][c] = et[s]; }
  }
  return celdas;
}
const analiza = texto => texto.split('\n').map(l => {
  const [op, ...a] = l.replace(/^\w+:\s*/, '').split(/[\s,]+/), reg = s => (s.match(/\(?(x\d+)\)?/) || [])[1];
  if (op === 'ld' || op === 'lw') return { tipo: 'carga', d: a[0], f: [reg(a[1])] };
  if (op === 'sw') return { tipo: 'alm', d: null, f: [a[0], reg(a[1])] };
  if (/^b/.test(op)) return { tipo: 'salto', d: null, f: [a[0], a[1]].filter(r => /^x\d/.test(r) && r !== 'x0') };
  if (op === 'li') return { tipo: 'alu', d: a[0], f: [] };
  return { tipo: 'alu', d: a[0], f: a.slice(1).filter(r => /^x[1-9]/.test(r)) };
});
const limpia = c => ({ ...c });

test('cronogramas (originales y variantes): coinciden con un segmentado escrito aparte', () => {
  const de = (p, i, orden) => Object.fromEntries(Object.entries(p.crono.sol[0]).filter(([k]) => +k.split(',')[0] === i).map(([k, v]) => [k.split(',')[1], v]));
  for (const q of [B.cuestion('ene26-c10'), ...variantes('ene26-c10')]) {
    const texto = q.variante ? B.prog26(q.params) : AE.sims03.prog.E26, prog = analiza(texto), memL = q.variante ? q.params.memL : 2;
    const no = segmenta(prog, { adelanto: true, memL }, [0, 1, 2, 3, 4, 5], () => false);
    no.forEach((c, i) => assert.deepEqual(de(q.partes[0], i), limpia(c), `${texto} no tomado, I${i + 1}`));
    // tomado: el destino (I6) se capta cuando acaba la ID del salto
    const si = segmenta(prog, { adelanto: true, memL }, [0, 1, 2, 3, 5], k => k === 3);
    [0, 1, 2, 3].forEach(i => assert.deepEqual(de(q.partes[1], i), limpia(si[i]), `${texto} tomado, I${i + 1}`));
    assert.deepEqual(de(q.partes[1], 5), limpia(si[4]), texto + ' destino');
    assert.ok(Object.keys(de(q.partes[1], 4)).length >= 1, 'la anulada se capta');
    assert.ok(Object.keys({ ...no[5] }).every(c => +c <= q.partes[0].crono.n - 3), 'cabe en la plantilla');
  }
  for (const q of [B.cuestion('jun25-p3'), ...variantes('jun25-p3')]) {
    const texto = q.variante ? B.prog25(q.params) : AE.sims03.prog.J25, prog = analiza(texto);
    const { memL = 2, exSalto = 2 } = q.params || {};
    [false, true].forEach((adelanto, n) => {
      const c = segmenta(prog, { adelanto, memL, exSalto }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 1], k => k === 8);
      for (let i = 0; i < 9; i++) assert.deepEqual(de(q.partes[n], i), limpia(c[i]), `${texto} ${adelanto} I${i}`);
      const if2 = Math.min(...Object.keys(c[9]).map(Number));
      assert.deepEqual(de(q.partes[n], 10), { [if2]: 'IF' });
      assert.ok(if2 <= q.partes[n].crono.n);
    });
  }
});

/** Ejecuta un trozo de ensamblador con una memoria de juguete */
function ejecuta(lineas, vueltas, reg, mem) {
  for (let v = 0; v < vueltas; v++) for (const l of lineas) {
    const [op, ...a] = l.replace(/^\w+:\s*/, '').trim().split(/[\s,]+/);
    const val = x => /^-?\d+$/.test(x) ? +x : (reg[x] || 0), dir = x => { const q = x.match(/^(-?\d+)\((\w+)\)$/); return +q[1] + (reg[q[2]] || 0); };
    if (op === 'lw' || op === 'fld') reg[a[0]] = mem.get(dir(a[1])) ?? (dir(a[1]) * 7 + 3) % 101;
    else if (op === 'sw' || op === 'fsd') mem.set(dir(a[1]), reg[a[0]]);
    else if (/^(add|addi|fadd\.d)$/.test(op)) reg[a[0]] = (val(a[1]) + val(a[2])) % 1000003;
    else if (/^(sub|fsub\.d)$/.test(op)) reg[a[0]] = (val(a[1]) - val(a[2])) % 1000003;
    else if (/^(mul|fmul\.d)$/.test(op)) reg[a[0]] = (val(a[1]) * val(a[2])) % 1000003;
    else if (!/^b/.test(op)) throw new Error('instrucción ' + op);
  }
  return [...mem].sort((x, y) => x[0] - y[0]);
}
/** Ciclos de un orden fijo, contados aparte: cada instrucción espera a sus productores */
function ciclos(lineas, { me, ar, alm = ar, ent }) {
  const listo = {}, paraAlm = {}; let c = 0;
  for (const l of lineas) {
    const [op, ...a] = l.replace(/^\w+:\s*/, '').trim().split(/[\s,]+/);
    const usa = /^(sw|fsd)$/.test(op) ? [a[0], a[1].match(/\((\w+)\)/)[1]] : /^(lw|fld)$/.test(op) ? [a[0].length ? a[1].match(/\((\w+)\)/)[1] : ''] : /^b/.test(op) ? [a[0], a[1]] : a.slice(1);
    c = Math.max(c + 1, ...usa.map((r, i) => (/^(sw|fsd)$/.test(op) && i === 0 ? paraAlm[r] : listo[r]) || 0));
    if (/^(lw|fld)$/.test(op)) listo[a[0]] = paraAlm[a[0]] = c + me + 1; else if (!/^(sw|fsd|bne)$/.test(op)) { listo[a[0]] = c + (op === 'addi' ? ent : ar) + 1; paraAlm[a[0]] = c + (op === 'addi' ? ent : alm) + 1; }
  }
  return c;
}

/* Un DOM de juguete, lo justo para leer los enunciados que se pintan con AE.h */
globalThis.document = {
  createElement: tag => ({ tag, nodeType: 1, hijos: [], setAttribute() {}, addEventListener() {}, classList: { toggle() {} }, append(...x) { this.hijos.push(...x); } }),
  createElementNS(ns, tag) { return this.createElement(tag); },
  createTextNode: t => ({ nodeType: 3, t }),
};
const llano = n => n.nodeType === 3 ? n.t : n.hijos.map(llano).join('');
const textos = (n, tag) => n.tag === tag ? [llano(n)] : (n.hijos || []).flatMap(x => textos(x, tag));

test('Junio 2026 · C11 y sus variantes: la versión buena conserva el resultado y las otras no, o son más lentas', () => {
  const casos = [B.cuestion('jun26-c11'), ...variantes('jun26-c11').slice(0, 60)];
  for (const q of casos) {
    const p = q.params || { mul: 'mul', add: 'add', me: 5, ar: 4, ent: 4, orden: [2, 0, 1, 3] }, x = B.casoBucle26(p);
    const bloques = q.enun.filter(e => typeof e === 'function').flatMap(e => textos(e(), 'pre'));
    // bloques: el original y las versiones A-D, en orden
    assert.equal(bloques.length, 5);
    const lineas = b => b.split('\n').map(s => s.trim()), run = (ls, k) => JSON.stringify(ejecuta(ls, k, { t4: 0, s1: 0 }, new Map()));
    const original = run(lineas(bloques[0]), 6);
    const L = { me: p.me, ar: p.ar, ent: p.ent };
    assert.equal(ciclos(lineas(bloques[0]), L), valores(q)[1]);
    assert.equal(x.dos.total, valores(q)[2]);
    assert.equal(E.optimo(x.x2, x.L), x.dos.total);
    let buenas = 0;
    ['A', 'B', 'C', 'D'].forEach((letra, i) => {
      const ls = lineas(bloques[i + 1]), igual = run(ls, 3) === original;
      if (letra === valores(q)[0]) { assert.ok(igual, 'la buena cambia el resultado'); assert.equal(ciclos(ls, L), x.dos.total); buenas++; }
      else assert.ok(!igual || ciclos(ls, L) > x.dos.total, `${letra} también valdría: ${JSON.stringify(p)}`);
    });
    assert.equal(buenas, 1);
    cerca(valores(q)[3], valores(q)[1] / (valores(q)[2] / 2), 1e-8);
  }
});

test('desenrollado: cada latencia de la lista está demostrada óptima y los órdenes conservan el resultado', () => {
  for (const [c, o, a] of B.LATENCIAS) {
    const x = B.casoBucle25({ c, o, a, N: 128 });
    const orig = x.texto.split('\n').slice(1).map(s => s.replace('loop: ', ''));
    const base = JSON.stringify(ejecuta(orig, 8, {}, new Map()));
    for (const [k, r] of [[2, x.dos], [4, x.cuatro]]) {
      assert.equal(E.optimo(m.desenrolla(m.bucle(x.texto), k, { dobles: true }), x.L, 2e6), r.total, `${c},${o},${a} k=${k}`);
      const ls = r.lineas.filter(l => l.id != null).map(l => l.texto);
      assert.equal(JSON.stringify(ejecuta(ls, 8 / k, {}, new Map())), base, `${c},${o},${a} k=${k} cambia el resultado`);
      assert.equal(ciclos(ls, { me: c, ar: o, alm: a, ent: 0 }), r.total, `${c},${o},${a} k=${k}: ${ls.join('; ')}`);
    }
  }
  for (const q of variantes('ene25-p2')) {
    const { c, o, a, N } = q.params; assert.ok(N % 4 === 0 && N % 5 !== 0, 'el factor máximo es 4 sin discusión');
    assert.ok(B.LATENCIAS.some(x => String(x) === String([c, o, a])));
    const [, , , , , , , bne, total, porDos, totalDos, factor, regs, porCuatro, totalCuatro] = valores(q);
    assert.deepEqual([total, totalDos, factor, regs, totalCuatro], [bne * N + 1, porDos * N / 2 + 1, 4, 3, porCuatro * N / 4 + 1]);
    const orig = q.partes[0].tabla.filas.slice(0, -1).map(f => f.t);
    assert.equal(ciclos(orig, { me: c, ar: o, alm: a, ent: 0 }), bne);
  }
});

/** MSI de dos cachés y un solo bloque, escrito aparte */
function msi(vars, ops) {
  const mem = { ...vars }, c = [{ e: 'I', d: null }, { e: 'I', d: null }];
  return ops.map(([p, op, x, v]) => {
    const yo = c[p], otro = c[1 - p]; let bus = 'ninguno';
    if (op === 'lw') {
      if (yo.e === 'I') { let wb = false; if (otro.e === 'M') { Object.assign(mem, otro.d); otro.e = 'S'; wb = true; } yo.e = 'S'; yo.d = { ...mem }; bus = 'Fallo de lectura' + (wb ? ' y escribir bloque' : ''); }
    } else {
      if (yo.e === 'I') { let wb = false; if (otro.e === 'M') { Object.assign(mem, otro.d); wb = true; } otro.e = 'I'; yo.d = { ...mem }; bus = 'Fallo de escritura' + (wb ? ' y escribir bloque' : ''); }
      else if (yo.e === 'S') { otro.e = 'I'; bus = 'Invalidación'; }
      yo.e = 'M'; yo.d[x] = v;
    }
    return { c: c.map(k => ({ e: k.e, d: k.e === 'I' ? null : { ...k.d } })), mem: { ...mem }, bus };
  });
}

test('tablas MSI (originales y variantes): coinciden con otro protocolo MSI', () => {
  for (const q of variantes('ene25-p3')) {
    const ini = Object.fromEntries(q.params.vars.split('\n').map(l => { const [n, , v] = l.split(' '); return [n, +v]; }));
    const ops = q.params.ops.split('\n').map(l => { const [, p, op, a, b] = l.match(/P(\d): (\w+) (\w+)(?:, (\w))?/); return op === 'lw' ? [p - 1, 'lw', b, a] : [p - 1, 'sw', b, +a]; });
    const r = msi(ini, ops);
    q.partes[0].tabla.filas.forEach((fi, i) => {
      if (!i) return;
      const x = r[i], esperado = [x.c[0].e, x.c[0].d?.X, x.c[0].d?.Z, x.c[1].e, x.c[1].d?.X, x.c[1].d?.Z, x.mem.X, x.mem.Z, x.bus];
      fi.celdas.forEach((c, j) => { if (!c.neutra) assert.equal(c.r, esperado[j], `${q.params.ops} fila ${i} col ${j}`); else assert.equal(esperado[j], undefined); });
    });
  }
  for (const q of [B.cuestion('ene26-c11'), ...variantes('ene26-c11')]) {
    const ops = q.params ? q.params.ops : [[1, 'lee', 0], [2, 'lee', 1], [1, 'escribe', 0, 1], [2, 'escribe', 1, 2]];
    const r = msi({ v0: 0, v1: 0 }, ops.map(([c, o, i, v]) => [c - 1, o === 'lee' ? 'lw' : 'sw', 'v' + i, v]));
    q.partes[0].tabla.filas.forEach((fi, i) => {
      const x = r[i], par = d => d ? `${d.v0}, ${d.v1}` : undefined, esperado = [par(x.c[0].d), x.c[0].e, par(x.c[1].d), x.c[1].e, par(x.mem), x.bus];
      fi.celdas.forEach((c, j) => { if (!c.neutra) assert.equal(c.r, esperado[j], `${JSON.stringify(ops)} fila ${i} col ${j}`); else assert.equal(esperado[j], undefined); });
    });
  }
});

test('tablas de directorio (original y variantes): coinciden con otro directorio', () => {
  for (const q of [B.cuestion('jun26-c12'), ...variantes('jun26-c12')]) {
    const ops = q.params ? q.params.ops : [[1, 'lw'], [3, 'lw'], [2, 'sw'], [4, 'lw']];
    let dir = 'U', lista = new Set(); const est = ['I', 'I', 'I', 'I'];
    ops.forEach(([p, op], i) => {
      const n = p - 1, envia = ['', '', '', ''], acc = [];
      if (op === 'lw' && est[n] === 'I') {
        envia[n] = 'Read miss';
        if (dir === 'E') { const d = [...lista][0]; acc.push('Fetch'); envia[d] = 'Write back'; est[d] = 'S'; }
        acc.push('Data value reply'); lista.add(n); dir = 'S'; est[n] = 'S';
      } else if (op === 'sw' && est[n] !== 'M') {
        assert.equal(est[n], 'I'); envia[n] = 'Write miss';
        if (dir === 'E') { const d = [...lista][0]; acc.push('Fetch/invalidate'); envia[d] = 'Write back'; est[d] = 'I'; }
        else if (dir === 'S') { acc.push('Invalidate'); lista.forEach(d => { est[d] = 'I'; }); }
        acc.push('Data value reply'); lista = new Set([n]); dir = 'E'; est[n] = 'M';
      }
      q.partes[0].tabla.filas[i].celdas.forEach((c, j) => { const k = j >> 1; if (j % 2 === 0) assert.equal(c.r, est[k]); else if (envia[k]) { assert.equal(c.r, envia[k]); assert.ok(!c.neutra); } else assert.ok(c.neutra); });
      const [a, b, c] = q.partes[1].tabla.filas[i].celdas;
      assert.equal(a.r, dir); assert.equal(b.r, [...lista].sort().map(x => 'P' + (x + 1)).join(', ')); assert.equal(c.r, acc.join(' y ') || 'ninguna', JSON.stringify(ops) + ' ' + i);
    });
  }
});

test('reloj: tiempo real, pausa y reloj del equipo atrasado', () => {
  const s = { inicio: 1000000, dur: 150, pausado: 0, pausaDesde: null, pausas: 0 };
  assert.equal(E.queda(s, 1000000), 150 * 60000);
  assert.equal(E.queda(s, 1000000 + 120 * 60000), 30 * 60000);
  assert.equal(E.queda(s, 1000000 + 999 * 60000), 0);
  const p = E.pausar(s, 1000000 + 60000);
  assert.equal(E.gastado(p, 1000000 + 9e6), 60000);
  const r = E.seguir(p, 1000000 + 600000);
  assert.equal(E.gastado(r, 1000000 + 660000), 120000);
  assert.equal(r.pausas, 1);
  // el equipo atrasa su reloj una hora: no se regala tiempo
  const q = E.atraso({ ...s, ult: 1000000 + 600000 }, 1000000 + 600000 - 3600000);
  assert.equal(E.gastado(q, 1000000 + 600000 - 3600000), 600000);
  const t = E.seguir(p, 1000000 + 60000 - 3600000);
  assert.equal(E.gastado(t, 1000000 + 60000 - 3600000), 60000);
  assert.equal(E.reloj(150 * 60000), '2:30:00');
  assert.equal(E.reloj(59001), '0:01:00');
});

/* ── lo que encontró la revisión independiente ── */
test('A3 y A4: la disponibilidad vale sin el signo % y las ventas admiten un 0,5 %', () => {
  const q = B.cuestion('ene25-p1');
  for (const d of ['0,99427', '99,427 %', '99,427', '99,43']) completo('ene25-p1', teclea(q, ['4166,67', d, '28635']));
  for (const v of ['28650', '28500', '28.500 € al año', '28770', '28650 euros anuales']) completo('ene25-p1', teclea(q, ['4166,67', '0,99427', v]));
  const [, disp, ventas] = q.partes[0].campos;
  for (const d of ['994,27', '9,9427', '0,9', '99,9', '0,0099427']) assert.equal(E.valor(disp, d), 'mal', d);
  // 28 800 es dividir MTTR entre MTTF: otro método, no un redondeo
  for (const v of ['28800', '28400', '2863', '286350']) assert.equal(E.valor(ventas, v), 'mal', v);
  for (const x of variantes('ene25-p1')) {
    const { fit, mttr, ventas: total } = x.params, c = x.partes[0].campos[2];
    assert.equal(c.tol, .005);
    assert.equal(E.valor(c, String(total * mttr / (1e9 / fit))), 'mal', `el método equivocado no puede colar: ${fit} ${mttr}`);
  }
});

test('A5: formas normales de escribir', () => {
  const vale = (c, xs) => { for (const t of xs) assert.ok(E.acierta(E.valor(c, t)), `debería valer «${t}» para ${c.r}`); };
  const no = (c, xs) => { for (const t of xs) assert.equal(E.valor(c, t), 'mal', `no debería valer «${t}» para ${c.r}`); };
  const ciclos = { r: 2501 };
  vale(ciclos, ['2501 ciclos de reloj', '2.501 ciclos', '2 501', '2501 ciclos en total', 't = 2501 ciclos', '25·100 + 1 = 2501', '≈ 2501', '2501.', 'son 2501 ciclos']);
  no(ciclos, ['2501 ms', '2501 €', '2501 o 1301', '2501 y 1301', '2501 cosas', '1301 = 2501 - 1200', '<2501', '2501 ciclos cada 2 iteraciones']);
  const euros = { r: 28635, u: '€', tol: .005 };
  vale(euros, ['28650 € al año', '28.650 €/año', '€28650', '28650 euros anuales', '28,65 mil euros', '0,02865 millones de €', 'unos 28650 €']);
  no(euros, ['28650 ms', '28650 millones', '28 mil', '28650 € o más']);
  const ms = { r: 0.4, u: 'ms' };
  vale(ms, ['0,4', '0,4 ms', '0,4ms', '400 µs', '400 us', '0,0004 s', '0.4 milisegundos']);
  no(ms, ['0,4 s', '0,4 µs', '400', '0,4 h', '0,4 ciclos o ms']);
  const horas = { r: 4166.67, u: 'horas', tol: .001 };
  vale(horas, ['4166,67', '4.166,67 h', '4166,67 horas', '173,61 días']);
  no(horas, ['4166,67 s', '4166,67 ms']);
  const dos = { r: 2 };
  vale(dos, ['2', 'dos', 'Dos', 'dos bloques', '2 contadores', 'S = 2', '2x', 'x2', '2 veces más rápido', '2 (dos)', '2,0']);
  no(dos, ['tres', 'dos o tres', '2 o 3', 'un par', 'doce', '2 (3)', '-2', '2 ms']);
  vale({ r: 26 }, ['veintiséis', 'veintiseis ciclos']);
  vale({ r: 0 }, ['ninguno', 'cero']);
  vale({ r: 3 / 32, tasa: true }, ['3/32 (0,09375)', '3/32 = 9,4 %', '9,4 por ciento', '1/8 = 3/32']);
  no({ r: 3 / 32, tasa: true }, ['3/32 (0,5)', 'tres', '3/32 = 1/8', '3/32 o 1/8']);
  // copias inválidas y memoria: «v0=1, v1=0»
  const par = { r: '1, 0', lista: 'par' };
  vale(par, ['1, 0', '(1, 0)', '{1,0}', '[1 0]', '1 y 0', 'v0=1, v1=0', 'v[0]=1, v[1]=0', 'v1=0; v0=1', 'v0 = 1 y v1 = 0', 'v = {1, 0}']);
  no(par, ['0, 1', 'v0=0, v1=1', 'v0=1', 'v0=1, v0=0', '1', '1, 0, 0', 'v0=1, v1=0 o 2']);
  vale({ r: 1 }, ['v[0]=1', 'v0 = 1', 'Z=1', 't1 = 1']);
  const nodos = { r: 'P2, P4', lista: 'conj' };
  vale(nodos, ['P2, P4', '{P4, P2}', 'p2 y p4', '2, 4', 'nodos 2 y 4', '[P2 P4]']);
  no(nodos, ['P2', 'P2, P4, P1', 'P2 o P4', 'P2, P4 no', 'P24']);
  for (const t of ['-', '--', '—', '––', '- -', '_', 'stall']) assert.equal(E.normaCelda(t), '-', t);
  for (const t of ['if', 'IF1', 'IF.']) assert.equal(E.normaCelda(t), 'IF', t);
});

test('B1: en una espera vale el guion o la etapa repetida, y solo la suya', () => {
  for (const q of [B.cuestion('ene26-c10'), B.cuestion('jun25-p3'), ...variantes('ene26-c10').slice(0, 15), ...variantes('jun25-p3').slice(0, 15)]) {
    const resp = E.solucion([q]);
    let esperas = 0;
    q.partes.forEach((p, n) => {
      assert.ok(q.enun.some(x => typeof x === 'string' && /etapa repetida/.test(x)));
      for (const [k, v] of Object.entries(p.crono.sol[0])) if (v === '-' && !p.crono.dadas.includes(+k.split(',')[0])) {
        const etapa = p.crono.esp[k]; assert.match(etapa, /^(IF|ID|EX|M)$/);
        resp[`${q.id}.${n}/${k}`] = etapa; esperas++;
      }
    });
    assert.ok(esperas > 0);
    cerca(E.cuestion(q, resp).puntos, q.puntos);
    // otra etapa en la espera no vale
    const p = q.partes[0].crono, k = Object.keys(p.esp)[0];
    assert.ok(E.cuestion(q, { ...resp, [`${q.id}.0/${k}`]: p.esp[k] === 'WB' ? 'IF' : 'WB' }).puntos < q.puntos);
  }
});

test('B2: se puntúa bien / max(solución, escritas), sin doble castigo, y rellenarlo todo da 0', () => {
  const q = B.cuestion('ene26-c10'), todo = E.solucion([q]), base = E.cuestion(q, todo).partes[0].crono.total;
  // una celda mal en su sitio solo pierde esa; una celda de más no anula una buena
  const unaMal = { ...todo, 'ene26-c10.0/1,2': 'EX' };
  cerca(E.cuestion(q, unaMal).partes[0].puntos, .5 * (base - 1) / base);
  const desplazada = { ...todo, 'ene26-c10.0/1,2': '', 'ene26-c10.0/1,19': 'IF' };
  cerca(E.cuestion(q, desplazada).partes[0].puntos, .5 * (base - 1) / base);
  for (const id of ['ene26-c10', 'jun25-p3']) for (const x of [B.cuestion(id), ...variantes(id).slice(0, 25)]) for (const e of ['IF', 'ID', 'EX', 'M', 'WB', '-']) {
    const r = {};
    x.partes.forEach((p, n) => p.crono.filas.forEach((_, f) => { for (let c = 1; c <= p.crono.n; c++) r[`${x.id}.${n}/${f},${c}`] = e; }));
    cerca(E.cuestion(x, r).puntos, 0);
  }
});

test('B3: «I» en todos los estados del directorio queda por debajo de 0,2 de 1', () => {
  for (const q of [B.cuestion('jun26-c12'), ...variantes('jun26-c12')]) {
    const r = {};
    q.partes[0].tabla.filas.forEach((f, i) => f.celdas.forEach((c, j) => { if (j % 2 === 0) r[`${q.id}.0.${i}_${j}`] = 'I'; }));
    const x = E.cuestion(q, r).partes[0].puntos;
    assert.ok(x < .2, `${x} ${JSON.stringify(q.params)}`);
  }
});

test('B5: la barrera final pesa poco: con solo quién ejecuta cada bloque, 0,4 de 0,5', () => {
  const q = B.cuestion('ene25-c4');
  cerca(E.cuestion(q, teclea(q, ['el hilo principal (0)', 'un hilo cualquiera, solo uno', 'hay, implícita', 'solo si se escribe barrier después'])).puntos, .4);
});

test('C1: en la mezcla no salen juntas dos cuestiones casi iguales', () => {
  const PARES = [['ene25-c2', 'jun26-c1'], ['ene26-c4', 'jun26-c2'], ['ene25-c6', 'ene26-c12'], ['ene25-c6', 'jun26-c13'], ['ene26-c12', 'jun26-c13'], ['jun25-p5', 'jun26-c13'], ['jun25-c5', 'jun26-c6'], ['ene26-c6', 'jun26-c7'], ['ene26-c1', 'jun26-c8'], ['ene26-c7', 'jun26-c4'], ['ene25-p3', 'ene26-c11'], ['ene26-c8', 'jun26-c9'], ['ene25-p2', 'jun26-c11'], ['ene26-c10', 'jun25-p3'], ['jun25-p4', 'ene26-c13']];
  for (const [a, b] of PARES) assert.ok(B.grupos(B.cuestion(a)).some(g => B.grupos(B.cuestion(b)).includes(g)), `${a} y ${b} sin grupo común`);
  const salen = new Set();
  for (let v = 1; v <= 3000; v++) {
    const ids = B.plan(v).plan.map(x => x.id);
    for (const [a, b] of PARES) assert.ok(!(ids.includes(a) && ids.includes(b)), `v${v}: ${a} y ${b}`);
    ids.forEach(i => salen.add(i));
  }
  assert.equal(salen.size, 48, 'los grupos no dejan fuera ninguna cuestión');
});

test('C2: en Junio 2026 · C11 con números nuevos la aceleración cambia', () => {
  const s = variantes('jun26-c11').map(q => valores(q)[3].toFixed(3));
  assert.ok(new Set(s).size >= 15, [...new Set(s)].join(' '));
  assert.ok(s.filter(x => x === '2.000').length < s.length / 10);
  for (const q of variantes('jun26-c11').slice(0, 10)) assert.match(q.enun.filter(x => typeof x === 'string').join(' '), q.params.ent ? /tras|Entre `addi`/ : /no hay que esperar/);
});

test('C3 y C4: C8 tiene muchas ternas, ninguna trivial, y «1 millón» va en singular', () => {
  const t = new Set();
  for (let s = 1; s <= 600; s++) { const v = valores(B.variante('ene26-c8', s * 31)); assert.ok(v[2] < 1); t.add(v.map(x => x.toFixed(4)).join()); }
  assert.ok(t.size >= 18, String(t.size));
  let uno = 0;
  for (const q of [...variantes('jun26-c4'), ...variantes('jun26-c4').slice(0, 1), B.qAhorro({ ic: 1e6 }), B.qAhorro({ ic: 2e6 })]) {
    const e = q.enun.join(' ');
    assert.ok(!/ejecuta 1 millones/.test(e), e);
    if (/ejecuta 1 millón de/.test(e)) uno++;
  }
  assert.ok(uno > 0);
});

test('D3 y D4: el apartado 3 del spinlock se explica y los huecos van en orden', () => {
  assert.match(B.cuestion('ene26-c12').sol().join(' '), /3\. Con todo en \*\*seq_cst\*\*/);
  for (const id of B.IDS) {
    const q = B.cuestion(id), letras = [];
    const llano2 = n => n.nodeType === 3 ? n.t : n.hijos.map(llano2).join('');
    for (const e of q.enun) if (typeof e === 'function') { const n = e(); if (n.tag === 'pre') letras.push(...[...llano2(n).matchAll(/\/\* ([A-E]) \*\//g)].map(x => x[1])); }
    if (letras.length) assert.deepEqual(letras, ['A', 'B', 'C', 'D', 'E'].slice(0, letras.length), id);
  }
});
