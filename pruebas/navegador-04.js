/* Recorre la web 04 en Chromium: consola limpia, sin desbordes, y prueba cada parte como lo haría una persona.
   Uso: node pruebas/navegador-04.js rutas|funciones [carpeta de capturas]   (las dos partes se pueden lanzar a la vez) */
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const raiz = path.join(__dirname, '..'), parte = process.argv[2], out = process.argv[3];
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipo[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise(s => srv.once('listening', s));
  const base = `http://127.0.0.1:${srv.address().port}`, u = base + '/temas/04-cache/index.html', b = await chromium.launch(), fallos = []; let ok = 0;
  const prueba = async (n, f) => { try { await f(); ok++; } catch (e) { fallos.push(`${n}: ${e.message.split('\n').slice(0, 9).join(' ')}`); } };
  const nueva = async (w, h, tema) => { const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema || 'light' }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => fallos.push('error de página: ' + e.message)); p.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/favicon/.test(m.location().url || '')) fallos.push('consola: ' + m.text()); }); return p; };
  const p = await nueva(1280, 900), ve = async h => { await p.goto(u + '#' + h); await p.reload(); await p.waitForSelector('main h1, main h2'); }, foto = async (q, n) => out && q.screenshot({ path: `${out}/${n}.png` });
  const main = () => p.locator('main').innerText();
  const cifra = () => p.locator('.cifras .clave b').first().innerText();
  const fin = () => p.getByRole('button', { name: 'Ir al final' }).first().click();
  const caso = n => p.getByRole('button', { name: n, exact: true }).click();
  const SIM = ['campos', 'cache', 'bucles', 'tiempo', 'bufer', 'compilador'], RUT = ['inicio', ...Array.from({ length: 13 }, (_, i) => 'teoria-' + (i + 1)), ...SIM.map(s => 'sim-' + s), 'ejercicios', 'test', 'avisos'];
  const desborde = q => q.evaluate(() => { const W = document.documentElement.clientWidth; return document.documentElement.scrollWidth > W + 1 ? [...document.querySelectorAll('main *, header *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('.rueda,pre,.pest,.unidades')).slice(0, 4).map(e => e.tagName + '.' + e.className) : []; });

  if (parte !== 'funciones') await Promise.all([[1280, 'light'], [720, 'dark'], [390, 'light'], [390, 'dark']].map(async ([w, t]) => {
    const q = await nueva(w, 850, t), id = `${w}${t === 'dark' ? '-oscuro' : ''}`; await q.goto(base + '/index.html'); await foto(q, `portada-${id}`);
    for (const r of RUT) {
      await q.goto(u + '#' + r); await q.waitForSelector('main h1, main h2');
      await prueba(`desborde ${r} a ${id}`, async () => assert.deepEqual(await desborde(q), []));
      await foto(q, `${r}-${id}`);
      if (r.startsWith('sim-')) {
        for (const x of await q.getByRole('button', { name: 'Ir al final' }).all()) await x.click();
        for (const d of await q.locator('main details').all()) await d.evaluate(e => { e.open = true; });
        await prueba(`desborde ${r} al final a ${id}`, async () => assert.deepEqual(await desborde(q), []));
        if (out) await q.screenshot({ path: `${out}/${r}-fin-${id}.png`, fullPage: true });
      }
      if (r === 'ejercicios') { for (const x of (await q.getByRole('button', { name: 'Ver la solución' }).all()).reverse()) await x.click(); await prueba(`desborde de las soluciones a ${id}`, async () => assert.deepEqual(await desborde(q), [])); if (out) await q.screenshot({ path: `${out}/soluciones-${id}.png`, fullPage: true }); }
    }
  }));

  if (parte !== 'rutas') {
  await prueba('cada frase de teoría tiene fuente', async () => { await ve('teoria-1'); const n = await p.evaluate(() => AE.teoria04.flatMap(x => x.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])])).filter(f => !/ · /.test(f[1] || '')).length); assert.equal(n, 0); });
  await prueba('cada frase de teoría tiene hueco', async () => { const n = await p.evaluate(() => AE.teoria04.flatMap(x => x.bloques.flatMap(b => b.f)).filter(f => !/\[\[/.test(f[0])).map(f => f[0])); assert.deepEqual(n, []); });
  await prueba('cada hueco se puede acertar escribiendo su respuesta', async () => {
    for (let i = 1; i <= 13; i++) {
      await ve('teoria-' + i); await p.getByRole('button', { name: 'Repaso' }).click();
      const sols = await p.evaluate(k => { const u = AE.teoria04[k]; return u.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])]).flatMap(f => [...f[0].matchAll(/\[\[(.+?)\]\]/g)].map(m => m[1].split('|'))); }, i - 1);
      assert.equal(await p.locator('.hueco input').count(), sols.length);
      for (const s of sols) { await p.locator('.hueco input').first().fill(s[s.length - 1]); await p.keyboard.press('Enter'); }
      assert.equal(await p.locator('.hueco.ok').count(), sols.length, 'unidad ' + i); assert.match(await p.locator('.barra-modo').innerText(), /Unidad terminada/);
    }
    await p.getByRole('button', { name: 'Estudio' }).click(); assert.ok(await p.locator('mark').count() > 8);
  });
  await prueba('variantes de los huecos', async () => {
    await ve('teoria-6'); await p.getByRole('button', { name: 'Repaso' }).click();
    for (const [i, v] of [[0, 'ACCESOS'], [1, '1-h']]) { await p.locator('.hueco input').first().fill(v); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.ok').count(), i + 1, v); }
    await p.locator('.hueco input').first().fill('nada'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.no').count(), 1); await foto(p, 'repaso'); await p.getByRole('button', { name: 'Estudio' }).click();
  });

  const ESPERA = {
    campos: { 'E4_1 directa': '14', 'E4_1 de 4 vías': '58', 'E4_1 totalmente asociativa': '935', 'Junio 2026: L1': String(0x1234567), 'Junio 2026: L2': String(0x123456) },
    cache: { 'Conflicto en directa': '1', 'Lo mismo con 2 vías': '1/3', 'Capacidad': '1', 'LRU': '3/5', 'FIFO': '4/5', 'Write-back': '3/10', 'Write-through': '3/10', 'Sin traer la línea al escribir': '3/4', 'Dirección de E4_1': '1/2' },
    bucles: { 'Enero 2026: C8': '1/4', 'Enero 2026: C9 (SoA)': '1/8', 'Bucles fusionados': '1/8', 'Junio 2026: C9': '3/32', 'Junio 2026: C10, L1 directa': '3/32', 'E4_3 ej. 1': '5/56', 'E4_3 ej. 2': '13/28' },
    compilador: { 'Intercambio de bucles': '64', 'Fusión de arrays, L1 directa': '32', 'Fusión usando un solo campo': '32', 'Fusión de bucles': '256' },
  };
  for (const s in ESPERA) for (const c in ESPERA[s]) await prueba(`caso ${s} / ${c}`, async () => { await ve('sim-' + s); await caso(c === 'Enero 2026: C8' ? 'E4_3 ej. 1' : SIM.includes(s) && s === 'campos' && c === 'E4_1 directa' ? 'E4_1 de 4 vías' : c); if (c === 'Enero 2026: C8' || (s === 'campos' && c === 'E4_1 directa')) await caso(c); assert.equal(await p.locator('.cifras .clave').count(), 0, 'no debe enseñar el resultado de golpe'); await fin(); assert.equal(await cifra(), ESPERA[s][c]); });
  await prueba('las notas de los casos de caché cuadran con las cifras', async () => {
    await ve('sim-cache'); const t = async n => { await caso(n); await fin(); return p.locator('.cifras').innerText(); };
    assert.match(await t('Conflicto en directa'), /2\s+obligatorios[\s\S]*4\s+de conflicto/);
    assert.match(await t('Capacidad'), /5\s+obligatorios[\s\S]*5\s+de capacidad[\s\S]*0\s+de conflicto/);
    assert.match(await t('Write-back'), /16\s+bytes escritos/); assert.match(await t('Write-through'), /32\s+bytes escritos/);
    assert.match(await t('FIFO'), /0\s+de conflicto/);
  });
  await prueba('caché paso a paso con teclado y contenido', async () => { await ve('sim-cache'); for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight'); assert.match(await p.locator('.pasos output').innerText(), /3\/6/); assert.match(await p.locator('.relato').innerText(), /Fallo de conflicto/); assert.match(await p.locator('.relato').innerText(), /Sale el bloque 16/); assert.equal(await p.locator('.lineas tbody tr').count(), 16); assert.equal(await p.locator('.lineas td.fallo').count(), 1); await foto(p, 'cache-paso3'); });
  await prueba('predecir acierto o fallo', async () => { await ve('sim-cache'); await caso('Lo mismo con 2 vías'); await p.getByRole('button', { name: 'Predecir acierto o fallo' }).click(); assert.equal(await p.locator('.cifras .clave').count(), 0); for (const r of ['Fallo', 'Fallo', 'Acierto', 'Acierto', 'Acierto', 'Fallo']) await p.getByRole('button', { name: r, exact: true }).click(); assert.match(await main(), /Terminado: 5 de 6/); assert.equal(await cifra(), '1/3'); await foto(p, 'cache-predecir'); });
  await prueba('caché: editar y controles que no aplican se apagan', async () => {
    await ve('sim-cache'); assert.ok(await p.locator('#c-cac-reemplazo').isDisabled()); assert.ok(await p.locator('#c-cac-semilla').isDisabled()); assert.ok(await p.locator('#c-cac-palabra').isDisabled());
    await p.locator('#c-cac-vias').selectOption('2'); assert.ok(!await p.locator('#c-cac-reemplazo').isDisabled()); await p.locator('#c-cac-reemplazo').selectOption('azar'); assert.ok(!await p.locator('#c-cac-semilla').isDisabled());
    await p.locator('#c-cac-escritura').selectOption('wt'); assert.ok(!await p.locator('#c-cac-palabra').isDisabled());
    await p.locator('#acc-cac').fill('R 0, R 0, R 0, R 0'); assert.equal(await cifra(), '1/4');
  });
  await prueba('errores claros en la caché', async () => {
    await ve('sim-cache'); const err = () => p.locator('.error').innerText();
    await p.locator('#acc-cac').fill('X 40'); assert.match(await err(), /Acceso 1/);
    await p.locator('#acc-cac').fill(''); assert.match(await err(), /al menos un acceso/);
    await p.locator('#acc-cac').fill('R 0x20000'); assert.match(await err(), /no cabe en 16 bits/);
    await p.locator('#acc-cac').fill('R 4'); await p.locator('#c-cac-linea').fill('12'); assert.match(await err(), /potencia de 2/);
    await p.locator('#c-cac-linea').fill('abc'); assert.match(await err(), /número entero/);
    await p.locator('#c-cac-linea').fill('16'); await p.locator('#c-cac-tam').fill('100'); assert.match(await err(), /múltiplo/);
    await p.locator('#c-cac-tam').fill('1G'); assert.match(await err(), /bytes/);
  });
  await prueba('bucles: traza, límites y errores', async () => {
    await ve('sim-bucles'); for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowRight'); assert.match(await main(), /En los 4 accesos vistos: 2 fallos en L1 y 2 en L2/);
    await caso('Junio 2026: C9'); assert.ok(await p.locator('#c-buc-base').isDisabled()); await caso('E4_3 ej. 1'); assert.ok(await p.locator('#c-buc-base').isEnabled()); await caso('Junio 2026: C9'); await fin(); const t = await main(); assert.match(t, /0x1000000\s+0x1001FFF\s+8 KiB/); assert.equal(await p.locator('.cifras .clave ~ div b, .cifras div b').nth(1).innerText(), '1'); await foto(p, 'bucles-jun9');
    await p.locator('#buc-buc').fill('R q'); assert.match(await p.locator('.error').innerText(), /no está declarado/);
    await p.locator('#buc-buc').fill('R muestra'); await p.locator('#c-buc-N').fill('4000000'); await p.locator('#buc-buc').fill('R muestra, R ganancia, R ajuste, R muestra, R ganancia, R ajuste, R muestra'); await p.locator('.error').filter({ hasText: '25 millones' }).waitFor();
  });
  await prueba('tiempo medio, escrituras y CPI', async () => {
    await ve('sim-tiempo'); const c = () => p.locator('.cifras .clave b').allInnerTexts();
    assert.deepEqual(await c(), ['2,5 ciclos', '89,36 ns', '1,98']);
    for (const [n, v] of [['E4_2: back sin búfer', '3,36 ns'], ['E4_2: through con búfer', '3,36 ns'], ['E4_2: back con búfer', '3,36 ns'], ['E4_2: through sin búfer', '89,36 ns']]) { await caso(n); assert.equal((await c())[1], v, n); }
    await caso('E4_2: lecturas'); assert.equal((await c())[0], '3,36 ns'); await caso('Un solo nivel'); assert.equal((await c())[0], '2,6 ciclos'); assert.ok(await p.locator('#c-tma-t2').isHidden());
    await caso('Tres niveles (latencias del i7)'); assert.equal((await c())[0], '9,46 ciclos'); assert.ok(await p.locator('#c-tma-t3').isVisible());
    assert.ok(await p.locator('#c-cpi-penI').isDisabled()); assert.ok(await p.locator('#c-cpi-mE').isDisabled()); await caso('Lecturas y escrituras aparte'); assert.equal((await c())[2], '2,2'); assert.ok(await p.locator('#c-cpi-mE').isEnabled());
    await p.locator('#c-cpi-cargas').fill('200'); assert.match(await p.locator('.error').innerText(), /hasta 100/);
  });
  await prueba('búfer: con y sin mezcla, lleno, palabra crítica y no bloqueante', async () => {
    await ve('sim-bufer'); await fin(); assert.equal(await cifra(), '4'); await caso('L4_3: con mezcla'); assert.equal(await p.locator('.cifras .clave').filter({ hasText: 'transacci' }).count(), 0); await fin(); assert.equal(await cifra(), '1'); assert.deepEqual(await p.locator('.lineas td.acierto').allInnerTexts(), ['100', '108', '116', '124']); await foto(p, 'bufer-mezcla');
    await caso('Búfer lleno'); await fin(); assert.match(await main(), /ciclos parada la CPU/); assert.ok(await p.locator('#c-buf-palabras').isEnabled());
    await p.locator('#c-buf-mezcla').uncheck(); assert.ok(await p.locator('#c-buf-palabras').isDisabled());
    await caso('Leer lo que aún no ha salido'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); assert.match(await p.locator('.relato').innerText(), /RAW/);
    assert.match(await main(), /72[\s\S]*ciclos esperando la línea entera[\s\S]*52[\s\S]*reinicio temprano[\s\S]*44[\s\S]*palabra crítica/);
    await caso('Dos fallos y un acierto'); assert.match(await main(), /10\s+ciclos hasta tener todos los datos/);
    await caso('La misma, bloqueante'); assert.match(await main(), /19\s+ciclos hasta tener todos los datos/);
    await p.locator('#c-nob-seq').fill('xyz'); assert.match(await p.locator('.error').innerText(), /A \(acierto\) y F/);
  });
  await prueba('compilador: cambia de transformación y enseña solo sus campos', async () => {
    await ve('sim-compilador'); assert.ok(await p.locator('#c-opt-filas').isVisible()); assert.ok(await p.locator('#c-opt-bloque').isHidden()); for (let i = 0; i < 5; i++) await p.keyboard.press('ArrowRight'); assert.equal(await p.locator('.mapa i.h, .mapa i.x').count() > 4, true); await fin(); assert.equal(await p.locator('.dos .mapa').nth(0).locator('i.x').count(), 8, 'antes: fallan las 8 casillas dibujadas'); assert.equal(await p.locator('.dos .mapa').nth(1).locator('i.x').count(), 4, 'después: una de cada 16'); await foto(p, 'compilador-paso5');
    await p.locator('#c-opt-que').selectOption('bloques'); assert.ok(await p.locator('#c-opt-bloque').isVisible()); assert.ok(await p.locator('#c-opt-filas').isHidden()); assert.match(await p.locator('main pre').nth(1).innerText(), /jj \+= 8/);
    await p.locator('#c-opt-bloque').fill('99'); assert.match(await p.locator('.error').innerText(), /entre 1 y 32/);
    await p.locator('#c-opt-bloque').fill('4'); await p.locator('#c-opt-vias').selectOption('20'); assert.match(await p.locator('.error').innerText(), /La caché/);
  });
  const sinError = async q => assert.equal(await p.locator('main .error').count(), 0, q);
  const conError = async q => assert.equal(await p.locator('main .error').count(), 1, q);
  await prueba('un valor no válido en un campo oculto o apagado no bloquea: tiempo medio y CPI', async () => {
    await ve('sim-tiempo'); await p.locator('#c-tma-niv').selectOption('3'); await p.locator('#c-tma-t3').fill('abc'); await conError('L3 visible'); await p.locator('#c-tma-niv').selectOption('2'); await sinError('L3 oculta');
    assert.equal(await p.locator('#c-tma-t3').inputValue(), 'abc'); await p.locator('#c-tma-niv').selectOption('3'); await conError('L3 vuelve a verse');
    await ve('sim-tiempo'); await p.locator('#c-cpi-alm').evaluate(e => { e.closest('details').open = true; }); await p.locator('#c-cpi-alm').fill('10'); await p.locator('#c-cpi-penE').fill('abc'); await conError('penE activa'); await p.locator('#c-cpi-alm').fill('0'); await sinError('penE apagada');
    await ve('sim-tiempo'); await p.locator('#c-esc-bufer').check(); await p.locator('#c-esc-tBuf').evaluate(e => { e.closest('details').open = true; }); await p.locator('#c-esc-tBuf').fill('x'); await conError('búfer activo'); await p.locator('#c-esc-bufer').uncheck(); await sinError('sin búfer');
  });
  await prueba('en escrituras se apagan el tiempo del búfer y las líneas sucias cuando no cuentan', async () => {
    await ve('sim-tiempo'); const est = async () => [await p.locator('#c-esc-tBuf').isDisabled(), await p.locator('#c-esc-sucias').isDisabled()];
    assert.deepEqual(await est(), [true, true]); await p.locator('#c-esc-bufer').check(); assert.deepEqual(await est(), [false, true]);
    await p.locator('#c-esc-politica').selectOption('wb'); assert.deepEqual(await est(), [true, false]); await p.locator('#c-esc-bufer').uncheck(); assert.deepEqual(await est(), [true, false]);
  });
  await prueba('un valor no válido en un campo oculto o apagado no bloquea: los demás simuladores', async () => {
    await ve('sim-compilador'); await p.locator('#c-opt-que').selectOption('bloques'); await p.locator('#c-opt-bloque').fill('abc'); await conError('bloque visible'); await p.locator('#c-opt-que').selectOption('intercambio'); await sinError('bloque oculto');
    await ve('sim-cache'); await p.locator('#c-cac-vias').selectOption('2'); await p.locator('#c-cac-reemplazo').selectOption('azar'); await p.locator('details.mas > summary').click(); await p.locator('#c-cac-semilla').fill('x'); await conError('semilla activa'); await p.locator('#c-cac-reemplazo').selectOption('lru'); await sinError('semilla apagada');
    await ve('sim-bufer'); await p.locator('#c-buf-mezcla').check(); await p.locator('#c-buf-palabras').fill('x'); await conError('palabras activas'); await p.locator('#c-buf-mezcla').uncheck(); await sinError('palabras apagadas');
    await ve('sim-bucles'); await p.locator('details.mas > summary').click(); await p.locator('#c-buc-base').fill('zzz'); await conError('base activa'); await p.locator('#arr-buc').fill('nube px:8 py:8 pz:8 masa:8 @0x2000'); await sinError('base apagada');
  });
  await prueba('un error en un parámetro plegado abre «Más parámetros»', async () => { await ve('sim-cache'); await p.locator('#c-cac-bits').evaluate(e => { e.value = '99'; e.dispatchEvent(new Event('input')); }); await conError('bits'); assert.ok(await p.locator('#c-cac-bits').isVisible()); });
  await prueba('la nota del caso se quita al editar un valor y vuelve al pulsar el caso', async () => {
    for (const [s, edita] of [['campos', () => p.locator('#c-dir-dir').fill('0x10')], ['cache', () => p.locator('#acc-cac').fill('R 0')], ['bucles', () => p.locator('#c-buc-N').fill('64')], ['bufer', () => p.locator('#ops-buf').fill('W 8')], ['compilador', () => p.locator('#c-opt-linea').fill('32')]]) {
      await ve('sim-' + s); const n = p.locator('main .casos + p.nota').first(), antes = await n.innerText(); await edita(); assert.match(await n.innerText(), /Has cambiado el caso/, s);
      await p.locator('main .casos button').first().click(); assert.equal(await n.innerText(), antes, s);
    }
  });
  await prueba('write-through: la nota y las cifras dicen lo mismo', async () => { await ve('sim-cache'); for (const [n, esc] of [['Write-back', 16], ['Write-through', 32]]) { await caso(n); await fin(); const t = await p.locator('.cifras').innerText(); assert.match(t, /48\s+bytes leídos/); assert.match(t, new RegExp(esc + '\\s+bytes escritos')); } assert.match(await main(), /80 B frente a 64/); });
  await prueba('compilador: cuando la transformación empeora lo dice', async () => { await ve('sim-compilador'); await caso('Fusión usando un solo campo'); await fin(); const t = await main(); assert.match(t, /×2\s+el doble de fallos/); assert.doesNotMatch(t, /veces menos fallos/); await caso('Intercambio de bucles'); await fin(); assert.match(await main(), /×16\s+veces menos fallos/); });
  await prueba('avisos en dos tablas, y e42b sin «ojo con la solución oficial»', async () => {
    await ve('avisos'); assert.deepEqual(await p.locator('main h2').allInnerTexts(), ['Soluciones oficiales que conviene revisar', 'Aclaraciones: no son errores', 'Suposiciones de los simuladores']);
    const t = async i => p.locator('main table').nth(i).innerText();
    for (const x of ['Junio 2026 · C9', 'Junio 2026 · C8', 'Enero 2026 · C8', 'Enero 2026 · C9', 'ej. 2', 'L4_2 · 10', 'recuadro de la TLB', '3 fallos y un acierto']) assert.ok((await t(0)).includes(x), x);
    for (const x of ['E4_2 · ej. 2.3', 'L4_4 · 5', 'L4_4 · 7', 'Junio 2026 · C2']) { assert.ok((await t(1)).includes(x), x); assert.ok(!(await t(0)).includes(x), x); }
    const sol = async id => { await ve('ejercicios'); const a = p.locator('#ej-' + id); await a.getByRole('button', { name: 'Ver la solución' }).click(); return { n: await a.locator('.aviso').count(), t: await a.locator('.sol').innerText() }; };
    const b = await sol('e42b'); assert.equal(b.n, 0); assert.match(b.t, /2,4 ns[\s\S]*3,36 ns/);
    assert.match((await sol('ene26c8')).t, /Total de fallos L2 = 1024/); assert.match((await sol('jun26c9')).t, /3\/4/);
    const e = await sol('e43b'); for (const x of ['13/32', '5/64', '27/56', '5/27', 'escribe qué accesos cuentas']) assert.ok(e.t.includes(x), x); assert.ok(!e.t.includes('que hacía falta'));
    assert.match((await sol('e44b')).t, /boletín resuelto de recorridos de código/);
  });
  await prueba('e41c acepta la etiqueta en hexadecimal y en binario', async () => { await ve('ejercicios'); for (const v of ['935', '3A7', '0x3A7', '001110100111', '0011 1010 0111']) { await p.locator('#r-e41c-2').fill(v); await p.locator('#ej-e41c').getByRole('button', { name: 'Corregir' }).click(); assert.equal(await p.locator('#r-e41c-2 ~ small').innerText(), 'Correcto', v); } await p.locator('#r-e41c-2').fill('3A6'); await p.locator('#ej-e41c').getByRole('button', { name: 'Corregir' }).click(); assert.equal(await p.locator('#r-e41c-2 ~ small').innerText(), 'Revisa este valor'); });
  await prueba('los códigos usan nombres propios y el simulador también', async () => {
    await ve('ejercicios'); for (const x of (await p.getByRole('button', { name: 'Ver la solución' }).all()).reverse()) await x.click(); const t = await main();
    assert.doesNotMatch(t, /struct point|struct entry|struct pixel|maxdist|double a\[max\]|void f\(/); for (const x of ['struct Particula', 'struct Canal', 'struct Tono', 'void acumula']) assert.ok(t.includes(x), x);
    await ve('sim-compilador'); for (const [c, re] of [['Fusión de arrays, L1 directa', /struct Ficha/], ['Fusión de bucles', /int area\[32\]/], ['Acceso por bloques', /acc \+= izq\[i\]\[k\] \* der\[k\]\[j\]/], ['Intercambio de bucles', /img\[fil\]\[col\]/]]) { await caso(c); assert.match((await p.locator('main pre').allInnerTexts()).join('\n'), re, c); }
  });
  await prueba('huecos: sinónimos de la revisión', async () => {
    for (const [u, sol, vals] of [[5, 'esperar', ['pararse', 'detenerse']], [5, 'RAW', ['lectura después de escritura']], [6, 'mucho', ['bastante', 'notablemente']], [12, 'juntos', ['al mismo tiempo', 'simultáneamente']], [12, 'algunos', ['unos', 'pocos', 'varios']]]) for (const v of vals) {
      await ve('teoria-' + u); await p.getByRole('button', { name: 'Repaso' }).click();
      const k = await p.evaluate(([i, s]) => AE.teoria04[i].bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])]).flatMap(f => [...f[0].matchAll(/\[\[(.+?)\]\]/g)].map(x => x[1].split('|')[0])).indexOf(s), [u - 1, sol]);
      assert.ok(k >= 0, sol); await p.locator('.hueco input').nth(k).fill(v); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.ok').count(), 1, `${sol}: ${v}`);
    }
    await p.getByRole('button', { name: 'Estudio' }).click();
  });
  await prueba('teoría añadida y deducción marcada', async () => { const t = []; for (const u of [1, 8, 9, 10]) { await ve('teoria-' + u); t.push(await main()); } assert.match(t[0], /suele tener más vías/); assert.match(t[1], /Deducción: para que funcione/); assert.match(t[2], /alargan la latencia de cada acceso/); assert.match(t[2], /anotar las peticiones pendientes/); assert.match(t[3], /Comparar las direcciones tiene un coste/); });
  await prueba('las rutas de los ejercicios desde Avisos llevan al ejercicio', async () => { await ve('avisos'); const hs = await p.locator('main td a').evaluateAll(a => a.map(x => x.getAttribute('href'))); assert.ok(hs.length >= 6); for (const x of hs) { await ve(x.slice(1)); assert.equal(await p.locator('#ej-' + x.split('-')[1]).count(), 1, x); } });
  await prueba('todos los ejercicios: la respuesta esperada se da por buena y la solución se abre', async () => {
    await p.goto(base + '/index.html'); await p.evaluate(() => localStorage.clear()); await ve('ejercicios'); const n = await p.locator('.ejer').count(); assert.equal(n, 19);
    const R = await p.evaluate(() => AE.ejercicios04().map(e => ({ id: e.id, r: (e.campos || []).map(c => typeof c.r === 'number' ? String(c.r).replace('.', ',') : [].concat(c.r)[0]) })));
    for (const e of R) { const a = p.locator('#ej-' + e.id); for (const [i, v] of e.r.entries()) { const c = p.locator(`#r-${e.id}-${i}`); (await c.evaluate(x => x.tagName)) === 'SELECT' ? await c.selectOption(v) : await c.fill(v); } await a.getByRole('button', { name: 'Corregir' }).click(); assert.equal(await a.locator('.resp .si').count(), e.r.length, e.id); await a.getByRole('button', { name: 'Ver la solución' }).click(); assert.ok((await a.locator('.sol').innerText()).length > 40, e.id); }
    if (out) await p.locator('#ej-jun26c9').screenshot({ path: `${out}/ejercicio.png` });
  });
  await prueba('las tablas por bucle de las soluciones son del tamaño del enunciado', async () => { await ve('ejercicios'); const a = p.locator('#ej-e43a'); await a.getByRole('button', { name: 'Ver la solución' }).click(); const t = await a.locator('.sol').innerText(); assert.match(t, /4\.?194\.?304\s+393\.?216\s+393\.?216\s+393\.?216/); assert.match(t, /3\.?145\.?728\s+262\.?144\s+262\.?144\s+262\.?144/); });
  await prueba('respuestas en otros formatos, mal puestas y las oficiales', async () => {
    await ve('ejercicios'); const pon = async (id, i, v) => { await p.locator(`#r-${id}-${i}`).fill(v); await p.locator('#ej-' + id).getByRole('button', { name: 'Corregir' }).click(); return p.locator(`#r-${id}-${i} ~ small`).innerText(); };
    assert.equal(await pon('e41a', 0, '0011 1010 0111 1100'), 'Correcto'); assert.equal(await pon('e41a', 3, '0x3a7'), 'Correcto'); assert.equal(await pon('e41a', 5, '0x0E'), 'Correcto'); assert.equal(await pon('e41a', 5, '15'), 'Revisa este valor');
    assert.equal(await pon('e43a', 1, '8,93 %'), 'Correcto'); assert.equal(await pon('e43a', 1, '0,0893'), 'Correcto'); assert.equal(await pon('e43a', 1, '5/64'), 'Revisa este valor');
    assert.equal(await pon('jun26c9', 1, '100 %'), 'Correcto'); assert.match(await pon('jun26c9', 1, '1/4'), /solución oficial/); assert.match(await pon('jun26c9', 2, '3/128'), /solución oficial/); assert.equal(await pon('jun26c9', 2, '3/32'), 'Correcto');
  });
  await prueba('test: 15 preguntas, explicación y repetir falladas', async () => { await ve('test'); assert.equal(await p.locator('.preg').count(), 15); await p.locator('.preg').nth(0).locator('input[value="1"]').check(); for (let i = 1; i < 15; i++) await p.locator('.preg').nth(i).locator('input[value="0"]').check(); assert.equal(await p.locator('.expl').count(), 15); await foto(p, 'test-hecho'); await p.getByRole('button', { name: /Repetir las 1/ }).click(); assert.equal(await p.locator('.preg').count(), 1); });
  await prueba('en las preguntas la correcta no es siempre la más larga', async () => { const n = await p.evaluate(() => AE.preguntas04.filter(q => q.o.every((o, i) => i === q.c || o.length < q.o[q.c].length)).length); assert.ok(n <= 6, `${n} de 15`); });
  await prueba('progreso en la portada: el total coincide con lo que se puede completar', async () => {
    await p.goto(base + '/index.html'); assert.match(await p.locator('#webs').innerText(), /[1-9]\d? % completado/);
    await ve('ejercicios'); const tot = await p.evaluate(() => AE.teoria04.length + AE.ejercicios04().filter(e => e.campos).length + 1); assert.equal(tot, 33);
    await p.evaluate(() => { const v = {}; AE.teoria04.forEach((_, i) => v['teoria-' + (i + 1)] = 1); AE.ejercicios04().forEach(e => v['ej-' + e.id] = 1); v.test = 1; AE.guardar('prog.04', v); });
    await p.goto(base + '/index.html'); assert.match(await p.locator('#webs li').nth(3).innerText(), /100 % completado/); await p.evaluate(() => localStorage.clear());
  });
  await prueba('contraste del color del tema en claro y oscuro', async () => {
    for (const t of ['light', 'dark']) {
      const q = await nueva(1000, 700, t); await q.goto(u + '#inicio'); await q.waitForSelector('a.boton.pri');
      const c = await q.evaluate(() => {
        const L = s => { const [r, g, b] = s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
        const k = (a, b) => (Math.max(L(a), L(b)) + .05) / (Math.min(L(a), L(b)) + .05), css = e => getComputedStyle(document.querySelector(e));
        const enlace = document.createElement('a'); enlace.href = '#'; document.querySelector('main').append(enlace);
        return [k(css('a.boton.pri').color, css('a.boton.pri').backgroundColor), k(getComputedStyle(enlace).color, css('body').backgroundColor), k(css('.pest a[aria-current]').borderBottomColor, css('.cab').backgroundColor)];
      });
      assert.ok(c[0] >= 4.5 && c[1] >= 4.5 && c[2] >= 3, `${t}: ${c.map(x => x.toFixed(2))}`); await q.context().close();
    }
  });
  await prueba('abierta como archivo, sin servidor', async () => { const q = await nueva(1100, 800); await q.goto('file://' + raiz + '/temas/04-cache/index.html#sim-bucles'); await q.getByRole('button', { name: 'Ir al final' }).click(); assert.equal(await q.locator('.cifras .clave b').first().innerText(), '1/4'); await q.goto('file://' + raiz + '/temas/04-cache/index.html#ejercicios'); await q.waitForSelector('.ejer'); assert.equal(await q.locator('.ejer').count(), 19); });
  }
  await b.close(); srv.close();
  console.log(`${ok} pruebas bien, ${fallos.length} fallos`); fallos.forEach(f => console.log(' ✗ ' + f)); process.exit(fallos.length ? 1 : 0);
})();
