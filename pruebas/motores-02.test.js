/* Pruebas de los motores del tema 02: resultados oficiales y comprobaciones independientes con casos al azar.
   Ejecutar con: node --test pruebas/*.test.js */
const test = require('node:test'), A = require('node:assert/strict'), path = require('node:path');
const raiz = path.join(__dirname, '..');
require(raiz + '/comun/js/nucleo.js');
for (const f of ['base', 'amdahl', 'cpi', 'energia', 'fiabilidad', 'tendencias', 'roofline']) require(`${raiz}/temas/02-rendimiento/motores/${f}.js`);
const AE = globalThis.AE, T = AE.m.t02;
const casi = (a, b, tol = 1e-9, msg) => A.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg || ''} ${a} ≠ ${b}`);
const redondo = (a, d) => +a.toFixed(d);
const azar = AE.azar(2026), entre = (a, b) => a + azar() * (b - a), entero = (a, b) => Math.floor(entre(a, b + 1));
/** n porcentajes al azar que suman 100 */
const reparto = n => { const w = Array.from({ length: n }, () => entre(.05, 1)), s = w.reduce((a, b) => a + b); return w.map(x => 100 * x / s); };
const VECES = 2000;

/* ── Resultados oficiales ── */
test('E2_1 ej. 1: 1,42^8 = 16,5', () => { A.equal(redondo(T.crece(.42, 8), 1), 16.5); A.equal(T.doblando(8, 2), 16); });
test('E2_1 ej. 2: proyección, transferencia, latencia y relación', () => {
  const r = T.decada({ base: { cpu: 200, bw: 50, lat: 100 }, mult: { cpu: 2, bw: 1.5, lat: .8 } });
  A.deepEqual(r.map(x => [x.anio, x.cpu, x.bw, redondo(x.lat, 6)]), [[2020, 200, 50, 100], [2025, 400, 75, 80], [2030, 800, 112.5, 64]]);
  A.deepEqual(r.map(x => redondo(x.tTransf, 2)), [2, 1.33, .89]); A.deepEqual(r.map(x => redondo(x.tLat, 6)), [50, 40, 32]); A.deepEqual(r.map(x => redondo(x.ratio, 2)), [4, 5.33, 7.11]);
});
test('E2_1 ej. 3: energía 0,49 y potencia 0,294', () => {
  const e = T.escala(.7, .6); casi(e.econm, .49); casi(e.pd, .294); casi(e.ecpu, .49); casi(e.tcpu, 1 / .6); A.equal(redondo(100 * (1 - e.pd), 1), 70.6);
  casi(e.pd * e.tcpu, e.ecpu);
  A.equal(redondo(e.etfijo, 3), .294); // con el tiempo mantenido la energía total no sería 0,49
});
test('E2_1 ej. 4: 47,5 % con un núcleo ocupado; 5,9 % si trabajaran los ocho', () => {
  const u = [{ v: 1, t: 30 }, { v: .5, t: 70 }];
  casi(T.nucleos(u, 1).frac, .475); A.equal(redondo(100 * T.nucleos(u, 8).frac, 1), 5.9);
});
const e22 = vel => [{ t: 's', p: 30, par: false, vel: 1 }, { t: 'c', p: 45, par: true, vel: 1 }, { t: 'es', p: 25, par: false, vel }];
test('E2_2 ej. 1: 1,25 con SSD y 1,56 con 40 núcleos', () => { casi(T.partes(e22(5), 8, 8).S, 1.25); casi(T.partes(e22(1), 8, 40).S, 1.5625); });
test('E2_2 ej. 2 y 3: Amdahl, Gustafson y eficiencias', () => {
  const P = [1, 10, 100, 1000];
  A.deepEqual(P.map(p => redondo(T.amdahl(.8, p), 3)), [1, 3.571, 4.808, 4.98]);
  A.deepEqual(P.map(p => redondo(T.gustafson(.8, p), 1)), [1, 8.2, 80.2, 800.2]);
  A.deepEqual(P.map(p => redondo(T.amdahl(.8, p) / p, 4)), [1, .3571, .0481, .005]);
  A.equal(redondo(100 * T.amdahl(.8, 1000) / 1000, 3), .498);
  A.deepEqual(P.map(p => redondo(T.gustafson(.8, p) / p, 4)), [1, .82, .802, .8002]);
});
test('Junio 2025 P1: 2,727', () => {
  const r = T.partes([{ t: 's', p: 5, par: false, vel: 1 }, { t: 'i', p: 190 / 3, par: true, vel: 1 }, { t: 'f', p: 95 / 3, par: true, vel: .5 }], 4, 16);
  casi(r.S, 30 / 11); A.equal(redondo(r.S, 3), 2.727); A.deepEqual(r.filas.map(f => f.acel), [1, 4, 2]); A.equal(redondo(r.limite, 9), 20);
});
test('Rendimiento · 14 y 15: servidor web y límites', () => {
  casi(T.partes([{ t: 'c', p: 90, par: false, vel: 5 }, { t: 'es', p: 10, par: false, vel: 1 }]).S, 1 / .28);
  for (const [F, m] of [[.5, 2], [.8, 5], [.9, 10]]) casi(T.amdahl(F, 1e12), m, 1e-9);
});
test('Enero 2026 C7: CPI 6, resto 5,07, aceleración 1,143', () => {
  const medio = T.cpiMedido(30, 5e9, 25e9); casi(medio, 6);
  const resto = T.cpiResto(medio, [{ pct: 20, cpi: 6 }, { pct: 5, cpi: 20 }]); casi(resto.cpi, 3.8 / .75); A.equal(redondo(resto.cpi, 2), 5.07);
  const c = [{ t: 'a', pct: 20, cpi: 6 }, { t: 'b', pct: 5, cpi: 20 }, { t: 'c', pct: 75, cpi: resto.cpi }], r = T.acelerarClase(c, 1, 4, { ic: 25e9, f: 5e9 });
  casi(r.fracT, 1 / 6); casi(r.base.t, 30); casi(r.nueva.t, 26.25); casi(r.S, 8 / 7); A.equal(redondo(r.S, 3), 1.143);
});
test('Junio 2026 C4: 1,5 ms, 1,1 ms y 0,4 ms con el mismo CPI en todas', () => {
  const c = [20, 15, 40, 25].map((pct, i) => ({ t: 'c' + i, pct, cpi: 1.5 })), r = T.acelerarClase(c, 2, 3, { ic: 2e6, f: 2e9 });
  casi(r.base.t, 1.5e-3); casi(r.nueva.t, 1.1e-3); casi(r.ahorro, .4e-3); casi(r.S, 1 / (.6 + .4 / 3)); casi(r.Smal, r.S);
});
test('L3_3 · 6 y 7: opciones A y B', () => {
  const orig = T.porClases([{ t: 'raiz', pct: 2, cpi: 20 }, { t: 'fp', pct: 23, cpi: 60 / 23 }, { t: 'o', pct: 75, cpi: 1.33 }]);
  casi(orig.cpi, 1.9975);
  casi(T.porClases([{ t: 'raiz', pct: 2, cpi: 2 }, { t: 'fp', pct: 23, cpi: 60 / 23 }, { t: 'o', pct: 75, cpi: 1.33 }]).cpi, 1.6375);
  casi(T.porClases([{ t: 'fp', pct: 25, cpi: 2.5 }, { t: 'o', pct: 75, cpi: 1.33 }]).cpi, 1.6225);
});
test('Enero 2025 P1: MTTF, disponibilidad y coste (la oficial redondea)', () => {
  const mttf = T.mttfDeFit(240000), a = T.disponibilidad(mttf, 24);
  casi(mttf, 1e5 / 24); casi(a, 1e5 / 100576); A.equal(redondo(a, 5), .99427);
  A.equal(Math.round(T.costeCaida(a, 5e6)), 28635); A.equal(Math.round(T.costeCaida(redondo(a, 5), 5e6)), 28650);
});
test('Apuntes 2 · p. 10: tabla de disponibilidad', () => {
  casi(T.caidaAnual(.99) / 24, 3.65); casi(T.caidaAnual(.98) / 24, 7.3);
  A.equal(Math.floor(T.caidaAnual(.999)), 8); A.equal(Math.round((T.caidaAnual(.999) % 1) * 60), 46);
  A.equal(redondo(T.caidaAnual(.99999) * 60, 2), 5.26); A.equal(redondo(T.caidaAnual(.999999) * 3600, 1), 31.5);
});
test('Tendencias · 3, 8 y 10', () => {
  casi(1170 * T.doblando(6, 1.5), 18720); casi(1170 * T.doblando(6, 2), 9360);
  casi(1.5 * .2, .3); casi(T.sistema({ C: 0, V: 1, f: 1, I: 150, t: 2 }).e / T.sistema({ C: 0, V: 1, f: 1, I: 100, t: 10 }).e, .3);
  const e = T.escala(.85, .85); A.equal(redondo(e.econm, 2), .72); A.equal(redondo(e.pd, 2), .61);
});
test('Coste: Tendencias · 15', () => { casi(T.circuito(10, 2, 3, .75), 20); });

test('Caso «C4 con CPI distintos»: mismo CPI medio 1,5 y S = 1,154', () => {
  const c = [[20, 3], [15, 2], [40, .75], [25, 1.2]].map(([pct, cpi], i) => ({ t: 'c' + i, pct, cpi })), r = T.acelerarClase(c, 2, 3, { ic: 2e6, f: 2e9 });
  casi(r.base.cpi, 1.5); casi(r.nueva.cpi, 1.3); A.equal(redondo(r.S, 3), 1.154);
});
/* ── Segunda implementación y propiedades, con casos al azar ── */
test('Amdahl frente a repartir unidades de trabajo entre procesadores', () => {
  for (let i = 0; i < VECES; i++) {
    const M = entero(1, 64), serie = entero(0, 50), bloques = entero(0, 50);
    if (serie + bloques === 0) continue;
    const par = bloques * M, t1 = serie + par, tM = serie + par / M; // reloj que ejecuta las unidades
    casi(T.amdahl(par / t1, M), t1 / tM);
  }
});
test('Gustafson frente a escalar el trabajo con tiempo fijo', () => {
  for (let i = 0; i < VECES; i++) { const F = azar(), M = entero(1, 5000), enUno = (1 - F) + F * M; casi(T.gustafson(F, M), enUno / 1); A.ok(T.gustafson(F, M) >= T.amdahl(F, M) - 1e-9); }
});
test('Amdahl por partes: suma de tiempos, monotonía y límite', () => {
  for (let i = 0; i < VECES; i++) {
    const n = entero(1, 6), partes = reparto(n).map((p, k) => ({ t: 'p' + k, p, par: azar() < .5, vel: entre(.2, 8) })), n0 = entero(1, 16), m = entero(1, 256);
    const r = T.partes(partes, n0, m);
    // segunda implementación: se recorre el programa y cada parte tarda su tiempo dividido por lo que mejora
    let t = 0; for (const q of partes) { let v = q.p / q.vel; if (q.par) v = v * n0 / m; t += v; }
    casi(r.S, 100 / t, 1e-9); casi(r.hasta(0).t, 100, 1e-9); casi(r.hasta(n).t, r.despues, 1e-9);
    A.ok(T.partes(partes, n0, m * 2).S >= r.S - 1e-9);
    if (partes.some(q => !q.par)) { A.ok(r.S <= r.limite * (1 + 1e-9)); casi(T.partes(partes, n0, 1e12).S, r.limite, 1e-6); } else A.equal(r.limite, Infinity);
    casi(T.partes([...partes].reverse(), n0, m).S, r.S, 1e-9);
  }
});
test('Curvas: mismos valores que las fórmulas y potencias de 2', () => {
  A.deepEqual(T.potencias(128), [1, 2, 4, 8, 16, 32, 64, 128]); A.deepEqual(T.potencias(100), [1, 2, 4, 8, 16, 32, 64, 100]);
  for (const c of T.curvas([.5, .9], [1, 8, 64], 'efA')) for (const [p, y] of c.pts) casi(y, T.amdahl(c.F, p) / p);
});
test('CPI frente a ejecutar la traza instrucción a instrucción', () => {
  for (let i = 0; i < 300; i++) {
    const n = entero(1, 5), cuenta = Array.from({ length: n }, () => entero(1, 40)), ic = cuenta.reduce((a, b) => a + b), cpi = cuenta.map(() => entero(1, 20)), f = entre(1e8, 5e9);
    const traza = cuenta.flatMap((c, k) => Array(c).fill(k)); let ciclos = 0; const porClase = Array(n).fill(0);
    for (const k of traza) { ciclos += cpi[k]; porClase[k] += cpi[k]; }
    const cl = cuenta.map((c, k) => ({ t: 'c' + k, pct: 100 * c / ic, cpi: cpi[k] })), r = T.porClases(cl, { ic, f });
    casi(r.cpi, ciclos / ic); casi(r.t, ciclos / f); r.filas.forEach((x, k) => casi(x.fracT, porClase[k] / ciclos));
    // acelerar una clase: Amdahl con la fracción de tiempo da lo mismo que volver a ejecutar
    const j = entero(0, n - 1), k = entre(1, 9), z = T.acelerarClase(cl, j, k, { ic, f });
    casi(z.S, T.amdahl(porClase[j] / ciclos, k), 1e-9);
    // recuperar el CPI de una clase a partir del medio
    if (n > 1) casi(T.cpiResto(r.cpi, cl.filter((_, q) => q !== j)).cpi, cpi[j], 1e-7);
  }
});
test('Energía: sumar la potencia en intervalos cortos da la misma energía', () => {
  for (let i = 0; i < 300; i++) {
    const s = { C: entre(1, 200), V: entre(.5, 2), f: entre(.5, 5), I: entre(0, 40), ciclos: entre(1, 50) }, r = T.sistema(s);
    const conm = 0.5 * s.C * 1e-9 * s.V ** 2, t = s.ciclos * 1e9 / (s.f * 1e9); let E = 0; const dt = t / 500;
    for (let k = 0; k < 500; k++) E += (conm * s.f * 1e9 + s.I * s.V) * dt;
    casi(r.e, E, 1e-9); casi(r.ed, conm * s.ciclos * 1e9, 1e-9); casi(r.e, r.ed + r.es, 1e-9); casi(r.edp, r.e * r.t);
    const kv = entre(.3, 1.2), kf = entre(.3, 1.2), q = T.sistema({ ...s, V: s.V * kv, f: s.f * kf }), e = T.escala(kv, kf);
    casi(q.pd / r.pd, e.pd); casi(q.t / r.t, e.tcpu); casi(q.ed / r.ed, e.ecpu);
  }
});
test('DVFS: el mínimo encontrado coincide con el que sale derivando', () => {
  for (let i = 0; i < 400; i++) {
    const c = { est: entre(0, .6), vmin: entre(.3, .9), fmin: entre(.1, .4), resto: entre(0, 2), reposo: entre(0, .1), plazo: entre(1, 5) };
    const r = T.dvfs(c), lo = Math.max(c.fmin, 1 / c.plazo);
    // energía escrita aparte: por encima del voltaje mínimo vale (1−s)x² + s + (resto − reposo)/x + reposo·plazo
    const E = x => { const V = x > c.vmin ? x : c.vmin; return ((1 - c.est) * V * V * x + c.est * V + c.resto) * (1 / x) + c.reposo * (c.plazo - 1 / x); };
    const cand = [lo, 1, c.vmin, Math.cbrt(Math.max(0, c.resto - c.reposo) / (2 * (1 - c.est)))].map(x => Math.min(1, Math.max(lo, x)));
    const min = Math.min(...cand.map(E));
    casi(r.mejor.e, min, 1e-5); A.ok(r.mejor.e >= min - 1e-9); casi(r.mejor.e, E(r.mejor.x), 1e-9);
    A.ok(r.mejor.x >= lo - 1e-9 && r.mejor.x <= 1 + 1e-9 && r.mejor.t <= c.plazo + 1e-9);
  }
  // sin fugas ni resto, por debajo del voltaje mínimo la energía no cambia
  const c = { est: 0, vmin: .6, fmin: .2, resto: 0, reposo: 0, plazo: 5 }; casi(T.dvfsPunto(c, .3).e, T.dvfsPunto(c, .6).e);
});
test('Disponibilidad frente a simular fallos y reparaciones', () => {
  const r = AE.azar(7), exp = m => -m * Math.log(1 - r());
  for (const [mttf, mttr] of [[100, 10], [4166.67, 24], [999, 1], [50, 50]]) {
    let arriba = 0, abajo = 0; for (let i = 0; i < 200000; i++) { arriba += exp(mttf); abajo += exp(mttr); }
    casi(T.disponibilidad(mttf, mttr), arriba / (arriba + abajo), .006);
  }
  casi(T.fitDeMttf(T.mttfDeFit(1234)), 1234);
});
test('Serie y paralelo frente a enumerar todos los estados posibles', () => {
  for (let i = 0; i < 400; i++) {
    const etapas = Array.from({ length: entero(1, 4) }, () => Array.from({ length: entero(1, 3) }, () => ({ t: 'x', a: entre(.5, 1) })));
    const todos = etapas.flat(), n = todos.length; let p = 0;
    for (let estado = 0; estado < 1 << n; estado++) {
      let pr = 1; todos.forEach((c, k) => { pr *= estado >> k & 1 ? c.a : 1 - c.a; });
      let k = 0; const va = etapas.map(e => e.map(() => estado >> k++ & 1).some(Boolean)).every(Boolean);
      if (va) p += pr;
    }
    casi(T.compuesto(etapas).a, p, 1e-12);
  }
  casi(T.serie([.9999, .999, .9999, .999, .999]), .99680361, 1e-7);
});
test('Fiabilidad en el tiempo frente a sortear la vida de cada componente', () => {
  const r = AE.azar(11), exp = m => -m * Math.log(1 - r()), etapas = [[{ t: 'a', mttf: 1000, mttr: 1 }, { t: 'b', mttf: 2000, mttr: 1 }], [{ t: 'c', mttf: 5000, mttr: 1 }]];
  let ok = 0; const N = 200000; for (let i = 0; i < N; i++) if (etapas.map(e => e.map(c => exp(c.mttf) > 800).some(Boolean)).every(Boolean)) ok++;
  casi(T.compuesto(etapas, 800).r, ok / N, .01);
  A.equal(T.compuesto([[{ t: 'a', a: .9 }]]).r, null);
});
test('Tendencias: aplicar el factor periodo a periodo', () => {
  for (let i = 0; i < 300; i++) {
    const base = { cpu: entre(1, 1000), bw: entre(1, 100), lat: entre(10, 200) }, mult = { cpu: entre(1, 3), bw: entre(1, 2), lat: entre(.5, 1) }, n = entero(1, 8);
    const r = T.decada({ base, mult, periodos: n }); let { cpu, bw, lat } = base;
    for (let k = 0; k <= n; k++) { casi(r[k].cpu, cpu); casi(r[k].bw, bw); casi(r[k].lat, lat); casi(r[k].ratio, cpu / bw); cpu *= mult.cpu; bw *= mult.bw; lat *= mult.lat; }
    const d = entre(.5, 4), a = entero(1, 12); casi(T.crece(T.tasaDeDoblar(d), a), T.doblando(a, d));
  }
});
test('Roofline frente a calcular el tiempo de memoria y de cómputo', () => {
  for (let i = 0; i < VECES; i++) {
    const pico = entre(1, 1000), bw = entre(1, 500), flop = entre(1, 1000), bytes = entre(1, 1000), r = T.roofline(pico, bw, flop / bytes);
    const tc = flop / (pico * 1e9), tm = bytes / (bw * 1e9);
    casi(r.rend, flop / Math.max(tc, tm) / 1e9); A.equal(r.limita, tm > tc ? 'la memoria' : 'el cómputo');
  }
});
test('Coste: el yield baja y el coste sube con el área y los defectos', () => {
  const b = { oblea: 6000, diam: 30, area: 1, defectos: .05, n: 10, prueba: 2, empaq: 3, yfinal: .95 };
  let ant = 0; for (let area = .2; area < 8; area += .2) { const r = T.coste({ ...b, area }); A.ok(r.ci > ant); ant = r.ci; A.ok(r.y > 0 && r.y <= 1 && r.dados >= 1 && r.dados * area < Math.PI * 225); }
  A.ok(T.coste({ ...b, defectos: .1 }).ci > T.coste(b).ci); casi(T.coste({ ...b, defectos: 0 }).y, 1);
});
test('Entradas absurdas: mensaje claro', () => {
  A.throws(() => T.partes([{ t: 'a', p: 50, par: false, vel: 1 }]), /suman 50/);
  A.throws(() => T.partes([{ t: 'a', p: 100, par: false, vel: 0 }]), /factor.*mayor que 0/);
  A.throws(() => T.porClases([{ t: 'a', pct: 100, cpi: NaN }]), /CPI/);
  A.throws(() => T.cpiResto(1, [{ pct: 50, cpi: 5 }]), /negativo/);
  A.throws(() => T.cpiResto(1, [{ pct: 100, cpi: 1 }]), /100 %/);
  A.throws(() => T.mttfDeFit(0), /FIT.*mayor que 0/);
  A.throws(() => T.disponibilidad(0, 1), /mayor que 0/);
  A.throws(() => T.compuesto([[]]), /componente/);
  A.throws(() => T.coste({ oblea: 1, diam: 1, area: 5, defectos: 0, n: 1, prueba: 0, empaq: 0, yfinal: 1 }), /grande/);
  A.throws(() => T.roofline(0, 1, 1), /máximo/);
});
/* ── Contenido ── */
test('Contenido: unidades con fuente, 15 preguntas, ejercicios sin identificadores repetidos', () => {
  globalThis.document = undefined;
  for (const f of ['teoria', 'preguntas']) require(`${raiz}/temas/02-rendimiento/${f}.js`);
  const fr = AE.teoria02.flatMap(u => u.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])]));
  A.ok(fr.every(f => / · /.test(f[1] || '')), 'hay una frase sin fuente');
  A.deepEqual(AE.teoria02.flatMap(u => u.bloques.flatMap(b => b.f)).filter(f => !/\[\[/.test(f[0])).map(f => f[0]).length < 6, true);
  A.equal(AE.preguntas02.length, 15);
  A.ok(AE.preguntas02.every(q => q.o.length === 4 && new Set(q.o).size === 4 && q.e && q.f));
  const larga = AE.preguntas02.filter(q => q.o.every((o, i) => i === q.c || o.length < q.o[q.c].length)).length;
  A.ok(larga <= 4, `la correcta es la más larga en ${larga} preguntas`);
});
