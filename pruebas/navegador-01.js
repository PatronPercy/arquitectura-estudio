/* Recorre la web 01 en Chromium: consola limpia, sin desbordes, y prueba cada parte como lo haría una persona.
   Uso: node pruebas/navegador-01.js rutas|funciones [carpeta de capturas] */
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const raiz = path.join(__dirname, '..'), parte = process.argv[2], out = process.argv[3];
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipo[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise(s => srv.once('listening', s));
  const base = `http://127.0.0.1:${srv.address().port}`, u = base + '/temas/01-introduccion/index.html', b = await chromium.launch(), fallos = []; let ok = 0;
  const prueba = async (n, f) => { try { await f(); ok++; } catch (e) { fallos.push(`${n}: ${e.message.split('\n').slice(0, 9).join(' ')}`); } };
  const nueva = async (w, h, tema) => { const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema || 'light' }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => fallos.push('error de página: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url || '')) fallos.push('consola: ' + m.text()); }); return p; };
  const p = await nueva(1280, 900), ve = async h => { await p.goto(u + '#' + h); await p.reload(); await p.waitForSelector('main h1, main h2'); }, foto = async (q, n, full) => out && q.screenshot({ path: `${out}/${n}.png`, fullPage: !!full });
  const boton = n => p.getByRole('button', { name: n, exact: true }).click(), fin = () => boton('Ir al final');
  const cifras = () => p.locator('.cifras b').allInnerTexts();
  const SIM = ['flynn', 'tareas', 'curva', 'clases'], RUT = ['inicio', ...Array.from({ length: 6 }, (_, i) => 'teoria-' + (i + 1)), ...SIM.map(s => 'sim-' + s), 'ejercicios', 'test', 'avisos'];

  if (parte !== 'funciones') await Promise.all([1280, 720, 390].flatMap(w => ['light', 'dark'].map(t => [w, t])).map(async ([w, t]) => {
    const q = await nueva(w, 850, t);
    for (const r of RUT) {
      await q.goto(u + '#' + r); await q.waitForTimeout(50);
      // en los simuladores se mira también el último paso, que es el más ancho
      if (r.startsWith('sim-')) await q.getByRole('button', { name: 'Ir al final' }).click();
      await prueba(`desborde ${r} a ${w}px ${t}`, async () => { const d = await q.evaluate(() => { const W = document.documentElement.clientWidth; return document.documentElement.scrollWidth > W + 1 ? [...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('.rueda,pre,.pest')).slice(0, 3).map(e => e.tagName + '.' + e.className) : []; }); assert.deepEqual(d, []); });
      if ((w === 1280 && t === 'light') || (w === 390 && t === 'dark')) await foto(q, `${r}-${w}`, true);
    }
    await q.context().close();
  }));

  if (parte !== 'rutas') {
    await prueba('modo Repaso: aciertos, fallos, variantes y final', async () => {
      await ve('teoria-3'); await boton('Repaso'); assert.ok(await p.locator('.hueco input').count() > 10);
      await p.locator('.hueco input').first().fill('Paralelismo a nivel de instruccion'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.ok').count(), 1);
      await p.locator('.hueco input').first().fill('nada'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.no').count(), 1);
      await p.locator('.hueco input').first().fill('cache'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.ok').count(), 2);
      while (await p.locator('.hueco button').count()) await p.locator('.hueco button').first().click(); assert.match(await p.locator('.barra-modo').innerText(), /Unidad terminada/); await boton('Estudio'); assert.ok(await p.locator('mark').count() > 10);
    });
    await prueba('las tablas de teoría van plegadas', async () => { for (const r of ['teoria-1', 'teoria-4', 'teoria-5', 'teoria-6']) { await ve(r); assert.equal(await p.locator('.extra details[open]').count(), 0); await p.getByText('Ver la tabla').click(); assert.ok(await p.locator('.extra table').isVisible()); } });
    await prueba('Flynn: casos, sin destripar y paso a paso', async () => {
      const esp = { 'Sumar dos vectores': ['8', '2', '2'], 'Sobran elementos': ['10', '3', '3'], 'Operaciones mezcladas': ['8', '3', '2'], 'Todo distinto': ['3', '3', '1'], 'Cadena (acumulador)': ['6', '6', '6'], 'Coordinar sale caro': ['4', '1', '7'] };
      await ve('sim-flynn');
      for (const c in esp) { await boton(c); assert.equal(await p.locator('.cifras').count(), 0); assert.equal(await p.locator('.rej tbody td[class]').count(), 0); await fin(); assert.deepEqual(await cifras(), esp[c], c); }
      await boton('Sumar dos vectores'); for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight'); assert.match(await p.locator('.pasos output').innerText(), /3\/8/); assert.match(await p.locator('.relato').innerText(), /SIMD: ya ha terminado/); await foto(p, 'flynn-ciclo3');
    });
    await prueba('Flynn: editar y errores', async () => {
      await ve('sim-flynn'); await p.locator('#c-fl-U').fill('8'); await fin(); assert.deepEqual(await cifras(), ['8', '1', '1']);
      await p.locator('#c-fl-ops').fill('*'); await p.locator('#c-fl-mul').fill('3'); await fin(); assert.deepEqual(await cifras(), ['24', '3', '3']);
      await p.getByText('Más parámetros').click(); await p.locator('#c-fl-coord').fill('2'); await fin(); assert.deepEqual(await cifras(), ['24', '3', '5']);
      await p.locator('#c-fl-cadena').check(); await fin(); assert.deepEqual(await cifras(), ['24', '24', '26']);
      await p.locator('#c-fl-a').fill('1 2'); assert.match(await p.locator('.error').innerText(), /medir lo mismo/);
      await p.locator('#c-fl-a').fill('uno'); assert.match(await p.locator('.error').innerText(), /no es un número/);
      await p.locator('#c-fl-a').fill('1 2 3 4 5 6 7 8'); await p.locator('#c-fl-U').fill('0'); assert.match(await p.locator('.error').innerText(), /entero desde 1/);
    });
    await prueba('tareas: casos', async () => {
      const esp = { 'Datos: 8 trozos iguales': '6', 'Datos: un trozo más grande': '9', 'Tareas distintas': '12', 'Etapas en cadena': '18', 'Datos y tareas': '10', 'La prioridad importa': '9', 'Grano muy fino': '12' };
      await ve('sim-tareas');
      for (const c in esp) { await boton(c); assert.equal(await p.locator('.cifras').count(), 0); await fin(); assert.equal((await cifras())[0], esp[c], c); }
      assert.match(await p.locator('main').innerText(), /sale perdiendo/);
      await boton('La prioridad importa'); await p.locator('#c-ta-pr').selectOption('critica'); await fin(); assert.equal((await cifras())[0], '7');
    });
    await prueba('tareas: editar, paso y errores', async () => {
      await ve('sim-tareas'); await p.locator('#ta-texto').fill('A 2\nB 3 A'); await p.locator('#c-ta-n').fill('1'); await boton('Paso siguiente (flecha derecha)'); assert.match(await p.locator('.relato').innerText(), /Empieza A/); await fin(); assert.deepEqual((await cifras()).slice(0, 3), ['5', '5', '5']);
      await p.locator('#ta-texto').fill('A 2 B\nB 3 A'); assert.match(await p.locator('.error').innerText(), /ciclo/); assert.ok(!(await p.locator('.pasos').isVisible()));
      await p.locator('#ta-texto').fill('A 2 Z'); assert.match(await p.locator('.error').innerText(), /no existe/);
      await p.locator('#ta-texto').fill('A 60\nB 60 A\nC 60 B'); assert.match(await p.locator('.error').innerText(), /máximo 150/);
    });
    await prueba('al editar, la nota del caso se sustituye', async () => {
      const nota = () => p.locator('main').innerText();
      for (const [ruta, sel, val, vieja] of [['flynn', '#c-fl-U', '2', 'El caso ideal de SIMD'], ['tareas', '#ta-texto', 'A 2', 'La misma operación en trozos'], ['tareas', '#c-ta-n', '2', 'La misma operación en trozos'], ['curva', '#c-cu-a', '2004', 'El tramo más rápido']]) {
        await ve('sim-' + ruta); assert.match(await nota(), new RegExp(vieja)); await p.locator(sel).fill(val);
        assert.match(await nota(), /Has cambiado el caso\./, ruta); assert.doesNotMatch(await nota(), new RegExp(vieja), ruta);
      }
      await ve('sim-clases'); await p.locator('summary', { hasText: 'Cambiar precios y requisitos' }).click(); await p.locator('#c-cl-s').fill('50'); await fin();
      assert.match(await nota(), /Has cambiado el caso\./); assert.doesNotMatch(await nota(), /Un sensor enterrado|son los rasgos del empotrado/);
    });
    await prueba('Flynn: cadena, singulares y coordinación', async () => {
      await ve('sim-flynn'); await boton('Cadena (acumulador)'); assert.match(await p.locator('main').innerText(), /reducción de OpenMP/); await fin(); assert.match(await p.locator('main').innerText(), /Tal como está escrito[\s\S]*sumas parciales/);
      await p.locator('#c-fl-a').fill('1'); await p.locator('#c-fl-b').fill('2'); await p.locator('#c-fl-U').fill('1'); await p.getByText('Más parámetros').click(); await p.locator('#c-fl-coord').fill('3'); await fin();
      assert.match(await p.locator('main').innerText(), /MIMD tarda 3 ciclos más porque paga 3 ciclos de coordinación/);
      assert.match(await p.locator('.cifras').innerText(), /ciclo en SISD/);
      await p.locator('#c-fl-U').fill('4'); await p.locator('#c-fl-cadena').uncheck(); await p.locator('#c-fl-coord').fill('1'); await fin();
      const t = await p.locator('main').innerText(); assert.match(t, /SIMD emite 1 instrucción para 1 elemento \(1 operación distinta\)/); assert.match(t, /paga 1 ciclo de coordinación/);
    });
    await prueba('tareas: el consejo de prioridad sale con el resultado', async () => {
      await ve('sim-tareas'); await boton('La prioridad importa'); assert.doesNotMatch(await p.locator('main').innerText(), /serían 7 ticks/); await fin(); assert.match(await p.locator('main').innerText(), /serían 7 ticks/);
      await p.locator('#c-ta-pr').selectOption('critica'); await fin(); assert.doesNotMatch(await p.locator('main').innerText(), /serían 7 ticks/);
    });
    await prueba('curva: contraste con la gráfica solo al final', async () => {
      await ve('sim-curva');
      for (const [c, a, b] of [['Microprocesador (1978–1986)', '5', '5,96'], ['ILP (1986–2003)', '1.209', '1.234'], ['Multinúcleo (2003–2018)', '8,26', '9,14'], ['Todo (1978–2018)', '49.935', '67.229']]) {
        await boton(c); assert.doesNotMatch(await p.locator('main').innerText(), /La gráfica marca/); await fin();
        const t = await p.locator('main').innerText(); assert.ok(t.includes(`La gráfica marca ${a} veces`) && t.includes(`el cálculo da ${b}.`), c + ': ' + t.match(/La gráfica marca.*/)); assert.match(t, /redondeados, y el error se acumula/);
      }
    });
    await prueba('clases: precios con símbolo y millares, y motivo por precio', async () => {
      await ve('sim-clases'); await p.locator('summary', { hasText: 'Cambiar precios y requisitos' }).click(); await p.locator('#c-cl-mi').fill('');
      for (const [v, caben] of [['600 $', /caben: Móvil \(PMD\), Escritorio, IoT o empotrado\./], ['1.500,50', /caben: Escritorio, IoT o empotrado\./], ['$ 1.000.000', /caben: Servidor, Clúster o gran escala\./]]) { await p.locator('#c-cl-s').fill(v); assert.equal(await p.locator('.error').count(), 0, v); await fin(); assert.match(await p.locator('main').innerText(), caben, v); }
      await p.locator('#c-cl-s').fill('$'); assert.match(await p.locator('.error').innerText(), /mayor que cero/);
      await p.locator('#c-cl-s').fill('600'); await p.locator('[data-c="srv"]').click(); await fin();
      assert.match(await p.locator('main').innerText(), /Servidor: el sistema de 600 \$ queda fuera de su intervalo \(5\.000 \$ a 10\.000\.000 \$\)\./); assert.doesNotMatch(await p.locator('main').innerText(), /no prioriza/i); assert.match(await p.locator('main').innerText(), /Elegiste Servidor: el precio no cabe\./); await p.locator('[data-c="pc"]').click(); assert.match(await p.locator('main').innerText(), /Elegiste Escritorio: mira qué requisitos le faltan|La tuya es una de las empatadas|Has acertado/);
    });
    await prueba('huecos: variantes que hay que aceptar', async () => {
      await ve('teoria-1');
      const mal = await p.evaluate(lista => {
        const huecos = AE.teoria01.flatMap(u => u.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])])).flatMap(f => f[0].match(/\[\[.+?\]\]/g) || []);
        const vale = (hueco, v) => { const el = AE.frase(hueco, true, () => {})[1], i = el.querySelector('input'); i.value = v; i.dispatchEvent(new Event('blur')); return el.classList.contains('ok'); };
        return lista.filter(([sol, v]) => !huecos.some(x => x.slice(2, -2).split('|')[0] === sol && vale(x, v))).map(x => x.join(' ← '));
      }, [['paralelismo a nivel de instrucción', 'paralelismo a nivel de instrucciones'], ['paralelismo a nivel de instrucción', 'paralelismo de instrucciones'], ['paralelismo a nivel de instrucción', 'Instruction-level parallelism'],
        ['CPU', 'unidad central de procesamiento'], ['CPU', 'procesador'], ['cachés', 'memoria caché'], ['IoT', 'embebido'], ['hilos', 'threads'], ['secuencial', 'en serie'], ['secuencial', 'serie'],
        ['consumo', 'energía'], ['consumo', 'consumo energético'], ['multinúcleo', 'multi núcleo'], ['servidor', 'servidores'], ['cargas', 'carga de trabajo'], ['segunda', '2.ª'], ['especulación', 'ejecución especulativa']]);
      assert.deepEqual(mal, []);
    });
    await prueba('avisos y textos', async () => {
      await ve('avisos'); const t = await p.locator('main').innerText(); assert.doesNotMatch(t, /4004|cifras que no cuadran/); assert.match(t, /Para el examen, usa las cifras de la diapositiva/); assert.match(t, /entre los de 34\.967 y 49\.875/);
      await ve('teoria-1'); assert.match(await p.locator('main').innerText(), /Diseñar una arquitectura/);
      await ve('teoria-4'); await p.getByText('Ver la tabla').click(); assert.equal(await p.locator('.extra tbody tr').count(), 3);
      await ve('ejercicios'); assert.doesNotMatch(await p.locator('main').innerText(), /en el examen/);
    });
    await prueba('curva: casos y errores', async () => {
      await ve('sim-curva'); await fin(); assert.equal((await cifras())[0], '1234×'); await boton('Microprocesador (1978–1986)'); assert.equal(await p.locator('.cifras').count(), 0); await fin(); assert.equal((await cifras())[0], '5,96×');
      await p.locator('#c-cu-de').fill('2015'); await p.locator('#c-cu-a').fill('2016'); await fin(); assert.deepEqual(await cifras(), ['1,04×', '3,5 %', '20,1']);
      await p.locator('#c-cu-a').fill('2015'); assert.match(await p.locator('.error').innerText(), /posterior/);
    });
    await prueba('clases: cada caso, respuesta propia y editar', async () => {
      await ve('sim-clases');
      const n = await p.evaluate(() => AE.sims01.clasesCasos.map(c => ({ t: c.t, r: c.r })));
      for (const c of n) {
        await boton(c.t); assert.doesNotMatch(await p.locator('main').innerText(), /Encaja mejor|Empate entre/);
        if (c.r) await p.locator(`[data-c="${c.r}"]`).click(); await fin();
        assert.match(await p.locator('main').innerText(), c.r ? /Has acertado/ : /Empate entre/, c.t);
      }
      await boton('Teléfono'); await p.locator('[data-c="srv"]').click(); await fin(); assert.match(await p.locator('main').innerText(), /Elegiste Servidor[\s\S]*queda fuera de su intervalo/); await foto(p, 'clases-fallo', true);
      await p.locator('summary', { hasText: 'Cambiar precios y requisitos' }).click(); await p.locator('#c-cl-s').fill('1.000.000'); await p.locator('#c-cl-mi').fill(''); await fin(); assert.match(await p.locator('main').innerText(), /Encaja mejor|Empate/);
      await p.locator('#c-cl-s').fill('mucho'); assert.match(await p.locator('.error').innerText(), /mayor que cero/);
      await p.locator('#c-cl-s').fill('1'); assert.equal(await p.locator('.error').count(), 0); await fin(); assert.match(await p.locator('main').innerText(), /Ninguna clase/);
    });
    await prueba('todos los ejercicios: la respuesta esperada se da por buena y la solución se abre', async () => {
      await ve('ejercicios');
      const R = await p.evaluate(() => AE.ejercicios01().map(e => ({ id: e.id, r: e.campos.map(c => typeof c.r === 'number' ? String(Math.round(c.r * 100) / 100).replace('.', ',') : c.r) })));
      assert.equal(await p.locator('.ejer').count(), R.length);
      for (const e of R) { const a = p.locator('#ej-' + e.id); for (const [i, v] of e.r.entries()) { const c = p.locator(`#r-${e.id}-${i}`); (await c.evaluate(x => x.tagName)) === 'SELECT' ? await c.selectOption(v) : await c.fill(v); } await a.getByRole('button', { name: 'Corregir' }).click(); assert.equal(await a.locator('.resp .si').count(), e.r.length, e.id); await a.getByRole('button', { name: 'Ver la solución' }).click(); assert.ok((await a.locator('.sol').innerText()).length > 40, e.id); }
      await foto(p, 'ejercicios-resueltos', true);
      await p.locator('#r-vector-0').fill('99'); await p.locator('#ej-vector').getByRole('button', { name: 'Corregir' }).click(); assert.equal(await p.locator('#ej-vector .no').count(), 1);
    });
    await prueba('test: 15 preguntas, explicación y repetir falladas', async () => { await ve('test'); assert.equal(await p.locator('.preg').count(), 15); await p.locator('.preg').nth(0).locator('input[value="1"]').check(); for (let i = 1; i < 15; i++) await p.locator('.preg').nth(i).locator('input[value="0"]').check(); assert.equal(await p.locator('.expl').count(), 15); await p.getByRole('button', { name: /Repetir las 1/ }).click(); assert.equal(await p.locator('.preg').count(), 1); });
    await prueba('enlaces a la web 03', async () => { for (const r of ['inicio', 'teoria-3']) { await ve(r); const h = await p.locator('main a[href="../03-cpu/index.html"]').count(); assert.ok(h >= 1); } await p.locator('main a[href="../03-cpu/index.html"]').first().click(); await p.waitForSelector('main h1'); assert.match(await p.title(), /CPU/); });
    await prueba('abierta como archivo, sin servidor', async () => { const q = await nueva(1100, 800); await q.goto('file://' + raiz + '/temas/01-introduccion/index.html#sim-flynn'); await q.getByRole('button', { name: 'Ir al final' }).click(); assert.equal(await q.locator('.cifras b').first().innerText(), '8'); });
  }
  await b.close(); srv.close();
  console.log(`${ok} pruebas bien, ${fallos.length} fallos`); fallos.forEach(f => console.log(' ✗ ' + f)); process.exit(fallos.length ? 1 : 0);
})();
