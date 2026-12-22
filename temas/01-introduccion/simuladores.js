/* Pantallas de los simuladores del tema 01. El cálculo está en motores/. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, m = AE.m, f = AE.fmt;
  const S = AE.sims01 = {};
  const pct = x => f(x * 100, 1) + ' %';

  S.lista = [
    ['flynn', 'Flynn en marcha', 'SISD, SIMD y MIMD ciclo a ciclo'],
    ['tareas', 'Datos frente a tareas', 'Reparto entre núcleos y camino crítico'],
    ['revoluciones', 'Las tres revoluciones', 'Frecuencia, IPC y núcleos'],
    ['curva', 'La curva del rendimiento', 'Cuánto crece año a año'],
    ['clases', '¿Qué clase es?', 'Requisitos y clases de computador'],
  ];
  /* Casos compartidos con la portada y las pruebas */
  S.tareasCasos = [
    { t: 'Datos: 8 trozos iguales', tx: 'T1 3\nT2 3\nT3 3\nT4 3\nT5 3\nT6 3\nT7 3\nT8 3', n: 4, nota: 'La misma operación en trozos independientes. Con 4 núcleos, 6 ticks: cuatro veces más rápido.' },
    { t: 'Datos: un trozo más grande', tx: 'T1 5\nT2 5\nT3 5\nT4 9', n: 4, nota: 'Mal reparto de carga: todos esperan al trozo de 9.' },
    { t: 'Tareas distintas', tx: 'audio 7\nvideo 12\nred 4\ninterfaz 3', n: 4, nota: 'Actividades diferentes. Manda la más larga, aunque sobren núcleos.' },
    { t: 'Etapas en cadena', tx: 'leer 4\nfiltrar 6 leer\ncomprimir 5 filtrar\nguardar 3 comprimir', n: 4, nota: 'Cada etapa necesita la anterior. Con un solo dato, añadir núcleos no sirve.' },
    { t: 'Datos y tareas', tx: 'leer 2\nimg1 6 leer\nimg2 6 leer\nimg3 6 leer\ninforme 3 leer\nunir 2 img1 img2 img3 informe', n: 4, nota: 'Tres trozos de datos y una tarea distinta, en núcleos diferentes.' },
    { t: 'La prioridad importa', tx: 'A 2\nB 2\nC 6\nD 1 C', n: 2, pr: 'lista', nota: 'Por orden de lista sale 9. Cambia la prioridad a camino crítico y baja a 7.' },
    { t: 'Grano muy fino', tx: 'T1 1\nT2 1\nT3 1\nT4 1\nT5 1\nT6 1\nT7 1\nT8 1', n: 4, c: 5, nota: 'Coordinar cuesta más que trabajar: salen 12 ticks y en serie eran 8.' },
  ];

  const titulo = (el, t, intro) => AE.poner(el, h('h2', t), h('p', intro));
  const errorEn = (err, vista, e) => { AE.vaciar(err, e ? h('div.error', { role: 'alert' }, e.message) : null); vista.classList.toggle('oculto', !!e); if (e && e instanceof TypeError) console.error(e); };

  /** filas: [{t, celdas:{ciclo:{x, c, tit}}}] */
  function rejilla(filas, n, hasta, etiqueta) {
    const cic = Array.from({ length: n }, (_, i) => i + 1);
    return h('div.rueda', { tabindex: '0', role: 'region', 'aria-label': etiqueta }, h('table.crono.rej',
      h('thead', h('tr', h('th', ''), cic.map(c => h('th' + (c === hasta ? '.hoy' : ''), { scope: 'col' }, c)))),
      h('tbody', filas.map(fi => h('tr', h('th', { scope: 'row' }, fi.t), cic.map(c => {
        const k = c <= hasta && fi.celdas[c];
        return k ? h('td.' + k.c + (c === hasta ? '.hoy' : ''), { title: k.tit }, k.x) : h('td');
      }))))));
  }
  const seguir = caja => { const z = caja.querySelector('.rueda'), th = caja.querySelector('th.hoy'); if (z && th) z.scrollLeft = th.offsetLeft + th.offsetWidth + 4 - z.clientWidth; }; // lo justo para ver el ciclo actual
  const COLOR_OP = { '+': 'g0', '−': 'g1', '×': 'g2' };

  /* ── 1. Flynn ── */
  S.flynnCasos = [
    { t: 'Sumar dos vectores', a: '1 2 3 4 5 6 7 8', b: '8 7 6 5 4 3 2 1', ops: '+', U: 4, nota: 'El caso ideal de SIMD: la misma suma para todos. Dos instrucciones en vez de ocho.' },
    { t: 'Sobran elementos', a: '1 2 3 4 5 6 7 8 9 10', b: '1 1 1 1 1 1 1 1 1 1', ops: '+', U: 4, nota: '10 no es múltiplo de 4: la última instrucción deja dos carriles vacíos.' },
    { t: 'Operaciones mezcladas', a: '1 2 3 4 5 6 7 8', b: '2 2 2 2 2 2 2 2', ops: '++++**--', U: 4, nota: 'SIMD agrupa las iguales: tres instrucciones, con carriles vacíos.' },
    { t: 'Todo distinto', a: '9 6 4', b: '3 2 5', ops: '+-*', U: 3, nota: 'No hay dos operaciones iguales: SIMD no gana nada frente a SISD. MIMD sí.' },
    { t: 'Cadena (acumulador)', a: '0 0 0 0 0 0', b: '1 2 3 4 5 6', ops: '+', U: 4, cadena: true, nota: 'Cada suma necesita la anterior. No hay paralelismo que sacar.' },
    { t: 'Coordinar sale caro', a: '1 2 3 4', b: '1 1 1 1', ops: '+', U: 4, coord: 6, nota: 'MIMD gasta 6 ciclos en arrancar y 1 en trabajar: es peor que SISD.' },
  ];
  S.flynn = el => {
    titulo(el, 'Flynn en marcha', 'El mismo cálculo en tres máquinas. Las unidades son los carriles de SIMD o los procesadores de MIMD. SISD tiene siempre una. Cada suma o resta tarda un ciclo.');
    const P = AE.campos([
      { id: 'a', t: 'Vector A', tipo: 'txt', v: '' }, { id: 'b', t: 'Vector B', tipo: 'txt', v: '' }, { id: 'ops', t: 'Operación (+ - *), una o una por elemento', tipo: 'txt', v: '+' },
      { id: 'U', t: 'Unidades', tipo: 'num', v: 4, min: 1, max: 16 }, { id: 'mul', t: 'Ciclos de una multiplicación', tipo: 'num', v: 1, min: 1, max: 6 }, { id: 'coord', t: 'Ciclos de coordinación en MIMD', tipo: 'num', v: 0, min: 0, max: 10, mas: true },
      { id: 'cadena', t: 'Cada operación usa el resultado anterior (de A solo cuenta el primero)', tipo: 'si', v: false, mas: true }].map(d => ({ ...d, pre: 'fl-' })), () => { casos.soltar(); calc(); });
    const nota = h('p.nota'), err = h('div'), vista = h('div'), res = h('div'), maqs = h('div'), relato = h('div.panel.relato', { 'aria-live': 'polite' });
    let R = null;
    const pasos = AE.pasos({ nombre: 'Ciclo', alCambiar: pinta });
    const casos = AE.casos(S.flynnCasos, c => { P.poner({ a: c.a, b: c.b, ops: c.ops, U: c.U, mul: c.mul || 1, coord: c.coord || 0, cadena: !!c.cadena }); nota.textContent = c.nota; calc(); });
    function calc() {
      try {
        const c = P.leer(), a = m.flynnLista(c.a, 'Vector A'), b = m.flynnLista(c.b, 'Vector B'), ops = m.flynnOps(c.ops, a.length);
        R = m.flynnEjecuta({ a, b, ops, unidades: c.U, ciclosMul: c.mul, coord: c.coord, cadena: c.cadena }); R.a = a; R.b = b; R.cadena = c.cadena;
        errorEn(err, vista); pasos.fijar(Math.max(...R.maquinas.map(x => x.ciclos)), 0);
      } catch (e) { R = null; errorEn(err, vista, e); }
    }
    const texto = i => `elemento ${i + 1}: ${R.cadena && i ? f(R.resultados[i - 1]) : f(R.a[i])} ${R.ops[i]} ${f(R.b[i])} = ${f(R.resultados[i])}`;
    function porque(U) {
      const [s, v] = R.maquinas;
      if (U === 1) return 'Con una sola unidad, las tres máquinas hacen el trabajo en serie.';
      if (R.cadena) return 'SIMD y MIMD no ayudan: cada operación espera a la anterior.';
      if (v.ciclos === s.ciclos && R.n > 1) return 'SIMD no sirve aquí: no hay dos operaciones iguales que puedan ir en la misma instrucción.';
      const tipos = new Set(R.ops).size;
      return `SIMD emite ${v.instrucciones} ${v.instrucciones === 1 ? 'instrucción' : 'instrucciones'} para ${R.n} elementos (${tipos} ${tipos === 1 ? 'operación distinta' : 'operaciones distintas'}).`;
    }
    function pinta(t) {
      if (!R) return;
      const fin = t >= pasos.max, U = P.leer().U;
      AE.vaciar(res, fin ? [h('div.cifras', R.maquinas.map(x => AE.cifra(x.ciclos, 'ciclos en ' + x.maq, x.ciclos === Math.min(...R.maquinas.map(y => y.ciclos))))),
        AE.tabla(['Máquina', 'Unidades', 'Ciclos', 'Instrucciones emitidas', 'Ocupación', 'Aceleración'], R.maquinas.map(x => [h('b', x.maq), x.unidades, x.ciclos, x.instrucciones, pct(x.ocupacion), f(x.aceleracion, 2) + '×']), { num: [1, 2, 3, 4, 5] }),
        h('p', porque(U))] : h('p.nota', 'Los ciclos totales aparecen al llegar al final. Con ⏭ vas directamente.'));
      AE.vaciar(maqs, R.maquinas.map(x => {
        const filas = Array.from({ length: x.unidades }, (_, u) => ({ t: (x.maq === 'SIMD' ? 'carril ' : x.maq === 'MIMD' ? 'proc. ' : 'unidad ') + (u + 1), celdas: {} }));
        if (x.maq === 'MIMD') for (let c = 1; c <= R.coord; c++) filas.forEach(fi => { fi.celdas[c] = { x: '…', c: 'gx', tit: 'coordinando' }; });
        for (const k of x.tramos) for (let c = k.ini; c <= k.fin; c++) filas[k.u].celdas[c] = { x: (k.i + 1) + R.ops[k.i], c: COLOR_OP[R.ops[k.i]], tit: texto(k.i) };
        const n = Math.max(...R.maquinas.map(y => y.ciclos));
        return h('section', h('h3', { style: 'margin:14px 0 6px' }, x.maq + ({ SISD: ': una instrucción, un dato', SIMD: ': una instrucción, varios datos', MIMD: ': varias instrucciones, varios datos' })[x.maq]), rejilla(filas, n, t, 'Ejecución ' + x.maq));
      }));
      maqs.querySelectorAll('section').forEach(seguir);
      AE.vaciar(relato, t === 0 ? h('p', 'Cada casilla es «elemento y operación». Pulsa Siguiente e intenta decir antes qué hará cada máquina.') : [h('b', `Ciclo ${t}`), h('ul', R.maquinas.map(x => {
        if (t > x.ciclos) return h('li', `${x.maq}: ya ha terminado.`);
        if (x.maq === 'MIMD' && t <= R.coord) return h('li', 'MIMD: los procesadores se coordinan antes de empezar.');
        const act = x.tramos.filter(k => k.ini <= t && t <= k.fin);
        const acaban = act.filter(k => k.fin === t).map(k => `${k.i + 1} → ${f(R.resultados[k.i])}`);
        return h('li', `${x.maq}: ${act.length} de ${x.unidades} ${x.unidades === 1 ? 'unidad ocupada' : 'unidades ocupadas'}` + (acaban.length ? `. Terminan: ${acaban.join(', ')}.` : '.'));
      }))]);
    }
    AE.poner(vista, maqs, pasos.caja, relato, res);
    AE.poner(el, casos.caja, nota, P.caja, err, vista);
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ── 2. Datos frente a tareas ── */
  S.tareas = el => {
    titulo(el, 'Datos frente a tareas', 'Una tarea por línea: nombre, duración y de qué tareas depende. Un núcleo libre coge una tarea lista. El tiempo se mide en ticks.');
    const area = h('textarea', { id: 'ta-texto', rows: 8, spellcheck: 'false', oninput: () => { casos.soltar(); calc(); } });
    const P = AE.campos([{ id: 'n', t: 'Núcleos', tipo: 'num', v: 4, min: 1, max: 8 }, { id: 'c', t: 'Coste de coordinar cada tarea (ticks)', tipo: 'num', v: 0, min: 0, max: 10 },
      { id: 'pr', t: 'Si sobran tareas, va primero…', tipo: 'sel', v: 'critica', op: [['critica', 'La del camino más largo'], ['lista', 'La primera de la lista']] }].map(d => ({ ...d, pre: 'ta-' })), () => { casos.soltar(); calc(); });
    const nota = h('p.nota'), err = h('div'), vista = h('div'), res = h('div'), cron = h('div'), relato = h('div.panel.relato', { 'aria-live': 'polite' }), deps = h('div');
    let R = null, ts = null;
    const pasos = AE.pasos({ nombre: 'Tick', alCambiar: pinta });
    const casos = AE.casos(S.tareasCasos, c => { area.value = c.tx; P.poner({ n: c.n, c: c.c || 0, pr: c.pr || 'critica' }); nota.textContent = c.nota; calc(); });
    function calc() {
      try {
        const c = P.leer(); ts = m.tareasLee(area.value); R = m.tareasPlan(ts, { nucleos: c.n, coste: c.c, prioridad: c.pr });
        if (R.total > 150) throw new Error(`La ejecución duraría ${R.total} ticks. Acorta las duraciones para verla (máximo 150).`);
        errorEn(err, vista);
        AE.vaciar(deps, h('details', h('summary', 'Dependencias leídas'), AE.tabla(['Tarea', 'Duración', 'Espera a'], ts.map(t => [h('b', t.id), t.dur, t.deps.join(', ') || 'nadie']), { num: [1] })));
        pasos.fijar(R.total, 0);
      } catch (e) { R = null; errorEn(err, vista, e); }
    }
    function pinta(t) {
      if (!R) return;
      const idx = new Map(ts.map((x, i) => [x.id, i]));
      const filas = Array.from({ length: R.nucleos }, (_, u) => ({ t: 'núcleo ' + (u + 1), celdas: {} }));
      for (const k of R.plan) for (let c = k.ini; c <= k.fin; c++) {
        const coord = c < k.ini + k.coste;
        filas[k.nucleo].celdas[c] = coord ? { x: '…', c: 'gx', tit: `coordinando ${k.id}` } : { x: k.id.slice(0, 4), c: 'g' + (idx.get(k.id) % 6), tit: `${k.id}: ticks ${k.ini} a ${k.fin}` };
      }
      AE.vaciar(cron, h('div', { style: 'margin-top:14px' }, rejilla(filas, R.total, t, 'Línea de tiempo por núcleo')));
      seguir(cron);
      const emp = R.plan.filter(k => k.ini === t), ter = R.plan.filter(k => k.fin === t), ocup = R.plan.filter(k => k.ini <= t && t <= k.fin).length;
      AE.vaciar(relato, t === 0 ? h('p', 'Antes de avanzar, calcula a mano el camino más largo y el total de trabajo.') : [h('b', `Tick ${t}`), h('ul',
        emp.map(k => h('li', `Empieza ${k.id} en el núcleo ${k.nucleo + 1}.`)), ter.map(k => h('li', `Termina ${k.id}.`)),
        h('li', `${ocup} de ${R.nucleos} núcleos ocupados.`))]);
      AE.vaciar(res, t >= R.total ? [h('div.cifras', AE.cifra(R.total, 'ticks en total', true), AE.cifra(R.critico, 'camino crítico'), AE.cifra(R.cota, 'cota inferior'), AE.cifra(f(R.aceleracion, 2) + '×', 'aceleración frente a serie')),
        h('p', h('b', 'Camino crítico: '), R.camino.join(' → '), '.'),
        h('p', `Trabajo: ${R.trabajo} ticks${R.coste ? ` (${R.serie} útiles y ${R.trabajo - R.serie} de coordinación)` : ''}. Cota = máximo entre el camino crítico (${R.critico}) y ${R.trabajo} / ${R.nucleos} redondeado hacia arriba.`),
        h('p', `Ocupación: ${pct(R.ocupacion)}. Con todos los núcleos que quieras y el mismo coste, la aceleración no pasa de ${f(R.maxima, 2)}×.`),
        R.total > R.cota ? h('p.nota', 'El total supera la cota. Repartir por orden de prioridad no siempre encuentra el mejor plan, y a veces la cota no se puede alcanzar.') : null,
        R.total > R.serie ? h('div.aviso', h('b', 'El paralelismo sale perdiendo. '), `En un solo núcleo y sin coordinar serían ${R.serie} ticks.`) : null]
        : h('p.nota', 'El total y el camino crítico aparecen al final. Con ⏭ vas directamente.'));
    }
    AE.poner(vista, cron, pasos.caja, relato, res, deps);
    AE.poner(el, casos.caja, nota, h('div.dos', h('label.campos-area', { for: 'ta-texto' }, 'Tareas (puedes editarlas)', area), h('div', P.caja)), err, vista);
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ── 3. Las tres revoluciones ── */
  S.revoluciones = el => {
    titulo(el, 'Las tres revoluciones', 'Tres chips de las diapositivas. Primero, lo que dicen. Después, un modelo sencillo que tú completas.');
    const chips = m.REV_CHIPS;
    const mil = x => x >= 1e6 ? f(x / 1e6) + ' millones' : f(x, 0);
    AE.poner(el, AE.tabla(['Dato', ...chips.map(c => c.nombre)], [
      ['Tecnología (nm)', ...chips.map(c => f(c.nm, 0))], ['Transistores', ...chips.map(c => mil(c.transistores))],
      ['Frecuencia', '108 kHz', '3,4 GHz', 'no la da'], ['Núcleos', 'no lo da', 'no lo da', '4'],
      ['Otros datos', '4 bits, 12 V', '22 etapas, hasta 4 instr./ciclo', 'multihilo, superescalar, 3 niveles de caché'],
      ['Fuente', ...chips.map(c => AE.fuente(c.f))]]),
      h('p', `Solo con esos datos: el Pentium 4 tiene ${f(chips[1].transistores / chips[0].transistores, 0)} veces los transistores del 4004, y el Core i7, ${f(chips[2].transistores / chips[1].transistores, 2)} veces los del Pentium 4. La tecnología pasa de 10.000 a 45 nm.`),
      h('h3', { style: 'margin-top:28px' }, 'Un modelo: rendimiento = frecuencia × IPC × núcleos'),
      h('div.aviso', h('b', 'Es un modelo, no un dato. '), 'El IPC (instrucciones por ciclo) no está en las diapositivas. Empieza en 1, un valor neutro, y lo cambias tú. Los 3,2 GHz del Core i7 salen de la gráfica (L1_1 · 5), no de la diapositiva 13. El reparto entre núcleos sigue la ley de Amdahl, que se ve en Rendimiento y energía.'));
    const chip = (k, n, mhz, nuc, mas) => [{ id: k + 'f', t: `${n}: MHz`, tipo: 'num', v: mhz, min: 0.001, max: 100000, paso: 'any', mas }, { id: k + 'i', t: `${n}: IPC`, tipo: 'num', v: 1, min: 0.01, max: 16, paso: 'any', mas }, { id: k + 'n', t: `${n}: núcleos`, tipo: 'num', v: nuc, min: 1, max: 64, mas }];
    const P = AE.campos([...chip('b', 'Pentium 4', 3400, 1), ...chip('c', 'Core i7', 3200, 4),
      { id: 'p', t: 'Parte del programa repartible (%)', tipo: 'num', v: 80, min: 0, max: 100, paso: 'any' },
      { id: 'base', t: 'Comparar contra', tipo: 'sel', v: '1', op: [['0', 'Intel 4004'], ['1', 'Pentium 4'], ['2', 'Core i7']] },
      ...chip('a', '4004', 0.108, 1, true)].map(d => ({ ...d, pre: 'rv-' })), () => { casos.soltar(); calc(); });
    const nota = h('p.nota'), err = h('div'), vista = h('div'), res = h('div'), tab = h('div');
    let R = null, base = 1;
    const pasos = AE.pasos({ nombre: 'Factor', alCambiar: pinta });
    const casos = AE.casos([
      { t: 'Programa secuencial', p: 0, nota: 'Nada se reparte: los cuatro núcleos no cuentan.' },
      { t: '80 % repartible', p: 80, nota: 'Cuatro núcleos no dan 4×: la parte en serie pesa.' },
      { t: 'Todo repartible (techo)', p: 100, nota: 'El mejor caso posible para varios núcleos.' },
      { t: 'IPC supuesto distinto', p: 100, ai: 0.1, bi: 1, ci: 1.5, nota: 'Supuesto tuyo: el 4004 necesita varios ciclos por instrucción y el Core i7 aprovecha mejor cada ciclo.' },
    ], c => { P.poner({ p: c.p, ai: c.ai || 1, bi: c.bi || 1, ci: c.ci || 1, af: 0.108, an: 1, bf: 3400, bn: 1, cf: 3200, cn: 4, base: '1' }); nota.textContent = c.nota; calc(); });
    function calc() {
      try {
        const c = P.leer(); base = +c.base;
        R = m.revRendimiento([['a', 'Intel 4004'], ['b', 'Pentium 4'], ['c', 'Core i7']].map(([k, n]) => ({ nombre: n, ghz: c[k + 'f'] / 1000, ipc: c[k + 'i'], nucleos: c[k + 'n'] })), c.p / 100, base);
        errorEn(err, vista); pasos.fijar(3, 0);
      } catch (e) { R = null; errorEn(err, vista, e); }
    }
    const num = x => x >= 100 ? f(x, 0) : x >= 0.01 ? f(x, 2) : x.toLocaleString('es-ES', { maximumSignificantDigits: 2 });
    function pinta(t) {
      if (!R) return;
      const col = (r, k, v) => t >= k ? num(v) + '×' : '?';
      AE.vaciar(tab, AE.tabla(['Chip', '1. Frecuencia', '2. IPC', '3. Núcleos', t >= 3 ? 'Total' : 'Acumulado'], R.map(r => [h('b', r.nombre), col(r, 1, r.frecuencia), col(r, 2, r.ipc), col(r, 3, r.nucleos),
        t ? num([r.frecuencia, r.ipc, r.nucleos].slice(0, t).reduce((a, b) => a * b, 1)) + '×' : '?']), { num: [1, 2, 3, 4] }));
      AE.vaciar(res, t >= 3 ? [h('div.cifras', R.map((r, i) => i === base ? null : AE.cifra(num(r.total) + '×', `${r.nombre} frente a ${R[base].nombre}`, i === 2))),
        h('p', `La gráfica da 4.195 a un Pentium 4 de 3,06 GHz y 21.871 a un Core i7 de 4 núcleos a 3,2 GHz: ${f(21871 / 4195, 2)} veces más. Prueba qué IPC y qué parte repartible acercan tu modelo a esa cifra.`), h('p.nota', AE.fuente('L1_1 · 5'))]
        : h('p.nota', ['Todo vale 1 en la base. Avanza para ver el efecto de cada factor.', 'Falta multiplicar por el IPC y los núcleos.', 'Falta multiplicar por los núcleos.'][t]));
    }
    AE.poner(vista, tab, pasos.caja, res);
    AE.poner(el, casos.caja, nota, P.caja, err, vista);
    casos.elegir(1);
    return () => pasos.limpiar();
  };

  /* ── 4. La curva ── */
  S.curva = el => {
    titulo(el, 'La curva del rendimiento', 'La gráfica de la asignatura resume cuatro décadas en porcentajes anuales. Elige dos años y acumúlalos uno a uno. Los límites de los tramos son aproximados, leídos de la figura (L1_1 · 5).');
    const P = AE.campos([{ id: 'de', t: 'Desde el año', tipo: 'num', v: 1986, min: 1978, max: 2017 }, { id: 'a', t: 'Hasta el año', tipo: 'num', v: 2003, min: 1979, max: 2018 }].map(d => ({ ...d, pre: 'cu-' })), () => { casos.soltar(); calc(); });
    const nota = h('p.nota'), err = h('div'), vista = h('div'), res = h('div'), barras = h('div.barras', { role: 'img', 'aria-label': 'Rendimiento acumulado, escala logarítmica' });
    let R = null;
    const pasos = AE.pasos({ nombre: 'Año', alCambiar: pinta });
    const casos = AE.casos([
      { t: 'Microprocesador (1978–1986)', de: 1978, a: 1986, nota: 'La gráfica sube de 1 a unas 5 veces.' },
      { t: 'ILP (1986–2003)', de: 1986, a: 2003, nota: 'La gráfica pasa de 5 a 6.043: unas 1.200 veces.' },
      { t: 'Multinúcleo (2003–2018)', de: 2003, a: 2018, nota: 'La gráfica pasa de 6.043 a 49.935: unas 8 veces.' },
      { t: 'Todo (1978–2018)', de: 1978, a: 2018, nota: 'La gráfica acaba en 49.935 veces el VAX-11/780.' },
    ], c => { P.poner({ de: c.de, a: c.a }); nota.textContent = c.nota; calc(); });
    function calc() {
      try { const c = P.leer(); R = m.revCurva(c.de, c.a); errorEn(err, vista); pasos.fijar(R.filas.length, 0); } catch (e) { R = null; errorEn(err, vista, e); }
    }
    function pinta(t) {
      if (!R) return;
      const tope = Math.log(R.factor);
      AE.vaciar(barras, R.filas.map((x, i) => h('i' + (i < t ? '' : '.no'), { style: `height:${Math.max(2, 100 * Math.log(x.factor) / tope)}%`, title: i < t ? `${x.a}: ${f(x.factor, 1)} veces` : null })));
      const x = R.filas[t - 1];
      AE.vaciar(res, x ? [h('div.cifras', AE.cifra(f(x.factor, x.factor < 100 ? 2 : 0) + '×', `acumulado de ${R.filas[0].de} a ${x.a}`, true), AE.cifra(pct(x.tasa), `crecimiento de ${x.de} a ${x.a}`), AE.cifra(f(m.revDoblar(x.tasa), 1), 'años para doblar a este ritmo')),
        h('p.nota', `${t === 1 ? '' : 'Acumulado anterior × '}(1 + ${f(x.tasa, 3)}) = ${f(x.factor, 2)}`)] : h('p.nota', `De ${R.filas[0].de} a ${R.filas[R.filas.length - 1].a} hay ${R.filas.length} años. Antes de avanzar, ¿cuántas veces crees que mejora?`));
    }
    AE.poner(vista, barras, h('p.nota', 'Escala logarítmica: con un porcentaje fijo, las barras crecen en línea recta.'), pasos.caja, res);
    AE.poner(el, casos.caja, nota, P.caja, err, vista);
    casos.elegir(1);
    return () => pasos.limpiar();
  };

  /* ── 5. Clases de computador ── */
  S.clasesCasos = [
    { t: 'Sensor de riego', d: 'Un sensor enterrado en un campo. Tiene que costar muy poco, gastar casi nada y durar años.', s: 40, mi: 1, fs: ['coste', 'energia', 'fiabilidad'], r: 'iot', nota: 'Precio, consumo y larga vida son los rasgos del empotrado.' },
    { t: 'Teléfono', d: 'Un aparato de bolsillo con pantalla táctil, cámara y vídeo, que funcione todo el día sin enchufe.', s: 600, mi: 60, fs: ['energia', 'multimedia', 'respuesta', 'autonomia'], r: 'pmd', nota: 'El precio también encajaría en escritorio. Deciden la autonomía, lo multimedia y la respuesta.' },
    { t: 'Equipo de diseño', d: 'Un ordenador de mesa para modelar en 3D, al que más adelante se le añadirán tarjetas.', s: 1800, mi: 300, fs: ['precio-rend', 'grafico', 'ampliar'], r: 'pc', nota: 'Gráficos, ampliación y precio-rendimiento: escritorio.' },
    { t: 'Base de datos de un banco', d: 'Miles de transacciones a la vez. No puede pararse y debe crecer cuando haga falta.', s: 80000, mi: 1500, fs: ['throughput', 'disponibilidad', 'escalabilidad'], r: 'srv', nota: 'Disponibilidad y escalabilidad bajo carga concurrente: servidor.' },
    { t: 'Buscador web', d: 'Miles de máquinas que responden juntas. La factura eléctrica crece con la carga real.', s: 50000000, mi: 200, fs: ['precio-rend', 'throughput', 'proporcional', 'nodos'], r: 'wsc', nota: 'Miles de nodos y proporcionalidad energética: gran escala.' },
    { t: 'Freno de un coche', d: 'Un controlador que debe reaccionar en un plazo fijo, sin fallar, durante toda la vida del coche.', mi: 5, fs: ['tiemporeal', 'fiabilidad', 'aplicacion'], r: 'iot', nota: 'El tiempo real es la pista decisiva.' },
    { t: 'Faltan datos', d: 'Un equipo de 800 dólares, con un procesador de 80, que quiere gastar poca energía.', s: 800, mi: 80, fs: ['energia'], r: null, nota: 'Empate: varias clases encajan. Hace falta saber más del uso.' },
  ];
  S.clases = el => {
    titulo(el, '¿Qué clase es?', 'Lee el caso y elige tú la clase. Después avanza para ver cómo se descarta por precio y se cuentan los factores de la tabla (L1_1 · 16). Puedes cambiar precios y requisitos.');
    const F = m.CLS_FACTORES, P = AE.campos([{ id: 's', t: 'Precio del sistema ($, opcional)', tipo: 'txt', v: '' }, { id: 'mi', t: 'Precio del microprocesador ($, opcional)', tipo: 'txt', v: '' },
      ...F.map(([id, t, o]) => ({ id, t, tipo: 'si', v: false, mas: o === 'texto' }))].map(d => ({ ...d, pre: 'cl-' })), () => { casos.soltar(); enun.textContent = 'Caso tuyo: con los precios y requisitos marcados.'; elegida = null; calc(); });
    P.caja.querySelector('summary').textContent = 'Requisitos de las viñetas';
    const enun = h('p', { style: 'font-size:19px' }), err = h('div'), vista = h('div'), res = h('div'), tab = h('div');
    let R = null, caso = null, elegida = null;
    const bot = m.CLS_LISTA.map(c => h('button.mini', { type: 'button', 'aria-pressed': 'false', 'data-c': c.id, onclick: () => { elegida = c.id; marca(); pinta(pasos.t); } }, c.nombre));
    const marca = () => bot.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === elegida)));
    const pasos = AE.pasos({ nombre: 'Criterio', alCambiar: pinta });
    const casos = AE.casos(S.clasesCasos, c => {
      caso = c; elegida = null;
      P.poner({ s: c.s == null ? '' : c.s, mi: c.mi == null ? '' : c.mi, ...Object.fromEntries(F.map(([id]) => [id, c.fs.includes(id)])) });
      enun.textContent = c.d; calc();
    });
    function precio(t, n) {
      if (!t.trim()) return null;
      const x = AE.num(/^\s*\d{1,3}(\.\d{3})+\s*$/.test(t) ? t.replace(/\./g, '') : t);
      if (!Number.isFinite(x) || x <= 0) throw new Error(`«${n}» tiene que ser un número mayor que cero, o quedar vacío.`);
      return x;
    }
    function calc() {
      try {
        marca();
        const c = P.leer(), req = { sistema: precio(c.s, 'Precio del sistema'), micro: precio(c.mi, 'Precio del microprocesador'), factores: F.map(x => x[0]).filter(id => c[id]) };
        if (req.sistema == null && req.micro == null && !req.factores.length) throw new Error('Escribe algún precio o marca algún requisito.');
        R = m.clsEvalua(req); R.req = req; errorEn(err, vista); pasos.fijar(3, 0);
      } catch (e) { R = null; errorEn(err, vista, e); }
    }
    const nom = id => m.CLS_LISTA.find(c => c.id === id).nombre, fac = id => F.find(x => x[0] === id)[1];
    function pinta(t) {
      if (!R) return;
      const precioT = (mal, dado) => dado == null ? 'sin dato' : mal ? '✗ fuera' : '✓ dentro';
      AE.vaciar(tab, AE.tabla(['Clase', '1. Precio del sistema', '2. Precio del micro', '3. Factores que cumple'], R.todas.map(c => [h('b', c.nombre),
        t >= 1 ? precioT(c.fueraSistema, R.req.sistema) : '?', t >= 2 ? precioT(c.fueraMicro, R.req.micro) : '?',
        t >= 3 ? (c.fueraSistema || c.fueraMicro ? 'descartada' : `${c.coincide.length} de ${R.req.factores.length}${c.coincide.length ? ': ' + c.coincide.map(fac).join(', ').toLowerCase() : ''}`) : '?'])));
      let fin = null;
      if (t >= 3) {
        const g = R.ganadoras;
        const veredicto = !g.length ? 'Ninguna clase cabe en esos precios.' : g.length > 1 ? `Empate entre ${g.map(nom).join(', ')}.` : `Encaja mejor: ${nom(g[0])}.`;
        const tuya = elegida == null ? '' : g.length === 1 && g[0] === elegida ? ' Has acertado.' : g.includes(elegida) ? ' La tuya es una de las empatadas.' : ` Elegiste ${nom(elegida)}: mira qué le falta.`;
        const t2 = elegida && R.todas.find(c => c.id === elegida);
        fin = [h('p', h('b', veredicto), tuya), t2 && !g.includes(elegida) ? h('p.nota', `${t2.nombre}: ${t2.fueraSistema ? 'el precio del sistema no cabe. ' : ''}${t2.fueraMicro ? 'el precio del microprocesador no cabe. ' : ''}${t2.faltan.length ? 'No prioriza: ' + t2.faltan.map(fac).join(', ').toLowerCase() + '.' : ''}`) : null,
          caso && P_igual(caso) ? h('p', caso.nota) : null];
      }
      AE.vaciar(res, fin || h('p.nota', elegida ? 'Ahora avanza para comprobarlo.' : 'Elige una clase y avanza.'));
    }
    const P_igual = c => R.req.factores.length === c.fs.length && c.fs.every(x => R.req.factores.includes(x));
    AE.poner(vista, h('p', { style: 'margin-bottom:6px' }, h('b', 'Tu respuesta:')), h('div.casos', { role: 'group', 'aria-label': 'Tu respuesta', style: 'margin-top:0' }, bot), pasos.caja, res, tab);
    AE.poner(el, casos.caja, enun, err, vista, h('details', h('summary', 'Cambiar precios y requisitos'), P.caja));
    casos.elegir(0);
    return () => pasos.limpiar();
  };
})(globalThis);
