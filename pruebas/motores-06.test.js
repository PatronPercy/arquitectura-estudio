/* Pruebas de los motores de la web 06: cifras del material y comprobaciones con una segunda implementación.
   Ejecutar con: node --test pruebas/*.test.js                                                                */
const test = require('node:test'), A = require('node:assert/strict'), path = require('node:path');
const raiz = path.join(__dirname, '..'), web = raiz + '/temas/06-infraestructuras/';
require(raiz + '/comun/js/nucleo.js');
for (const f of ['raid', 'disco', 'bus', 'calculo', 'energia', 'casos']) require(`${web}motores/${f}.js`);
for (const f of ['preguntas', 'teoria', 'ejercicios']) require(`${web}${f}.js`);
const AE = globalThis.AE, m = AE.m, R = m.raid06, D = m.disco06, B = m.bus06, C = m.calculo06, E = m.energia06, K = m.casos06;

const azar = AE.azar(606), ent = (a, b) => a + Math.floor(azar() * (b - a + 1));
const casi = (a, b, t = 1e-9) => A.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const NIV = ['0', '1', '3', '4', '5', '6', '10', '01'];
function cfgAzar(k) {
  const L = R.NIVELES[k]; let n = ent(L.min, L.max); if (L.par && n % 2) n++;
  return { nivel: k, n, bloques: Array.from({ length: ent(1, 24) }, () => ent(0, 255)), mezcla: azar() < 0.5 };
}
const subconjuntos = n => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, d) => d).filter(d => m >> d & 1));

/* ── Segunda implementación: álgebra lineal en GF(2^8) ── */
const por = (a, b) => { let r = 0; while (b) { if (b & 1) r ^= a; a <<= 1; if (a & 256) a ^= 0x11D; b >>= 1; } return r; };
const inv = a => { for (let x = 1; x < 256; x++) if (por(a, x) === 1) return x; throw new Error('sin inverso'); };
const coef = (L, d, r) => { const c = L.mapa[d][r]; return Array.from({ length: L.porFila }, (_, i) => c.t === 'D' ? +(c.i === i) : c.t === 'P' ? 1 : (() => { let g = 1; for (let k = 0; k < i; k++) g = por(g, 2); return g; })()); };
function rango(filas) {
  const M = filas.map(f => f.slice()); let r = 0;
  for (let c = 0; c < (M[0] || []).length; c++) {
    const p = M.findIndex((f, i) => i >= r && f[c]); if (p < 0) continue;
    [M[r], M[p]] = [M[p], M[r]]; const iv = inv(M[r][c]); M[r] = M[r].map(x => por(x, iv));
    M.forEach((f, i) => { if (i !== r && f[c]) { const k = f[c]; M[i] = f.map((x, j) => x ^ por(k, M[r][j])); } });
    r++;
  }
  return r;
}
/* qué discos se pueden usar, escrito aparte */
const usables = (L, f) => Array.from({ length: L.n }, (_, d) => d).filter(d => !f.includes(d) && !(L.k === '01' && !L.mezcla && f.some(x => (x < L.n / 2) === (d < L.n / 2))));
const salvable = (L, f) => Array.from({ length: L.filas }, (_, r) => r).every(r => rango([...usables(L, f).map(d => coef(L, d, r)), Array(L.porFila).fill(0)]) === L.porFila);

test('GF(2^8): la multiplicación por tablas coincide con la de bits en los 65.536 casos', () => {
  for (let a = 0; a < 256; a++) for (let b = 0; b < 256; b++) { A.equal(R.por(a, b), por(a, b)); if (b) A.equal(R.entre(por(a, b), b), a); }
});

