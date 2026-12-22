/* Recorre la web 06 en Chromium: consola limpia, sin desbordes, y prueba cada parte como lo haría una persona.
   Uso: node pruebas/navegador-06.js rutas|funciones [carpeta de capturas] */
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const raiz = path.join(__dirname, '..'), parte = process.argv[2], out = process.argv[3];
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipo[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise(s => srv.once('listening', s));
  const base = `http://127.0.0.1:${srv.address().port}`, u = base + '/temas/06-infraestructuras/index.html', b = await chromium.launch(), fallos = []; let ok = 0;
  const prueba = async (n, f) => { try { await f(); ok++; } catch (e) { fallos.push(`${n}: ${e.message.split('\n').slice(0, 9).join(' ')}`); } };
  const nueva = async (w, h, tema) => { const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema || 'light' }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => fallos.push('error de página: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url || '')) fallos.push('consola: ' + m.text()); }); return p; };
  const p = await nueva(1280, 900), ve = async h => { await p.goto(u + '#' + h); await p.reload(); await p.waitForSelector('main h1, main h2'); }, foto = async (q, n) => out && q.screenshot({ path: `${out}/${n}.png` });
  const cifra = () => p.locator('.cifras .clave b:visible').first().innerText(), texto = () => p.locator('main').innerText();
  const boton = n => p.getByRole('button', { name: n, exact: true }), final = () => p.locator('button[title="Ir al final"]:visible').first().click();
  const SIM = ['raid', 'disco', 'bus', 'elegir', 'matriz', 'simd', 'energia'], RUT = ['inicio', ...Array.from({ length: 12 }, (_, i) => 'teoria-' + (i + 1)), ...SIM.map(s => 'sim-' + s), 'ejercicios', 'test', 'avisos'];
  const ancho = q => q.evaluate(() => { const W = document.documentElement.clientWidth; return document.documentElement.scrollWidth > W + 1 ? [...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('.rueda,pre,.pest,.unidades')).slice(0, 3).map(e => e.tagName + '.' + e.getAttribute('class')) : []; });

  if (parte !== 'funciones') await Promise.all([[1280, 'light'], [1280, 'dark'], [720, 'light'], [720, 'dark'], [390, 'light'], [390, 'dark']].map(async ([w, t]) => {
    const q = await nueva(w, 850, t);
    for (const r of RUT) { await q.goto(u + '#' + r); await q.waitForTimeout(80); await prueba(`desborde ${r} a ${w}px ${t}`, async () => assert.deepEqual(await ancho(q), [])); if (w !== 720 && (w === 390) === (t === 'dark')) await foto(q, `${r}-${w}`); }
    await q.context().close();
  }));

  if (parte !== 'rutas') {
  await prueba('cada frase de teoría tiene fuente', async () => { await ve('teoria-1'); const n = await p.evaluate(() => AE.teoria06.flatMap(x => x.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])])).filter(f => !/ · /.test(f[1] || '')).length); assert.equal(n, 0); });
  await prueba('modo Repaso: acierto, variante, fallo y unidad terminada', async () => {
    await ve('teoria-10'); await p.getByRole('button', { name: 'Repaso' }).click(); assert.ok(await p.locator('.hueco input').count() > 15);
    await p.locator('.hueco input').first().fill('STRIPPING'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.ok').count(), 1);
    await p.locator('.hueco input').first().fill('nada'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.no').count(), 1); await foto(p, 'repaso');
    while (await p.locator('.hueco button').count()) await p.locator('.hueco button').first().click(); assert.match(await p.locator('.barra-modo').innerText(), /Unidad terminada/); await p.getByRole('button', { name: 'Estudio' }).click(); assert.ok(await p.locator('mark').count() > 15);
  });
  await prueba('cada respuesta de hueco se acepta a sí misma y a sus variantes', async () => {
    for (let i = 1; i <= 12; i++) {
      await ve('teoria-' + i); await p.getByRole('button', { name: 'Repaso' }).click();
      const mal = await p.evaluate(i => { const u = AE.teoria06[i - 1], hs = u.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])]).flatMap(f => [...f[0].matchAll(/\[\[(.+?)\]\]/g)].map(x => x[1])); const mal = []; hs.forEach((h, k) => { const inp = [...document.querySelectorAll('.hueco')][k].querySelector('input'); const ops = h.split('|'); inp.value = ops[ops.length - 1]; inp.dispatchEvent(new Event('blur')); if (inp.isConnected) mal.push(h); }); return mal; }, i);
      assert.deepEqual(mal, []);
    }
    await p.getByRole('button', { name: 'Estudio' }).click();
  });

  await prueba('portada: romper un disco recalcula sus bloques', async () => { await ve('inicio'); const antes = await p.locator('.disco').nth(1).locator('.bq span').allInnerTexts(); await boton('Disco 2').click(); assert.deepEqual(await p.locator('.disco').nth(1).locator('.bq span').allInnerTexts(), antes); assert.match(await texto(), /recalculado/); });

  await prueba('RAID: el caso de clase, paso a paso, sin adelantar el recuento', async () => {
    await ve('sim-raid'); assert.equal(await p.locator('.cifras .clave').count(), 0); assert.match(await p.locator('.pasos output').innerText(), /0\/5/);
    for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight'); assert.match(await p.locator('.relato').innerText(), /PN = \(BA ⊕ BN\) ⊕ PA/); await foto(p, 'raid-paso3');
    await final(); assert.equal(await cifra(), '4'); assert.equal(await p.locator('.disco').nth(1).locator('.bq span').first().innerText(), '255');
  });
  await prueba('RAID: todos los casos preparados', async () => {
    await ve('sim-raid');
    for (const [n, v] of [['RAID 4: leer con un disco roto', '2'], ['RAID 5: escribir en un disco roto', '4'], ['RAID 6: dos discos rotos', null], ['RAID 10 con 4 discos', null], ['RAID 0+1 con 4 discos', null], ['RAID 3: una franja entera', '3'], ['RAID 0: sin redundancia', '0']]) {
      await boton(n).click(); assert.equal(await p.locator('.error').count(), 0, n); await final(); if (v) assert.equal(await cifra(), v, n);
      if (/reconstruir|RAID 6|RAID 10|0\+1/.test(n)) { assert.match(await texto(), /bloques sin recuperar/, n); assert.equal(await p.locator('.disco.roto').count(), 0, n); }
    }
    assert.match(await texto(), /Perdido/); await foto(p, 'raid0');
  });
  await prueba('RAID: la operación hecha se conserva y romper discos cambia el estado', async () => {
    await ve('sim-raid'); await final(); await p.locator('#raid-op').selectOption('leer'); await final(); assert.equal(await cifra(), '1'); assert.match(await texto(), /Resultado leído: 255/);
    await boton('Romper el disco 2').click(); await final(); assert.equal(await cifra(), '2'); assert.match(await texto(), /A salvo/);
    await boton('Romper el disco 1').click(); assert.match(await texto(), /Perdidos/); await p.locator('#raid-op').selectOption('reconstruir'); await final(); assert.match(await texto(), /está perdido|bloques sin recuperar/);
    await boton('Reiniciar los discos').click(); assert.equal(await p.locator('.disco.roto').count(), 0);
    await boton('Romper el disco 1').click(); await boton('Romper el disco 2').click(); await p.locator('#raid-op').selectOption('reconstruir'); await final(); await p.locator('#raid-op').selectOption('leer'); assert.match(await texto(), /Perdidos\s+datos: quedan bloques sin recuperar/); await final(); assert.equal(await cifra(), '0'); assert.match(await texto(), /se perdió/);
    await p.locator('#raid-op').selectOption('escribir'); await final(); assert.match(await texto(), /ha perdido datos/);
  });
  await prueba('RAID: todos los niveles y mensajes de error', async () => {
    await ve('sim-raid');
    for (const [k, n] of [['0', 2], ['1', 2], ['3', 4], ['4', 4], ['5', 4], ['6', 4], ['10', 4], ['01', 4]]) { await p.locator('#c-raid-n').fill(String(n)); await p.locator('#c-raid-nivel').selectOption(k); await p.locator('#c-raid-bloques').fill('1 2 3 4 5 6'); assert.equal(await p.locator('.error').count(), 0, k + ' ' + await p.locator('main .error').allInnerTexts()); assert.equal(await p.locator('.disco').count(), n, k); }
    await p.locator('#c-raid-nivel').selectOption('10'); await p.locator('#c-raid-n').fill('5'); assert.match(await p.locator('.error').innerText(), /par/);
    await p.locator('#c-raid-n').fill('4'); await p.locator('#c-raid-bloques').fill('999'); assert.match(await p.locator('.error').innerText(), /no es un byte/);
    await p.locator('#c-raid-bloques').fill('1 2 3'); await p.locator('#raid-bloque').fill('40'); assert.match(await p.locator('.error').innerText(), /El bloque va de/);
    await p.locator('#raid-bloque').fill('0'); assert.equal(await p.locator('.error').count(), 0);
    await p.locator('#c-raid-nivel').selectOption('3'); await p.locator('#raid-op').selectOption('escribir'); await p.locator('#raid-valor').fill('1'); assert.match(await p.locator('.error').innerText(), /3 bytes/);
  });
  await prueba('RAID: tabla de combinaciones y casilla de 0+1', async () => {
    await ve('sim-raid'); await boton('RAID 0+1 con 4 discos').click(); await p.getByText('Ver las combinaciones una a una').click(); const fila = () => p.locator('table tbody tr').nth(1).innerText();
    assert.match(await fila(), /^2\s+6\s+2\s+4/); await p.locator('details.mas summary').first().click(); await p.locator('#c-raid-mezcla').check(); assert.match(await fila(), /^2\s+6\s+4\s+2/);
  });

  await prueba('disco: casos, fases y cifra solo al final', async () => {
    await ve('sim-disco'); assert.equal(await p.locator('.cifras .clave').count(), 1, 'solo la comparación'); assert.doesNotMatch(await p.locator('.fte').first().innerText(), /3 ms/);
    await final(); assert.equal(await cifra(), '7,3 ms'); await foto(p, 'disco');
    await boton('En la misma pista').click(); await final(); assert.equal(await cifra(), '4,183 ms');
    for (const n of ['De un extremo a otro', 'Fichero grande', 'Gira más deprisa']) { await boton(n).click(); await final(); assert.equal(await p.locator('.error').count(), 0, n); }
    await p.locator('#c-dis-a').fill('5000'); assert.match(await p.locator('.error').innerText(), /pistas van de 0/); await p.locator('#c-dis-a').fill('10'); await p.locator('#c-dis-rpm').fill('0'); assert.match(await p.locator('.error').innerText(), /desde 1/);
  });
  await prueba('bus: triestados, envío y recepción, árbitro y ancho', async () => {
    await ve('sim-bus'); assert.match(await texto(), /Transmite CPU/); await p.locator('#bus-t1').check(); assert.match(await texto(), /Conflicto/); await foto(p, 'bus-conflicto'); await p.locator('#bus-t0').uncheck(); await p.locator('#bus-t1').uncheck(); assert.match(await texto(), /Bus libre/); await p.locator('#bus-v0').fill('12'); assert.match(await p.locator('.error').innerText(), /ceros y unos/);
    await boton('Envío y recepción').click(); await final(); assert.match(await texto(), /Liberar el bus/); await p.locator('#c-tra-tipo').selectOption('envio'); await p.keyboard.press('Tab'); await final(); assert.match(await p.locator('.pasos output:visible').innerText(), /4\/4/);
    await boton('Arbitraje').click(); assert.match(await p.locator('.pasos output:visible').innerText(), /0\/6/); await p.locator('h2').first().click(); await p.keyboard.press('ArrowRight'); assert.match(await p.locator('.pasos output:visible').innerText(), /1\/6/); await p.locator('#c-arb-pol').selectOption('turno'); await final(); assert.match(await texto(), /CPU 6 · Memoria 5 · E\/S 3/);
    await boton('Ancho de banda').click(); assert.equal(await cifra(), '400 MB/s');
  });
  await prueba('elegir: requisitos de uno en uno, acierto, fallo y los diez casos', async () => {
    await ve('sim-elegir'); assert.equal(await p.locator('.reqs li.tapado').count(), 4); await p.locator('button[title^="Paso siguiente"]').click(); assert.equal(await p.locator('.reqs li.tapado').count(), 3);
    await p.locator('.opciones button', { hasText: /^CPU$/ }).click(); assert.match(await texto(), /No encaja: CPU/); await p.locator('.opciones button', { hasText: /^DSP$/ }).click(); assert.match(await texto(), /Sí: DSP/); assert.match(await texto(), /1 de 10/); await foto(p, 'elegir');
    const casos = await p.evaluate(() => AE.m.casos06.CASOS.map(c => [c.t, AE.m.casos06.OPCIONES[c.bien[0]][0]]));
    for (const [t, o] of casos) { await boton(t).click(); await p.locator('.opciones button', { hasText: new RegExp('^' + o.replace('/', '\\/') + '$') }).click(); assert.match(await texto(), /Sí: /, t); }
    assert.match(await texto(), /10 de 10/);
  });
  await prueba('array sistólico: resultado, ciclos y errores', async () => {
    await ve('sim-matriz'); assert.equal(await p.locator('.cifras .clave').count(), 0); await final(); assert.equal(await cifra(), '4'); assert.match(await texto(), /19\s+22/); assert.match(await texto(), /43\s+50/);
    for (const [n, c] of [['3×3 por 3×3', '7'], ['2×3 por 3×2', '5'], ['4×4 por la identidad', '10']]) { await boton(n).click(); await final(); assert.equal(await cifra(), c, n); }
    await boton('3×3 por 3×3').click(); for (let i = 0; i < 3; i++) await p.locator('button[title^="Paso siguiente"]').click(); await foto(p, 'matriz');
    await p.locator('#mat-b').fill('1 2'); assert.match(await p.locator('.error').innerText(), /No se pueden multiplicar/); await p.locator('#mat-b').fill('a'); assert.match(await p.locator('.error').innerText(), /solo números/);
  });
  await prueba('SIMD: casos y controles', async () => {
    await ve('sim-simd');
    for (const [n, c] of [['Escalar', '12'], ['SIMD de 128 bits', '3'], ['SIMD de 256 bits', '2'], ['Mismo registro, 8 bits', '1'], ['MIMD de 4 núcleos', '3'], ['MIMD y SIMD', '1']]) { await boton(n).click(); await final(); assert.equal(await cifra(), c, n); }
    await p.locator('#c-simd-a').fill('1 2'); assert.match(await p.locator('.error').innerText(), /mismo número/); await p.locator('#c-simd-b').fill('1,5 2'); assert.equal(await p.locator('.error').count(), 0); await final(); assert.match(await texto(), /2,5/);
  });
  await prueba('energía: cifra, cambio de intervalo y error', async () => {
    await ve('sim-energia'); assert.equal(await cifra(), 'TPU y NPU'); const antes = await texto(); await p.locator('#c-ene-punto').selectOption('min'); assert.notEqual(await texto(), antes); await p.getByLabel('TOPS por vatio de TPU').fill('30'); assert.equal(await cifra(), 'TPU'); await p.getByLabel('Vatios de GPU').fill('0'); assert.match(await p.locator('.error').innerText(), /fila de GPU/);
  });

  await prueba('todos los ejercicios: la respuesta esperada se da por buena y la solución se abre', async () => {
    await ve('ejercicios'); const n = await p.locator('.ejer').count(); assert.ok(n >= 14 && n <= 18);
    const Rs = await p.evaluate(() => AE.ejercicios06().map(e => ({ id: e.id, r: e.campos.map(c => Array.isArray(c.r) ? c.r[0] : typeof c.r === 'number' ? String(c.r).replace('.', ',') : c.r) })));
    for (const e of Rs) { const a = p.locator('#ej-' + e.id); for (const [i, v] of e.r.entries()) { const c = p.locator(`#r-${e.id}-${i}`); (await c.evaluate(x => x.tagName)) === 'SELECT' ? await c.selectOption(String(v)) : await c.fill(String(v)); } await a.getByRole('button', { name: 'Corregir' }).click(); assert.equal(await a.locator('.resp .si').count(), e.r.length, e.id); await a.getByRole('button', { name: 'Ver la solución' }).click(); assert.ok((await a.locator('.sol').innerText()).length > 40, e.id); }
    await p.locator('#r-paridad-0').fill('11000100'); await p.locator('#ej-paridad').getByRole('button', { name: 'Corregir' }).click(); assert.equal(await p.locator('#ej-paridad .si').count(), 3);
    await p.locator('#r-acceso-0').fill('99'); await p.locator('#ej-acceso').getByRole('button', { name: 'Corregir' }).click(); assert.equal(await p.locator('#ej-acceso .no').count(), 1);
    if (out) await p.locator('#ej-escrituras').screenshot({ path: `${out}/ejercicio.png` });
    await boton('RAID').click(); assert.equal(await p.locator('.ejer').count(), 6);
  });
  await prueba('test: 15 preguntas, explicación y repetir falladas', async () => { await ve('test'); assert.equal(await p.locator('.preg').count(), 15); await p.locator('.preg').nth(0).locator('input[value="1"]').check(); for (let i = 1; i < 15; i++) await p.locator('.preg').nth(i).locator('input[value="0"]').check(); assert.equal(await p.locator('.expl').count(), 15); await foto(p, 'test-hecho'); await p.getByRole('button', { name: /Repetir las 1/ }).click(); assert.equal(await p.locator('.preg').count(), 1); });
  await prueba('cambiar de sección suelta los controles de paso', async () => { await ve('sim-raid'); for (const s of ['sim-disco', 'sim-matriz', 'teoria-1', 'sim-bus', 'avisos']) { await p.goto(u + '#' + s); await p.keyboard.press('ArrowRight'); } assert.match(await texto(), /conviene revisar/); });
  await prueba('abierta como archivo, sin servidor', async () => { const q = await nueva(1100, 800); await q.goto('file://' + raiz + '/temas/06-infraestructuras/index.html#sim-matriz'); await q.locator('button[title="Ir al final"]').click(); assert.equal(await q.locator('.cifras .clave b').first().innerText(), '4'); });
  await prueba('controles de paso utilizables en móvil', async () => { const q = await nueva(390, 800, 'dark'); for (const s of ['raid', 'disco', 'matriz', 'simd', 'elegir']) { await q.goto(u + '#sim-' + s); await q.locator('button[title="Ir al final"]').click(); assert.deepEqual(await ancho(q), [], s); if (out) await q.screenshot({ path: `${out}/movil-${s}-final.png`, fullPage: true }); } });
  }
  await b.close(); srv.close();
  console.log(`${ok} pruebas bien, ${fallos.length} fallos`); fallos.forEach(f => console.log(' ✗ ' + f)); process.exit(fallos.length ? 1 : 0);
})();
