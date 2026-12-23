/* Pruebas de los motores del tema 04: resultados oficiales, una caché de referencia escrita de otra manera
   y propiedades que cualquier caché tiene que cumplir. Ejecutar con: node --test pruebas/*.test.js        */
const test = require('node:test'), A = require('node:assert/strict'), path = require('node:path');
const raiz = path.join(__dirname, '..');
require(raiz + '/comun/js/nucleo.js');
for (const f of ['cache', 'bucles', 'casos', 'rendimiento', 'bufer', 'compilador']) require(`${raiz}/temas/04-cache/motores/${f}.js`);
const AE = globalThis.AE, m = AE.m;
const cerca = (a, b, t = 1e-9) => A.ok(Math.abs(a - b) <= t, `${a} ≠ ${b}`);
const tasas = id => { const r = m.caso(id); return [m.fraccion(r.total.f1, r.total.acc), m.fraccion(r.total.f2, r.total.acc2), m.fraccion(r.total.f2, r.total.acc)]; };

/* ── Resultados oficiales ── */
test('E4_1: 0x3A7C en las tres organizaciones', () => {
  const p = v => m.partir(0x3A7C, m.geometria({ tam: 1024, linea: 16, vias: v }), 16);
  A.equal(p(1).bin.todo, '0011101001111100'); A.equal(p(1).bloque, 0x3A7); A.equal(p(1).desp, 12);
  A.deepEqual([p(1).indice, p(1).etiqueta, p(1).bin.e, p(1).bin.i], [39, 14, '001110', '100111']);
  A.deepEqual([p(4).indice, p(4).etiqueta, p(4).bt], [7, 58, 8]);
  A.deepEqual([p('total').etiqueta, p('total').bt, p('total').indice], [935, 12, 0]);
});
test('E4_2 ej. 1: aceleración 1,32', () => { const r = m.cpiMemoria({ cpi: 1.5, cargas: .3, mL: .04, penL: 40 }); cerca(r.det, .48); cerca(r.total, 1.98); cerca(r.S, 1.32); });
test('E4_2 ej. 2: 89,36 · 3,36 · 3,36 · 3,36', () => {
  const o = { t1: 1.5, h1: .85, t2: 6, h2: .92, mem: 80, tBuf: 1.5 }, e = (politica, bufer) => m.escritura({ ...o, politica, bufer }).total;
  cerca(e('wt', false), 89.36); cerca(e('wb', false), 3.36); cerca(e('wt', true), 3.36); cerca(e('wb', true), 3.36);
  cerca(m.tma([{ t: 1.5, m: .15 }, { t: 6, m: .08 }], 80).total, 3.36); cerca(m.tma([{ t: 1.5, m: .15 }, { t: 6, m: .08 }], 0).total, 2.4); cerca(1 - .15 * .08, .988);
});
test('Enero 2026 C8 y E4_4 ej. 1: 1/4, 1/2 y 1/8', () => { A.deepEqual(tasas('ene8'), ['1/4', '1/2', '1/8']); A.equal(m.caso('ene8').bucles[0].f1, 1024); });
test('Enero 2026 C9 (SoA) y bucles fusionados: 1/8, 1 y 1/8', () => { A.deepEqual(tasas('ene9'), ['1/8', '1', '1/8']); A.deepEqual(tasas('fundido'), ['1/8', '1', '1/8']); });
test('Junio 2026 C9: L1 3/32 como la oficial; L2 = 1 y global 3/32, no 1/4 y 3/128', () => {
  A.deepEqual(tasas('jun9'), ['3/32', '1', '3/32']);
  const r = m.caso('jun9'); A.equal(r.total.acc2, 384); A.equal(r.total.f2, 384); A.equal(r.total.wb1, 0);
});
test('Junio 2026 C10: fusionar no cambia nada con 8 vías y sí con L1 directa', () => {
  A.equal(tasas('jun10')[0], '3/32');
  const d = { L1: { tam: 32768, vias: 1, linea: 64 } }; A.equal(m.caso('jun9', d).m1, 25 / 32); A.equal(m.caso('jun10', d).m1, 3 / 32);
});
test('Junio 2026 C8 y Enero 2026 C1: bits y vías', () => {
  const b = (tam, vias, bits) => { const g = m.geometria({ tam, linea: 64, vias }); return [g.bi, m.partir(0, g, bits).bt]; };
  A.deepEqual(b(32768, 8, 40), [6, 28]); A.deepEqual(b(1048576, 16, 40), [10, 24]);
  A.equal(2752512 / 56 / 64 / 64, 12); A.deepEqual(b(73400320 / 56, 20, 46), [10, 30]); A.equal(m.geometria({ tam: 49152, linea: 64, vias: 12 }).conj, 64);
});
test('Junio 2025 P2: con los tres canales las líneas no cambian; con uno solo, a un tercio', () => {
  A.deepEqual(['imAoS', 'imSoA', 'cianAoS', 'cianSoA'].map(id => m.caso(id).total.f1), [384, 384, 384, 128]);
});
test('E4_3 ej. 1 y 2 con un millón de elementos', () => {
  A.deepEqual(tasas('e431'), ['5/56', '1', '5/56']); A.deepEqual(tasas('e432'), ['13/28', '5/26', '5/56']);
  A.equal(m.caso('e431').bucles[0].f1, 3 * 2 ** 17); A.equal(m.caso('e432').bucles[0].f1, 3 * 2 ** 20);
});
test('E4_3: con 2^17 elementos cada cuenta por bucle es 1/8 de la de 2^20 (es lo que enseñan los ejercicios)', () => {
  for (const id of ['e431', 'e432']) {
    const a = m.caso(id), b = m.caso(id, { N: 1 << 17 });
    a.bucles.forEach((x, i) => { for (const k of ['acc', 'f1', 'acc2', 'f2']) A.equal(x[k], 8 * b.bucles[i][k], `${id} bucle ${i + 1} ${k}`); });
  }
});
test('E4_3: con 2 vías, otro orden de lectura o leer s dos veces cambia las tasas; con 4 vías el orden no importa', () => {
  const t = (id, bucles) => { const r = m.caso(id, { N: 1 << 17, bucles }); return [m.fraccion(r.total.f1, r.total.acc), m.fraccion(r.total.f2, r.total.acc2), m.fraccion(r.total.f2, r.total.acc)]; };
  const otro = 'R r, R p, R q, W r\nR r, R s, W s', doble = 'R p, R q, R r, W r\nR r, R s, R s, W s';
  A.deepEqual(t('e432', otro), ['27/56', '5/27', '5/56']); A.deepEqual(t('e432', doble), ['13/32', '5/26', '5/64']);
  A.equal(t('e431', otro)[0], '5/56'); A.equal(t('e431', doble)[0], '5/64');
});
test('write-through escribe abajo el doble (32 B frente a 16) y mueve 80 B frente a 64', () => {
  const sec = m.leeAccesos('W 0x00, W 0x04, W 0x08, W 0x0C, W 0x00, W 0x04, W 0x08, W 0x0C, R 0x20, R 0x00');
  const t = wb => { const r = m.traza(sec, { tam: 32, linea: 16, vias: 1, wb }, { bits: 16 }).tot; return [r.leidos, r.escritos, r.leidos + r.escritos]; };
  A.deepEqual(t(true), [48, 16, 64]); A.deepEqual(t(false), [48, 32, 80]);
});
test('sin traer la línea al escribir, el mismo bloque da tres fallos obligatorios hasta que se lee', () => {
  const r = m.traza(m.leeAccesos('W 0x00, W 0x04, R 0x00, W 0x08'), { tam: 256, linea: 16, vias: 1, wb: false, asigna: false }, { bits: 16 });
  A.deepEqual(r.pasos.map(p => p.clase), ['obligatorio', 'obligatorio', 'obligatorio', null]);
});
test('Junio 2026 C9, lectura alternativa: si v bajara a L2, acertaría las 128 veces y L2 sería 3/4, no 1/4', () => {
  const k = m.BUCLES.jun9, L1 = new m.Cache(k.L1), L2 = new m.Cache(k.L2), v = [];
  for (let i = 0; i < k.N; i++) for (const [j, base] of [0x1000000, 0x2000000, 0x3000000, 0x1000000].entries()) { const dir = base + i * 8; if (!L1.acceso(dir, j === 3)) L2.acceso(dir, false); }
  A.equal(L1.sucias(), 128);
  for (let p = 0; p < L1.bl.length; p++) if (L1.sucia[p]) v.push(L2.buscar(L1.bl[p]) >= 0);
  A.equal(v.filter(Boolean).length, 128); A.equal(384 / (384 + v.length), 3 / 4);
});
test('E4_3 ej. 3: más vías, líneas más largas y más capacidad', () => {
  const t = (L1, linea = 64) => { const r = m.caso('e432', { N: 1 << 17, L1, L2: { tam: 262144, vias: 4, linea } }); return m.fraccion(r.total.f1, r.total.acc); };
  A.equal(t({ tam: 32768, vias: 3 * 0 + 4, linea: 64 }), '5/56'); A.equal(t({ tam: 32768, vias: 4, linea: 128 }, 128), '5/112'); A.equal(t({ tam: 65536, vias: 2, linea: 64 }), '13/28');
});

