/* Recorre la web 07 en Chromium: consola limpia, sin desbordes, y prueba cada parte como lo haría una persona.
   Uso: node pruebas/navegador-07.js rutas|funciones [carpeta de capturas] */
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const raiz = path.join(__dirname, '..'), parte = process.argv[2], out = process.argv[3];
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipo[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise(s => srv.once('listening', s));
  const base = `http://127.0.0.1:${srv.address().port}`, u = base + '/temas/07-laboratorios/index.html', b = await chromium.launch(), fallos = []; let ok = 0;
  const prueba = async (n, f) => { try { await f(); ok++; } catch (e) { fallos.push(`${n}: ${e.message.split('\n').slice(0, 9).join(' ')}`); } };
  const nueva = async (w, h, tema) => { const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema || 'light' }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => fallos.push('error de página: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url || '')) fallos.push('consola: ' + m.text()); }); return p; };
  const p = await nueva(1280, 900), ve = async h => { await p.goto(u + '#' + h); await p.reload(); await p.waitForSelector('main h1, main h2'); }, foto = async (q, n, todo) => out && q.screenshot({ path: `${out}/${n}.png`, fullPage: !!todo });
  const cifra = () => p.locator('.cifras .clave b').first().innerText();
  const fin = async () => { const x = p.getByRole('button', { name: 'Ir al final' }); if (await x.isEnabled()) await x.click(); }, caso = n => p.getByRole('button', { name: n, exact: true }).click();
  const texto = () => p.locator('main').innerText();
  const SIM = ['perf', 'planificacion', 'ambito', 'carrera', 'region', 'slurm', 'lab2', 'csc'], NU = 12, RUT = ['inicio', ...Array.from({ length: NU }, (_, i) => 'teoria-' + (i + 1)), ...SIM.map(s => 'sim-' + s), 'ejercicios', 'test', 'avisos'];
  const desborde = q => q.evaluate(() => { const W = document.documentElement.clientWidth; return document.documentElement.scrollWidth > W + 1 ? [...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('.rueda,pre,.pest')).slice(0, 3).map(e => e.tagName + '.' + e.className) : []; });

  if (parte !== 'funciones') {
    for (const [w, t] of [[1280, 'light'], [390, 'dark'], [720, 'light'], [1280, 'dark'], [390, 'light']]) {
      const q = await nueva(w, 850, t), foton = (w === 1280 && t === 'light') || (w === 390 && t === 'dark');
      for (const r of RUT) {
        await q.goto(u + '#' + r); await q.waitForSelector('main h1, main h2');
        await prueba(`desborde ${r} a ${w}px ${t}`, async () => assert.deepEqual(await desborde(q), []));
        if (r.startsWith('sim-')) await prueba(`desborde ${r} al final a ${w}px ${t}`, async () => { const bt = q.getByRole('button', { name: 'Ir al final' }); await bt.click(); assert.deepEqual(await desborde(q), []); });
        if (foton) await foto(q, `${r}-${w}`, r.startsWith('sim-') || r === 'inicio');
      }
      await q.context().close();
    }
  }

  if (parte !== 'rutas') {
  await prueba('unidades, frases con fuente y hueco', async () => { await ve('teoria-1'); assert.equal(await p.evaluate(() => AE.teoria07.length), NU); });
  await prueba('modo Repaso: aciertos, fallos y variantes', async () => {
    await ve('teoria-5'); await p.getByRole('button', { name: 'Repaso' }).click(); const n = await p.locator('.hueco input').count(); assert.ok(n >= 15);
    await p.locator('.hueco input').first().fill('ESCRIBE'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.ok').count(), 1);
    await p.locator('.hueco input').first().fill('nada'); await p.keyboard.press('Enter'); assert.equal(await p.locator('.hueco.no').count(), 1);
    while (await p.locator('.hueco button').count()) await p.locator('.hueco button').first().click(); assert.match(await p.locator('.barra-modo').innerText(), /Unidad terminada/); await p.getByRole('button', { name: 'Estudio' }).click(); assert.ok(await p.locator('mark').count() >= 15);
  });
  await prueba('huecos: cada uno acepta su respuesta y todas sus variantes', async () => {
    await ve('teoria-1');
    const r = await p.evaluate(() => {
      let n = 0; const malas = [], caja = document.body.appendChild(document.createElement('div'));
      for (const f of AE.teoria07.flatMap(u => u.bloques.flatMap(x => [...x.f, ...(x.ojo ? [x.ojo] : [])]))) for (const q of f[0].matchAll(/\[\[(.+?)\]\]/g)) for (const v of q[1].split('|')) {
        const nodos = AE.frase(q[0], true, () => {}).filter(Boolean); AE.vaciar(caja, nodos);
        const inp = caja.querySelector('.hueco input'); inp.value = v; inp.dispatchEvent(new Event('blur')); n++;
        if (!caja.querySelector('.hueco.ok')) malas.push(q[1] + ' ← ' + v);
      }
      caja.remove(); return { n, malas };
    });
    assert.deepEqual(r.malas, []); assert.ok(r.n > 400, String(r.n));
  });
  await prueba('huecos: las respuestas que pidió la revisión', async () => {
    const pares = [['da el tiempo', 'total de ejecución'], ['dividiendo la energía', 'tiempo de ejecución'], ['se divide entre las', 'núcleos'], ['Ripes decide si salta', 'la etapa de ejecución'], ['Ripes decide si salta', 'etapa EX'], ['deja la decisión', 'el compilador'], ['devuelve tiempo de', 'wall clock'], ['`master` hace que', 'hilo 0'], ['solo cubre', 'una'], ['la zona densa vuelve', 'un solo']];
    const malas = await p.evaluate(ps => { const caja = document.body.appendChild(document.createElement('div')), fs = AE.teoria07.flatMap(u => u.bloques.flatMap(x => x.f));
      const out = ps.filter(([clave, v]) => { const f = fs.find(x => x[0].includes(clave)); if (!f) return true; AE.vaciar(caja, AE.frase(f[0], true, () => {}).filter(Boolean)); const inp = caja.querySelector('.hueco input'); inp.value = v; inp.dispatchEvent(new Event('blur')); return !caja.querySelector('.hueco.ok'); }); caja.remove(); return out; }, pares);
    assert.deepEqual(malas, []);
  });
  const espera = {
    planificacion: { 'Uniforme, static': '4', 'Zona densa, static': '32', 'Zona densa, dynamic,1': '11', 'Creciente, static': '58', 'Creciente, static,1': '40', 'guided con 40': '10', 'dynamic,1 caro': '16', 'A mano': '8' },
    ambito: { 'Ej. 6 mal: shared': '?', 'Ej. 6 mal: private': '44', 'Ej. 6 bien: reduction': '13', 'Ej. 6: firstprivate': '44', 'Ej. 6: first + last': '26', 'Ej. 6: solo lastprivate': '?', 'Ej. 9: sumar 1…100': '5050', 'Escribir en una compartida': '10 o 20 o 30 o 40' },
    carrera: { 'Los dos leen antes de escribir': '1', 'Uno detrás de otro': '2', 'El peor caso, 2 sumas': '2', 'Con atomic': '2', 'Con critical': '2', 'Con reduction': '4' },
    region: { 'single': '10', 'single nowait': '7', 'master': '9', 'critical': '10', 'Dos for con nowait': '10', 'Dos for con barrera': '16', 'sections': '7' },
    perf: { 'Una sola medida': '128,2 W', 'Reparto estático': '500 J', 'Reparto dinámico': '150 J', 'Comparar versiones': '150 J' },
    slurm: { 'Información del nodo': 'Bien', 'En una GPU': 'Bien', 'Benchmark': 'Bien', 'Con perf': 'Bien', 'Energía sin srun': 'Mal', 'Energía con srun': 'Bien', 'Práctica sin reservar CPU': 'Ojo', 'Sin #!': 'Mal' },
    lab2: { 'Código 1, sin forwarding': '13', 'Código 1, con forwarding': '9', 'Código 1, ciclo único': '5', 'Código 2: bucle': '18', 'Código 2 sin saltos': '11', 'Código 3': '16', 'Código 3 reordenado': '14' },
  };
  for (const s in espera) await prueba(`casos de ${s}`, async () => { await ve('sim-' + s); for (const c in espera[s]) { await caso(c); assert.equal(await p.locator('.cifras .clave').count(), 0, `${c}: no enseñar el resultado al elegir`); await fin(); assert.equal(await cifra(), espera[s][c], c); assert.equal(await p.locator('.error[role=alert]').count(), 0, c); } });
  await prueba('casos de csc: producto y reparto', async () => { await ve('sim-csc'); await fin(); assert.match(await texto(), /\(6, 6, 24, 33\)/); await p.getByRole('button', { name: 'Reparto entre hilos' }).click(); await fin(); assert.equal(await cifra(), '4'); for (const c of ['Zona densa', 'Columna enorme', 'Columnas vacías']) { await caso(c); assert.equal(await p.locator('.cifras .clave').count(), 0, c); for (const r of ['columnas', 'nnz', 'dynamic']) { await p.locator('#c-csc-reparto').selectOption(r); await fin(); assert.match(await cifra(), /^\d/, c + r); } assert.equal(await p.locator('.gantt .gfila').count(), 2); } await p.getByRole('button', { name: 'Producto y = A·x' }).click(); await fin(); assert.match(await texto(), /y = A·x/); });
  await prueba('paso a paso con teclado', async () => { await ve('sim-planificacion'); assert.match(await p.locator('.pasos output').innerText(), /0\/4/); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); assert.match(await p.locator('.pasos output').innerText(), /2\/4/); assert.match(await p.locator('.relato').innerText(), /hilo 1/); await foto(p, 'plan-paso2'); });
  await prueba('planificación: campos que se apagan y errores claros', async () => { await ve('sim-planificacion'); assert.ok(await p.locator('#c-pla-chunk').isDisabled() && await p.locator('#c-pla-sobre').isDisabled()); await p.locator('#c-pla-tipo').selectOption('dynamic'); assert.ok(await p.locator('#c-pla-chunk').isEnabled()); await p.locator('#c-pla-n').fill('999'); assert.match(await p.locator('.error').innerText(), /entero desde 1 hasta 200/); await p.locator('#c-pla-n').fill('abc'); assert.match(await p.locator('.error').innerText(), /número/); await p.locator('#c-pla-n').fill('12'); assert.equal(await p.locator('.error').count(), 0); await p.locator('#c-pla-perfil').selectOption('mano'); await p.getByText('Más parámetros').click(); await p.locator('#c-pla-lista').fill('x y'); assert.match(await p.locator('.error').innerText(), /números positivos/); await p.locator('#c-pla-perfil').selectOption('uniforme'); assert.equal(await p.locator('.error').count(), 0, 'un campo apagado no deja el error puesto'); });
  await prueba('ámbito: editar y error', async () => { await ve('sim-ambito'); await p.locator('#c-amb-clausula').selectOption('reduction'); await p.locator('#c-amb-hasta').fill('8'); assert.equal(await cifra(), '39'); await p.locator('#c-amb-hasta').fill('-3'); assert.match(await p.locator('.error').innerText(), /menor/); });
  await prueba('carrera: botones de hilo, resultados y órdenes imposibles', async () => { await ve('sim-carrera'); await p.getByRole('button', { name: 'Hilo 1' }).click(); assert.match(await p.locator('.relato').innerText(), /Hilo 1: lee 0/); await p.getByRole('button', { name: 'Hilo 0' }).click(); assert.match(await p.locator('.pasos output').innerText(), /2\/6/); await fin(); assert.match(await texto(), /Todos los finales posibles/); await p.getByRole('button', { name: 'Ver cómo sale 1' }).click(); await fin(); assert.equal(await cifra(), '1'); await p.locator('#c-car-orden').fill('a'); assert.match(await p.locator('.error').innerText(), /solo van números/); await p.locator('#c-car-orden').fill('5'); assert.match(await p.locator('.error').innerText(), /no existe el hilo 5/); await p.locator('#c-car-protege').selectOption('critical'); assert.equal(await p.locator('.error').count(), 0); await p.locator('#c-car-orden').fill('0 1'); assert.match(await p.locator('.error').innerText(), /sección crítica/); await p.locator('#c-car-orden').fill(''); await p.locator('#c-car-hilos').fill('4'); await p.locator('#c-car-veces').fill('3'); assert.match(await p.locator('.error').innerText(), /demasiados/); });
  await prueba('región: editar el programa y error', async () => { await ve('sim-region'); await p.locator('#reg-prog').fill('todos 2\nbarrier'); await fin(); assert.equal(await cifra(), '2'); await p.locator('#reg-prog').fill('bucle 2'); assert.match(await p.locator('.error').innerText(), /Línea 1/); await p.locator('#reg-prog').fill('todos 1 2 3'); assert.match(await p.locator('.error').innerText(), /hay 4 hilos/); });
  await prueba('slurm: las casillas cambian el script y al revés', async () => { await ve('sim-slurm'); await caso('Benchmark'); await p.locator('#slu-d_cpus_per_task').fill('2'); assert.match(await p.locator('#slu-script').inputValue(), /--cpus-per-task=2\n/); await fin(); assert.equal(await cifra(), 'Ojo'); await p.locator('#slu-d_time').fill('00:00:10'); await fin(); assert.equal(await cifra(), 'Mal'); await p.locator('#slu-d_time').fill(''); assert.doesNotMatch(await p.locator('#slu-script').inputValue(), /--time/); await p.locator('#slu-d_time').fill('00:01:00'); assert.match(await p.locator('#slu-script').inputValue(), /#SBATCH --time=00:01:00/); await p.locator('#slu-script').fill('#!/bin/bash\n#SBATCH --partition=stan\n./a'); assert.equal(await p.locator('#slu-d_partition').inputValue(), 'stan'); await caso('Energía con srun'); assert.ok(await p.locator('#c-slu-dur').isDisabled() && await p.locator('#c-slu-job').isDisabled()); await p.locator('#slu-script').fill(''); assert.match(await p.locator('.error').innerText(), /vacío/); });
  await prueba('lab2: cambiar de procesador y errores', async () => { await ve('sim-lab2'); await p.locator('#c-lab-maq').selectOption('con'); await fin(); assert.equal(await cifra(), '9'); assert.ok(await p.locator('#c-lab-val').isDisabled()); await p.getByRole('button', { name: 'Código 3', exact: true }).click(); assert.ok(await p.locator('#c-lab-val').isEnabled()); await p.locator('#lab-prog').fill('add t0, t1'); assert.match(await p.locator('.error').innerText(), /Línea 1/); });
  await prueba('al cambiar algo, la nota del caso deja de valer', async () => {
    const cambios = { planificacion: () => p.locator('#c-pla-p').fill('3'), ambito: () => p.locator('#c-amb-inicial').fill('9'), carrera: () => p.getByRole('button', { name: 'Hilo 1' }).click(), region: () => p.locator('#reg-prog').fill('todos 1'), csc: () => p.locator('#csc-mat').fill('1 0\n0 1\n'), perf: () => p.locator('#perf-dat').fill('a; 1; 2'), slurm: () => p.locator('#slu-d_nodes').fill('2'), lab2: () => p.locator('#c-lab-maq').selectOption('con') };
    for (const s in cambios) { await ve('sim-' + s); if (s === 'csc') await p.locator('#c-csc-x').fill('1 1 1 1'); else await cambios[s](); assert.match(await texto(), /Has cambiado el caso: pulsa su botón/, s); assert.equal(await p.locator('.casos button[aria-pressed=true]').count(), 0, s); }
    await ve('sim-planificacion'); await caso('Creciente, static'); assert.doesNotMatch(await texto(), /Has cambiado/);
  });
  await prueba('un campo desactivado con un valor no válido no bloquea, y uno válido se conserva', async () => {
    const limpio = async n => assert.equal(await p.locator('.error[role=alert]').count(), 0, n);
    await ve('sim-planificacion'); const tipo = x => p.locator('#c-pla-tipo').selectOption(x);
    await tipo('dynamic'); await p.locator('#c-pla-chunk').fill('5'); await tipo('static'); await tipo('guided'); assert.equal(await p.locator('#c-pla-chunk').inputValue(), '5');
    await p.locator('#c-pla-chunk').fill('abc'); assert.equal(await p.locator('.error[role=alert]').count(), 1); await tipo('static'); await limpio('chunk'); assert.equal(await p.locator('#c-pla-chunk').inputValue(), '2');
    assert.ok(!(await p.locator('#c-pla-base').isVisible())); await p.locator('#c-pla-base').evaluate(e => { e.value = 'zz'; e.dispatchEvent(new Event('input')); }); assert.ok(await p.locator('#c-pla-base').isVisible(), 'el campo con error se despliega');
    await ve('sim-csc'); await p.getByRole('button', { name: 'Reparto entre hilos' }).click(); await p.locator('#c-csc-p').fill('99'); await p.getByRole('button', { name: 'Producto y = A·x' }).click(); await limpio('csc p'); await p.locator('#c-csc-x').fill('q'); await p.getByRole('button', { name: 'Reparto entre hilos' }).click(); await limpio('csc x');
    await ve('sim-slurm'); await p.locator('#c-slu-dur').fill('abc'); await p.locator('#c-slu-modo').selectOption('bash'); await limpio('slurm'); assert.ok(await p.locator('#slu-d_partition').isDisabled());
    await ve('sim-lab2'); await p.getByRole('button', { name: 'Código 3', exact: true }).click(); await p.locator('#c-lab-val').fill('abc'); await p.locator('#lab-prog').fill('li t0, 1'); await limpio('lab2');
    await ve('sim-carrera'); await p.locator('#c-car-orden').fill('1 1 1'); await p.locator('#c-car-veces').fill('2'); await limpio('carrera');
  });
  await prueba('huecos: sinónimos y plurales', async () => {
    const casos = [['teoria-6', 'no reparte', 'iteración'], ['teoria-6', 'Va bien cuando', 'iguales'], ['teoria-10', 'piden recursos', 'opciones'], ['teoria-5', 'Se arregla con', 'reducciones'], ['teoria-1', 'eventos', 'core'], ['teoria-7', 'Puede haber', 'múltiples']];
    for (const [r, , resp] of casos) { await ve(r); await p.getByRole('button', { name: 'Repaso' }).click(); const n = await p.locator('.hueco input').count(); let vale = false; for (let i = 0; i < n && !vale; i++) { const x = p.locator('.hueco input').nth(i); const antes = await p.locator('.hueco.ok').count(); await x.fill(resp); await x.press('Enter'); vale = await p.locator('.hueco.ok').count() > antes; } assert.ok(vale, resp); await p.getByRole('button', { name: 'Estudio' }).click(); }
  });
  await prueba('perf: el punto de millares se avisa', async () => { await ve('sim-perf'); await p.locator('#perf-dat').fill('a; 1; 1.152\nb; 1; 1.152,5'); await fin(); assert.match(await texto(), /se ha leído como 1152/); assert.match(await texto(), /1152,5/); await p.locator('#c-perf-reposo').fill('1.000'); await fin(); assert.match(await texto(), /Reposo: «1\.000» se ha leído como 1000/); await p.locator('#c-perf-reposo').fill('x'); assert.match(await p.locator('.error').innerText(), /reposo/); });
  await prueba('slurm: varias opciones, sin límite y variable delante de la orden', async () => { await ve('sim-slurm'); await p.locator('#slu-script').fill('#!/bin/bash\n#SBATCH -N 1 -c 4\n#SBATCH --time=0\nOMP_NUM_THREADS=8 ./p'); assert.equal(await p.locator('#slu-d_nodes').inputValue(), '1'); assert.equal(await p.locator('#slu-d_cpus_per_task').inputValue(), '4'); await fin(); assert.match(await texto(), /pide no tener límite/); assert.match(await texto(), /8 hilos y se reservan 4/); await p.locator('#slu-d_cpus_per_task').fill('8'); assert.match(await p.locator('#slu-script').inputValue(), /#SBATCH -N 1 --cpus-per-task=8\n/); await p.locator('#slu-script').fill('#!/bin/bash\n#SBATCH --time=1-00:00:00\n./p'); await fin(); assert.equal(await cifra(), 'Bien'); });
  await prueba('región: dos critical seguidos', async () => { await ve('sim-region'); await p.locator('#c-reg-p').fill('2'); await p.locator('#reg-prog').fill('todos 0 100\ncritical 2\ncritical 2'); await fin(); assert.equal(await cifra(), '104'); });
  await prueba('avisos: dos apartados y qué responder', async () => { await ve('avisos'); const h = await p.locator('main h3').allInnerTexts(); assert.deepEqual(h, ['Afecta al examen', 'Curiosidades']); const n = await p.locator('main .avisos').first().locator('li').count(); assert.equal(await p.locator('main .avisos').first().getByText('En el examen, responde:').count(), n); assert.doesNotMatch(await texto(), /2924|script3|sin `srun`/); });
  await prueba('inicio y clausulas: textos corregidos', async () => { await ve('inicio'); assert.match(await texto(), /Aquí no se escribe C/); await ve('ejercicios'); const t = await p.locator('#ej-clausulas').innerText(); assert.match(t, /Los bucles \(2\) a \(4\)/); for (const k of [1, 2, 3, 4]) assert.ok(t.includes(`// (${k})\n`), `etiqueta ${k} al principio`); });
  await prueba('perf: datos mal escritos', async () => { await ve('sim-perf'); await p.locator('#perf-dat').fill('a; 2'); assert.match(await p.locator('.error').innerText(), /Línea 1/); });
  await prueba('todos los ejercicios: la respuesta esperada se da por buena y la solución se abre', async () => {
    await ve('ejercicios'); const n = await p.locator('.ejer').count(); assert.ok(n >= 18);
    const R = await p.evaluate(() => AE.ejercicios07().map(e => ({ id: e.id, r: (e.campos || []).map(c => typeof c.r === 'number' ? String(Math.round(c.r * 1000) / 1000).replace('.', ',') : c.r) })));
    for (const e of R) { const a = p.locator('#ej-' + e.id); for (const [i, v] of e.r.entries()) { const c = p.locator(`#r-${e.id}-${i}`); (await c.evaluate(x => x.tagName)) === 'SELECT' ? await c.selectOption(v) : await c.fill(v); } await a.getByRole('button', { name: 'Corregir' }).click(); assert.equal(await a.locator('.resp .si').count(), e.r.length, e.id); await a.getByRole('button', { name: 'Ver la solución' }).click(); assert.ok((await a.locator('.sol').innerText()).length > 40, e.id); }
    assert.deepEqual(await desborde(p), []);
    await p.locator('#r-ene26c1-0').fill('99'); await p.locator('#ej-ene26c1').getByRole('button', { name: 'Corregir' }).click(); assert.equal(await p.locator('#ej-ene26c1 .no').count(), 1);
    if (out) for (const id of ['ene25p4', 'lab2datos', 'reparto']) await p.locator('#ej-' + id).screenshot({ path: `${out}/ej-${id}.png` });
  });
  await prueba('ejercicios en móvil con las soluciones abiertas, sin desbordes', async () => { const q = await nueva(390, 800, 'dark'); await q.goto(u + '#ejercicios'); await q.waitForSelector('.ejer'); await q.evaluate(() => document.querySelectorAll('.ejer').forEach(a => [...a.querySelectorAll('button')].find(x => x.textContent === 'Ver la solución').click())); assert.deepEqual(await desborde(q), []); if (out) await q.locator('#ej-ene26c6').screenshot({ path: `${out}/ej-ene26c6-390.png` }); await q.context().close(); });
  await prueba('test: 15 preguntas, explicación y repetir falladas', async () => { await ve('test'); assert.equal(await p.locator('.preg').count(), 15); await p.locator('.preg').nth(0).locator('input[value="1"]').check(); for (let i = 1; i < 15; i++) await p.locator('.preg').nth(i).locator('input[value="0"]').check(); assert.equal(await p.locator('.expl').count(), 15); await p.getByRole('button', { name: /Repetir las 1/ }).click(); assert.equal(await p.locator('.preg').count(), 1); });
  await prueba('avisos: los enlaces llevan a un ejercicio que existe', async () => { await ve('avisos'); const hs = await p.locator('main .avisos a').evaluateAll(a => a.map(x => x.getAttribute('href'))); assert.ok(hs.length >= 6); const ids = await p.evaluate(() => AE.ejercicios07().map(e => '#ejercicios-' + e.id)); for (const x of hs) assert.ok(ids.includes(x), x); });
  await prueba('progreso guardado', async () => { await ve('inicio'); assert.match(await texto(), /Ejercicios \(\d+ resueltos\)/); assert.match(await texto(), /mejor marca: \d+ de 15/); });
  await prueba('abierta como archivo, sin servidor', async () => { const q = await nueva(1100, 800); await q.goto('file://' + raiz + '/temas/07-laboratorios/index.html#sim-lab2'); await q.getByRole('button', { name: 'Ir al final' }).click(); assert.equal(await q.locator('.cifras .clave b').first().innerText(), '13'); await q.context().close(); });
  }
  await b.close(); srv.close();
  console.log(`${ok} pruebas bien, ${fallos.length} fallos`); fallos.forEach(f => console.log(' ✗ ' + f)); process.exit(fallos.length ? 1 : 0);
})();