test('RAID: el reparto de las figuras de L6_2 · 21, 22, 25 y 27', () => {
  const ver = (nivel, n) => { const L = R.reparto({ nivel, n, bloques: [1, 2, 3, 4, 5, 6] }); return Array.from({ length: Math.min(3, L.filas) }, (_, r) => L.mapa.map((_, d) => R.nombreCelda(L, d, r)).join(' ')); };
  A.deepEqual(ver('0', 2), ['b0 b1', 'b2 b3', 'b4 b5']);
  A.deepEqual(ver('1', 2), ['b0 b0', 'b1 b1', 'b2 b2']);
  A.deepEqual(ver('4', 3), ['b0 b1 P1', 'b2 b3 P2', 'b4 b5 P3']);
  A.deepEqual(ver('5', 3), ['b0 b1 P1', 'b2 P2 b3', 'P3 b4 b5']);
});

test('RAID: las paridades son las de la segunda implementación, con 800 configuraciones', () => {
  for (let t = 0; t < 800; t++) {
    const cfg = cfgAzar(NIV[t % 8]), L = R.reparto(cfg), e = R.inicial(cfg, L);
    for (let r = 0; r < L.filas; r++) {
      const datos = Array.from({ length: L.porFila }, (_, i) => cfg.bloques[r * L.porFila + i] || 0);
      for (let d = 0; d < L.n; d++) A.equal(e[d][r], coef(L, d, r).reduce((s, c, i) => s ^ por(c, datos[i]), 0));
    }
  }
});

test('RAID: sobrevivir a un fallo equivale a que el sistema de ecuaciones tenga solución', () => {
  for (const k of NIV) for (let n = R.NIVELES[k].min; n <= R.NIVELES[k].max; n++) {
    if (R.NIVELES[k].par && n % 2) continue;
    for (const mezcla of [false, true]) {
      const L = R.reparto({ nivel: k, n, bloques: Array(n * 3).fill(0), mezcla });
      for (const f of subconjuntos(n)) A.equal(R.sobrevive(L, f), salvable(L, f), `${k} n=${n} mezcla=${mezcla} fallos=${f}`);
    }
  }
});

test('RAID: recuento de combinaciones y tolerancia', () => {
  const comb = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - i + 1) / i; return r; };
  for (const [nivel, n, tol, ok] of [['0', 4, 0, k => +!k], ['1', 3, 2, (k, n) => k < n ? comb(n, k) : 0], ['5', 6, 1, (k, n) => k <= 1 ? comb(n, k) : 0], ['6', 6, 2, (k, n) => k <= 2 ? comb(n, k) : 0],
    ['10', 8, 1, (k, n) => k <= n / 2 ? comb(n / 2, k) * 2 ** k : 0], ['01', 8, 1, (k, n) => !k ? 1 : k <= n / 2 ? 2 * comb(n / 2, k) : 0]]) {
    const L = R.reparto({ nivel, n, bloques: [1, 2, 3] });
    A.equal(R.tolerancia(L), tol, nivel);
    R.combinaciones(L).forEach(x => { A.equal(x.total, comb(n, x.k)); A.equal(x.ok, ok(x.k, n), `${nivel} k=${x.k}`); });
  }
  A.equal(R.capacidad(R.reparto({ nivel: '5', n: 5, bloques: [1] })).fraccion, 4 / 5);
  A.equal(R.capacidad(R.reparto({ nivel: '1', n: 2, bloques: [1] })).fraccion, 1 / 2);
});

test('RAID: con fallos tolerados, todo bloque se lee bien y solo de discos vivos (3000 configuraciones)', () => {
  let leidos = 0;
  for (let t = 0; t < 3000; t++) {
    const cfg = cfgAzar(NIV[t % 8]), L = R.reparto(cfg), todos = subconjuntos(L.n).filter(f => R.sobrevive(L, f)), f = todos[ent(0, todos.length - 1)];
    const e = R.romper(R.inicial(cfg, L), f), max = L.k === '3' ? L.filas : L.sitio.length, b = ent(0, max - 1), p = R.leerBloque(L, e, f, b);
    A.ok(p.ok);
    A.deepEqual(p.valores, L.k === '3' ? Array.from({ length: L.porFila }, (_, i) => cfg.bloques[b * L.porFila + i] || 0) : [cfg.bloques[b] || 0]);
    for (const q of p.pasos) if (q.tipo === 'leer') A.ok(usables(L, f).includes(q.d));
    leidos++;
  }
  A.equal(leidos, 3000);
});