/* ── Caché de referencia: listas por conjunto, escrita sin mirar la otra ── */
function referencia({ tam, linea, vias, reemplazo = 'lru', semilla = 1, wb = true, asigna = true }) {
  const v = vias === 'total' ? tam / linea : vias, nc = tam / linea / v, azar = AE.azar(semilla);
  const conj = Array.from({ length: nc }, () => ({ hueco: Array(v).fill(null), orden: [] }));
  return (dir, w) => {
    const bloque = (dir - dir % linea) / linea, c = conj[bloque % nc], i = c.hueco.findIndex(x => x && x.b === bloque), r = { acierto: i >= 0, victima: null, lee: 0, baja: 0, linea: 0 };
    if (i >= 0) {
      if (reemplazo === 'lru') { c.orden.splice(c.orden.indexOf(i), 1); c.orden.push(i); }
      if (w) wb ? c.hueco[i].s = true : r.baja = 1;
      return r;
    }
    if (w && !asigna) { r.baja = 1; return r; }
    let j = c.hueco.indexOf(null);
    if (j < 0) {
      j = reemplazo === 'azar' ? Math.floor(azar() * v) : c.orden[0];
      r.victima = c.hueco[j].b; if (c.hueco[j].s) r.linea = 1;
      c.orden.splice(c.orden.indexOf(j), 1);
    }
    c.hueco[j] = { b: bloque, s: w && wb }; c.orden.push(j); r.lee = 1; if (w && !wb) r.baja = 1;
    return r;
  };
}
const elige = (r, a) => a[Math.floor(r() * a.length)];
function caso(r) {
  const linea = elige(r, [4, 16, 64]), vias = elige(r, [1, 2, 4, 'total']), v = vias === 'total' ? elige(r, [1, 3, 5, 8, 40]) : vias, nc = vias === 'total' ? 1 : elige(r, [1, 2, 8]);
  const cfg = { tam: linea * v * nc, linea, vias: vias === 'total' ? 'total' : v, reemplazo: elige(r, ['lru', 'fifo', 'azar']), semilla: Math.floor(r() * 1000), wb: r() < .5, asigna: r() < .5 };
  const alcance = cfg.tam * elige(r, [1, 2, 4]);
  const accesos = Array.from({ length: 1 + Math.floor(r() * 120) }, () => ({ w: r() < .4, dir: Math.floor(r() * alcance) }));
  return { cfg, accesos };
}
test('la caché coincide con la de referencia en 4000 secuencias al azar', () => {
  const r = AE.azar(2026);
  for (let n = 0; n < 4000; n++) {
    const { cfg, accesos } = caso(r), c = new m.Cache(cfg), ref = referencia(cfg);
    for (const [i, a] of accesos.entries()) {
      const h = c.acceso(a.dir, a.w), e = ref(a.dir, a.w);
      const veo = [h, c.victima < 0 ? null : c.victima, c.relleno ? 1 : 0, c.alNivelInferior ? 1 : 0, c.victimaSucia ? 1 : 0];
      A.deepEqual(veo, [e.acierto, e.victima, e.lee, e.baja, e.linea], `caso ${n}, acceso ${i}: ${JSON.stringify(cfg)}`);
    }
  }
});
test('la traza cuenta igual que la referencia y clasifica todos los fallos', () => {
  const r = AE.azar(7);
  for (let n = 0; n < 1000; n++) {
    const { cfg, accesos } = caso(r), t = m.traza(accesos, cfg, { bits: 32, palabra: 4 }), ref = referencia(cfg);
    const e = accesos.map(a => ref(a.dir, a.w));
    A.equal(t.tot.fallos, e.filter(x => !x.acierto).length);
    A.equal(t.tot.leidos, cfg.linea * e.filter(x => x.lee).length);
    A.equal(t.tot.escritos, cfg.linea * e.filter(x => x.linea).length + 4 * e.filter(x => x.baja).length);
    A.equal(t.tot.obligatorios + t.tot.capacidad + t.tot.conflicto, t.tot.fallos);
    if (cfg.asigna) A.equal(t.tot.obligatorios, new Set(accesos.map(a => Math.floor(a.dir / cfg.linea))).size);
    if (t.geo.conj === 1) A.equal(t.tot.conflicto, 0);
  }
});
test('LRU: una totalmente asociativa no falla más al crecer, ni un conjunto al ganar vías', () => {
  const r = AE.azar(99), fallos = (accesos, cfg) => m.traza(accesos, cfg).tot.fallos;
  for (let n = 0; n < 300; n++) {
    const accesos = Array.from({ length: 150 }, () => ({ w: false, dir: Math.floor(r() * 1024) }));
    let antes = Infinity;
    for (const lineas of [1, 2, 3, 4, 8, 16, 32, 64]) { const f = fallos(accesos, { tam: lineas * 16, linea: 16, vias: 'total' }); A.ok(f <= antes); antes = f; }
    antes = Infinity;
    for (const v of [1, 2, 4, 8]) { const f = fallos(accesos, { tam: 4 * v * 16, linea: 16, vias: v }); A.ok(f <= antes); antes = f; }
  }
});
test('dos niveles: coincide con dos cachés de referencia encadenadas', () => {
  const r = AE.azar(5);
  for (let n = 0; n < 1000; n++) {
    const N = 1 + Math.floor(r() * 300), na = 1 + Math.floor(r() * 4), pasos = Array.from({ length: na }, () => elige(r, [1, 4, 8, 24, 32]));
    const arrays = pasos.map((p, i) => `x${i} ${p}`).join('\n');
    const bucles = Array.from({ length: 1 + Math.floor(r() * 3) }, () => Array.from({ length: 1 + Math.floor(r() * 4) }, () => ({ a: Math.floor(r() * na), w: r() < .4 })));
    const L1 = { tam: elige(r, [256, 512, 1024]), linea: 32, vias: elige(r, [1, 2, 4]) }, L2 = { tam: elige(r, [2048, 4096]), linea: elige(r, [32, 64]), vias: elige(r, [1, 2, 8]) };
    const res = m.recorre(m.patron(arrays, bucles.map(b => b.map(x => `${x.w ? 'W' : 'R'} x${x.a}`).join(', ')).join('\n')), { N, base: 4096, L1, L2 });
    const c1 = referencia(L1), c2 = referencia(L2), bases = []; let cur = 4096; for (const p of pasos) { bases.push(cur); cur += p * N; }
    let acc = 0, f1 = 0, f2 = 0, wb1 = 0;
    for (const b of bucles) for (let i = 0; i < N; i++) for (const x of b) {
      const dir = bases[x.a] + i * pasos[x.a], e = c1(dir, x.w); acc++;
      if (!e.acierto) { f1++; if (!c2(dir, false).acierto) f2++; }
      if (e.linea) wb1++;
    }
    A.deepEqual([res.total.acc, res.total.f1, res.total.acc2, res.total.f2, res.total.wb1], [acc, f1, f1, f2, wb1], `caso ${n}`);
    A.equal(res.arrays.reduce((s, a) => s + a.f1, 0), f1);
  }
});

