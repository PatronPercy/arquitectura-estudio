/* Recorre la web 08 en Chromium: exámenes enteros, recarga, reloj, pausa, entrega, resultados y tamaños de pantalla.
   Uso: node pruebas/navegador-08.js rutas|funciones|revision [carpeta de capturas]   (mejor una parte cada vez) */
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const raiz = path.join(__dirname, '..'), parte = process.argv[2], out = process.argv[3];
const tipo = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const MODELOS = ['ene25', 'jun25', 'ene26', 'jun26', 'mezcla'];
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipo[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise(s => srv.once('listening', s));
  const base = `http://127.0.0.1:${srv.address().port}`, u = base + '/temas/08-simulacro/index.html', b = await chromium.launch(), fallos = []; let ok = 0;
  const prueba = async (n, f) => { try { await f(); ok++; } catch (e) { fallos.push(`${n}: ${e.message.split('\n').slice(0, 9).join(' ')}`); } };
  const nueva = async (w = 1280, h = 900, tema = 'light', ctx) => { const c = ctx || await b.newContext({ viewport: { width: w, height: h }, colorScheme: tema }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => fallos.push('error de página: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url || '')) fallos.push('consola: ' + m.text()); }); return p; };
  const foto = async (q, n, entera) => out && q.screenshot({ path: `${out}/${n}.png`, fullPage: entera });

  const ve = async (p, h, url = u) => { await p.goto(url + '#' + h); await p.waitForSelector('main h2, main .barra'); };
  const limpia = async (p, url = u) => { await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.goto(url + '#inicio'); await p.reload(); await p.waitForSelector('.modelos'); };
  const empieza = async (p, m, version) => { if (version) await p.locator('#version').fill(String(version)); await p.locator(`[data-m=${m}] button.pri`).click(); await p.waitForSelector('.cuestion'); };
  const nIndice = p => p.locator('.indice button').count();
  const irA = (p, i) => p.locator('.indice button').nth(i).click();
  const guardado = p => p.evaluate(() => JSON.parse(localStorage.getItem('ae.sim08.actual')));
  const reloj = p => p.locator('#reloj').innerText();
  const seg = t => t.split(':').reduce((a, x) => a * 60 + +x, 0);
  const entrega = async p => { await p.locator('#entregar').click(); await p.locator('#conf-si').click(); await p.waitForSelector('.resumen'); };
  const nota = p => p.locator('.cifras .clave b').innerText();

  /** Las respuestas buenas del examen en marcha, sacadas de la propia web */
  const buenas = p => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('ae.sim08.actual')), qs = s.modelo === 'mezcla' ? AE.banco08.mezcla(s.version).cuestiones : AE.banco08.modelo(s.modelo); return qs.map(q => AE.m.ex08.solucion([q])); });
  /** Las teclea en la cuestión que está en pantalla, como lo haría una persona */
  async function rellena(p, resp) {
    // las casillas sueltas se teclean una a una; las celdas de cronogramas y tablas, de golpe (son cientos)
    const sueltas = Object.entries(resp).filter(([k]) => /\.\d+$/.test(k)), resto = Object.entries(resp).filter(([k]) => !/\.\d+$/.test(k));
    for (const [k, v] of sueltas) {
      const c = p.locator(`[id="r-${k}"]`), tag = await c.evaluate(e => e.tagName);
      if (tag === 'FIELDSET') await c.locator('input').evaluateAll((xs, v) => xs.find(x => x.value === v).click(), v);
      else tag === 'SELECT' ? await c.selectOption(v) : await c.fill(v);
    }
    const faltan = await p.evaluate(xs => xs.filter(([k, v]) => { const e = document.getElementById('r-' + k); if (!e) return true; if (e.disabled) return false; e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input')); return e.value !== v; }).map(x => x[0]), resto);
    assert.deepEqual(faltan, []);
  }
  /** Nada de lo que hay en pantalla durante el examen puede delatar la respuesta */
  const sinPistas = async (p, donde) => {
    const r = await p.evaluate(() => {
      const main = document.querySelector('main');
      return { texto: main.innerText.match(/oficial|soluci[oó]n por pasos|respuesta correcta|la correcta es|pista|puntos en el examen|ojo con/gi) || [],
        nodos: main.querySelectorAll('.sol, .corr, .si, .no, .opc, [title], [data-correct]').length, enlaces: [...main.querySelectorAll('a')].map(a => a.getAttribute('href')), avisos: [...main.querySelectorAll('.aviso')].filter(a => !a.dataset.aviso).length };
    });
    // tampoco puede estar ninguno de los avisos sobre las soluciones, ni escondido en la página
    const colados = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('ae.sim08.actual')), html = document.querySelector('main').textContent, qs = s.modelo === 'mezcla' ? AE.banco08.mezcla(s.version).cuestiones : AE.banco08.modelo(s.modelo); return qs.map(q => q.aviso()).filter(a => a && html.includes(a.replace(/[*`]/g, '').slice(0, 40))); });
    assert.deepEqual(colados, [], donde);
    assert.deepEqual(r, { texto: [], nodos: 0, enlaces: [], avisos: 0 }, donde);
  };
  const desborde = p => p.evaluate(() => { const W = document.documentElement.clientWidth; return document.documentElement.scrollWidth > W + 1 ? [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > W + 1 && !e.closest('.rueda,pre,.pest')).slice(0, 4).map(e => e.tagName + '.' + e.className) : []; });

  if (parte !== 'funciones' && parte !== 'revision') await Promise.all([[1280, 'light', MODELOS], [390, 'dark', MODELOS], [720, 'light', ['ene25', 'jun26']], [390, 'light', ['jun25']], [1280, 'dark', ['ene26']]].map(async ([w, t, modelos]) => {
    const q = await nueva(w, 850, t), et = `${w}-${t}`;
    await limpia(q);
    await prueba(`inicio ${et}`, async () => { assert.deepEqual(await desborde(q), []); await foto(q, `inicio-${et}`, true); });
    for (const m of modelos) {
      await prueba(`examen ${m} a ${et}`, async () => {
        await ve(q, 'inicio'); await empieza(q, m, m === 'mezcla' ? 2024 : null);
        const n = await nIndice(q), todas = await buenas(q);
        for (let i = 0; i < n; i++) { await irA(q, i); assert.deepEqual(await desborde(q), [], `${m} C${i + 1} desborda`); if (w !== 720 && (w !== 1280 || t === 'light')) await foto(q, `ex-${m}-${i + 1}-${et}`, true); }
        await q.locator('#pausa').click(); assert.deepEqual(await desborde(q), []); await foto(q, `pausa-${et}`); await q.locator('#seguir').click();
        // se entrega con respuestas puestas por código para ver los resultados con contenido
        await q.evaluate(r => { const s = JSON.parse(localStorage.getItem('ae.sim08.actual')); r.forEach((x, i) => Object.entries(x).forEach(([k, v], j) => { if (j % 4 !== 3) s.resp[k] = i % 3 === 2 && j % 2 ? 'M' : v; })); localStorage.setItem('ae.sim08.actual', JSON.stringify(s)); }, todas);
        await q.reload(); await q.waitForSelector('.cuestion');
        await q.locator('#entregar').click(); assert.deepEqual(await desborde(q), []); await foto(q, `confirmar-${et}`); await q.locator('#conf-si').click(); await q.waitForSelector('.resumen');
        await q.locator('#abrir-todo').click(); await q.waitForTimeout(500);
        assert.equal(await q.locator('details.res[open]').count(), n);
        assert.deepEqual(await desborde(q), [], `resultados ${m}`);
        await foto(q, `res-${m}-${et}`, true);
      });
    }
    await prueba(`avisos ${et}`, async () => { await ve(q, 'avisos'); for (const s of await q.locator('main summary').all()) await s.click(); assert.deepEqual(await desborde(q), []); assert.ok(await q.locator('.avisoitem').count() >= 8); await foto(q, `avisos-${et}`, true); });
    await prueba(`repaso ${et}`, async () => { await ve(q, 'inicio'); await q.locator('[data-m=ene25] button:not(.pri)').click(); await q.waitForSelector('.cuestion'); await irA(q, 8); await q.getByRole('button', { name: 'Corregir', exact: true }).click(); await q.getByRole('button', { name: 'Ver la solución' }).click(); assert.deepEqual(await desborde(q), []); await foto(q, `repaso-${et}`, true); });
  }));

  if (parte !== 'rutas' && parte !== 'revision') {
    const p = await nueva();
    await prueba('inicio: cinco modelos, reparto y duración', async () => {
      await limpia(p); assert.equal(await p.locator('.modelo').count(), 5);
      assert.deepEqual(await p.locator('.reparto').allInnerTexts(), ['6 × 0,5 · 1 · 2,25 · 1 · 1 · 1,75', '6 × 0,5 · 1 · 1 · 2 · 2 · 1', '5 × 0,5 · 1 · 1 · 1 · 0,5 · 1 · 1 · 1 · 1', '6 × 0,5 · 1 · 0,5 · 1 · 0,5 · 1 · 2 · 1']);
      assert.equal(await p.locator('#dur-jun25').inputValue(), '120');
      await p.locator('#version').fill('cero'); await p.locator('[data-m=mezcla] button.pri').click(); assert.match(await p.locator('[data-m=mezcla]').innerText(), /número entero/); assert.equal(await guardado(p), null);
    });
    for (const m of MODELOS) await prueba(`examen entero de ${m}: recarga a mitad, nada delatador, y un 10 tecleando todo`, async () => {
      await limpia(p); await empieza(p, m, m === 'mezcla' ? 31415 : null);
      assert.match(await reloj(p), m === 'jun25' ? /^(2:00:00|1:59:5\d)$/ : /^(2:30:00|2:29:5\d)$/);
      const n = await nIndice(p), resp = await buenas(p), mitad = Math.floor(n / 2);
      for (let i = 0; i < mitad; i++) { await irA(p, i); await sinPistas(p, `${m} C${i + 1} vacía`); await rellena(p, resp[i]); await sinPistas(p, `${m} C${i + 1} rellena`); }
      const antes = await guardado(p), t1 = seg(await reloj(p));
      await p.reload(); await p.waitForSelector('.cuestion');
      assert.deepEqual(await guardado(p).then(s => [s.resp, s.inicio, s.actual]), [antes.resp, antes.inicio, mitad - 1]);
      for (const [k, v] of Object.entries(resp[mitad - 1])) assert.equal(await p.evaluate(k => { const e = document.getElementById('r-' + k); return e.tagName === 'FIELDSET' ? (e.querySelector('input:checked') || {}).value : e.value; }, k), v, k);
      assert.ok(seg(await reloj(p)) <= t1);
      for (let i = mitad; i < n; i++) { await irA(p, i); await sinPistas(p, `${m} C${i + 1}`); await rellena(p, resp[i]); }
      assert.match(await p.locator('.cuenta').innerText(), new RegExp(`${n} de ${n}`));
      await entrega(p);
      assert.equal(await nota(p), '10');
      assert.equal(await guardado(p), null);
      assert.equal(await p.evaluate(m => JSON.parse(localStorage.getItem('ae.prog.08'))['ej-' + m], m), 10);
      // todas las soluciones se abren, con sus enlaces a las otras webs
      await p.locator('#abrir-todo').click(); await p.waitForTimeout(400);
      assert.equal(await p.locator('details.res .sol').count(), n);
      const malos = await p.locator('details.res a').evaluateAll(xs => xs.map(a => a.getAttribute('href')).filter(h => !/^\.\.\/0\d-[a-z]+\/index\.html#(teoria|sim|ejercicios)(-[A-Za-z0-9-]+)?$/.test(h)));
      assert.deepEqual(malos, []);
    });
    await prueba('los enlaces a las otras webs llegan a algo que existe', async () => {
      await limpia(p);
      const rutas = await p.evaluate(() => { const B = AE.banco08, out = new Set(); for (const k in B.MODELOS) for (const q of B.modelo(k)) { if (q.ej) out.add(`${B.WEBS[q.web]}#ejercicios-${q.ej}`); const d = document.createElement('div'); q.sol().forEach(x => d.append(typeof x === 'function' ? x() : '')); d.querySelectorAll('a').forEach(a => out.add(`${B.WEBS[q.web]}${a.getAttribute('href')}`)); } return [...out]; });
      const q = await nueva();
      for (const r of rutas) {
        const [web, hash] = r.split('#'); await q.goto(`${base}/temas/${web}/index.html#${hash}`);
        const [sec, ...resto] = hash.split('-');
        if (sec === 'ejercicios') assert.equal(await q.locator('#ej-' + resto.join('-')).count(), 1, r);
        else assert.equal(await q.locator(`nav.pest a[data-s=${sec}][aria-current]`).count(), 1, r);
      }
      await q.close();
    });
    await prueba('entregar en blanco: pide confirmación, cuenta y da 0', async () => {
      await limpia(p); await empieza(p, 'ene25'); await p.locator('#entregar').click();
      assert.match(await p.locator('dialog').innerText(), /En blanco: 11\. A medias: 0\. Respondidas: 0/);
      await p.locator('#conf-no').click(); await p.locator('dialog').waitFor({ state: 'detached' }); assert.ok(await guardado(p));
      await p.locator('#entregar').click(); await p.keyboard.press('Escape'); await p.locator('dialog').waitFor({ state: 'detached' }); assert.ok(await guardado(p));
      await entrega(p); assert.equal(await nota(p), '0'); assert.match(await p.locator('main').innerText(), /11\s*cuestiones en blanco/);
    });
    await prueba('índice: en blanco, a medias, respondida y marcada', async () => {
      await limpia(p); await empieza(p, 'ene25'); const b1 = p.locator('.indice button').first();
      assert.equal(await b1.getAttribute('data-estado'), 'blanco');
      await p.locator('select').first().selectOption({ label: 'MTTF' }); assert.equal(await b1.getAttribute('data-estado'), 'medias');
      await p.getByLabel('Marcar para revisar').check(); assert.match(await b1.getAttribute('aria-label'), /a medias, marcada para revisar/);
      const xs = p.locator('.cuestion select'); for (let i = 1; i < await xs.count(); i++) await xs.nth(i).selectOption({ index: 1 });
      assert.equal(await b1.getAttribute('data-estado'), 'hecha');
      await p.reload(); await p.waitForSelector('.cuestion'); assert.equal(await p.getByLabel('Marcar para revisar').isChecked(), true);
      // en una tabla, dejar vacías las casillas de valor no cambia el estado: no delata cuáles puntúan
      await irA(p, 8); const b9 = p.locator('.indice button').nth(8);
      for (const s of await p.locator('table.llena select').all()) await s.selectOption({ index: 1 });
      for (const f of [6, 7]) for (let i = 1; i < 9; i++) await p.locator(`[id="r-ene25-p3.0.${i}_${f}"]`).fill('1');
      assert.equal(await b9.getAttribute('data-estado'), 'hecha');
    });
    await prueba('mientras hay examen no se abren resultados, avisos ni repaso', async () => {
      await limpia(p); await empieza(p, 'jun26'); await entrega(p); await ve(p, 'inicio'); await empieza(p, 'jun26');
      for (const r of ['resultados', 'resultados-jun26', 'avisos', 'examen-repaso-jun26']) { await ve(p, r); assert.match(await p.locator('main').innerText(), /No disponible durante el examen/, r); assert.equal(await p.locator('.sol, .resumen, .avisoitem, .cuestion').count(), 0, r); }
      await ve(p, 'inicio'); assert.equal(await p.locator('.modelo button:not([disabled])').count(), 0); assert.equal(await p.getByRole('link', { name: 'Ver el último' }).count(), 0);
      await p.locator('#descartar').click(); await p.locator('#descartar-si').click(); assert.equal(await guardado(p), null); assert.equal(await p.locator('.modelo button:not([disabled])').count(), 10);
    });
    await prueba('reloj: avisos a los 30 y 10 minutos, y entrega sola a los 0', async () => {
      const c = await b.newContext(), q = await nueva(0, 0, 0, c);
      await q.clock.install({ time: new Date('2027-01-11T09:00:00') });
      await limpia(q); await empieza(q, 'ene26');
      await q.clock.fastForward('01:59:00'); await q.waitForTimeout(700);
      assert.match(await reloj(q), /^0:(31:00|30:5\d)$/); assert.equal(await q.locator('#avisos-tiempo .aviso').count(), 0);
      await q.clock.fastForward('01:30'); await q.waitForTimeout(700);
      assert.match(await q.locator('#avisos-tiempo').innerText(), /menos de 30 minutos/); await foto(q, 'aviso-30');
      await q.locator('#avisos-tiempo button').click(); await q.reload(); await q.waitForSelector('.cuestion'); assert.equal(await q.locator('#avisos-tiempo .aviso').count(), 0, 'el aviso visto no vuelve');
      await q.clock.fastForward('20:00'); await q.waitForTimeout(700);
      assert.match(await q.locator('#avisos-tiempo').innerText(), /menos de 10 minutos/); assert.match(await q.locator('#reloj').getAttribute('class'), /poco/);
      await q.locator('#ocultar').click(); assert.equal(await reloj(q), 'Reloj oculto'); await q.reload(); await q.waitForSelector('.cuestion'); assert.equal(await reloj(q), 'Reloj oculto'); await q.locator('#ocultar').click(); assert.match(await reloj(q), /^0:0/);
      await q.locator('#entregar').click();
      await q.clock.fastForward('15:00'); await q.waitForSelector('#por-tiempo'); assert.equal(await q.locator('dialog').count(), 0);
      assert.match(await q.locator('main').innerText(), /2 h 30 min/); assert.equal(await guardado(q), null);
      await c.close();
    });
    await prueba('cerrar la página y volver horas después: entregado solo, con lo que había', async () => {
      const c = await b.newContext(), q = await nueva(0, 0, 0, c);
      await q.clock.install({ time: new Date('2027-01-11T09:00:00') });
      await limpia(q); await empieza(q, 'ene25'); await irA(q, 2); await q.locator('[id="r-ene25-c3.0.0"]').fill('1'); await q.locator('[id="r-ene25-c3.0.1"]').fill('10');
      await q.close();
      const d = await nueva(0, 0, 0, c); await d.clock.install({ time: new Date('2027-01-11T15:00:00') });
      await d.goto(u + '#examen'); await d.waitForSelector('#por-tiempo');
      assert.equal(await nota(d), '0,5'); assert.match(await d.locator('main').innerText(), /2 h 30 min/);
      await c.close();
    });
    await prueba('el reloj del equipo se atrasa: no se regala tiempo', async () => {
      await limpia(p); await empieza(p, 'ene25');
      // llevaba 20 minutos cuando el equipo retrasó su reloj una hora
      await p.goto(base + '/index.html');
      await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('ae.sim08.actual')), h = 3600000; s.inicio = Date.now() + h - 1200000; localStorage.setItem('ae.sim08.actual', JSON.stringify(s)); localStorage.setItem('ae.sim08.latido', JSON.stringify({ id: s.id, ult: Date.now() + h })); });
      await p.goto(u + '#examen'); await p.waitForSelector('.cuestion'); await p.waitForTimeout(700);
      assert.match(await reloj(p), /^2:(10:00|09:5\d)$/);
      // y sigue contando desde ahí, también tras recargar y después de una pausa
      await p.reload(); await p.waitForSelector('.cuestion'); await p.waitForTimeout(700); assert.match(await reloj(p), /^2:(10:00|09:[45]\d)$/);
      await p.locator('#pausa').click(); await p.locator('#seguir').click(); assert.match(await reloj(p), /^2:(10:00|09:[45]\d)$/); assert.equal(await p.locator('.cuestion').count(), 1);
    });
    await prueba('pausa: para el reloj, tapa las preguntas y sale en los resultados', async () => {
      const c = await b.newContext(), q = await nueva(0, 0, 0, c);
      await q.clock.install({ time: new Date('2027-01-11T09:00:00') });
      await limpia(q); await empieza(q, 'jun25'); await q.clock.fastForward('10:00'); await q.locator('#pausa').click();
      assert.equal(await q.locator('.cuestion, .indice, select').count(), 0); assert.match(await q.locator('main').innerText(), /1:(50:00|49:5\d)/);
      await q.clock.fastForward('45:00'); await q.reload(); await q.waitForSelector('#seguir'); assert.match(await q.locator('main').innerText(), /1:(50:00|49:5\d)/);
      await q.locator('#seguir').click(); assert.match(await reloj(q), /^1:(50:00|49:5\d)$/); await entrega(q);
      assert.match(await q.locator('#uso-pausa').innerText(), /pausa 1 vez \(45 min parado\)/); assert.match(await q.locator('.cifras').innerText(), /10 min/);
      await c.close();
    });
    await prueba('dos pestañas: la vieja no pisa ni resucita el examen', async () => {
      const c = await b.newContext(), a = await nueva(0, 0, 0, c), d = await nueva(0, 0, 0, c);
      await limpia(a); await empieza(a, 'ene25'); await ve(d, 'examen'); await irA(a, 2); await a.locator('[id="r-ene25-c3.0.0"]').fill('7');
      await d.waitForFunction(() => document.querySelector('[id="r-ene25-c3.0.0"]')?.value === '7');
      await entrega(a); await d.waitForFunction(() => /No hay ningún examen/.test(document.querySelector('main').innerText));
      assert.equal(await guardado(d), null);
      await c.close();
    });
    await prueba('la misma versión repite la mezcla', async () => {
      const lee = async () => { const xs = []; for (let i = 0; i < await nIndice(p); i++) { await irA(p, i); xs.push(await p.locator('.cuestion').innerText()); xs.push(await p.locator('.cuestion option').allInnerTexts()); } return xs; };
      await limpia(p); await empieza(p, 'mezcla', 777); const uno = await lee();
      await limpia(p); await empieza(p, 'mezcla', 777); assert.deepEqual(await lee(), uno);
      assert.match(await p.locator('main').innerText(), /./); assert.match(await p.locator('.cuenta').innerText(), /Mezcla n\.º 777/); await entrega(p); assert.match(await p.locator('main h3').first().innerText(), /Mezcla n\.º 777/);
    });
    await prueba('corrección parcial en pantalla: cronograma relleno entero no puntúa', async () => {
      await limpia(p); await empieza(p, 'ene26'); await irA(p, 9);
      await p.evaluate(() => document.querySelectorAll('.cuestion .crono input:not([disabled])').forEach(e => { e.value = 'IF'; e.dispatchEvent(new Event('input')); }));
      await entrega(p); assert.equal(await nota(p), '0');
    });
    await prueba('respuestas oficiales en pantalla: puntúan y se explican', async () => {
      await limpia(p); await empieza(p, 'jun26'); await irA(p, 8);
      for (const [i, v] of ['3/32', '1/4', '3/128'].entries()) await p.locator(`[id="r-jun26-c9.0.${i}"]`).fill(v);
      await entrega(p); assert.equal(await nota(p), '1');
      await p.getByRole('button', { name: 'Cuestión 9', exact: true }).click(); await p.waitForSelector('[id="res-jun26-c9"] .corr'); const t = await p.locator('[id="res-jun26-c9"]').innerText(); assert.match(t, /solución oficial/); assert.match(t, /Ojo con la solución oficial/);
      await foto(p, 'oficial');
    });
    await prueba('repaso sin tiempo: corrige, enseña la solución y se guarda', async () => {
      await limpia(p); await p.locator('[data-m=ene25] button:not(.pri)').click(); await p.waitForSelector('.cuestion');
      assert.equal(await p.locator('#reloj').count(), 0);
      await irA(p, 6); await p.locator('[id="r-ene25-p1.0.0"]').fill('4166,67'); await p.locator('[id="r-ene25-p1.0.2"]').fill('28.650 €');
      await p.getByRole('button', { name: 'Corregir', exact: true }).click(); assert.equal(await p.locator('.casillas tr.si').count(), 2); assert.match(await p.locator('.corr').innerText(), /0,75 de 1 punto/);
      await p.reload(); await p.waitForSelector('.cuestion'); assert.equal(await p.locator('[id="r-ene25-p1.0.0"]').inputValue(), '4166,67');
      await p.getByRole('button', { name: 'Ver la solución' }).click(); assert.ok((await p.locator('.sol').innerText()).length > 80);
      await ve(p, 'inicio'); await p.locator('#version').fill('55'); await p.locator('[data-m=mezcla] button:not(.pri)').click(); await p.waitForSelector('.cuestion'); await p.locator('.indice button').nth(3).click();
      await ve(p, 'inicio'); await p.locator('[data-m=mezcla] button:not(.pri)').click(); await p.waitForSelector('.cuestion'); assert.match(await p.locator('main h2').innerText(), /Mezcla n\.º 55/); assert.equal(await p.locator('.indice button').nth(3).getAttribute('aria-current'), 'true');
      for (const k of ['jun25', 'ene26', 'jun26', 'mezcla']) { await ve(p, 'inicio'); await p.locator(`[data-m=${k}] button:not(.pri)`).click(); await p.waitForSelector('.cuestion'); const n = await nIndice(p); for (let i = 0; i < n; i++) { await irA(p, i); await p.getByRole('button', { name: 'Corregir', exact: true }).click(); await p.getByRole('button', { name: 'Ver la solución' }).click(); assert.ok((await p.locator('.sol').innerText()).length > 40, `${k} ${i}`); } }
    });
    await prueba('teclado: empezar, responder, moverse por el cronograma y entregar', async () => {
      await limpia(p); await p.locator('[data-m=ene26] button.pri').focus(); await p.keyboard.press('Enter'); await p.waitForSelector('.cuestion');
      await p.locator('.indice button').nth(9).focus(); await p.keyboard.press('Enter'); assert.equal(await p.evaluate(() => document.activeElement.textContent.slice(0, 11)), 'Cuestión 10');
      await p.locator('[id="r-ene26-c10.0/1,2"]').focus(); await p.keyboard.type('IF'); await p.keyboard.press('ArrowRight'); await p.keyboard.type('ID'); await p.keyboard.press('ArrowDown'); await p.keyboard.type('IF');
      assert.deepEqual(await guardado(p).then(s => Object.keys(s.resp)), ['ene26-c10.0/1,2', 'ene26-c10.0/1,3', 'ene26-c10.0/2,3']);
      await p.locator('#entregar').focus(); await p.keyboard.press('Enter'); assert.equal(await p.evaluate(() => document.activeElement.id), 'conf-no');
    });
    await prueba('guardado roto o sin almacenamiento: la web sigue', async () => {
      await limpia(p); await p.evaluate(() => localStorage.setItem('ae.sim08.actual', '{"modelo":"nada"}')); await p.reload(); await p.waitForSelector('.modelos'); assert.equal(await p.locator('#en-curso').count(), 0);
      const c = await b.newContext(); await c.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('lleno'); }; });
      const q = await nueva(0, 0, 0, c); await q.goto(u); assert.match(await q.locator('main').innerText(), /no deja guardar/); await empieza(q, 'ene25'); await irA(q, 2); await q.locator('[id="r-ene25-c3.0.0"]').fill('1'); await irA(q, 0); await irA(q, 2); assert.equal(await q.locator('[id="r-ene25-c3.0.0"]').inputValue(), '1'); await ve(q, 'inicio'); await ve(q, 'examen'); assert.equal(await q.locator('.cuestion').count(), 1); await entrega(q); assert.equal(await nota(q), '0,25');
      await c.close();
    });
    await prueba('revisión: factor 4 o 5, planificaciones intermedias, ventas redondeadas y porcentaje sin signo', async () => {
      await limpia(p); await empieza(p, 'ene25'); await irA(p, 7);
      assert.ok(!/dividir/.test(await p.locator('.cuestion').innerText()));
      for (const [k, v] of Object.entries({ 'ene25-p2.2.0': '4', 'ene25-p2.2.1': 'tres', 'ene25-p2.3.0': '31 ciclos por vuelta', 'ene25-p2.3.1': '776 ciclos de reloj' })) await p.locator(`[id="r-${k}"]`).fill(v);
      await irA(p, 6); for (const [k, v] of Object.entries({ 'ene25-p1.0.0': '4166,67 h', 'ene25-p1.0.1': '99,427', 'ene25-p1.0.2': '28500 € al año' })) await p.locator(`[id="r-${k}"]`).fill(v);
      await entrega(p); assert.equal(await nota(p), '1,75');
      await p.getByRole('button', { name: 'Problema 2', exact: true }).click(); await p.waitForSelector('[id="res-ene25-p2"] .sol');
      const t = await p.locator('[id="res-ene25-p2"]').innerText(); assert.match(t, /Hay dos lecturas/); assert.match(t, /el máximo es 5/); assert.match(t, /potencias de 2[^.]*es 4/);
      await foto(p.locator('[id="res-ene25-p2"]'), 'rev-p2');
    });
    await prueba('revisión: la etapa repetida vale como espera, y la forma de puntuar está explicada', async () => {
      await limpia(p); assert.match(await p.locator('main').innerText(), /se divide entre las escritas. Con más del doble, no puntúa/);
      await empieza(p, 'ene26'); await irA(p, 9); assert.match(await p.locator('.cuestion').innerText(), /o la etapa repetida/);
      const r = await p.evaluate(() => { const q = AE.banco08.cuestion('ene26-c10'), o = {}; q.partes.forEach((x, n) => { for (const [k, v] of Object.entries(x.crono.sol[0])) o[`${q.id}.${n}/${k}`] = v === '-' ? x.crono.esp[k] : v; }); return o; });
      await rellena(p, r); await entrega(p); assert.equal(await nota(p), '1');
      await p.getByRole('button', { name: 'Cuestión 10', exact: true }).click(); await p.waitForSelector('[id="res-ene26-c10"] .corr'); assert.equal(await p.locator('[id="res-ene26-c10"] .crono.mio td.no').count(), 0);
    });
    await prueba('revisión: cronograma con celdas de más, lo que se explica en los resultados', async () => {
      await limpia(p); await empieza(p, 'ene26'); await irA(p, 9);
      await p.evaluate(() => document.querySelectorAll('.cuestion .crono input:not([disabled])').forEach(e => { e.value = '--'; e.dispatchEvent(new Event('input')); }));
      await entrega(p); assert.equal(await nota(p), '0');
      await p.getByRole('button', { name: 'Cuestión 10', exact: true }).click(); await p.waitForSelector('[id="res-ene26-c10"] .corr'); assert.match(await p.locator('[id="res-ene26-c10"]').innerText(), /más del doble[^.]*no puntúa/);
    });
    await prueba('abierta como archivo, sin servidor', async () => {
      const q = await nueva(1100, 800), f = 'file://' + raiz + '/temas/08-simulacro/index.html';
      await limpia(q, f); await empieza(q, 'ene25'); const resp = await buenas(q); for (const i of [0, 8]) { await irA(q, i); await rellena(q, resp[i]); }
      await q.reload(); await q.waitForSelector('.cuestion'); await entrega(q); assert.equal(await nota(q), '1,5'); await q.locator('#abrir-todo').click(); await q.waitForTimeout(400); assert.equal(await q.locator('details.res .sol').count(), 11);
      await q.evaluate(() => localStorage.clear());
    });
  }
  if (parte === 'revision') {
    const q = await nueva(1100, 900), movil = await nueva(390, 844, 'dark');
    for (const [pag, et] of [[q, 'pc'], [movil, 'movil']]) await prueba('capturas de lo cambiado ' + et, async () => {
      for (const [modelo, id] of [['ene25', 'ene25-p2'], ['ene25', 'ene25-c4'], ['ene26', 'ene26-c6'], ['ene26', 'ene26-c10'], ['jun25', 'jun25-p3']]) {
        await limpia(pag); await empieza(pag, modelo); await irA(pag, await pag.evaluate(([m, i]) => AE.banco08.MODELOS[m].qs.indexOf(i), [modelo, id]));
        assert.deepEqual(await desborde(pag), [], id); await foto(pag, `rev-${id}-${et}`, true);
      }
      for (const id of ['ene26-c8', 'jun26-c11', 'jun26-c4', 'jun26-c12']) {
        const v = await pag.evaluate(i => { for (let n = 1; n < 4000; n++) { const xs = AE.banco08.plan(n).plan, k = xs.findIndex(y => y.id === i); if (k >= 0 && (i !== 'jun26-c4' || AE.banco08.variante(i, xs[k].semilla).params.ic === 1e6)) return { n, k }; } }, id);
        assert.ok(v, id);
        await limpia(pag); await empieza(pag, 'mezcla', v.n); await irA(pag, v.k); assert.equal(await pag.evaluate(() => document.querySelector('.cuestion').id), 'q-' + id); assert.deepEqual(await desborde(pag), [], id); await foto(pag, `rev-mezcla-${id}-${et}`, true);
        await entrega(pag); await pag.locator('#abrir-todo').click(); await pag.waitForTimeout(400); assert.deepEqual(await desborde(pag), [], id + ' resultados'); await foto(pag.locator('details.res').nth(v.k), `rev-mezcla-${id}-sol-${et}`);
      }
    });
  }
  await b.close(); srv.close();
  console.log(`${ok} pruebas bien, ${fallos.length} fallos`); fallos.forEach(f => console.log(' ✗ ' + f)); process.exit(fallos.length ? 1 : 0);
})();