test('RAID: escribir con discos rotos y reconstruir deja los discos como si nunca hubieran fallado', () => {
  for (let t = 0; t < 2000; t++) {
    const cfg = cfgAzar(NIV[t % 8]), L = R.reparto(cfg), todos = subconjuntos(L.n).filter(f => R.sobrevive(L, f)), f = todos[ent(0, todos.length - 1)];
    const datos = cfg.bloques.slice(); while (datos.length < L.filas * L.porFila) datos.push(0);
    let e = R.romper(R.inicial(cfg, L), f);
    for (let i = 0, n = ent(1, 6); i < n; i++) {
      const max = L.k === '3' ? L.filas : L.sitio.length, b = ent(0, max - 1), vals = Array.from({ length: L.k === '3' ? L.porFila : 1 }, () => ent(0, 255));
      const p = R.escribirBloque(L, e, f, b, vals); A.ok(p.ok, `${L.k} n=${L.n} fallos=${f}`);
      for (const q of p.pasos) if (q.tipo === 'leer' || q.tipo === 'escribir') A.ok(!f.includes(q.d), 'toca un disco roto');
      e = p.despues;
      if (L.k === '3') vals.forEach((v, j) => { datos[b * L.porFila + j] = v; }); else datos[b] = vals[0];
      A.deepEqual(R.leerBloque(L, e, f, b).valores, vals);
    }
    const rec = R.reconstruir(L, e, f); A.ok(rec.ok);
    A.deepEqual(rec.despues, R.inicial({ ...cfg, bloques: datos }, L), `${L.k} n=${L.n} mezcla=${L.mezcla} fallos=${f}`);
  }
});

test('RAID: coste de cada operación (L6_2 · 29)', () => {
  const op = (nivel, n, f, fn) => { const cfg = { nivel, n, bloques: Array.from({ length: 24 }, (_, i) => i * 7 % 256) }, L = R.reparto(cfg), p = fn(L, R.romper(R.inicial(cfg, L), f), f); return [p.R, p.W]; };
  const esc = b => (L, e, f) => R.escribirBloque(L, e, f, b, [99]), lee = b => (L, e, f) => R.leerBloque(L, e, f, b);
  A.deepEqual(op('5', 5, [], esc(0)), [2, 2]);
  A.deepEqual(op('4', 4, [], esc(0)), [2, 2]);
  A.deepEqual(op('6', 6, [], esc(0)), [3, 3]);
  A.deepEqual(op('10', 4, [], esc(0)), [0, 2]);
  A.deepEqual(op('0', 4, [], esc(0)), [0, 1]);
  A.deepEqual(op('5', 5, [0], esc(0)), [3, 1]);      /* el dato está en el disco roto */
  A.deepEqual(op('5', 5, [4], esc(0)), [0, 1]);      /* la paridad de la franja 1 está en el disco roto */
  A.deepEqual(op('5', 5, [1], esc(0)), [2, 2]);      /* roto otro disco: se usa la regla normal */
  A.deepEqual(op('5', 5, [0], lee(0)), [4, 0]);
  A.deepEqual(op('5', 5, [], lee(0)), [1, 0]);
});

test('RAID: fórmula PN = (BA ⊕ BN) ⊕ PA y datos perdidos', () => {
  const cfg = { nivel: '4', n: 4, bloques: [0xA7, 0x3C, 0x5F] }, L = R.reparto(cfg), e = R.inicial(cfg, L);
  A.equal(e[3][0], 0xA7 ^ 0x3C ^ 0x5F);
  A.equal(R.escribirBloque(L, e, [], 1, [0x0F]).despues[3][0], (0x3C ^ 0x0F) ^ e[3][0]);
  const p = R.leerBloque(L, R.romper(e, [0, 1]), [0, 1], 0); A.equal(p.ok, false);
  A.equal(R.reconstruir(L, R.romper(e, [0, 1]), [0, 1]).perdidos, 2);
});