/* ── Búfer, esperas y compilador ── */
test('L4_3 · 14: cuatro escrituras, cuatro entradas o una', () => {
  const ops = [100, 108, 116, 124].map(dir => ({ w: true, dir }));
  const sin = m.bufer(ops, { mezcla: false }), con = m.bufer(ops, { mezcla: true });
  A.deepEqual([sin.maximo, sin.transacciones, con.maximo, con.transacciones], [4, 4, 1, 1]);
  A.deepEqual(con.pasos[3].cola[0].validas, [true, true, true, true]);
  // con una línea empezando en 100, como en la figura: cada dirección cae en su palabra
  const fig = m.bufer(ops, { origen: 100 }).pasos[3].cola[0];
  A.deepEqual([fig.base, fig.dirs], [100, [100, 108, 116, 124]]);
  A.deepEqual(m.bufer(ops, { origen: 100, mezcla: false }).pasos[3].cola.map(e => e.base), [100, 108, 116, 124]);
});
test('búfer lleno para la CPU; las lecturas miran las escrituras pendientes', () => {
  const r = m.bufer([0, 64, 128].map(dir => ({ w: true, dir })), { entradas: 2, vaciado: 10 });
  // entradas abiertas en los ciclos 1 y 2; la primera sale en el 11, así que la tercera (ciclo 3) espera 8
  A.equal(r.paradas, 8); A.equal(r.pasos[2].ciclo, 11); A.equal(r.transacciones, 3); A.equal(r.ciclos, 31);
  const l = m.bufer([{ w: true, dir: 200 }, { w: false, dir: 200 }, { w: false, dir: 208 }], {});
  A.deepEqual(l.pasos.map(p => p.accion), ['nueva', 'reenvia', 'lee']);
});
test('palabra crítica, reinicio temprano y caché no bloqueante', () => {
  const r = m.llegada({ palabras: 4, latencia: 10, porPalabra: 2, pedida: 3 });
  A.deepEqual([r.completo, r.temprano, r.critica], [18, 16, 12]); A.deepEqual(r.ordenCritica, [3, 1, 2, 4]);
  const t = (s, p) => m.noBloqueante([...s].map(x => x === 'A'), { penalizacion: 8, pendientes: p }).total;
  A.deepEqual([t('FAA', 0), t('FAA', 1)], [11, 9]); A.deepEqual([t('FFA', 0), t('FFA', 1), t('FFA', 2)], [19, 18, 10]);
});
test('optimizaciones: cifras de los casos del simulador', () => {
  const f = (id, p, tam, vias) => { const r = m.optimiza(id, p, { tam, linea: 64, vias }); return [r.antes.fallos, r.antes.acc, r.despues.fallos, r.despues.acc]; };
  A.deepEqual(f('intercambio', { filas: 64, cols: 16 }, 1024, 2), [1024, 2048, 64, 2048]);
  A.deepEqual(f('fusion', { n: 256, k: 2, usados: 2, disposicion: 'alineados' }, 1024, 1), [512, 512, 32, 512]);
  A.deepEqual(f('fusion', { n: 256, k: 2, usados: 1, disposicion: 'alineados' }, 1024, 2), [16, 256, 32, 256]);
  A.deepEqual(f('bucles', { filas: 32, cols: 32 }, 1024, 4), [384, 6144, 256, 6144]);
  const b = f('bloques', { n: 32, bloque: 8 }, 2048, 4); A.ok(b[2] < b[0]); A.deepEqual([b[1], b[3]], [66560, 73728]);
});
test('optimizaciones: coinciden con la caché de referencia', () => {
  for (const [id, p] of [['intercambio', { filas: 40, cols: 24 }], ['bucles', { filas: 12, cols: 20 }], ['bloques', { n: 16, bloque: 5 }], ['fusion', { n: 100, k: 3 }]]) {
    const cfg = { tam: 512, linea: 32, vias: 2 }, r = m.optimiza(id, p, cfg, 1e7);
    for (const v of [r.antes, r.despues]) A.equal(v.traza.length, v.acc);
    // la traza lleva array, fila, columna y si escribe; las direcciones se rehacen aquí a mano
    const F = p.filas || p.n, C = p.cols || p.n, dirs = {
      intercambio: [a => (a.f * C + a.c) * 4, a => (a.f * C + a.c) * 4], bucles: [a => a.a * F * C * 4 + (a.f * C + a.c) * 4, a => a.a * F * C * 4 + (a.f * C + a.c) * 4],
      bloques: [a => a.a * F * C * 8 + (a.f * C + a.c) * 8, a => a.a * F * C * 8 + (a.f * C + a.c) * 8], fusion: [a => a.a * Math.ceil(400 / 512) * 512 + a.c * 4, a => a.c * 12 + a.a * 4],
    }[id];
    [r.antes, r.despues].forEach((v, k) => { const ref = referencia(cfg); A.equal(v.traza.filter(a => !ref(dirs[k](a), a.w).acierto).length, v.fallos, id); });
  }
});
test('entradas absurdas: mensaje claro', () => {
  A.throws(() => m.geometria({ tam: 1000, linea: 16, vias: 1 }), /múltiplo/); A.throws(() => m.geometria({ tam: 1024, linea: 24, vias: 1 }), /potencia de 2/);
  A.throws(() => m.geometria({ tam: 64, linea: 16, vias: 8 }), /solo 4 líneas/); A.throws(() => m.geometria({ tam: 768, linea: 16, vias: 4 }), /conjuntos/);
  A.throws(() => m.partir(70000, m.geometria({ tam: 1024, linea: 16, vias: 1 }), 16), /no cabe/); A.throws(() => m.tamano('mucho'), /bytes/); A.equal(m.tamano('32 KiB'), 32768); A.equal(m.tamano('1M'), 1048576);
  A.throws(() => m.leeAccesos('X 4'), /no entiendo/); A.throws(() => m.patron('a 8', 'R b'), /no está declarado/); A.throws(() => m.patron('v x:8', 'R v'), /estructura/);
  A.throws(() => m.recorre(m.patron('a 8\nb 8 @0', 'R a'), { N: 10, base: 0, L1: { tam: 64, linea: 16, vias: 1 }, L2: { tam: 128, linea: 16, vias: 1 } }), /solapan/);
});
