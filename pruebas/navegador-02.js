/* Recorre la web 02 en Chromium: consola limpia, sin desbordes, y prueba cada parte como lo haría una persona.
   Uso: node pruebas/navegador-02.js rutas|funciones [carpeta de capturas]   (mejor de una en una) */
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const raiz = path.join(__dirname, '..'), parte = process.argv[2], out = process.argv[3];
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipo[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise(s => srv.once('listening', s));
  const base = `http://127.0.0.1:${srv.address().port}`, u = base + '/temas/02-rendimiento/index.html', b = await chromium.launch(), fallos = []; let ok = 0;
  const prueba = async (n, f) => { try { await f(); ok++; } catch (e) { fallos.push(`${n}: ${e.message.split('\n').slice(0, 9).join(' ')}`); } };
  const nueva = async (w, h, tema) => { const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema || 'light' }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => fallos.push('error de página: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url || '')) fallos.push('consola: ' + m.text()); }); return p; };
  const p = await nueva(1280, 900), ve = async h => { await p.goto(u + '#' + h); await p.reload(); await p.waitForSelector('main h1, main h2'); }, foto = async (q, n) => out && q.screenshot({ path: `${out}/${n}.png` });
  const cifra = () => p.locator('.cifras .clave b').first().innerText(), alFinal = () => p.getByRole('button', { name: 'Ir al final' }).click(), boton = n => p.getByRole('button', { name: n, exact: true }).click(), texto = () => p.locator('main').innerText();
  const SIM = ['amdahl', 'escalado', 'cpi', 'potencia', 'dvfs', 'disponibilidad', 'serie', 'tendencias', 'roofline', 'coste'], RUT = ['inicio', ...Array.from({ length: 13 }, (_, i) => 'teoria-' + (i + 1)), ...SIM.map(s => 'sim-' + s), 'ejercicios', 'test', 'avisos'];
  const sinDesborde = q => q.evaluate(() => { const W = document.documentElement.clientWidth; return document.documentElement.scrollWidth > W + 1 ? [...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('.rueda,pre,.pest,.unidades')).slice(0, 3).map(e => e.tagName + '.' + e.className).concat('ancho ' + document.documentElement.scrollWidth) : []; });

  if (parte !== 'funciones') for (const [w, t] of [[1280, 'light'], [1280, 'dark'], [720, 'light'], [720, 'dark'], [390, 'dark'], [390, 'light']]) {
    const q = await nueva(w, 850, t); await q.goto(u);
    for (const r of RUT) {
      await q.goto(u + '#' + r); await q.waitForTimeout(40);
      await prueba(`desborde ${r} a ${w}px ${t}`, async () => { assert.deepEqual(await sinDesborde(q), []); if (r.startsWith('sim-')) { await q.getByRole('button', { name: 'Ir al final' }).first().click(); await q.waitForTimeout(40); assert.deepEqual(await sinDesborde(q), []); assert.equal(await q.locator('.error').count(), 0); } });
      if ((w === 1280 && t === 'light') || (w === 390 && t === 'dark')) await foto(q, `${r}-${w}`);
    }
    await q.context().close();
  }

  if (parte !== 'rutas') {
  await prueba('cada frase de teoría tiene fuente', async () => { await ve('teoria-1'); assert.equal(await p.evaluate(() => AE.teoria02.flatMap(x => x.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])])).filter(f => !/ · /.test(f[1] || '')).length), 0); });
  await prueba('modo Repaso: aciertos, fallos, variantes y fin de unidad', async () => {
    await ve('teoria-7'); await p.getByRole('button', { name: 'Repaso' }).click(); assert.ok(await p.locator('.hueco input').count() > 10);
    await p.locator('.hueco input').first().fill('Intervalo'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.ok').count(), 1);
    await p.locator('.hueco input').first().fill('nada'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.no').count(), 1); await foto(p, 'repaso');
    while (await p.locator('.hueco button').count()) await p.locator('.hueco button').first().click(); assert.match(await p.locator('.barra-modo').innerText(), /Unidad terminada/); await p.getByRole('button', { name: 'Estudio' }).click(); assert.ok(await p.locator('mark').count() > 10);
  });
  await prueba('cada hueco acepta su respuesta y todas sus variantes', async () => {
    let huecos = 0, variantes = 0;
    for (let i = 1; i <= 13; i++) {
      await ve('teoria-' + i);
      const sols = await p.evaluate(n => { const u = AE.teoria02[n - 1]; return u.bloques.flatMap(b => [...b.f, ...(b.ojo ? [b.ojo] : [])]).flatMap(f => [...f[0].matchAll(/\[\[(.+?)\]\]/g)].map(m => m[1].split('|'))); }, i);
      huecos += sols.length;
      for (let k = 0; k < Math.max(1, ...sols.map(x => x.length)); k++) {
        await p.getByRole('button', { name: 'Estudio' }).click(); await p.getByRole('button', { name: 'Repaso' }).click();
        const mal = await p.evaluate(([S, k]) => { const xs = [...document.querySelectorAll('.hueco input')]; if (xs.length !== S.length) return ['cuenta ' + xs.length + '/' + S.length]; return xs.map((inp, j) => { if (S[j][k] == null) return null; const caja = inp.closest('.hueco'); inp.value = S[j][k]; inp.dispatchEvent(new FocusEvent('blur')); return caja.classList.contains('ok') ? null : S[j][k]; }).filter(Boolean); }, [sols, k]);
        assert.deepEqual(mal, [], 'unidad ' + i + ', variante ' + k); variantes += sols.filter(x => x[k] != null).length;
      }
    }
    assert.ok(huecos > 150 && variantes > huecos, huecos + ' y ' + variantes); await p.getByRole('button', { name: 'Estudio' }).click();
  });
  await prueba('las respuestas pedidas en la revisión valen', async () => {
    const vale = async (u, texto, resp) => { await ve('teoria-' + u); await p.getByRole('button', { name: 'Estudio' }).click(); await p.getByRole('button', { name: 'Repaso' }).click(); const inp = p.locator('.bloque li', { hasText: texto }).locator('.hueco input').first(); await inp.fill(resp); await inp.press('Tab'); assert.equal(await p.locator('.bloque li', { hasText: texto }).locator('.hueco.ok').count(), 1, resp); };
    for (const [u, t, r] of [[2, 'Para esconder', 'paralelismo'], [6, 'Además del silicio', 'refrigeración'], [8, 'En aplicaciones interactivas', 'tiempo de respuesta'], [9, 'La clasificación', 'carga de trabajo'], [9, 'La clasificación', 'dominios'], [3, 'El TDP se puede', 'breves'], [3, 'La fuente de alimentación', 'pico'], [10, 'En la práctica', 'desbalanceo'], [10, 'La aceleración es', 'final'], [11, 'es la parte no', 'paralela'], [7, 'La fiabilidad es', 'periodo de tiempo'], [10, 'Con tamaño de problema', 'escalabilidad fuerte'], [11, 'También se llama', 'escalabilidad débil'], [10, 'El límite', '1 - F']]) await vale(u, t, r);
    await p.getByRole('button', { name: 'Estudio' }).click();
  });
  await prueba('teoría: frecuencias de Tendencias · 12, sin memorias y con la web 03', async () => {
    await ve('teoria-3'); assert.match(await texto(), /De 1978 a finales de los 80 la frecuencia subió un 15/);
    await ve('teoria-2'); assert.doesNotMatch(await texto(), /SRAM|DRAM|flash/);
    await ve('teoria-12'); await p.getByRole('link', { name: 'La ecuación, en la web 03' }).click(); await p.waitForURL(/03-cpu.*teoria-3/); assert.match(await p.locator('h2').nth(1).innerText(), /Rendimiento/);
    await ve('ejercicios'); await p.locator('#ej-ene26c7').getByRole('link', { name: /web 03/ }).click(); await p.waitForURL(/03-cpu.*ejercicios-ene26c7/); assert.equal(await p.locator('#ej-ene26c7').count(), 1);
  });
  const casos = {
    amdahl: { 'Junio 2025 · P1': '2,727', 'E2_2 · ej. 1 A (SSD)': '1,25', 'E2_2 · ej. 1 B (40 núcleos)': '1,563', 'Servidor web': '3,571' },
    escalado: { 'E2_2 · M = 10': '3,5714', 'E2_2 · M = 100': '4,8077', 'E2_2 · M = 1000': '4,9801', 'F = 95 %': '15,4217' },
    cpi: { 'Enero 2026 · C7': '1,1429', 'Junio 2026 · C4': '1,3636', 'C4 con CPI distintos': '1,1538' },
    potencia: { 'E2_1 · ej. 3': '0,49', 'Tendencias · 10': '0,7225', 'Tendencias · 8': '0,3' },
    dvfs: { 'Solo el procesador': '60 %', 'Con el resto del equipo': '65,5 %', 'Conviene terminar pronto': '100 %' },
    disponibilidad: { 'Enero 2025 · P1': '99,4273 %', 'Con MTTF': '99,9 %' },
    serie: { 'Apuntes 2 · p. 11': '99,680361 %', 'Dos servidores en paralelo': '99,945068 %' },
    tendencias: { 'E2_1 · ej. 2': '7,11' },
    roofline: { 'Máquina de 200 GFLOP/s': '4', 'E2_1 en 2030': '7,111' },
    coste: { 'Dado mediano': '36,55 €' },
  };
  for (const s in casos) for (const c in casos[s]) await prueba(`caso ${s} / ${c}`, async () => {
    await ve('sim-' + s); await boton(c);
    assert.equal(await p.locator('.cifras .clave').count(), s === 'tendencias' ? 1 : 0, 'el total sale antes de tiempo'); // en tendencias queda la calculadora de Moore
    if (s === 'tendencias') assert.equal(await p.locator('.pasoslista li.nota').count(), 1);
    await p.getByRole('button', { name: 'Ir al final' }).first().click(); assert.equal(await cifra(), casos[s][c]); assert.equal(await p.locator('.error').count(), 0);
  });
  await prueba('paso a paso con teclado y deslizador', async () => { await ve('sim-amdahl'); await boton('Junio 2025 · P1'); assert.match(await p.locator('.pasos output').innerText(), /0\/4/); await p.locator('h2').last().click(); for (let i = 0; i < 2; i++) await p.keyboard.press('ArrowRight'); assert.match(await p.locator('.pasos output').innerText(), /2\/4/); assert.equal(await p.locator('.barraap i.pend').count(), 1); assert.match(await p.locator('.pasoslista li.on').innerText(), /63,33 %/); await p.keyboard.press('ArrowLeft'); assert.match(await p.locator('.pasos output').innerText(), /1\/4/); await foto(p, 'amdahl-paso1'); });
  await prueba('Amdahl: editar, añadir y quitar partes, y errores claros', async () => {
    await ve('sim-amdahl'); await p.locator('#c-am-n').fill('4'); assert.equal(await cifra(), '0,759'); await p.locator('#c-am-n').fill('16');
    await p.getByRole('button', { name: 'Añadir parte' }).click(); assert.equal(await cifra(), '2,727');
    await p.getByLabel('% del tiempo, parte 1').fill('10'); assert.match(await p.locator('.error').innerText(), /suman 105/);
    await p.getByRole('button', { name: 'Quitar parte 4' }).click(); await p.getByLabel('% del tiempo, parte 1').fill('abc'); assert.match(await p.locator('.error').innerText(), /número válido/);
    await p.getByLabel('% del tiempo, parte 1').fill('5'); assert.equal(await p.locator('.error').count(), 0); await p.getByLabel('Se reparte entre núcleos, parte 1').check(); assert.equal(await cifra(), '3,038');
    await boton('Servidor web'); assert.match(await texto(), /no tiene efecto/);
    await p.locator('#c-am-n0').fill('0'); assert.match(await p.locator('.error').innerText(), /número entero desde 1/);
  });
  await prueba('curvas: métrica, valores de F y errores', async () => { await ve('sim-escalado'); const lineas = n => p.waitForFunction(k => document.querySelectorAll('.graf path.linea').length === k, n); await lineas(5); await p.locator('#c-cu-Fs').fill('80 95'); await lineas(2); await p.locator('#c-cu-met').selectOption('gustafson'); assert.match(await texto(), /121,65/); await p.locator('#c-cu-Fs').fill('120'); assert.match(await p.locator('.error').innerText(), /F tiene que/); });
  await prueba('gráfica: al pasar el puntero salen los valores', async () => { await ve('sim-escalado'); const s = p.locator('.graf svg'); await s.scrollIntoViewIfNeeded(); const bx = await s.boundingBox(); await p.mouse.move(bx.x + bx.width * .5, bx.y + bx.height * .5); assert.match(await p.locator('.graf-pista').innerText(), /F = 0,9/); await foto(p, 'grafica-puntero'); });
  await prueba('CPI: suposición visible, CPI distintos y avisos de datos', async () => {
    await ve('sim-cpi'); await boton('Junio 2026 · C4'); await alFinal(); assert.match(await texto(), /Suposición/); assert.match(await texto(), /0,4 ms/);
    await boton('C4 con CPI distintos'); await alFinal(); assert.notEqual(await cifra(), '1,3636'); assert.match(await texto(), /Está mal/);
    await boton('C4 con CPI distintos'); await p.locator('#c-cp-tm').fill('5'); assert.match(await texto(), /no se usa el tiempo medido/);
    await boton('Enero 2026 · C7'); await p.locator('#c-cp-tm').fill(''); assert.match(await p.locator('.error').innerText(), /CPI medio o el tiempo/);
    await p.locator('#c-cp-tm').fill('1'); assert.match(await p.locator('.error').innerText(), /negativo/);
    await p.locator('#c-cp-tm').fill('30'); await p.getByLabel('CPI (? si no se sabe), clase 1').fill('?'); assert.match(await p.locator('.error').innerText(), /Solo puede faltar/);
  });
  await prueba('potencia: cambiar de modo y de valores', async () => { await ve('sim-potencia'); await p.locator('#po-modo').selectOption('tiempo'); assert.equal(await p.locator('#c-poa-t').count(), 1); assert.equal(await p.locator('#c-poa-w').count(), 0); await p.locator('#po-modo').selectOption('directo'); await p.locator('#c-pob-p').fill('50'); await p.locator('#c-pob-t').fill('10'); assert.equal(await cifra(), '0,5'); await p.locator('#c-pob-p').fill('-1'); assert.match(await p.locator('.error').innerText(), /desde 0/); });
  await prueba('DVFS: plazo corto limita la frecuencia', async () => { await ve('sim-dvfs'); await p.locator('#c-dv-plazo').fill('1,25'); assert.match(await p.locator('.error').innerText(), /80 %/); await p.locator('#c-dv-x').fill('90'); assert.equal(await p.locator('.error').count(), 0); assert.equal(await cifra(), '80 %'); });
  await prueba('serie y paralelo: componer añadiendo', async () => {
    await ve('sim-serie'); await boton('Apuntes 2 · p. 11'); await p.getByRole('button', { name: 'Añadir copia en paralelo a la etapa 2' }).click(); assert.equal(await cifra(), '99,780041 %');
    await p.getByRole('button', { name: 'Añadir etapa en serie' }).click(); assert.equal(await p.locator('.etapa').count(), 6); assert.equal(await cifra(), '99,680261 %');
    await p.getByRole('button', { name: /^Quitar C/ }).last().click(); assert.equal(await p.locator('.etapa').count(), 5);
    await p.locator('#se-modo').selectOption('mttf'); assert.equal(await p.locator('#se-horas').isVisible(), true); assert.equal(await p.locator('.error').count(), 0); await p.locator('#se-horas').fill('x'); assert.equal(await p.locator('.error').count(), 1);
  });
  await prueba('tendencias y Moore', async () => { await ve('sim-tendencias'); await boton('Cada 18 meses'); assert.match(await texto(), /18\.?720/); await boton('E2_1 · ej. 1'); assert.match(await texto(), /16,53/); await p.locator('#c-te-periodos').fill('4'); assert.match(await cifra(), /12,64/); });
  await prueba('roofline: añadir un kernel', async () => { await ve('sim-roofline'); await p.getByRole('button', { name: 'Añadir kernel' }).click(); assert.equal(await p.locator('.cifras > div').count(), 5); await p.waitForFunction(() => document.querySelectorAll('.graf .punto').length === 4); });
  await prueba('al cambiar cualquier cosa, la nota del caso se retira', async () => {
    const cambios = { amdahl: () => p.locator('#c-am-n').fill('8'), escalado: () => p.locator('#c-es-M').fill('7'), cpi: () => p.locator('#c-cp-ic').fill('7'), potencia: () => p.locator('#c-pob-V').fill('1'), dvfs: () => p.locator('#c-dv-x').fill('70'), disponibilidad: () => p.locator('#c-di-mttr').fill('7'), serie: () => p.locator('.etapa input').nth(1).fill('99'), tendencias: () => p.locator('#c-te-cpu').fill('7'), roofline: () => p.locator('#c-ro-bw').fill('70'), coste: () => p.locator('#c-co-area').fill('2') };
    for (const s of SIM) {
      await ve('sim-' + s); const nota = p.locator('main .casos + p.nota').first(), antes = await nota.innerText(); assert.ok(antes.length > 10 && !/Has cambiado/.test(antes), s);
      await cambios[s](); assert.match(await nota.innerText(), /Has cambiado el caso/, s); assert.equal(await p.locator('main .casos').first().locator('[aria-pressed=true]').count(), 0, s);
      await p.locator('main .casos button').first().click(); assert.doesNotMatch(await nota.innerText(), /Has cambiado/, s);
    }
    await ve('sim-serie'); await boton('Dos servidores en paralelo'); await p.locator('#se-horas').fill('5'); assert.match(await p.locator('main .casos + p.nota').innerText(), /Has cambiado/); await boton('Tres en serie'); assert.equal(await p.locator('#se-horas').inputValue(), '1000');
  });
  await prueba('en el paso 0 no se ve ningún resultado', async () => {
    const inicio = () => p.locator('.pasos').getByRole('button', { name: 'Ir al principio' }).click(), sig = () => p.getByRole('button', { name: 'Paso siguiente (flecha derecha)' }).click();
    await ve('sim-dvfs'); await boton('Con el resto del equipo'); await p.waitForSelector('.graf path.linea'); assert.equal(await p.locator('.graf .ref').count(), 0); assert.doesNotMatch(await p.locator('.graf svg').textContent(), /mínimo/); await alFinal(); await p.waitForSelector('.graf .ref', { state: 'attached' }); await inicio(); await p.waitForSelector('.graf path.linea'); assert.equal(await p.locator('.graf .ref').count(), 0);
    await ve('sim-roofline'); await boton('Máquina de 200 GFLOP/s'); await p.waitForSelector('.graf path.linea'); assert.equal(await p.locator('main table').count(), 0); assert.equal(await p.locator('.graf .punto, .graf .ref').count(), 0); await sig(); await sig(); await p.waitForFunction(() => document.querySelectorAll('.graf .punto').length === 1); assert.equal(await p.locator('main table').count(), 0); await alFinal(); assert.equal(await p.locator('main table').count(), 1);
    await ve('sim-tendencias'); await boton('E2_1 · ej. 2'); assert.equal(await p.locator('main table').count(), 0); assert.equal(await p.locator('.graf').count(), 0); await sig(); assert.equal(await p.locator('main tbody tr').count(), 1); await sig(); assert.equal(await p.locator('main tbody tr').count(), 2); assert.equal(await p.locator('.graf').count(), 0); await alFinal(); assert.equal(await p.locator('main tbody tr').count(), 3); await p.waitForSelector('.graf path.linea');
    await ve('sim-coste'); await boton('Dado mediano'); assert.doesNotMatch(await texto(), /36,5|36,6/); assert.equal(await p.locator('.graf, main table').count(), 0); await alFinal(); await p.waitForSelector('.graf .punto'); assert.match(await p.locator('.graf svg').textContent(), /36,6 €/);
    await ve('sim-amdahl'); await boton('Junio 2025 · P1'); assert.equal(await p.locator('.graf, main table').count(), 0); await alFinal(); await p.waitForSelector('.graf path.linea');
  });
  await prueba('mensajes, coste, servidor web y supuestos', async () => {
    await ve('sim-serie'); await p.locator('.etapa input').nth(1).fill('101'); assert.match(await p.locator('.error').innerText(), /en %.*desde 0 hasta 100/);
    await ve('sim-amdahl'); await p.getByLabel('Factor por núcleo, parte 1').fill('0'); assert.match(await p.locator('.error').innerText(), /mayor que 0/); assert.match(await p.locator('main .casos + p.nota').innerText(), /Has cambiado/);
    await boton('Junio 2025 · P1'); assert.match(await texto(), /la parte secuencial no tiene coma flotante/);
    await boton('Servidor web'); await alFinal(); assert.equal(await p.locator('.cifras > div').count(), 2); assert.doesNotMatch(await texto(), /límite con núcleos infinitos/); assert.equal(await p.locator('.graf').count(), 0);
    await ve('sim-coste'); await alFinal(); assert.match(await texto(), /Dados buenos: 201,8\d\./); assert.match(await texto(), /yield de oblea del 100 %/);
    await ve('ejercicios'); assert.match(await p.locator('#ej-jun25p1').innerText(), /parte secuencial no tiene coma flotante/); assert.match(await p.locator('#ej-e214').innerText(), /solo la energía dinámica/);
  });
  await prueba('serie: cambiar de % a MTTF conserva la disponibilidad', async () => {
    for (const c of ['Apuntes 2 · p. 11', 'Con el disco duplicado']) {
      await ve('sim-serie'); await boton(c); await alFinal(); const antes = await cifra(); await p.locator('#se-modo').selectOption('mttf'); assert.equal(await cifra(), antes, c); assert.match(await texto(), /MTTR de 24 h/); assert.doesNotMatch((await p.locator('.etapa input').evaluateAll(a => a.map(x => x.value))).join(' '), /\d,\d{6}/); await p.locator('#se-modo').selectOption('disp'); assert.equal(await cifra(), antes, c);
    }
    await p.locator('.etapa input').nth(1).fill('100'); const a = await cifra(); await p.locator('#se-modo').selectOption('mttf'); assert.equal(await cifra(), a); assert.equal(await p.locator('.error').count(), 0);
    await p.locator('#se-modo').selectOption('disp'); await p.locator('.etapa input').nth(1).fill('x'); await p.locator('#se-modo').selectOption('mttf'); assert.match(await texto(), /No se ha podido convertir Hardware/);
    assert.match(await texto(), /sin reparación/);
  });
  await prueba('roofline en móvil: los nombres de los puntos no se pisan', async () => {
    const q = await nueva(390, 800, 'light');
    for (const c of ['Máquina de 200 GFLOP/s', 'Memoria más rápida', 'E2_1 en 2030']) {
      await q.goto(u + '#sim-roofline'); await q.reload(); await q.getByRole('button', { name: c, exact: true }).click(); await q.getByRole('button', { name: 'Ir al final' }).click(); await q.waitForFunction(() => document.querySelectorAll('.graf .punto').length === 3);
      const choques = await q.evaluate(() => { const r = [...document.querySelectorAll('.graf text.fuerte')].map(e => [e.textContent, e.getBoundingClientRect()]), out = []; r.forEach(([a, x], i) => r.slice(i + 1).forEach(([b, y]) => { if (x.left < y.right - 1 && x.right > y.left + 1 && x.top < y.bottom - 3 && x.bottom > y.top + 3) out.push(a + '/' + b); })); return { n: r.length, out }; });
      assert.deepEqual(choques, { n: 3, out: [] }, c); if (out && c.startsWith('Máquina')) await q.locator('.graf').screenshot({ path: `${out}/roofline-movil.png` });
    }
    await q.context().close();
  });
  await prueba('todos los ejercicios: la respuesta esperada se da por buena y la solución se abre', async () => {
    await ve('ejercicios'); const n = await p.locator('.ejer').count(); assert.equal(n, 20);
    const R = await p.evaluate(() => AE.ejercicios02().map(e => ({ id: e.id, r: (e.campos || []).map(c => typeof c.r === 'number' ? String(Math.round(c.r * 10000) / 10000).replace('.', ',') : [].concat(c.r)[0]) })));
    for (const e of R) { const a = p.locator('#ej-' + e.id); for (const [i, v] of e.r.entries()) { const c = p.locator(`#r-${e.id}-${i}`); (await c.evaluate(x => x.tagName)) === 'SELECT' ? await c.selectOption(v) : await c.fill(v); } await a.getByRole('button', { name: 'Corregir' }).click(); assert.equal(await a.locator('.resp .si').count(), e.r.length, e.id); await a.getByRole('button', { name: 'Ver la solución' }).click(); assert.ok((await a.locator('.sol').innerText()).length > 40, e.id); }
    assert.deepEqual(await sinDesborde(p), []);
    if (out) await p.locator('#ej-ene26c7').screenshot({ path: `${out}/ejercicio.png` });
    await p.locator('#r-moore-0').fill('99'); await p.locator('#ej-moore').getByRole('button', { name: 'Corregir' }).click(); assert.equal(await p.locator('#ej-moore .no').count(), 1);
  });
  await prueba('respuestas redondeadas a mano y las de la solución oficial', async () => {
    await ve('ejercicios'); const pon = async (id, vals) => { for (const [i, v] of Object.entries(vals)) await p.locator(`#r-${id}-${i}`).fill(v); await p.locator('#ej-' + id).getByRole('button', { name: 'Corregir' }).click(); return p.locator('#ej-' + id + ' .resp .si').count(); };
    assert.equal(await pon('moore', { 0: '16,5' }), 1); assert.equal(await pon('e221', { 0: '1,25', 1: '1,56' }), 2); assert.equal(await pon('e222', { 0: '3,571', 1: '4,808', 2: '4,98', 3: '8,2', 4: '80,2', 5: '800,2' }), 6);
    assert.equal(await pon('e223', { 0: '35,71', 1: '4,81', 2: '0,498', 3: '82', 4: '80,2', 5: '80,02' }), 6); assert.equal(await pon('jun25p1', { 0: '31,7', 3: '2,727' }), 2);
    assert.equal(await pon('ene26c7', { 0: '5', 1: '16,67', 3: '4', 4: '1,143' }), 4); assert.equal(await pon('ene26c7', { 0: '0,05', 1: '1/6' }), 4); assert.equal(await pon('ene25p1', { 0: '4166,67', 1: '0,99427', 2: '28635' }), 3); assert.equal(await pon('ene25p1', { 1: '99,427 %' }), 3);
    await pon('ene25p1', { 2: '28650' }); assert.match(await p.locator('#ej-ene25p1').innerText(), /solución oficial. Lee el aviso/);
    assert.equal(await pon('jun25c1', { 0: 'Rendimiento del proceso' }), 1); assert.equal(await pon('jun26c4', { 0: '1,5 ms', 1: '1,36', 2: '1,1', 3: '0,4' }), 4);
  });
  await prueba('avisos enlazan con su ejercicio', async () => { await ve('avisos'); const hs = await p.locator('.avisoitem a').evaluateAll(a => a.map(x => x.getAttribute('href'))); assert.equal(hs.length, 5); assert.doesNotMatch(await texto(), /28 635|Tendencias · 3/); await ve('ejercicios'); for (const x of hs) assert.equal(await p.locator('#ej-' + x.split('-').slice(1).join('-')).count(), 1, x); });
  await prueba('test: 15 preguntas, explicación y repetir falladas', async () => { await ve('test'); assert.equal(await p.locator('.preg').count(), 15); await p.locator('.preg').nth(0).locator('input[value="1"]').check(); for (let i = 1; i < 15; i++) await p.locator('.preg').nth(i).locator('input[value="0"]').check(); assert.equal(await p.locator('.expl').count(), 15); await foto(p, 'test-hecho'); await p.getByRole('button', { name: /Repetir las 1/ }).click(); assert.equal(await p.locator('.preg').count(), 1); });
  await prueba('el progreso se guarda', async () => { const n = await p.evaluate(() => Object.keys(AE.leer('prog.02', {})).filter(k => /^(teoria|ej|test)/.test(k)).length); assert.ok(n >= 30, String(n)); await ve('inicio'); assert.match(await texto(), /Ejercicios \(\d+ resueltos\)/); });
  await prueba('abierta como archivo, sin servidor', async () => { const q = await nueva(1100, 800); await q.goto('file://' + raiz + '/temas/02-rendimiento/index.html#sim-amdahl'); await q.getByRole('button', { name: 'Ir al final' }).click(); assert.equal(await q.locator('.cifras .clave b').first().innerText(), '2,727'); await q.goto('file://' + raiz + '/temas/02-rendimiento/index.html#teoria-10'); assert.ok(await q.locator('mark').count() > 5); });
  }
  await b.close(); srv.close();
  console.log(`${ok} pruebas bien, ${fallos.length} fallos`); fallos.forEach(f => console.log(' ✗ ' + f)); process.exit(fallos.length ? 1 : 0);
})();