test('RAID: tras una reconstrucción imposible, lo perdido se dice y no se escribe encima', () => {
  for (const nivel of NIV) {
    const cfg = { nivel, n: nivel === '1' ? 2 : 4, bloques: [1, 2, 3, 4, 5, 6] }, L = R.reparto(cfg), f = Array.from({ length: nivel === '6' ? 3 : nivel === '1' || nivel === '10' || nivel === '01' ? L.n : 2 }, (_, i) => i);
    const d = R.reconstruir(L, R.romper(R.inicial(cfg, L), f), f).despues;
    A.ok(R.perdidos(d, []) > 0, nivel); A.equal(R.escribirBloque(L, d, [], 0, Array(nivel === '3' ? 3 : 1).fill(9)).ok, false);
    const perdido = L.sitio.findIndex(s => s.every(c => d[c.d][c.r] == null));
    A.equal(R.leerBloque(L, d, [], nivel === '3' ? 0 : perdido).ok, false, nivel);
  }
});

test('RAID: entradas no válidas con mensaje', () => {
  const mal = (c, re) => A.throws(() => R.reparto(c), re);
  mal({ nivel: '5', n: 2, bloques: [1] }, /entre 3 y 8/); mal({ nivel: '10', n: 5, bloques: [1] }, /par/); mal({ nivel: '0', n: 4, bloques: [] }, /al menos un bloque/); mal({ nivel: '0', n: 4, bloques: [300] }, /0 a 255/);
  A.throws(() => R.leeValores('12 x'), /no es un byte/); A.deepEqual(R.leeValores('5, 0x0F 0b11'), [5, 15, 3]);
});

test('Disco: tiempo de acceso de L6_2 · 11', () => {
  const a = D.acceso({ rpm: 7200, spt: 500, tb: 0.01, n: 300, sectores: 1 });
  casi(a.busqueda, 3); casi(a.latencia, 60000 / 7200 / 2); casi(a.transferencia, 60000 / 7200 / 500); casi(a.total, 3 + 4.1666666667 + 0.0166666667, 1e-8);
});

test('Disco: coincide con una simulación sector a sector', () => {
  for (let t = 0; t < 500; t++) {
    const v = { rpm: ent(1000, 20000), spt: ent(10, 2000), tb: ent(0, 100) / 1000, n: ent(0, 2000), sectores: ent(1, 6000) };
    let ms = v.n * v.tb + 30000 / v.rpm;
    for (let s = 0; s < v.sectores; s++) { if (s && s % v.spt === 0) ms += v.tb; ms += 60000 / v.rpm / v.spt; }
    casi(D.acceso(v).total, ms, 1e-7);
  }
  A.throws(() => D.acceso({ rpm: 0, spt: 1, tb: 0, n: 0 }), /mayor que 0/);
});

test('Disco: secuencial y aleatorio, y la tabla de SSD (L6_2 · 17)', () => {
  const c = D.compara({ rpm: 10000, spt: 3000, tb: 0.004, n: 1000, sector: 512, bytes: 2048 * 512, nMedio: 1000 });
  casi(c.secuencial, 4 + 3 + 2048 * 0.002); casi(c.aleatorio, 2048 * (4 + 3 + 0.002));
  casi(D.porTabla(D.TABLA[0], 1e9).secuencial, 1000 / 150); casi(D.porTabla(D.TABLA[2], 1e9).secuencial, 1 / 7); casi(D.porTabla(D.TABLA[1], 100000 * 4096).aleatorio, 100000 / 95000);
});

