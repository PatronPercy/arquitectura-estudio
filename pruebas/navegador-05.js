/* Recorre la web 05 en Chromium: consola limpia, sin desbordes, y prueba cada parte como lo haría una persona.
   Uso: node pruebas/navegador-05.js rutas|funciones [carpeta de capturas] */
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const raiz = path.join(__dirname, '..'), parte = process.argv[2], out = process.argv[3];
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipo[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise(s => srv.once('listening', s));
  const base = `http://127.0.0.1:${srv.address().port}`, u = base + '/temas/05-multiprocesadores/index.html', b = await chromium.launch(), fallos = []; let ok = 0;
  const prueba = async (n, f) => { try { await f(); ok++; } catch (e) { fallos.push(`${n}: ${e.message.split('\n').slice(0, 9).join(' ')}`); } };
  const nueva = async (w, h, tema) => { const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema || 'light' }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => fallos.push('error de página: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url || '')) fallos.push('consola: ' + m.text()); }); return p; };
  const p = await nueva(1280, 900), ve = async h => { await p.goto(u + '#' + h); await p.reload(); await p.waitForSelector('main h1, main h2'); }, foto = async (q, n, op) => out && q.screenshot({ path: `${out}/${n}.png`, ...op });
  const boton = n => p.getByRole('button', { name: n, exact: true }).click(), fin = () => boton('Ir al final'), sig = () => p.getByRole('button', { name: 'Paso siguiente (flecha derecha)' }).click();
  const cifra = () => p.locator('.cifras .clave b').first().innerText(), main = () => p.locator('main').innerText();
  const SIM = ['msi', 'directorio', 'trafico', 'consistencia', 'cerrojos', 'barreras', 'ocurre'], RUT = ['inicio', ...Array.from({ length: 15 }, (_, i) => 'teoria-' + (i + 1)), ...SIM.map(s => 'sim-' + s), 'ejercicios', 'test', 'avisos'];
  const desborde = async (q, n) => prueba(`desborde ${n}`, async () => { const d = await q.evaluate(() => { const W = document.documentElement.clientWidth; return document.documentElement.scrollWidth > W + 1 ? [...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('.rueda,pre,.pest,.codigo')).slice(0, 3).map(e => e.tagName + '.' + (e.getAttribute('class') || '')) : []; }); assert.deepEqual(d, []); });

  if (parte !== 'funciones') for (const [w, t] of [[1280, 'light'], [390, 'dark'], [720, 'light'], [1280, 'dark'], [390, 'light']]) {
    const q = await nueva(w, 850, t);
    for (const r of RUT) {
      await q.goto(u + '#' + r); await q.waitForTimeout(40);
      await desborde(q, `${r} a ${w}px ${t}`);
      if (w !== 720 && !(w === 1280 && t === 'dark') && !(w === 390 && t === 'light')) await foto(q, `${r}-${w}`);
      if (r.startsWith('sim-')) { // también con los resultados a la vista
        if (r === 'sim-consistencia') { await q.getByRole('button', { name: 'Enumerar los resultados' }).click(); await q.getByRole('button', { name: 'Ver un orden' }).first().click(); }
        if (r === 'sim-ocurre') await q.getByRole('button', { name: 'Calcular las relaciones' }).click();
        await q.getByRole('button', { name: 'Ir al final' }).first().click(); await desborde(q, `${r} al final a ${w}px ${t}`);
        if (w !== 720) await foto(q, `${r}-fin-${w}-${t}`, { fullPage: true });
      }
      if (r === 'ejercicios') { const bs = q.getByRole('button', { name: 'Ver la solución' }); while (await bs.count()) await bs.first().click(); await desborde(q, `soluciones a ${w}px ${t}`); if (w !== 720) await foto(q, `soluciones-${w}-${t}`, { fullPage: true }); }
    }
    await q.context().close();
  }

  if (parte !== 'rutas') {
  await prueba('cada frase de teoría tiene fuente y hueco', async () => {
    await ve('teoria-1');
    const r = await p.evaluate(() => { const fs = AE.teoria05.flatMap(x => x.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])])); return { sin: fs.filter(f => !/ · /.test(f[1] || '')).map(f => f[0]), hueco: fs.filter(f => !/\[\[/.test(f[0])).map(f => f[0]), n: fs.length }; });
    assert.deepEqual(r.sin, []); assert.deepEqual(r.hueco, []); assert.ok(r.n > 150, String(r.n));
  });
  await prueba('las fuentes citan diapositivas que existen', async () => {
    const max = { L5_1: 24, L5_2: 19, L5_3: 26, L5_4: 21, L5_5: 13 };
    const malas = await p.evaluate(max => AE.teoria05.flatMap(x => x.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])])).map(f => f[1]).filter(s => { const m = s.match(/^(L5_\d) · (\d+)$/); return m ? +m[2] > max[m[1]] || +m[2] < 1 : /^L5/.test(s); }), max);
    assert.deepEqual(malas, []);
  });
  await prueba('cada hueco acepta su respuesta y todas sus variantes, y rechaza las que no tocan', async () => {
    await ve('teoria-1');
    const r = await p.evaluate(() => {
      const prueba = (hueco, valor) => { const d = AE.h('div', AE.frase('[[' + hueco + ']]', true, () => {})); document.body.append(d); const i = d.querySelector('input'); i.value = valor; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); const ok = !!d.querySelector('.hueco.ok'); d.remove(); return ok; };
      const frases = AE.teoria05.flatMap(x => x.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])])), malas = []; let n = 0;
      for (const f of frases) for (const m of f[0].match(/\[\[.+?\]\]/g)) { const h = m.slice(2, -2); for (const v of h.split('|')) { n++; if (!prueba(h, v)) malas.push(h + ' ← ' + v); } }
      const de = t => frases.find(f => f[0].includes(t))[0].match(/\[\[(.+?)\]\]/)[1];
      const no = [['El bucle repite mientras', 'constante'], ['El bucle repite mientras', 'siempre 1'], ['Poner SYNC tras cada acceso', 'consistencia total'], ['Poner SYNC tras cada acceso', 'global'], ['Poner SYNC tras cada acceso', 'total']].filter(([t, v]) => prueba(de(t), v));
      const si = [['B debe ver los', 'valores'], ['**Invalid**', 'recuperar'], ['**Orden de programa**', 'dirección']].filter(([t, v]) => !prueba(de(t), v));
      return { malas, no, si, n };
    });
    assert.deepEqual(r.malas, []); assert.deepEqual(r.no, []); assert.deepEqual(r.si, []); assert.ok(r.n > 450, String(r.n));
  });
  await prueba('modo Repaso: aciertos, fallos y variantes', async () => {
    for (let i = 1; i <= 15; i++) { await ve('teoria-' + i); if (i === 1) await boton('Repaso');
      const malos = await p.evaluate(i => AE.teoria05[i - 1].bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])]).flatMap(f => f[0].match(/\[\[.+?\]\]/g) || []).length - document.querySelectorAll('.hueco input').length, i); assert.equal(malos, 0, 'unidad ' + i);
      const xs = await p.evaluate(i => AE.teoria05[i - 1].bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])]).flatMap(f => f[0].match(/\[\[.+?\]\]/g) || []).map(s => s.slice(2, -2).split('|')), i);
      for (const [k, ops] of xs.entries()) { const inp = p.locator('.hueco').nth(k); await inp.locator('input').fill(ops[ops.length - 1].toUpperCase()); await inp.locator('input').press('Enter'); }
      assert.equal(await p.locator('.hueco.ok').count(), xs.length, 'unidad ' + i + ': ' + await p.locator('.hueco.no input').evaluateAll(e => e.map(x => x.value).join(' | ')));
    }
    await ve('teoria-5'); await p.locator('.hueco input').first().fill('nada'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.no').count(), 1); await foto(p, 'repaso');
    await boton('Estudio'); assert.ok(await p.locator('mark').count() > 10);
  });
  await prueba('MSI: los tres casos de examen', async () => {
    const espera = { 'Enero 2025 · P3': ['I', '--', 'M', 'X=1 Z=1', 'Invalidación'], 'Enero 2026 · C11': ['I', '--', 'M', 'v0=1 v1=2', 'Fallo de escritura'], 'Enero 2024 (E5_2)': ['S', 'A=10 B=10 C=20', 'S', 'A=10 B=10 C=20', 'Fallo de lectura'] };
    await ve('sim-msi');
    for (const [c, [e1, v1, e2, v2, m]] of Object.entries(espera)) {
      await boton(c); assert.equal(await p.locator('.cifras .clave').count(), 0, c); assert.equal(await p.locator('table.proto tbody tr').count(), 1);
      await sig(); assert.equal(await p.locator('table.proto tbody tr').count(), 2); await fin();
      const celdas = (await p.locator('table.proto tbody tr').last().locator('td').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim());
      assert.equal(celdas[1], e1, c); assert.ok(celdas[2].startsWith(v1), c + ' ' + celdas[2]); assert.equal(celdas[3], e2, c); assert.ok(celdas[4].startsWith(v2), c + ' ' + celdas[4]); assert.ok(celdas[6].startsWith(m), c + ' ' + celdas[6]);
    }
    await boton('Enero 2025 · P3'); for (let i = 0; i < 3; i++) await sig(); assert.ok(await p.locator('.diagrama .arista.on').count() >= 2); await foto(p, 'msi-paso3', { fullPage: true });
  });
  await prueba('MSI: compartición falsa frente a bloques distintos', async () => { await boton('Compartición falsa'); await fin(); const t = await p.locator('.cifras').innerText(); assert.match(t, /5\s*fallos de caché/); await boton('Bloques distintos'); await fin(); assert.match(await p.locator('.cifras').innerText(), /2\s*fallos de caché/); });
  await prueba('MSI: MESI, MOESI, tres procesadores y edición', async () => {
    await boton('Enero 2024 (E5_2)'); await p.locator('#c-protocolo').selectOption('MESI'); await sig(); assert.match(await p.locator('table.proto tbody tr').last().innerText(), /E/); await fin();
    await p.locator('#c-protocolo').selectOption('MOESI'); await p.locator('#msi-ops').fill('P1: sw 5, A\nP2: lw t2, A\nP3: lw t3, A'); await p.locator('#c-procesos').selectOption('3'); await fin(); assert.match(await p.locator('table.proto tbody tr').last().innerText(), /O/); assert.equal(await p.locator('table.proto thead th').count(), 9);
  });
  await prueba('MSI: errores claros', async () => {
    await p.locator('#msi-ops').fill('P1: cargar A'); assert.match(await p.locator('.error').innerText(), /línea 1/);
    await p.locator('#msi-ops').fill('P4: lw t1, A'); assert.match(await p.locator('.error').innerText(), /no existe/);
    await p.locator('#msi-ops').fill('P1: lw t1, A'); await p.getByText('Más parámetros').click(); await p.locator('#c-linea').fill('48'); assert.match(await p.locator('.error').innerText(), /potencia de 2/);
    await p.locator('#c-linea').fill('x'); assert.match(await p.locator('.error').innerText(), /número/); await p.locator('#c-linea').fill('64'); assert.equal(await p.locator('.error').count(), 0);
  });
  await prueba('MSI: rellenar la tabla a mano', async () => {
    await ve('sim-msi'); await boton('Enero 2026 · C11'); await boton('Rellenar la tabla');
    const fila = p.locator('table.proto:visible tbody tr').first(), s = fila.locator('select'), i = fila.locator('input');
    await s.nth(0).selectOption('S'); await s.nth(1).selectOption('I'); await s.nth(2).selectOption('Fallo de escritura'); await i.nth(0).fill('v0=0, v1=0'); await i.nth(1).fill('-'); await i.nth(2).fill('0 0');
    await boton('Corregir'); assert.equal(await p.locator('table.proto:visible td.si').count(), 5); assert.equal(await p.locator('table.proto:visible td.no').count(), 1);
    await boton('Ver la solución'); assert.match(await main(), /Solución del simulador/); assert.equal(await p.locator('table.proto:visible td.no').count(), 0); assert.equal(await p.locator('table.proto:visible td.si').count(), 24); await foto(p, 'msi-rellenar', { fullPage: true });
  });
  await prueba('MSI: rellenar con dos bloques', async () => { await ve('sim-msi'); await boton('Bloques distintos'); await boton('Rellenar la tabla'); await boton('Ver la solución'); assert.match(await main(), /Solución del simulador/); assert.equal(await p.locator('table.proto:visible .no').count(), 0); });
  await prueba('Enero 2025 P3: la opción oficial es solo «Acierto de escritura»', async () => {
    await ve('ejercicios'); const t = await p.locator('#r-ene25p3-0 option').allInnerTexts(); assert.ok(t.includes('Acierto de escritura') && !t.some(x => /sin invalidar/.test(x)), t.join());
    await p.locator('#r-ene25p3-0').selectOption({ label: 'Acierto de escritura' }); await p.locator('#ej-ene25p3').getByRole('button', { name: 'Corregir' }).click(); assert.match(await p.locator('#ej-ene25p3').innerText(), /solución oficial. Lee el aviso/);
  });
  await prueba('los ejercicios de directorio traen las reglas y «lw t1» da un mensaje', async () => {
    for (const id of ['dirpropio', 'jun26c12']) { await ve('ejercicios-' + id); const d = p.locator('#ej-' + id + ' details'); assert.equal(await d.count(), 1, id); await d.locator('summary').click(); assert.equal(await d.locator('.diagrama svg').count(), 2, id); }
    await foto(p.locator('#ej-jun26c12'), 'reglas-directorio');
    await ve('sim-directorio'); await p.locator('#dir-ops').fill('P1: lw t1'); assert.match(await p.locator('.error').innerText(), /falta la variable/);
  });
  await prueba('directorio', async () => {
    await ve('sim-directorio'); await fin();
    const t = (await p.locator('table.proto').nth(1).locator('tbody tr').allInnerTexts()).map(x => x.replace(/\s+/g, ' '));
    assert.match(t[2], /S \{P1, P3\} Data value reply/); assert.match(t[3], /E \{P2\} Invalidate · Data value reply/); assert.match(t[4], /S \{P2, P4\} Fetch · Data value reply/);
    assert.equal(await cifra(), '12'); await foto(p, 'directorio-fin', { fullPage: true });
    await boton('Cambio de dueño y post-escritura'); assert.equal(await p.locator('.cifras .clave').count(), 0); for (let i = 0; i < 3; i++) await sig(); assert.match(await p.locator('.relato').innerText(), /write-back/i);
    await p.locator('#dir-ops').fill('P9: lw t1, x'); assert.match(await p.locator('.error').innerText(), /no existe/);
  });
  await prueba('tráfico del boletín', async () => {
    await ve('sim-trafico'); await fin(); assert.match(await p.locator('.cifras').innerText(), /20 B\s*actualización\s*25 B/);
    await boton('Boletín: primero produce'); await fin(); assert.match(await p.locator('.cifras').innerText(), /20 B\s*actualización\s*5 B/);
    await p.locator('#c-actualizacion').fill('1'); await fin(); assert.match(await main(), /Empate/);
    await p.locator('#c-patron').fill('P Q'); assert.match(await p.locator('.error').innerText(), /no entiendo/);
  });
  await prueba('consistencia: ejemplo 3, ver un orden y editar', async () => {
    await ve('sim-consistencia'); await boton('L5_3 · 12: ejemplo 3'); assert.equal(await p.locator('#cons-tabla').count(), 0);
    await boton('Enumerar los resultados'); assert.equal(await p.locator('#cons-tabla tbody tr').count(), 4); assert.match(await main(), /3 resultados posibles con Secuencial/);
    const fila = p.locator('#cons-tabla tbody tr').nth(2); assert.match((await fila.innerText()).replace(/\s+/g, ' '), /^1 0 no no sí sí/);
    await fila.getByRole('button').click(); await fin(); assert.match(await p.locator('.relato').innerText(), /se ha adelantado/); assert.match(await p.locator('.relato').innerText(), /Con Secuencial no puede salir/); await foto(p, 'consistencia', { fullPage: true });
    await boton('L5_3 · 17 y 18'); await boton('Enumerar los resultados'); assert.match(await main(), /4 resultados posibles con Processor/);
    await boton('E5_3 · ej. 2 con SYNC'); await boton('Enumerar los resultados'); assert.match(await main(), /3 resultados posibles con Weak/);
    await boton('L5_3 · 10: tres procesadores'); await boton('Enumerar los resultados'); assert.equal(await p.locator('#cons-tabla tbody tr').count(), 2);
    await boton('L5_3 · 24'); await boton('Enumerar los resultados'); assert.ok(await p.locator('#cons-tabla tbody tr').count() > 3);
    await p.locator('#cons-h1').fill('x = y'); assert.equal(await p.locator('#cons-tabla').count(), 0); await boton('Enumerar los resultados'); assert.match(await p.locator('.error').innerText(), /memoria a memoria/);
  });
  await prueba('cerrojos: E5_4 y fetch-and-add', async () => {
    await ve('sim-cerrojos');
    const casos = { 'E5_4 · 1.1: T&S con invalidación': '280 B', 'E5_4 · 1.2: T&S con actualización': '64.000.452 B', 'E5_4 · 1.3: tres hilos': '140.000.560 B' };
    for (const [c, t] of Object.entries(casos)) { await boton(c); assert.equal(await cifra(), '0 B'); await fin(); assert.equal(await cifra(), t, c); }
    await boton('Junio 2025 · P5 (== 1)'); assert.equal(await p.locator('.error').count(), 0); for (let i = 0; i < 3; i++) await sig(); assert.match(await p.locator('.error').innerText(), /No hay exclusión mutua/); await foto(p, 'cerrojos-famal', { fullPage: true });
    for (const c of ['E5_4 · 2: T&T&S', 'E5_4 · 1.4: retardo exponencial', 'LL / SC', 'Etiquetas', 'Fetch-and-add correcto']) { await boton(c); await fin(); assert.equal(await p.locator('.error').count(), 0, c); assert.match(await p.locator('.cifras').innerText(), /1\s*hilo dentro/); }
    await boton('Etiquetas'); await p.getByText('Más parámetros').click(); await p.locator('#c-mismoBloque').check(); await fin(); assert.match(await main(), /adq\+lib/);
    await p.locator('#c-intentos').fill('0'); assert.match(await p.locator('.error').innerText(), /desde 1/);
  });
  await prueba('barreras: cada caso acaba como debe', async () => {
    await ve('sim-barreras');
    const casos = { 'L5_5 · 4: compara con np': /Interbloqueo/, 'Corregida, por turnos': /Todos terminan/, 'Corregida, un hilo lento': /Interbloqueo/, 'Inversión de sentido, hilo lento': /Todos terminan/, 'L5_5 · 5: inversión con np': /Interbloqueo/ };
    for (const [c, re] of Object.entries(casos)) { await boton(c); assert.doesNotMatch(await main(), /Todos terminan\. |Interbloqueo:/); await fin(); assert.match(await main(), re, c); }
    await boton('Corregida, un hilo lento'); await fin(); await foto(p, 'barrera-falla', { fullPage: true });
    await boton('A mano'); for (let i = 0; i < 3; i++) await boton('Avanza H1'); assert.match(await p.locator('.pasos output').innerText(), /3\/3/); await boton('Reiniciar'); assert.match(await p.locator('.pasos output').innerText(), /0\/0/);
    await p.locator('#c-tipo').selectOption('inversion'); await p.locator('#c-plan').selectOption('azar'); await fin(); assert.equal(await p.locator('.error').count(), 0);
    await p.locator('#c-plan').selectOption('lento'); await p.locator('#c-lento').fill('4'); assert.match(await p.locator('.error').innerText(), /entre 1 y 2/);
  });
  await prueba('ocurre-antes: casos de examen', async () => {
    await ve('sim-ocurre');
    const casos = { 'L5_5 · 12': /\(7\)/, 'E5_5 · ej. 1 y Junio 2025 · P4 a': /\(1\)\./, 'Junio 2025 · P4 b': /\(1\)\./, 'E5_5 · ej. 2': /\(1, 3\)/, 'Enero 2025 · P5 a': /indefinido.*sobre dato/, 'Enero 2025 · P5 b': /\(1, 3, 2\)/, 'Enero 2025 · P5 c': /\(1, 3, 2\)/, 'Enero 2026 · C13': /indefinido.*sobre extra/, 'Enero 2026 · C13.2': /indefinido.*sobre extra/, 'E5_3 · ej. 1 corregido': /\(8, 5\)/, 'E5_3 · ej. 3': /\(1, 3, 2\)/ };
    for (const [c, re] of Object.entries(casos)) { await boton(c); assert.equal(await p.locator('.grafo').count() && await p.locator('.grafo').isVisible() ? 1 : 0, 0, c); await boton('Calcular las relaciones'); assert.equal(await p.locator('#oa-salida').count(), 0); await fin(); assert.match(await p.locator('#oa-salida').innerText(), re, c); }
  });
  await prueba('ocurre-antes: cambiar órdenes cambia el resultado', async () => {
    await boton('Junio 2025 · P4 b'); await p.getByText('Cambiar los órdenes de memoria').click();
    await p.getByLabel('Orden de listo.store, hilo 1').selectOption('relaxed'); assert.match(await p.locator('#oa-h1').inputValue(), /listo.store\(1, relaxed\)/);
    await boton('Calcular las relaciones'); await fin(); assert.match(await p.locator('#oa-salida').innerText(), /\(0\) o \(1\)/); await boton('la que da 0'); await foto(p, 'ocurre-relajado', { fullPage: true });
    await p.getByLabel('Orden de if (dato.load), hilo 2').selectOption('acquire'); assert.match(await p.locator('#oa-h2').inputValue(), /dato.load\(acquire\)/);
    await boton('release / acquire'); await boton('Calcular las relaciones'); await fin(); assert.match(await p.locator('#oa-salida').innerText(), /\(1\)\./);
    await boton('Enero 2025 · P5 a'); await boton('seq_cst'); await boton('Calcular las relaciones'); await fin(); assert.match(await p.locator('#oa-salida').innerText(), /\(1, 3, 2\)/);
    await boton('relaxed'); await boton('Calcular las relaciones'); await fin(); assert.match(await p.locator('#oa-salida').innerText(), /indefinido/); await foto(p, 'ocurre-carrera', { fullPage: true });
    await p.locator('#oa-h1').fill('x.store(1, acquire)'); await boton('Calcular las relaciones'); assert.match(await p.locator('.error').innerText(), /no vale/);
    await p.locator('#oa-h1').fill('r1 = x.load()'); await p.locator('#oa-h2').fill('while (x.load() != 7) {}'); await p.locator('#oa-h3').fill(''); await boton('Calcular las relaciones'); assert.match(await p.locator('.error').innerText(), /Ninguna ejecución termina/);
  });
  await prueba('al editar un caso preparado, su nota desaparece', async () => {
    const edita = {
      msi: () => p.locator('#c-protocolo').selectOption('MESI'), directorio: () => p.locator('#c-nodos').selectOption('5'), trafico: () => p.locator('#c-actualizacion').fill('9'),
      consistencia: () => p.locator('#cons-h1').fill('A = 2'), cerrojos: () => p.locator('#c-hilos').selectOption('4'), barreras: () => p.locator('#c-np').selectOption('4'), ocurre: () => p.locator('#oa-h1').fill('dato = 9;'),
    };
    for (const [s, f] of Object.entries(edita)) { await ve('sim-' + s); const antes = await p.locator('.casos + p.nota').innerText(); await f(); assert.match(await p.locator('.casos + p.nota').innerText(), /^Has cambiado el caso/, s); assert.ok(antes.length > 25, s); assert.equal(await p.locator('.casos [aria-pressed=true]').count(), 0, s); }
  });
  await prueba('cambiar de modelo en consistencia actualiza los resultados sin tocar el caso', async () => {
    await ve('sim-consistencia'); await boton('L5_3 · 12: ejemplo 3'); await boton('Enumerar los resultados'); const nota = await p.locator('.casos + p.nota').innerText();
    await p.locator('#c-modelo').selectOption('weak'); assert.match(await main(), /4 resultados posibles con Weak/); assert.equal(await p.locator('.casos + p.nota').innerText(), nota);
  });
  await prueba('un campo oculto con un valor no válido no bloquea', async () => {
    await ve('sim-barreras'); await p.locator('#c-plan').selectOption('lento'); await p.locator('#c-lento').fill('abc'); assert.equal(await p.locator('.error:visible').count(), 1);
    await p.locator('#c-plan').selectOption('turnos'); assert.equal(await p.locator('.error').count(), 0); assert.ok(await p.locator('.pasos').isVisible());
    await p.locator('#c-plan').selectOption('lento'); assert.match(await p.locator('.error').innerText(), /Hilo lento/);
    await ve('sim-cerrojos'); await p.getByText('Más parámetros').click(); await p.locator('#c-espera').selectOption('cte'); await p.locator('#c-d').fill('0'); assert.match(await p.locator('.error').innerText(), /Retardo/);
    await p.locator('#c-espera').selectOption('no'); assert.equal(await p.locator('.error').count(), 0);
    await p.locator('#c-invalidacion').fill('x'); assert.equal(await p.locator('.error').count(), 1); await p.locator('#c-protocolo').selectOption('actu'); assert.equal(await p.locator('.error').count(), 0);
  });
  await prueba('barreras a mano: el botón de un hilo que ya terminó se desactiva', async () => {
    await ve('sim-barreras'); await boton('A mano'); await p.locator('#c-rondas').selectOption('1');
    const h1 = p.getByRole('button', { name: 'Avanza H1' }), h2 = p.getByRole('button', { name: 'Avanza H2' });
    for (let i = 0; i < 7; i++) await h1.click(); for (let i = 0; i < 7; i++) await h2.click(); assert.ok(await h2.isDisabled()); assert.ok(await h1.isEnabled()); await h1.click(); assert.ok(await h1.isDisabled()); assert.match(await main(), /Todos terminan/);
  });
  await prueba('todos los ejercicios: la respuesta esperada se da por buena y la solución se abre', async () => {
    await ve('ejercicios'); const n = await p.locator('.ejer').count(); assert.ok(n >= 18 && n <= 23, String(n));
    const R = await p.evaluate(() => AE.ejercicios05().map(e => ({ id: e.id, r: (e.campos || []).map(c => typeof c.r === 'number' ? String(Math.round(c.r * 1000) / 1000).replace('.', ',') : c.r) })));
    for (const e of R) { const a = p.locator('#ej-' + e.id); for (const [i, v] of e.r.entries()) { const c = p.locator(`#r-${e.id}-${i}`); (await c.evaluate(x => x.tagName)) === 'SELECT' ? await c.selectOption(v) : await c.fill(v); } if (e.r.length) { await a.getByRole('button', { name: 'Corregir' }).click(); assert.equal(await a.locator('.resp .si').count(), e.r.length, e.id); } await a.getByRole('button', { name: 'Ver la solución' }).click(); assert.ok((await a.locator('.sol').innerText()).length > 40, e.id); }
    if (out) { await p.locator('#ej-e54e1').screenshot({ path: `${out}/ejercicio-cerrojo.png` }); await p.locator('#ej-ene25p5').screenshot({ path: `${out}/ejercicio-p5.png` }); await p.locator('#ej-barrera').screenshot({ path: `${out}/ejercicio-barrera.png` }); await p.locator('#ej-dirpropio').screenshot({ path: `${out}/ejercicio-dir.png` }); }
    await p.locator('#r-coh1-0').fill('99'); await p.locator('#ej-coh1').getByRole('button', { name: 'Corregir' }).click(); assert.equal(await p.locator('#ej-coh1 .resp .no').count(), 1);
  });
  await prueba('las respuestas de las soluciones oficiales dudosas remiten al aviso', async () => {
    await ve('ejercicios');
    const casos = await p.evaluate(() => AE.ejercicios05().flatMap(e => (e.campos || []).map((c, i) => c.oficial ? { id: e.id, i, v: c.oficial, aviso: !!e.aviso } : null).filter(Boolean)));
    assert.ok(casos.length >= 6);
    for (const c of casos) { await p.locator(`#r-${c.id}-${c.i}`).selectOption(String(c.v)); await p.locator('#ej-' + c.id).getByRole('button', { name: 'Corregir' }).click(); assert.match(await p.locator('#ej-' + c.id).innerText(), /solución oficial. Lee el aviso/, c.id); assert.ok(c.aviso, c.id); }
  });
  await prueba('enlace a un ejercicio', async () => { await p.goto(u + '#avisos'); await p.reload(); const n = await p.getByRole('link', { name: 'Ver ejercicio' }).count(); assert.equal(await p.locator('.avisos tbody tr').count(), 10); for (let i = 0; i < n; i++) { await ve('avisos'); await p.getByRole('link', { name: 'Ver ejercicio' }).nth(i).click(); await p.waitForFunction(() => location.hash.startsWith('#ejercicios-') && document.getElementById('ej-' + location.hash.split('-')[1])); } });
  await prueba('test: 15 preguntas, explicación y repetir falladas', async () => { await ve('test'); assert.equal(await p.locator('.preg').count(), 15); await p.locator('.preg').nth(0).locator('input[value="1"]').check(); for (let i = 1; i < 15; i++) await p.locator('.preg').nth(i).locator('input[value="0"]').check(); assert.equal(await p.locator('.expl').count(), 15); await foto(p, 'test-hecho'); await p.getByRole('button', { name: /Repetir las 1/ }).click(); assert.equal(await p.locator('.preg').count(), 1); });
  await prueba('inicio: la muestra avanza y el progreso se guarda', async () => { await ve('inicio'); await boton('Acceso siguiente ▶'); assert.match(await main(), /4 de 5/); const pr = await p.evaluate(() => Object.keys(AE.leer('prog.05', {}))); assert.ok(pr.some(k => k.startsWith('ej-')) && pr.includes('test') && pr.some(k => k.startsWith('teoria-')), pr.join()); });
  await prueba('las flechas del teclado avanzan', async () => { await ve('sim-msi'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); assert.match(await p.locator('.pasos output').innerText(), /2\/9/); });
  await prueba('abierta como archivo, sin servidor', async () => { const q = await nueva(1100, 800); await q.goto('file://' + raiz + '/temas/05-multiprocesadores/index.html#sim-msi'); await q.getByRole('button', { name: 'Ir al final' }).click(); assert.equal(await q.locator('table.proto tbody tr').count(), 10); });
  }
  await b.close(); srv.close();
  console.log(`${ok} pruebas bien, ${fallos.length} fallos`); fallos.forEach(f => console.log(' ✗ ' + f)); process.exit(fallos.length ? 1 : 0);
})();