test('Bus: triestado con todos los casos de tres dispositivos y cuatro líneas', () => {
  for (let t = 0; t < 2000; t++) {
    const v = [0, 1, 2].map(() => ent(0, 15).toString(2).padStart(4, '0')), a = [0, 1, 2].map(() => azar() < 0.4), q = B.triestado(v, a), on = v.filter((_, i) => a[i]);
    A.equal(q.estado, on.length === 0 ? 'libre' : on.length === 1 ? 'ok' : 'conflicto');
    q.lineas.forEach((x, j) => A.equal(x, !on.length ? 'Z' : on.every(s => s[j] === on[0][j]) ? on[0][j] : 'X'));
  }
});

test('Bus: un solo dueño por ciclo y todos acaban (500 repartos)', () => {
  for (let t = 0; t < 500; t++) for (const pol of ['fija', 'turno']) {
    const q = [ent(0, 8), ent(0, 8), ent(0, 8)], r = B.arbitraje(q, pol);
    A.equal(r.ciclos.length, q.reduce((s, x) => s + x, 0));
    q.forEach((x, i) => A.equal(r.ciclos.filter(c => c.gana === i).length, x));
    if (pol === 'fija') A.deepEqual(r.ciclos.map(c => c.gana), q.flatMap((x, i) => Array(x).fill(i)));
    else r.ciclos.forEach((c, k) => { if (k && c.piden.length > 1) A.notEqual(c.gana, r.ciclos[k - 1].gana); });
  }
});

test('Bus: envío, recepción y ancho de banda (L6_2 · 5 y 6)', () => {
  const nombres = o => B.transaccion(o).map(p => p.t);
  A.deepEqual(nombres({ tipo: 'envio', ack: false }), ['Bus libre', 'Obtener el bus', 'Transferir los datos', 'Liberar el bus']);
  const r = B.transaccion({ tipo: 'recepcion', ack: true, espera: 2, dato: 'd', dir: 'x' });
  A.deepEqual(r.map(p => p.t), ['Bus libre', 'Obtener el bus', 'Enviar la dirección', 'Esperar 1 de 2', 'Esperar 2 de 2', 'B envía los datos', 'Asentimiento (ACK)', 'Liberar el bus']);
  r.forEach(p => A.equal(new Set([p.direcciones, p.datos].filter(Boolean).map(x => x.de)).size <= 1, true));
  casi(B.paralelo({ bits: 32, mhz: 100 }), 400); casi(B.serie({ gbps: 5, util: 80 }), 500); casi(B.tiempo(64e6, 400), 160);
  A.throws(() => B.serie({ gbps: 5, util: 120 }), /100/);
});

test('SIMD y MIMD: mismo resultado y número de ciclos, 2000 casos', () => {
  for (let t = 0; t < 2000; t++) {
    const N = ent(1, 64), a = Array.from({ length: N }, () => ent(-9, 9)), b = Array.from({ length: N }, () => ent(-9, 9)), ancho = [1, 2, 4, 8, 16][ent(0, 4)], nucleos = ent(1, 8), op = t % 2 ? 'suma' : 'producto';
    const q = C.vectores({ a, b, op, ancho, nucleos });
    A.deepEqual(q.c, a.map((x, i) => op === 'suma' ? x + b[i] : x * b[i]));
    A.equal(q.total, Math.ceil(Math.ceil(N / nucleos) / ancho));
    A.deepEqual(q.ciclos.flat().flatMap(x => x.indices).sort((x, y) => x - y), a.map((_, i) => i));
  }
  A.equal(C.carriles(256, 8), 32); A.equal(C.carriles(128, 32), 4);
});

test('Array sistólico: producto correcto y ciclos I + J + K − 2, 2000 matrices', () => {
  for (let t = 0; t < 2000; t++) {
    const I = ent(1, 4), J = ent(1, 4), K2 = ent(1, 4), M = (f, c) => Array.from({ length: f }, () => Array.from({ length: c }, () => ent(-9, 9))), a = M(I, K2), b = M(K2, J), q = C.sistolico(a, b);
    A.deepEqual(q.C, a.map(f => b[0].map((_, j) => f.reduce((s, x, k) => s + x * b[k][j], 0))));
    A.equal(q.total, I + J + K2 - 2);
    A.equal(q.activas.reduce((s, x) => s + x, 0), I * J * K2);
    /* cada celda (i, j) trabaja justo del ciclo i+j+1 al i+j+K, con el mismo índice en a y en b */
    q.ciclos.forEach((c, n) => c.forEach((f, i) => f.forEach((p, j) => { A.equal(p.activa, n >= i + j && n < i + j + K2); if (p.activa) A.equal(p.a.k, p.b.k); })));
  }
  A.throws(() => C.sistolico([[1, 2]], [[1, 2]]), /No se pueden multiplicar/);
  A.deepEqual(C.leeMatriz('1 2; 3 4'), [[1, 2], [3, 4]]);
});

test('Energía: unidades coherentes', () => {
  const x = E.estima({ ops: 3.6e19, tw: 3, w: 1000, precio: 0.2 });
  casi(x.julios, 1.2e7); casi(x.kwh, 10 / 3); casi(x.segundos, 12000); casi(x.coste, 2 / 3); casi(x.tops * 1e12 * x.segundos, 3.6e19);
  A.deepEqual(E.MODELOS.map(q => q[3]), [360, 1000, 350, 10, 2.5, 2.5, 215, 150]);
});

test('Energía: intervalos de L6_1 · 55 y 56; los tiempos de GPU y TPU se cruzan y la energía no', () => {
  const g = E.intervalo({ ops: 3.6e19, tw: E.TOPSW.GPU, w: 1000 }), t = E.intervalo({ ops: 3.6e19, tw: E.TOPSW['TPU / NPU'], w: 350 });
  A.deepEqual(g.tops, [2000, 5000]); A.deepEqual(t.tops, [3500, 7000]);
  A.ok(t.segundos[1] > g.segundos[0] && g.segundos[1] > t.segundos[0], 'los tiempos se cruzan');
  A.ok(t.julios[1] < g.julios[0], 'la TPU gasta menos con cualquier valor');
  /* comprobado eligiendo valores al azar dentro de los intervalos */
  let antesGPU = 0, antesTPU = 0;
  for (let i = 0; i < 2000; i++) {
    const a = E.estima({ ops: 3.6e19, tw: 2 + 3 * azar(), w: 1000 }), b = E.estima({ ops: 3.6e19, tw: 10 + 10 * azar(), w: 350 });
    A.ok(b.julios < a.julios); A.ok(a.julios >= g.julios[0] && a.julios <= g.julios[1]); a.segundos < b.segundos ? antesGPU++ : antesTPU++;
  }
  A.ok(antesGPU > 0 && antesTPU > 0);
  A.deepEqual(E.ganan([[5, 6], [1, 2], [1, 2]]), [1, 2]); A.deepEqual(E.ganan([[1, 3], [2, 4]]), []); A.deepEqual(E.ganan([[1, 3], [1, 2]]), []);
  A.throws(() => E.intervalo({ ops: 1, tw: [5, 2], w: 1 }), /mínimo/);
});

test('Disco: lo que no cabe en el disco da un mensaje', () => {
  const d = { pistas: 1000, spt: 500 };
  D.cabe({ ...d, desde: 999, sectores: 500, busqueda: 999 }); D.cabe({ ...d, desde: 0, sectores: 500000 });
  A.throws(() => D.cabe({ ...d, desde: 999, sectores: 501 }), /La lectura no cabe/);
  A.throws(() => D.cabe({ ...d, desde: 0, sectores: 500001 }), /La lectura no cabe/);
  A.throws(() => D.cabe({ ...d, desde: 1000, sectores: 1 }), /van de 0 a/);
  A.throws(() => D.cabe({ ...d, desde: 0, sectores: 1, busqueda: 1000 }), /La búsqueda no cabe/);
});

test('Matrices: formato explícito', () => {
  A.deepEqual(C.leeMatriz('1.5 -2\n3 4'), [[1.5, -2], [3, 4]]);
  for (const mal of ['1,5 2', '1, 2', '1 a', '1e3 2']) A.throws(() => C.leeMatriz(mal), /separados por espacios, con punto para los decimales/, mal);
});

test('Casos: cada uno tiene respuesta y explicación para cualquier opción', () => {
  A.ok(K.CASOS.length >= 8);
  for (const c of K.CASOS) {
    A.equal(c.req.length, 4); A.ok(c.bien.every(b => K.OPCIONES[b])); A.ok(Object.keys(c.no).every(k => K.OPCIONES[k] && !c.bien.includes(k)));
    for (const k in K.OPCIONES) { const q = K.corrige(c, k); A.equal(q.bien, c.bien.includes(k)); A.ok(q.texto.length > 20); }
  }
});

test('Contenido: fuentes, huecos, 15 preguntas y ejercicios', () => {
  const frases = AE.teoria06.flatMap(u => u.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])]));
  for (const f of frases) A.match(f[1], /^(L6_[123]|Junio 2025) · (C?\d+)/, f[0]);
  A.equal(AE.teoria06.length, 9);
  const huecos = frases.flatMap(f => [...f[0].matchAll(/\[\[(.+?)\]\]/g)].map(x => x[1]));
  A.ok(huecos.length >= 140 && huecos.length <= 160, `${huecos.length} huecos`);
  for (const h of huecos) for (const v of h.split('|')) A.ok(AE.norma(v), `variante que se queda vacía en ${h}`);
  A.ok(!huecos.some(h => /botella|errata/.test(h)));
  A.ok(AE.teoria06[0].bloques[0].f.every(f => f[1] === 'Junio 2025 · C6'), 'lo que cae en examen va primero');
  A.equal(AE.preguntas06.length, 15);
  for (const q of AE.preguntas06) { A.equal(new Set(q.o).size, q.o.length); A.ok(q.o[q.c] && q.e && /L6_/.test(q.f)); }
  const ej = AE.ejercicios06(), R_ = Object.fromEntries(ej.map(e => [e.id, e.campos.map(c => Array.isArray(c.r) ? c.r[0] : c.r)]));
  A.ok(ej.length >= 14 && ej.length <= 18); A.equal(new Set(ej.map(e => e.id)).size, ej.length);
  for (const e of ej) { A.ok(e.enun.length && e.sol.length && e.campos.length, e.id); A.match(e.fte, /^(Propio, según L6_|Junio 2025 · C6)/); }
  /* Junio 2025 · C6: las tres razones oficiales que se preguntan son las válidas */
  A.deepEqual(R_.jun25c6, ['si', 'no', 'si', 'no', 'si', 'no']);
  /* resultados recalculados a mano */
  A.deepEqual(R_.acceso, [3, 4.1667, 0.01667, 7.1833]); A.deepEqual(R_.secale, [11.096, 14340.1, 1292]); A.deepEqual(R_.rpm, [10000, 6, 85.33]);
  A.deepEqual(R_.ssd, [6.667, 0.1429, 500, 1.053]); A.deepEqual(R_.capacidad, [24, 20, 16, 12]);
  A.deepEqual(R_.paridad, ['1100 0100', '0011 0011', '1111 0111']); A.deepEqual(R_.recupera, ['0010 1101', 3, 'no']);
  A.deepEqual(R_.escrituras, [2, 2, 3, 1, 0, 1]); A.deepEqual(R_.combos, [0, 15, 12, 6]); A.deepEqual(R_.donde, [4, 1, 3]);
  A.deepEqual(R_.bus, [400, 500, 160, 128, '1']); A.deepEqual(R_.gpu, [128, 4, 32, 8]); A.deepEqual(R_.simd, [8, 8, 32, 2, 64]);
  A.deepEqual(R_.sistolico, [27, 7, 18, 6]); A.deepEqual(R_.energia, [3.3333, 0.6667, 12000, 6857.1, 0.5333]); A.deepEqual(R_.infra.slice(0, 2), [45696, 1096704]);
});
