/* Pantallas de los simuladores del tema 03. El cálculo está en motores/. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, m = AE.m, f = AE.fmt;
  const S = AE.sims03 = {};
  const ETAPAS5 = [['IF', 'IF captación'], ['ID', 'ID decodificación'], ['EX', 'EX ejecución'], ['M', 'M memoria'], ['WB', 'WB post-escritura']];
  const lineas = a => a.join('\n');

  /* ── Marco común de los simuladores con cronograma ── */
  function conCronograma(el, o) {
    const area = h('textarea', { id: 'prog-' + o.id, rows: 8, spellcheck: 'false', 'aria-label': 'Programa en ensamblador', oninput: () => { casos.soltar(); calcula(); } });
    const vals = h('input.mono', { id: 'vals-' + o.id, placeholder: 'x5=3; M[36]=7', spellcheck: 'false', autocomplete: 'off', oninput: () => { casos.soltar(); calcula(); } });
    const P = AE.campos(o.campos.map(d => ({ ...d, pre: o.id + '-' })), () => { casos.soltar(); calcula(); });
    const casos = AE.casos(o.casos, c => { area.value = c.prog; area.rows = Math.max(6, c.prog.split('\n').length + 1); P.poner({ ...o.base, ...c.cfg }); vals.value = c.vals || ''; nota.textContent = c.nota || ''; calcula(0); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), res = h('div.cifras');
    const nombra = x => String(x).replace(/\b[xrftsa]\d{1,2}\b/g, q => { const o = area.value.match(new RegExp('\\b' + q + '\\b', 'i')); return o ? o[0] : q; }); // los registros, como los escribe el programa
    let R = null, hueco = false;
    const pasos = AE.pasos({ nombre: 'Ciclo', alCambiar: pinta });
    const relato = h('div.panel.relato', { 'aria-live': 'polite' }), cron = h('div'), tablas = h('div'), relleno = h('div.oculto'), paso = h('div', cron, pasos.caja, relato, tablas);
    const b1 = h('button.mini', { type: 'button', 'aria-pressed': 'true', onclick: () => modo(false) }, 'Paso a paso'), b2 = h('button.mini', { type: 'button', 'aria-pressed': 'false', onclick: () => modo(true) }, 'Rellenar el cronograma');
    function modo(x) { hueco = x; b1.setAttribute('aria-pressed', String(!x)); b2.setAttribute('aria-pressed', String(x)); paso.classList.toggle('oculto', x); relleno.classList.toggle('oculto', !x); res.classList.toggle('oculto', x); if (x) rellena(); }
    function calcula(desde) {
      try {
        const cfg = P.leer(), prog = m.programa(area.value); cfg.valores = m.valores(vals.value);
        R = o.calcula(prog, cfg); R.cfg = cfg; R.prog = prog; R.nombra = nombra;
        if (R.n > 90) throw new Error(`El cronograma ocuparía ${R.n} ciclos. Acorta el programa, las latencias o las vueltas del bucle.`);
        AE.vaciar(err); vista.classList.remove('oculto');
        const sin = m.sinEtiqueta(prog); if (sin.length) AE.poner(err, h('p.nota', `La etiqueta «${sin.join('», «')}» no está en el programa: si el salto se toma, no hay nada más que ejecutar.`));
        if (R.recortada) AE.poner(err, h('div.aviso', h('b', 'Traza recortada. '), 'Solo se muestran las primeras 80 instrucciones ejecutadas.'));
        pasos.fijar(R.n, desde === 0 || hueco ? 0 : R.n); if (hueco) rellena();
      } catch (e) { R = null; AE.vaciar(err, h('div.error', { role: 'alert' }, e.message)); vista.classList.add('oculto'); if (!(e instanceof Error) || e instanceof TypeError) console.error(e); }
    }
    function pinta(t) {
      if (!R) return;
      AE.vaciar(res, t >= R.n ? o.cifras(R) : h('p.nota', 'El total aparece al llegar al último ciclo. Con ⏭ vas directamente al final.'));
      AE.vaciar(cron, AE.crono(R.filas, { n: R.n, hasta: t, hoy: t }), AE.leyenda(o.leyenda));
      const zona = cron.querySelector('.rueda'), hoy = cron.querySelector('th.hoy');
      if (zona && hoy) { const x = hoy.offsetLeft; if (x > zona.scrollLeft + zona.clientWidth - 90 || x < zona.scrollLeft + 200) zona.scrollLeft = x - zona.clientWidth / 2; }
      const txt = f => R.filas[f].texto, act = R.motivos.filter(w => t >= w.desde && t <= w.hasta), env = (R.envios || []).filter(v => v.ciclo === t);
      const dif = R.difusion && R.difusion[t] ? R.difusion[t].filter(x => !x.can || x.can > t) : [];
      AE.vaciar(relato, t === 0 ? h('p', 'Pulsa Siguiente o la flecha derecha. Antes de avanzar, intenta decir qué hará cada instrucción.')
        : [h('b', `Ciclo ${t}`), h('ul',
          act.map(w => h('li', h('code', txt(w.fila)), w.et === 'X' ? ': ' : ` espera en ${w.et}: `, nombra(w.txt) + '.')),
          env.map(v => h('li', 'Adelantamiento: ', h('code', txt(v.de)), ` entrega ${nombra(v.reg)} desde ${v.eDe} a ${v.eA} de `, h('code', txt(v.a)), '.')),
          dif.length ? h('li', 'Bus común: ', dif.map((x, i) => [i ? ', ' : '', h('code', x.s.texto), ` difunde ${nombra(x.s.dest)}`]), '.') : null,
          !act.length && !env.length && !dif.length && h('li', 'Todo avanza sin esperas.'))]);
      AE.vaciar(tablas, t > 0 && o.tablas ? o.tablas(R, t) : null);
    }
    function rellena() {
      const buenas = R.filas, C = AE.cronoHueco(buenas, { n: R.n }), msg = h('p.nota', { 'aria-live': 'polite' }, 'Escribe la etapa en cada ciclo y un guion en las esperas. Las flechas mueven el cursor. Las instrucciones anuladas terminan en X.');
      AE.vaciar(relleno, C.caja, h('div.fila', { style: 'margin-top:12px' },
        h('button.pri', { type: 'button', onclick: () => { const q = C.corregir(); msg.textContent = q.mal === 0 && q.bien === q.total ? `Perfecto: ${q.total} casillas.` : `${q.bien} de ${q.total} casillas bien${q.mal ? ` · ${q.mal} para revisar` : ''}.`; if (!q.mal && q.bien === q.total) AE.progreso.marcar('crono-' + o.id); } }, 'Corregir'),
        h('button', { type: 'button', onclick: () => C.vaciar() }, 'Vaciar'), h('button', { type: 'button', onclick: () => { C.resolver(); msg.textContent = 'Solución del simulador.'; } }, 'Ver la solución')), msg);
    }
    AE.poner(vista, h('div.fila', { role: 'group', 'aria-label': 'Modo', style: 'margin:18px 0 12px' }, b1, b2), res, paso, relleno, o.pie && o.pie());
    AE.poner(el, h('h2', o.t), h('p', o.intro), casos.caja, nota,
      h('div.dos', h('label', { for: 'prog-' + o.id, class: 'campos-area' }, 'Programa (puedes editarlo)', area), h('div', P.caja, h('label', { for: 'vals-' + o.id, style: 'display:grid;gap:4px' }, 'Valores iniciales (opcional; si no, rN vale N y M[d] vale d)', vals))),
      err, vista);
    casos.elegir(o.inicial || 0);
    return () => pasos.limpiar();
  }

  /* ── 1. Segmentado de 5 etapas ── */
  const J25 = lineas(['li x1, 0', 'loop: lw x2, 1000(x1)', 'lw x3, 2000(x1)', 'add x3, x2, x3', 'lw x4, 3000(x1)', 'mul x4, x3, x4', 'sw x4, 4000(x1)', 'addi x1, x1, 4', 'bne x1, 800, loop']);
  const E26 = lineas(['add x10, x5, x6', 'ld x11, 0(x10)', 'sub x12, x11, x7', 'beq x12, x0, final', 'or x13, x10, x11', 'final: addi x14, x0, 1']);
  const E32 = lineas(['lw R2, 5000(R1)', 'sw R3, 7000(R1)', 'addi R2, R2, 1', 'mult R3, R2, x2', 'addi R1, R1, 4']);
  const E38 = lineas(['add x10, x5, x6', 'ld x11, 0(x10)', 'sub x12, x11, x7', 'mult x11, x5, x6', 'beq x12, x0, final', 'or x13, x10, x11', 'final: addi x14, x0, 1']);
  const D35 = lineas(['bucle: ld f3, 0(t2)', 'addd f3, f3, 1', 'sd f3, 0(t1)', 'addi t1, t1, 8', 'addi t2, t2, 8', 'addi t0, t0, -1', 'bneq t0, zero, bucle']);
  const D25 = lineas(['li x1, 0', 'loop: fld f0, 1000(x1)', 'fld f2, 2000(x1)', 'fadd.d f2, f0, f2', 'fld f4, 3000(x1)', 'fmul.d f4, f2, f4', 'fsd f4, 4000(x1)', 'addi x1, x1, 8', 'bne x1, 800, loop']);
  const D26 = lineas(['loop: lw t2, 1000(t1)', 'lw t3, 2000(t1)', 'mul t2, t3, t2', 'add t4, t2, t4', 'sw t4, 3000(t1)', 'addi t1, t1, 4', 'bne t1, s0, loop']);
  S.prog = { J25, E26, E32, E38, D25, D26, D35 };
  const SALTO = ['salto', 'Resultado del salto'], opSalto = [['calcular', 'Según los valores'], ['si', 'Siempre tomado'], ['no', 'Nunca tomado']];
  const lat = (id, t, v, mas) => ({ id, t, tipo: 'num', v, min: 1, max: 12, mas });
  S.segmentado = el => conCronograma(el, {
    id: 'seg', t: 'Segmentado de 5 etapas', intro: 'Escribe un programa, cambia la máquina y mira en qué etapa espera cada instrucción y por qué. Sigue las reglas de los ejercicios resueltos de la asignatura.',
    leyenda: ETAPAS5, base: { adelanto: 'si', memL: 1, memE: 1, exMul: 1, exDiv: 1, exSalto: 1, unica: false, resuelve: 'ID', politica: 'no', salto: 'calcular', vueltas: 1 },
    campos: [{ id: 'adelanto', t: 'Adelantamiento', tipo: 'sel', v: 'si', op: [['si', 'Con adelantamiento'], ['no', 'Sin adelantamiento']] },
      { id: 'politica', t: 'Política de saltos', tipo: 'sel', v: 'no', op: [['no', 'Predecir no tomado'], ['si', 'Predecir tomado'], ['congelar', 'Congelar'], ['retardada', 'Ranura de retraso (1)']] },
      { id: 'salto', t: SALTO[1], tipo: 'sel', v: 'calcular', op: opSalto }, { id: 'resuelve', t: 'El salto se resuelve en', tipo: 'sel', v: 'ID', op: [['ID', 'ID (diapositivas)'], ['EX', 'EX (Ripes)']] },
      lat('memL', 'Ciclos de M al leer', 1), lat('memE', 'Ciclos de M al escribir', 1), lat('exMul', 'Ciclos de EX: multiplicar', 1, true), lat('exDiv', 'Ciclos de EX: dividir', 1, true), lat('exSalto', 'Ciclos de EX: salto', 1, true), { id: 'vueltas', t: 'Vueltas del bucle', tipo: 'num', v: 1, min: 1, max: 5, mas: true },
      { id: 'unica', t: 'Una sola memoria para instrucciones y datos', tipo: 'si', v: false, mas: true }],
    casos: [
      { t: 'Riesgo RAW', prog: lineas(['add r1, r2, r3', 'mult r4, r1, r3', 'add r5, r1, r3', 'sub r6, r1, r3', 'or r7, r1, r3']), cfg: { adelanto: 'no' }, nota: 'L3_2, d. 8. En la diapositiva la espera se dibuja en IF; en los ejercicios y exámenes, en ID. Los ciclos son los mismos.' },
      { t: 'Carga y uso', prog: lineas(['lw r1, 0(r9)', 'mult r4, r1, r3', 'add r5, r1, r3', 'sub r6, r1, r3']), nota: 'L3_2, d. 16. Ni el adelantamiento evita una espera.' },
      { t: 'Memoria única', prog: lineas(['lw r1 addr1', 'lw r2 addr2', 'lw r3 addr3', 'addr r4 r4 r6', 'addr r5 r5 r6']), cfg: { unica: true, adelanto: 'no' }, nota: 'L3_2, d. 5.' },
      { t: 'E3_2 sin adelantar', prog: E32, cfg: { adelanto: 'no', memL: 2, memE: 3 }, nota: 'Boletín E3_2, ejercicio 1: 14 ciclos.' }, { t: 'E3_2 con adelantar', prog: E32, cfg: { memL: 2, memE: 3 }, nota: 'Boletín E3_2, ejercicio 2: 12 ciclos.' },
      { t: 'Enero 2026, no tomado', prog: E26, cfg: { memL: 2, memE: 2, salto: 'no' }, nota: 'Examen de enero de 2026, cuestión 10 a.' }, { t: 'Enero 2026, tomado', prog: E26, cfg: { memL: 2, memE: 2, salto: 'si' }, nota: 'Examen de enero de 2026, cuestión 10 b.' },
      { t: 'Junio 2025 a', prog: J25, cfg: { adelanto: 'no', memL: 2, memE: 2, exSalto: 2, politica: 'si', vueltas: 2 }, nota: 'Examen de junio de 2025, problema 3 a. La segunda vuelta empieza en el ciclo 25; la tabla oficial la pone en el 24 (mira Avisos).' }, { t: 'Junio 2025 b', prog: J25, cfg: { memL: 2, memE: 2, exSalto: 2, politica: 'si', vueltas: 2 }, nota: 'Examen de junio de 2025, problema 3 b. La segunda vuelta empieza en el ciclo 18.' },
      { t: 'E3_8', prog: E38, cfg: { memL: 2, memE: 2, salto: 'no' }, nota: 'Boletín E3_8, ejercicio 1. No tiene solución oficial.' }],
    calcula: (p, c) => { const r = m.segmentado(p, { ...c, adelanto: c.adelanto === 'si' }); r.deps = m.dependencias(p.instr); return r; },
    cifras: r => [AE.cifra(r.n, 'ciclos en total', true), AE.cifra(r.N, 'instrucciones ejecutadas'), AE.cifra(f(r.cpi, 2), 'CPI'), AE.cifra(r.paradas, 'ciclos de más frente al ideal de N + 4')],
    tablas: (r, t) => {
      const caja = ETAPAS5.map(([e]) => { const i = r.filas.findIndex(x => x.celdas[t] && AE.claseEtapa(x.celdas[t].e) === e && x.celdas[t].x !== 'Cancel'), x = r.filas[i]; return h('div', { style: `background:${x ? `var(--e-${e})` : 'var(--fondo2)'};border-radius:6px;padding:10px 12px;flex:1 1 150px` }, h('b', e), h('div.mono', { style: 'font-size:14px' }, x ? x.texto : 'vacía'), x && x.celdas[t].x === '-' ? h('span.nota', 'esperando') : null); });
      return h('div', h('h3', { style: 'margin:18px 0 8px' }, `Qué hay en cada etapa en el ciclo ${t}`), h('div.fila', { style: 'align-items:stretch' }, caja), h('details', h('summary', 'Dependencias de datos del programa'), depTabla(r)));
    },
  });
  const depTabla = r => r.deps.length ? AE.tabla(['Tipo', 'Registro', 'Primera instrucción', 'Segunda instrucción'], r.deps.map(d => [h('b', d.tipo), h('code', r.nombra(d.reg)), h('code', r.prog.instr[d.de].texto), h('code', r.prog.instr[d.a].texto)])) : h('p', 'No hay dependencias.');

  /* ── 2. Políticas de salto ── */
  S.saltos = el => {
    const E34 = lineas(['salto: lw r2 1000(r1)', 'lw r3 2000(r5)', 'move r1 zero', 'beqz r1 salto', 'mult r4 r2 r3', 'sw r3 3000(r1)', 'sw r4 5000(r1)']);
    const campos = [{ id: 'etapas', t: 'Etapas, separadas por espacios', tipo: 'txt', v: '' }, { id: 'destino', t: 'Calcula el destino en', tipo: 'txt', v: '' }, { id: 'cond', t: 'Evalúa la condición en', tipo: 'txt', v: '' },
      { id: 'politica', t: 'Política', tipo: 'sel', v: 'no', op: [['congelar', 'Congelar el pipeline'], ['no', 'Predecir no tomado'], ['si', 'Predecir tomado'], ['retardada', 'Bifurcación retrasada']] }, { id: 'salto', t: SALTO[1], tipo: 'sel', v: 'calcular', op: opSalto }, { id: 'vueltas', t: 'Vueltas del bucle', tipo: 'num', v: 2, min: 1, max: 4 }, { id: 'hasta', t: 'Contar hasta la instrucción útil n.º (0: todas)', tipo: 'num', v: 0, min: 0, max: 80 }].map(d => ({ ...d, pre: 'sal-' }));
    const area = h('textarea', { rows: 8, id: 'prog-sal', spellcheck: 'false', oninput: () => { casos.soltar(); calc(); } }), P = AE.campos(campos, () => { casos.soltar(); calc(); }), out = h('div'), nota = h('p.nota');
    const E7 = { etapas: 'IF ID1 ID2 ID3 EX MEM WB', destino: 'ID1', cond: 'ID3', vueltas: 2, salto: 'calcular', hasta: 6 };
    const ret = lineas(['salto: lw r2 1000(r1)', 'move r1 zero', 'beqz r1 salto', 'lw r3 2000(r5)', 'nop', 'nop', 'mult r4 r2 r3']);
    const casos = AE.casos([
      { t: 'E3_4 congelar', p: E34, c: { ...E7, politica: 'congelar' }, n: 'Boletín E3_4. Las seis primeras instrucciones útiles acaban en el ciclo 15.' }, { t: 'E3_4 no tomada', p: E34, c: { ...E7, politica: 'no' }, n: 'Boletín E3_4. También 15 ciclos: el salto se toma y la predicción falla.' },
      { t: 'E3_4 tomada', p: E34, c: { ...E7, politica: 'si' }, n: 'Boletín E3_4. 13 ciclos.' }, { t: 'E3_4 retrasada', p: ret, c: { ...E7, politica: 'retardada' }, n: 'Boletín E3_4. Hay 3 ranuras. La tabla oficial termina en el ciclo 14, aunque el texto dice 13.' },
      { t: 'ID en dos etapas', p: lineas(['move r1, zero', 'bneqz r1 salto', 'add r1 r2 r3', 'salto: mult r4 r1 r3']), c: { etapas: 'IF ID1 ID2 EX MEM WB', destino: 'ID1', cond: 'ID2', politica: 'si', salto: 'calcular', vueltas: 1, hasta: 0 }, n: 'L3_4, d. 12. Cambia el resultado del salto para ver los dos casos.' }], c => { area.value = c.p; P.poner(c.c); nota.textContent = c.n; calc(); }, () => nota);
    function calc() {
      try {
        const c = P.leer(), et = c.etapas.trim().toUpperCase().split(/[\s,]+/), iD = et.indexOf(c.destino.trim().toUpperCase()), iC = et.indexOf(c.cond.trim().toUpperCase());
        if (et.length < 3 || et.length > 20) throw new Error('Pon entre 3 y 20 etapas.');
        if (new Set(et).size !== et.length) throw new Error('Hay etapas repetidas.');
        if (iD < 1 || iC < 1) throw new Error('El destino y la condición tienen que calcularse en una de las etapas de la lista, después de la captación.');
        if (iD > iC) throw new Error('El destino tiene que conocerse a la vez que la condición o antes.');
        const pr = m.programa(area.value), r = m.profundo(pr, { etapas: et, iD, iC, politica: c.politica, salto: c.salto, vueltas: c.vueltas });
        const util = r.filas.filter(x => !x.mala && x.texto.toLowerCase() !== 'nop'), ult = c.hasta ? util[c.hasta - 1] : util[util.length - 1];
        if (!ult) throw new Error(`Solo se ejecutan ${util.length} instrucciones útiles. Baja el número o sube las vueltas.`);
        const fs = c.hasta ? r.filas.slice(0, r.filas.indexOf(ult) + 1) : r.filas, n = c.hasta ? ult.IF + et.length - 1 : r.n, nops = fs.filter(x => x.texto.toLowerCase() === 'nop').length;
        if (n > 90) throw new Error('El cronograma ocuparía demasiados ciclos.');
        const q = fs.filter(x => !x.mala).length, perd = n - (et.length + q - 1);
        AE.vaciar(out, h('div.cifras', AE.cifra(n, c.hasta ? `ciclo en que acaba la instrucción útil n.º ${c.hasta}` : 'ciclos en total', true), AE.cifra(perd + nops, nops ? `ciclos perdidos por saltos (${nops} en NOP)` : 'ciclos perdidos por saltos'), AE.cifra(iC, 'ciclos de penalización si se congela')), AE.crono(fs, { n }));
      } catch (e) { AE.vaciar(out, h('div.error', { role: 'alert' }, e.message)); }
    }
    // Coste medio
    const C = AE.campos([{ id: 'finc', t: 'Incondicionales (%)', tipo: 'num', v: 4, min: 0, max: 100, paso: .1 }, { id: 'fnt', t: 'No tomados (%)', tipo: 'num', v: 6, min: 0, max: 100, paso: .1 }, { id: 'ft', t: 'Tomados (%)', tipo: 'num', v: 10, min: 0, max: 100, paso: .1 }, { id: 'd', t: 'Ciclos hasta saber el destino', tipo: 'num', v: 2, min: 1, max: 20 }, { id: 'c', t: 'Ciclos hasta saber la condición', tipo: 'num', v: 3, min: 1, max: 20 }, { id: 'k', t: 'Etapas del pipeline', tipo: 'num', v: 8, min: 2, max: 30 }].map(d => ({ ...d, pre: 'pen-' })), coste), cOut = h('div');
    function coste() {
      try {
        const v = C.leer(); if (v.finc + v.fnt + v.ft > 100) throw new Error('Los saltos no pueden pasar del 100 % de las instrucciones.'); if (v.d > v.c) throw new Error('El destino no puede tardar más que la condición.');
        const p = m.penalizaciones(v.d, v.c), fr = { inc: v.finc / 100, nt: v.fnt / 100, t: v.ft / 100 }, n = { vaciar: 'Vaciar', si: 'Predecir tomado', no: 'Predecir no tomado' }, base = m.cpiSaltos(fr, p.vaciar);
        AE.vaciar(cOut, AE.tabla(['Política', 'Incond.', 'No tomado', 'Tomado', 'CPI añadido', 'CPI', 'Mejora frente a vaciar', 'Aceleración S'], Object.keys(n).map(k => { const x = m.cpiSaltos(fr, p[k]); return [n[k], p[k].inc, p[k].nt, p[k].t, f(x), f(1 + x), f((1 + base) / (1 + x)), f(v.k / (1 + x), 2)]; }), { num: [1, 2, 3, 4, 5, 6, 7] }));
      } catch (e) { AE.vaciar(cOut, h('div.error', { role: 'alert' }, e.message)); }
    }
    AE.poner(el, h('h2', 'Políticas de salto'), h('p', 'Cuanto más tarde se conoce el salto, más cuesta equivocarse. Aquí no hay riesgos de datos: solo se estudian los saltos.'), casos.caja, nota, h('div.dos', h('label', { for: 'prog-sal', class: 'campos-area' }, 'Programa', area), P.caja), out,
      h('h2', { style: 'margin-top:44px' }, 'Coste medio de los saltos'), h('p', 'Los valores iniciales son los del MIPS R4000 (L3_4, d. 18 a 20).'), C.caja, cOut);
    casos.elegir(1); coste();
  };

  /* ── 3. Predictores ── */
  S.predictores = el => {
    const P = AE.campos([{ id: 'tipo', t: 'Predictor', tipo: 'sel', v: '2', op: [['1', '1 bit'], ['2', '2 bits (diapositivas)'], ['sat', '2 bits, contador saturante'], ['torneo', 'Torneo: local y global']] }, { id: 'hist', t: 'Saltos de historia (m)', tipo: 'num', v: 0, min: 0, max: 6 }, { id: 'ini', t: 'Estado inicial', tipo: 'sel', v: 'T', op: [['T', 'Predice tomado'], ['N', 'Predice no tomado']] }, { id: 'rep', t: 'Repeticiones', tipo: 'num', v: 3, min: 1, max: 40 }].map(d => ({ ...d, pre: 'pre-' })), () => { casos.soltar(); calc(); });
    const sec = h('input.mono', { id: 'sec-pre', style: 'width:100%', autocomplete: 'off', oninput: () => { casos.soltar(); calc(); } }), err = h('div'), aut = h('div'), tab = h('div'), nota = h('p.nota'), cif = h('div.cifras');
    let R = null, ev = null, cfg = null; const pasos = AE.pasos({ nombre: 'Salto', alCambiar: pinta });
    const casos = AE.casos([{ t: 'Bucle de 3 vueltas', s: 'TTTN', c: { tipo: '1', hist: 0, ini: 'T', rep: 3 }, n: 'L3_5, d. 6. Con 1 bit falla al salir y al volver a entrar. Cambia a 2 bits y compara.' }, { t: 'El mismo con 2 bits', s: 'TTTN', c: { tipo: '2', hist: 0, ini: 'T', rep: 3 }, n: 'L3_5, d. 8. Un fallo por cada salida del bucle.' }, { t: 'Alternado', s: 'TN', c: { tipo: '2', hist: 0, ini: 'T', rep: 6 }, n: 'Ni con 2 bits se aprende este patrón. Prueba con historia m = 1.' }, { t: 'Correlacionado (2,1)', s: '1N 2N 3N 1T 2N 3T 1N 2N 3N', c: { tipo: '1', hist: 2, ini: 'N', rep: 2 }, n: 'L3_5, d. 11 y 12. Si los saltos 1 y 2 no se toman, el 3 tampoco: la rama NN acierta siempre.' }, { t: 'Torneo', s: '1T 1T 1T 1N 2T 2N', c: { tipo: 'torneo', hist: 2, ini: 'T', rep: 4 }, n: 'L3_5, d. 14. El selector necesita unas vueltas para aprender: sube las repeticiones a 30 y compara los fallos.' }], c => { sec.value = c.s; P.poner(c.c); nota.textContent = c.n; calc(); }, () => nota);
    const NOM = { 1: { 1: 'Predecir tomado', 0: 'Predecir no tomado' }, 2: { 11: 'Fuerte tomado', 10: 'Débil tomado', '01': 'Débil no tomado', '00': 'Fuerte no tomado' } }; NOM.sat = NOM[2];
    const TN = x => x ? 'T' : 'NT';
    function calc() {
      try {
        cfg = P.leer(); ev = m.secuencia(sec.value, cfg.rep); const tipo = cfg.tipo === 'sat' ? 'sat' : +cfg.tipo;
        if (cfg.tipo === 'torneo' && cfg.hist < 1) throw new Error('El predictor global del torneo necesita al menos 1 salto de historia.');
        R = cfg.tipo === 'torneo' ? m.torneo(ev, { hist: cfg.hist, ini: cfg.ini === 'T' ? '11' : '00' }) : m.predictor(ev, { tipo, hist: cfg.hist, ini: cfg.ini === 'T' ? (tipo === 1 ? '1' : '11') : (tipo === 1 ? '0' : '00') });
        AE.vaciar(err); pasos.caja.classList.remove('oculto'); pasos.fijar(ev.length, ev.length);
      } catch (e) { R = null; AE.vaciar(err, h('div.error', { role: 'alert' }, e.message)); AE.vaciar(aut); AE.vaciar(tab); AE.vaciar(cif); pasos.caja.classList.add('oculto'); }
    }
    function pinta(t) {
      if (!R) return; const ps = R.pasos.slice(0, t), q = ps[t - 1], fal = ps.filter(p => !p.ok).length;
      AE.vaciar(cif, AE.cifra(fal, 'fallos hasta aquí', true), AE.cifra(t ? f(100 * fal / t, 1) + ' %' : '—', 'tasa de fallo'), R.local != null && AE.cifra(R.local, 'fallos del local solo'), R.local != null && AE.cifra(R.global, 'fallos del global solo'));
      if (cfg.tipo === 'torneo') { AE.vaciar(aut); AE.vaciar(tab, AE.tabla(['Nº', 'Salto', 'Real', 'Local', 'Global', 'Selector usa', 'Resultado'], ps.map((p, i) => [i + 1, p.pc, TN(p.real), p.l ? 'acierta' : 'falla', p.g ? 'acierta' : 'falla', p.usa, p.ok ? 'acierto' : h('b', { style: 'color:var(--mal)' }, 'fallo')]).reverse(), { num: [0], activa: 0 })); return; }
      AE.vaciar(aut, automata(cfg.tipo, q));
      AE.vaciar(tab, AE.tabla(['Nº', 'Salto', cfg.hist ? 'Historia' : null, 'Estado', 'Predice', 'Real', 'Resultado', 'Nuevo estado'].filter(Boolean), ps.map((p, i) => [i + 1, p.pc, cfg.hist ? h('code', p.hist) : null, h('code', p.antes), TN(p.pred), TN(p.real), p.ok ? 'acierto' : h('b', { style: 'color:var(--mal)' }, 'fallo'), h('code', p.desp)].filter(x => x != null)).reverse(), { num: [0], activa: 0 }));
    }
    function automata(tipo, q) {
      const A = m.AUTOMATAS[tipo], pos = tipo === '1' ? { 1: [150, 70], 0: [470, 70] } : { 11: [150, 60], 10: [470, 60], '01': [150, 200], '00': [470, 200] }, W = 118, H = 30, alto = tipo === '1' ? 150 : 270;
      let s = '<defs><marker id="fl" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" fill="context-stroke"/></marker></defs>';
      for (const k in A.e) for (const [i, t] of [[1, 'T'], [2, 'NT']]) {
        const d = A.e[k][i], [x1, y1] = pos[k], [x2, y2] = pos[d], on = q && q.antes === k && (q.real ? 1 : 2) === i, col = on ? 'var(--acento)' : 'var(--gris)', at = `fill="none" stroke="${col}" stroke-width="${on ? 3.5 : 1.6}" ${t === 'T' ? '' : 'stroke-dasharray="6 5"'} marker-end="url(#fl)"`;
        if (d === k) { const up = y1 < 130 && tipo !== '1' ? -1 : tipo === '1' ? -1 : 1; s += `<path ${at} d="M${x1 - 28} ${y1 + up * H} C${x1 - 40} ${y1 + up * 66},${x1 + 40} ${y1 + up * 66},${x1 + 28} ${y1 + up * H}"/><text x="${x1 + 48}" y="${y1 + up * 50 + 5}" fill="${col}">${t}</text>`; }
        else if (y1 === y2) { const o = x1 < x2 ? -11 : 11, sx = x1 < x2 ? 1 : -1; s += `<path ${at} d="M${x1 + sx * W} ${y1 + o} L${x2 - sx * W} ${y2 + o}"/><text x="${(x1 + x2) / 2}" y="${y1 + (o < 0 ? -20 : 32)}" text-anchor="middle" fill="${col}">${t}</text>`; }
        else if (x1 === x2) { const o = y1 < y2 ? 14 : -14, sy = y1 < y2 ? 1 : -1; s += `<path ${at} d="M${x1 + o} ${y1 + sy * H} L${x2 + o} ${y2 - sy * H}"/><text x="${x1 + o * 2}" y="${(y1 + y2) / 2 + 5}" text-anchor="middle" fill="${col}">${t}</text>`; }
        else { const sx = x1 < x2 ? 1 : -1, sy = y1 < y2 ? 1 : -1; s += `<path ${at} d="M${x1 + sx * 85} ${y1 + sy * 24} L${x2 - sx * 85} ${y2 - sy * 24}"/><text x="${(x1 + x2) / 2 + (sx * sy > 0 ? 26 : -26)}" y="${(y1 + y2) / 2 + 5}" text-anchor="middle" fill="${col}">${t}</text>`; }
      }
      for (const k in pos) { const [x, y] = pos[k], on = q && q.desp === k, t = A.e[k][0]; s += `<rect x="${x - W}" y="${y - H}" width="${2 * W}" height="${2 * H}" rx="30" fill="${on ? 'var(--acento)' : t ? 'var(--e-ID)' : 'var(--e-WB)'}" stroke="var(--tinta)" stroke-width="${on ? 3 : 1}"/><text x="${x}" y="${y - 3}" text-anchor="middle" font-weight="600" fill="${on ? 'var(--sobre-acento)' : 'var(--tinta)'}">${NOM[tipo][k]}</text><text x="${x}" y="${y + 17}" text-anchor="middle" font-family="var(--mono)" fill="${on ? 'var(--sobre-acento)' : 'var(--tinta)'}">${k}</text>`; }
      return h('div', h('div.rueda', { html: `<svg viewBox="0 0 620 ${alto}" style="width:100%;min-width:480px;max-width:720px;font:15px var(--sans)" role="img" aria-label="Autómata del predictor">${s}</svg>` }), q && cfg.hist ? h('p.nota', `Estado de la entrada del salto ${q.pc} con historia ${q.hist}. Hay un autómata por cada historia.`) : h('p.nota', 'Línea continua: el salto se toma. Discontinua: no se toma.'));
    }
    const K = AE.campos([{ id: 'm', t: 'm: saltos de historia', tipo: 'num', v: 2, min: 0, max: 16 }, { id: 'n', t: 'n: bits por predictor', tipo: 'num', v: 2, min: 1, max: 8 }, { id: 'e', t: 'Entradas', tipo: 'num', v: 1024, min: 1, max: 1048576 }].map(d => ({ ...d, pre: 'cos-' })), kk), ko = h('div.cifras');
    function kk() { try { const v = K.leer(), b = m.costePredictor(v.m, v.n, v.e); AE.vaciar(ko, AE.cifra(f(b, 0), 'bits', true), AE.cifra(f(b / 1024, 2), 'Kbit'), AE.cifra(f(b / 8192, 2), 'KB'), AE.cifra(2 ** v.m, 'predictores por entrada')); } catch (e) { AE.vaciar(ko, h('div.error', e.message)); } }
    AE.poner(el, h('h2', 'Predictores de salto'), h('p', 'Escribe la secuencia real con T (tomado) y N (no tomado). Si hay varios saltos, pon su número delante: 1T 2N.'), casos.caja, nota, h('label', { for: 'sec-pre', style: 'display:grid;gap:4px' }, 'Secuencia que se repite', sec), P.caja, err, cif, aut, pasos.caja, tab, h('h2', { style: 'margin-top:44px' }, 'Coste de un predictor (m,n)'), h('p', 'Bits = 2 elevado a m, por n, por entradas.'), K.caja, ko);
    casos.elegir(0); kk(); return () => pasos.limpiar();
  };

  /* ── 4. Bucles: planificación y desenrollado ── */
  S.bucles = el => {
    const area = h('textarea', { id: 'prog-buc', rows: 10, spellcheck: 'false', oninput: () => { casos.soltar(); calc(); } }), nota = h('p.nota'), out = h('div');
    const P = AE.campos([{ id: 'cargaOp', t: 'Carga → operación', tipo: 'num', v: 1, min: 0, max: 20 }, { id: 'opOp', t: 'Operación → operación', tipo: 'num', v: 3, min: 0, max: 20 }, { id: 'opAlm', t: 'Operación → almacenamiento', tipo: 'num', v: 3, min: 0, max: 20 }, { id: 'cargaAlm', t: 'Carga → almacenamiento', tipo: 'num', v: 1, min: 0, max: 20 }, { id: 'ent', t: 'Índice del bucle → su uso', tipo: 'num', v: 0, min: 0, max: 20 }, { id: 'k', t: 'Factor de desenrollado', tipo: 'num', v: 1, min: 1, max: 6 }, { id: 'vueltas', t: 'Iteraciones originales', tipo: 'num', v: 100, min: 1, max: 1000000 }, { id: 'dobles', t: 'Doble precisión: los registros f van de dos en dos', tipo: 'si', v: false }, { id: 'ranura', t: 'El salto tiene una ranura de retraso', tipo: 'si', v: false }].map(d => ({ ...d, pre: 'buc-' })), () => { casos.soltar(); calc(); });
    const casos = AE.casos([{ t: 'Bucle de L3_5', p: D35, c: { cargaOp: 1, cargaAlm: 1, opOp: 3, opAlm: 3, ent: 0, k: 1, vueltas: 100, ranura: true, dobles: false }, n: 'L3_5, d. 21 a 24: 12 ciclos sin planificar, 9 planificado y 5 por iteración con factor 2. «Buscar» llega a 7 porque también usa la ranura del salto, cosa que la diapositiva 22 no hace.' }, { t: 'Enero 2025', p: D25, c: { cargaOp: 4, cargaAlm: 4, opOp: 8, opAlm: 6, ent: 0, k: 2, vueltas: 100, ranura: false, dobles: true }, n: 'Examen de enero de 2025, problema 2. Prueba los factores 1, 2, 4 y 5.' }, { t: 'Junio 2026', p: D26, c: { cargaOp: 5, cargaAlm: 5, opOp: 4, opAlm: 4, ent: 4, k: 2, vueltas: 100, ranura: false, dobles: false }, n: 'Examen de junio de 2026, cuestión 11. t4 es un acumulador: las copias dependen una de otra.' }], c => { area.value = c.p; P.poner(c.c); nota.textContent = c.n; calc(); }, () => nota);
    let X = null, orden = [], L = null, C = null, B = null;
    function calc() {
      try {
        C = P.leer(); L = { cargaOp: C.cargaOp, cargaAlm: C.cargaAlm, opOp: C.opOp, opAlm: C.opAlm, ent: C.ent }; B = m.bucle(area.value);
        if (C.vueltas % C.k) throw new Error(`${f(C.vueltas)} iteraciones no se reparten en grupos de ${C.k}. Haría falta un bucle aparte para el resto; elige un divisor.`);
        X = m.desenrolla(B, C.k, { dobles: C.dobles }); orden = m.ordenInicial(X, C.k); pinta();
      } catch (e) { AE.vaciar(out, h('div.error', { role: 'alert' }, e.message)); }
    }
    const listado = (r, mover) => h('div.rueda', h('table', h('thead', h('tr', h('th.n', 'Ciclo'), h('th', 'Instrucción'), mover && h('th', 'Mover'))), h('tbody', r.lineas.map(l => l.paradas ? h('tr', h('td.n', ''), h('td', { colspan: mover ? 2 : 1, style: 'color:var(--mal)' }, `${l.paradas} ${l.paradas === 1 ? 'detención' : 'detenciones'}${l.vuelta ? ' antes de la vuelta siguiente' : ''}`)) : h('tr', h('td.n', l.ciclo), h('td', h('code', l.corregido ? { style: 'color:var(--acento);font-weight:600' } : {}, l.texto)),
      mover && h('td', l.nop ? '' : h('div.fila', { style: 'gap:4px;flex-wrap:nowrap' }, [[-1, '▲', 'Subir'], [1, '▼', 'Bajar']].map(([d, s, t]) => h('button.mini', { type: 'button', title: `${t} ${l.texto}`, 'aria-label': `${t} ${l.texto}`, onclick: () => { const i = orden.indexOf(l.id), j = i + d; if (j < 0 || j >= orden.length) return; [orden[i], orden[j]] = [orden[j], orden[i]]; pinta(); } }, s)))))))));
    function pinta() {
      const uno = m.desenrolla(B, 1, {}), base = m.costeOrden(uno, m.ordenInicial(uno, 1), L, C.ranura), yo = m.costeOrden(X, orden, L, C.ranura), porIt = yo.total / C.k, pre = B.previas.length, tot = yo.total * C.vueltas / C.k + pre;
      const errs = yo.errores.map(e => e.tipo === 'salto' ? `«${m.textoInstr(X[e.a])}» no puede ir detrás del salto` : `«${m.textoInstr(X[e.b])}» no puede adelantar a «${m.textoInstr(X[e.a])}» (${e.tipo})`);
      const mej = h('div');
      AE.vaciar(out, h('div.cifras', AE.cifra(yo.errores.length ? '—' : yo.total, `ciclos por vuelta (${C.k} ${C.k === 1 ? 'iteración' : 'iteraciones'})`, true), AE.cifra(yo.errores.length ? '—' : f(porIt, 2), 'ciclos por iteración original'), AE.cifra(yo.errores.length ? '—' : f(base.total / porIt, 2), 'aceleración frente al original'), AE.cifra(yo.errores.length ? '—' : f(tot, 0), `ciclos en total${pre ? ` (con ${pre} previa)` : ''}`)),
        B.arrastre.length ? h('div.aviso', h('b', 'Acumulador. '), `${B.arrastre.join(', ')} pasa de una iteración a la siguiente. Cada copia tiene que usar el resultado de la anterior: no basta con darle otro registro.`) : null,
        errs.length ? h('div.error', { role: 'alert' }, h('b', 'Este orden cambia el resultado: '), errs.slice(0, 4).join('; ') + '.') : null,
        h('div.dos', h('div', h('h3', 'Tu orden'), h('p.nota', 'Mueve instrucciones para tapar detenciones. Si una dirección cambia, el desplazamiento se corrige solo y se resalta.'), listado(yo, true)), h('div', h('h3', 'Mejor orden encontrado'), h('p.nota', 'Inténtalo antes de mirarlo.'), h('div.fila', h('button', { type: 'button', onclick: () => { const r = m.optimiza(X, L, C.ranura); AE.vaciar(mej, h('p', h('b', `${r.total} ciclos`), ` · ${f(r.total / C.k, 2)} por iteración`, r.optimo ? '. No se puede bajar más.' : `. Ninguno puede bajar de ${r.cota}.`), listado(r)); } }, 'Buscar'), h('button', { type: 'button', onclick: () => { orden = m.ordenInicial(X, C.k); pinta(); } }, 'Volver al orden inicial')), mej)));
    }
    AE.poner(el, h('h2', 'Planificar y desenrollar un bucle'), h('p', 'La latencia es el número de ciclos que tienen que quedar entre la instrucción que produce un dato y la que lo usa. Se emite una instrucción por ciclo.'), casos.caja, nota, h('div.dos', h('label', { for: 'prog-buc', class: 'campos-area' }, 'Bucle (termina en su salto)', area), P.caja), out);
    casos.elegir(0);
  };

  /* ── 5 a 7. Planificación dinámica ── */
  const L36 = lineas(['LD F6,34(R2)', 'LD F2,45(R3)', 'MULD F0,F2,F4', 'SUBD F8,F6,F8', 'DIVD F10,F0,F6', 'ADDD F6,F8,F2']);
  const E36 = lineas(['DIVD F0,F2,F4', 'ADDD F10,F2,F8', 'SUBD F10,F8,F14', 'MULD F16,F2,F4', 'ADDD F2,F2,F8', 'SD F2,1000(R1)']);
  const WAR = lineas(['DIVD F0,F2,F4', 'ADDD F10,F0,F8', 'SUBD F8,F8,F14']), WAW = lineas(['DIVD F0,F2,F4', 'ADDD F10,F0,F8', 'SUBD F10,F12,F14']);
  const L38 = lineas(['LOOP: LW R5,34(R2)', 'LW R6,34(R2)', 'BNEQ R5 R6 LOOP', 'ADD R7 R5 R5', 'SUB R8 R7 R5']);
  Object.assign(S.prog, { L36, E36, WAR, WAW, L38 });
  const cLat = [lat('sum', 'Ciclos del sumador', 2), lat('res', 'Ciclos del restador', 2), lat('mul', 'Ciclos del multiplicador', 3), lat('div', 'Ciclos del divisor', 4), lat('mem', 'Ciclos de acceso a memoria', 1), lat('salto', 'Ciclos del salto en EX', 1)];
  const cSal = [{ id: 'salto_', t: SALTO[1], tipo: 'sel', v: 'calcular', op: opSalto, mas: true }, { id: 'vueltas', t: 'Vueltas del bucle', tipo: 'num', v: 1, min: 1, max: 4, mas: true }];
  const uni = (id, t, v = 1) => ({ id, t, tipo: 'num', v, min: 1, max: 8, mas: true });
  const bL = { sum: 2, res: 2, mul: 3, div: 4, mem: 1, salto: 1, salto_: 'calcular', vueltas: 1, nSum: 1, nRes: 1, nMul: 1, nDiv: 1 }, c36 = { sum: 1, res: 1, mul: 2, div: 3 }, c38 = { sum: 1, res: 1, mul: 1, div: 1 };
  const cifD = r => [AE.cifra(r.n, 'ciclos en total', true), AE.cifra(r.N, 'instrucciones'), AE.cifra(f(r.N / r.n, 2), 'IPC'), AE.cifra(new Set(r.motivos.filter(w => w.et !== 'X').flatMap(w => Array.from({ length: w.hasta - w.desde + 1 }, (_, i) => w.fila + ':' + (w.desde + i)))).size, 'ciclos de espera sumando instrucciones')];
  S.marcador = el => conCronograma(el, {
    id: 'mar', t: 'Marcador', intro: 'Emisión en orden, lectura y ejecución fuera de orden. Fíjate en dónde espera cada riesgo: estructural y WAW en IS, RAW en RO y WAR en WB.',
    leyenda: [['IF', 'IF'], ['IS', 'IS emisión'], ['RO', 'RO lectura'], ['EX', 'EX'], ['M', 'M'], ['WB', 'WB escritura']], base: bL, campos: [...cLat, uni('nSum', 'Sumadores'), uni('nRes', 'Restadores'), uni('nMul', 'Multiplicadores'), uni('nDiv', 'Divisores'), ...cSal],
    casos: [{ t: 'Ejemplo de L3_6', prog: L36, nota: 'L3_6, d. 11 a 16: 16 ciclos.' }, { t: 'Riesgo WAR', prog: WAR, cfg: { res: 1 }, nota: 'L3_6, d. 19. El restador tarda aquí 1 ciclo.' }, { t: 'Riesgo WAW', prog: WAW, cfg: { res: 1 }, nota: 'L3_6, d. 20. El restador tarda aquí 1 ciclo.' }, { t: 'Boletín E3_6', prog: E36, cfg: c36, nota: 'E3_6: 14 ciclos.' }, { t: 'Boletín E3_8', prog: E38, cfg: { ...c38, salto_: 'no' }, nota: 'E3_8, ejercicio 1.3. No tiene solución oficial.' }],
    calcula: (p, c) => m.marcador(p, c), cifras: cifD,
    tablas: (r, t) => { const e = m.estadoMarcador(r, t); return h('div', h('h3', { style: 'margin:18px 0 8px' }, 'Estado de las unidades funcionales'), e.ufs.length ? AE.tabla(['Unidad', 'Fase', 'Op', 'Fi', 'Fj', 'Fk', 'Qj', 'Qk', 'Rj', 'Rk'], e.ufs.map(u => [h('b', u.uf), u.fase, u.op, r.nombra(u.Fi), r.nombra(u.Fj), r.nombra(u.Fk), u.Qj, u.Qk, u.Rj, u.Rk])) : h('p.nota', 'Ninguna unidad reservada.'), h('h3', { style: 'margin:18px 0 8px' }, 'Registros pendientes de escribir'), Object.keys(e.regs).length ? h('div.fila', Object.entries(e.regs).map(([k, v]) => h('span.fte', { style: 'font-size:15px' }, `${r.nombra(k)} ← ${v}`))) : h('p.nota', 'Ninguno.')); },
  });
  const tom = (el, esp) => conCronograma(el, {
    id: esp ? 'rob' : 'tom', t: esp ? 'Tomasulo con especulación (ROB)' : 'Tomasulo',
    intro: esp ? 'Se ejecuta por el camino predicho (no tomado) y los resultados esperan en el ROB. Nada llega a los registros ni a la memoria hasta confirmar en orden. En un almacenamiento, M es la etapa que le asigna el resumen de cronogramas; la memoria cambia en C.' : 'Las estaciones de reserva renombran los registros: WAR y WAW desaparecen y solo se espera por RAW o por falta de recursos.',
    leyenda: [['IF', 'IF'], ['IS', 'IS emisión'], ['EX', 'EX'], ['M', 'M'], ['WB', 'WB difusión'], ...(esp ? [['C', 'C confirmación']] : [])], base: { ...bL, rSum: 3, rRes: 3, rMul: 2, rDiv: 2, rMem: 4, rob: 16, cdb: 0, commit: 0 },
    campos: [...cLat, uni('nSum', 'Sumadores'), uni('nRes', 'Restadores'), uni('nMul', 'Multiplicadores'), uni('nDiv', 'Divisores'), uni('rSum', 'Estaciones de suma', 3), uni('rRes', 'Estaciones de resta', 3), uni('rMul', 'Estaciones de multiplicación', 2), uni('rDiv', 'Estaciones de división', 2), uni('rMem', 'Búferes de memoria', 4), { id: 'cdb', t: 'Resultados por ciclo en el bus (0: sin límite)', tipo: 'num', v: 0, min: 0, max: 8, mas: true }, ...(esp ? [{ id: 'rob', t: 'Entradas del ROB', tipo: 'num', v: 16, min: 1, max: 64, mas: true }, { id: 'commit', t: 'Confirmaciones por ciclo (0: una por unidad)', tipo: 'num', v: 0, min: 0, max: 8, mas: true }] : []), ...cSal],
    casos: esp ? [{ t: 'Predicción correcta', prog: L38, cfg: { sum: 1, res: 1, salto: 3 }, nota: 'L3_8, d. 13. El salto usa R6, que llega por el bus en el ciclo 6: por eso empieza EX en el 6. La tabla de la diapositiva lo empieza en el 5 y acaba un ciclo antes.' }, { t: 'Predicción errónea', prog: L38.replace('BNEQ', 'BEQ'), cfg: { sum: 1, res: 1, salto: 3, vueltas: 2 }, nota: 'L3_8, d. 15. Se vacía el ROB y se capta el camino correcto.' }, { t: 'Ejemplo de L3_6', prog: L36, nota: 'El mismo programa que en Marcador y Tomasulo, ahora con confirmación en orden.' }, { t: 'ROB pequeño', prog: E36, cfg: { ...c36, rob: 2 }, nota: 'Con dos entradas la emisión se para enseguida.' }]
      : [{ t: 'Ejemplo de L3_7', prog: L36, nota: 'L3_7, d. 11 a 15: 13 ciclos. El Marcador necesita 16.' }, { t: 'Sin WAR', prog: WAR, nota: 'L3_7, d. 17.' }, { t: 'Sin WAW', prog: WAW, nota: 'L3_7, d. 18.' }, { t: 'Boletín E3_7', prog: E36, cfg: c36, nota: 'E3_7. No tiene solución oficial; el Marcador tarda 14 ciclos.' }, { t: 'Boletín E3_8', prog: E38, cfg: { ...c38, salto_: 'no' }, nota: 'E3_8, ejercicio 1.4. No tiene solución oficial.' }, { t: 'Salto tomado', prog: L38.replace('BNEQ', 'BEQ'), cfg: { sum: 1, res: 1, salto: 3, vueltas: 2 }, nota: 'Sin ROB, lo ejecutado por el camino equivocado ya ha escrito sus registros.' }],
    calcula: (p, c) => m.tomasulo(p, { ...c, especula: esp }), cifras: cifD,
    tablas: (r, t) => {
      const e = m.estadoTomasulo(r, t, esp), H = (x, s) => h('h3', { style: 'margin:18px 0 8px' }, x, s && h('span.nota', { style: 'font-weight:400' }, ' ' + s));
      return h('div', H('Bus común'), e.bus.length ? h('div.fila', e.bus.map(b => h('span', { style: 'background:var(--e-WB);border-radius:5px;padding:6px 12px;font-weight:600' }, `${b.de}: ${r.nombra(b.dest)} = ${f(b.valor, 3)}`))) : h('p.nota', 'Libre en este ciclo.'),
        h('div.dos', h('div', H('Estaciones de reserva'), e.est.length ? AE.tabla(['Estación', 'Fase', 'Op', 'Vj', 'Vk', 'Qj', 'Qk', 'Dir'], e.est.map(x => [h('b', x.uf), x.fase, x.op, r.nombra(x.Vj), r.nombra(x.Vk), x.Qj, x.Qk, x.A])) : h('p.nota', 'Vacías.')),
          h('div', H('Registros', 'quién producirá su valor'), Object.keys(e.regs).length ? h('div.fila', Object.entries(e.regs).map(([k, v]) => h('span.fte', { style: 'font-size:15px' }, `${r.nombra(k)} ← ${v}`))) : h('p.nota', 'Todos tienen ya su valor.'),
            esp && [H('ROB', 'la primera fila es la cabeza'), e.rob.length ? AE.tabla(['#', 'Instrucción', 'Tipo', 'Destino', 'Valor', 'Listo'], e.rob.map(x => [x.n, h('code', x.op), x.tipo, r.nombra(x.dest), x.valor === '' ? '' : f(x.valor, 3), x.c ? h('b', 'se confirma') : x.listo ? 'sí' : 'no']), { num: [0], activa: 0 }) : h('p.nota', 'Vacío.')])));
    },
  });
  S.tomasulo = el => tom(el, false); S.rob = el => tom(el, true);

  /* ── 8. Rendimiento ── */
  S.rendimiento = el => {
    const o1 = h('div'), o2 = h('div');
    const filas = [{ t: 'Coma flotante', p: 25, a: 4, b: 2.5 }, { t: 'Resto', p: 75, a: 1.33, b: 1.33 }], cuerpo = h('tbody');
    const X = AE.campos([{ id: 'fa', t: 'Frecuencia original (GHz)', tipo: 'num', v: 2, min: .01, max: 100, paso: .01 }, { id: 'fb', t: 'Frecuencia nueva (GHz)', tipo: 'num', v: 2, min: .01, max: 100, paso: .01 }, { id: 'ic', t: 'Instrucciones (millones)', tipo: 'num', v: 1000, min: .001, max: 1e9, paso: .001 }, { id: 'nuc', t: 'Factor de núcleos de la nueva', tipo: 'num', v: 1, min: 1, max: 4096 }, { id: 'par', t: 'Tiempo original que es cálculo (%)', tipo: 'num', v: 100, min: 0, max: 100, paso: .1 }].map(d => ({ ...d, pre: 'ren-' })), c1);
    const inp = (r, k, w) => h('input', { value: typeof r[k] === 'number' ? String(r[k]).replace('.', ',') : r[k], 'aria-label': `${k === 't' ? 'Nombre' : k === 'p' ? 'Porcentaje' : k === 'a' ? 'CPI original' : 'CPI nuevo'} de ${r.t}`, style: `width:${w}`, oninput: e => { r[k] = k === 't' ? e.target.value : AE.num(e.target.value); c1(); } });
    const pf = () => AE.vaciar(cuerpo, filas.map((r, i) => h('tr', h('td', inp(r, 't', '10em')), h('td', inp(r, 'p', '5em')), h('td', inp(r, 'a', '5em')), h('td', inp(r, 'b', '5em')), h('td', h('button.mini', { type: 'button', disabled: filas.length < 2, onclick: () => { filas.splice(i, 1); pf(); c1(); } }, 'Quitar')))));
    function c1() {
      try {
        const v = X.leer(); if (filas.some(r => ![r.p, r.a, r.b].every(z => Number.isFinite(z) && z >= 0))) throw new Error('Revisa la tabla: hay un valor que no es un número positivo.');
        const s = filas.reduce((q, r) => q + r.p, 0); if (Math.abs(s - 100) > .01) throw new Error(`Los porcentajes suman ${f(s, 2)} %. Tienen que sumar 100 %.`);
        const a = m.cpi(filas.map(r => ({ p: r.p, cpi: r.a }))), b = m.cpi(filas.map(r => ({ p: r.p, cpi: r.b }))), ta = v.ic * 1e6 * a / (v.fa * 1e9), sc = (a / v.fa) / (b / v.fb) * v.nuc, sg = m.amdahl(v.par / 100, sc);
        AE.vaciar(o1, h('div.cifras', AE.cifra(f(sg), 'aceleración global', true), AE.cifra(f(a, 4), 'CPI original'), AE.cifra(f(b, 4), 'CPI nuevo'), AE.cifra(f(sc), 'aceleración del cálculo'), AE.cifra(f(ta * 1e3, 3) + ' ms', 'tiempo de cálculo original'), AE.cifra(f(100 * (1 - 1 / sg), 1) + ' %', 'reducción del tiempo')));
      } catch (e) { AE.vaciar(o1, h('div.error', { role: 'alert' }, e.message)); }
    }
    const cs = AE.casos([{ t: 'L3_3: opción A', r: [['FP raíz', 2, 20, 2], ['Resto de FP', 23, 2.6087, 2.6087], ['Otras', 75, 1.33, 1.33]] }, { t: 'L3_3: opción B', r: [['Coma flotante', 25, 4, 2.5], ['Otras', 75, 1.33, 1.33]] }, { t: 'E3_3: opción A', r: [['Coma flotante', 60, 14, 14.7], ['Otras', 40, 3, 3.6]], c: { fa: 1, fb: 1.8, par: 88 } }, { t: 'E3_3: opción B', r: [['Coma flotante', 60, 14, 10.5], ['Otras', 40, 3, 3]], c: { fa: 1, fb: .75, nuc: 6, par: 88 } }, { t: 'Enero 2026 C7', r: [['FP simples', 20, 6, 6], ['FP avanzadas', 5, 20, 5], ['Otras', 75, 5.0667, 5.0667]], c: { fa: 5, fb: 5, ic: 25000 } }], c => { filas.splice(0, filas.length, ...c.r.map(([t, p, a, b]) => ({ t, p, a, b }))); X.poner({ fa: 2, fb: 2, ic: 1000, nuc: 1, par: 100, ...c.c }); pf(); c1(); });
    const Y = AE.campos([{ id: 'n', t: 'Instrucciones', tipo: 'num', v: 4, min: 1, max: 1e9 }, { id: 'k', t: 'Etapas', tipo: 'num', v: 5, min: 1, max: 40 }, { id: 'tk', t: 'Periodo segmentado (ns)', tipo: 'num', v: 2, min: .001, max: 1000, paso: .001 }, { id: 'reg', t: 'Sobrecoste de los registros (ns)', tipo: 'num', v: 0, min: 0, max: 100, paso: .001 }, { id: 'ti', t: 'Tiempo por instrucción sin segmentar (ns)', tipo: 'num', v: 10, min: .001, max: 10000, paso: .001 }, { id: 'p', t: 'Detenciones por instrucción', tipo: 'num', v: 0, min: 0, max: 50, paso: .001 }].map(d => ({ ...d, pre: 'seg2-' })), c2);
    function c2() {
      try {
        const v = Y.leer(), T = v.tk + v.reg, ts = m.tSeg(v.n, v.k, T, v.p), tn = v.n * v.ti, lim = v.ti / (T * (1 + v.p)), ns = [1, 2, 5, 10, 100, 1000, 1e4, 1e6], mx = Math.max(lim, 1);
        AE.vaciar(o2, h('div.cifras', AE.cifra(f(tn / ts), 'aceleración', true), AE.cifra(f(ts, 2) + ' ns', 'tiempo segmentado'), AE.cifra(f(tn, 2) + ' ns', 'tiempo sin segmentar'), AE.cifra(f(lim), 'límite con muchas instrucciones')), h('h3', 'Aceleración según el número de instrucciones'), h('div', { style: 'display:grid;gap:5px;margin-top:10px' }, ns.map(n => { const s = n * v.ti / m.tSeg(n, v.k, T, v.p); return h('div', { style: 'display:grid;grid-template-columns:6.5em minmax(0,1fr) 4em;gap:10px;align-items:center' }, h('span', { style: 'text-align:right' }, f(n, 0)), h('div', { style: 'background:var(--fondo2);border-radius:3px' }, h('div', { style: `background:var(--acento);height:20px;border-radius:3px;width:${Math.max(.5, 100 * s / mx)}%` })), h('b', f(s, 2))); })));
      } catch (e) { AE.vaciar(o2, h('div.error', { role: 'alert' }, e.message)); }
    }
    AE.poner(el, h('h2', 'Rendimiento de la CPU'), h('p', 'Compara dos máquinas a partir del CPI por clase de instrucción. El tiempo es IC · CPI · T.'), cs.caja, h('div.rueda', h('table', h('thead', h('tr', ['Clase', '% de instrucciones', 'CPI original', 'CPI nuevo', ''].map(x => h('th', x)))), cuerpo)), h('button.mini', { type: 'button', style: 'margin-top:8px', onclick: () => { filas.push({ t: 'Nueva', p: 0, a: 1, b: 1 }); pf(); c1(); } }, 'Añadir clase'), X.caja, o1,
      h('h2', { style: 'margin-top:44px' }, 'Cuánto acelera la segmentación'), h('p', 'Los valores iniciales son los de E3_1, ejercicio 1. Con pocas instrucciones pesa el llenado del pipeline.'), Y.caja, o2);
    cs.elegir(1); c2();
  };

  /* ── 9. Multihilo ── */
  S.hilos = el => {
    const COL = ['--e-IF', '--e-EX', '--e-M', '--e-ID'], NOM = 'ABCD', hs = ['2 1:4 3 2', '1 3:3 2 1', '4 1:2 2 3', '1:5 2 1 2'], out = h('div');
    const P = AE.campos([{ id: 'ancho', t: 'Instrucciones por ciclo', tipo: 'num', v: 4, min: 1, max: 8 }, { id: 'umbral', t: 'Detención larga (ciclos)', tipo: 'num', v: 3, min: 1, max: 20 }, { id: 'cambio', t: 'Coste del cambio en grano grueso', tipo: 'num', v: 1, min: 0, max: 10 }].map(d => ({ ...d, pre: 'hil-' })), calc);
    const en = hs.map((v, i) => h('input.mono', { id: 'hilo-' + i, value: v, autocomplete: 'off', oninput: calc }));
    const MOD = [['uno', 'Superescalar, un hilo detrás de otro', 'No aprovecha las detenciones.'], ['fino', 'Grano fino', 'Cambia de hilo cada ciclo.'], ['grueso', 'Grano grueso', 'Cambia solo ante detenciones largas y paga el cambio.'], ['smt', 'SMT', 'Mezcla hilos en el mismo ciclo.']];
    function calc() {
      try {
        const v = P.leer(), con = en.map((x, i) => i).filter(i => en[i].value.trim()), H = con.map(i => m.hilo(en[i].value)); if (!H.length) throw new Error('Escribe al menos un hilo.');
        AE.vaciar(out, h('div.dos', MOD.map(([k, t, d]) => { const r = m.multihilo(H, { ...v, modo: k }); return h('div', h('h3', t), h('p.nota', d), h('div.cifras', AE.cifra(r.ciclos.length, 'ciclos', true), AE.cifra(f(100 * r.uso, 0) + ' %', 'huecos usados'), AE.cifra(f(r.ipc, 2), 'IPC')),
          h('div.rueda', h('div', { style: 'display:flex;gap:3px', role: 'img', 'aria-label': `${t}: ${r.ciclos.length} ciclos` }, r.ciclos.map((c, i) => h('div', { style: 'display:grid;gap:3px;flex:none', title: `Ciclo ${i + 1}` }, c.fila.map(x => h('div', { style: `width:24px;height:22px;border-radius:3px;font:600 13px/22px var(--sans);text-align:center;background:${x == null ? (c.nota ? 'repeating-linear-gradient(135deg,var(--e-X) 0 4px,transparent 4px 8px)' : 'var(--fondo2)') : `var(${COL[con[x]]})`}` }, x == null ? '' : NOM[con[x]]))))))); })));
      } catch (e) { AE.vaciar(out, h('div.error', { role: 'alert' }, e.message)); }
    }
    AE.poner(el, h('h2', 'Multihilo'), h('p', 'Cada hilo es una lista de paquetes: «2» emite dos instrucciones y «1:4» emite una y se detiene 4 ciclos. Cada columna es un ciclo y cada cuadro, un hueco de emisión.'), h('p.nota', 'L3_8, d. 21 a 24.'),
      h('div.campos', en.map((e, i) => h('label', { for: 'hilo-' + i }, `Hilo ${NOM[i]}`, e))), P.caja, out);
    calc();
  };

  S.lista = [['segmentado', 'Segmentado', 'Riesgos y adelantamiento'], ['saltos', 'Políticas de salto', 'Congelar, predecir, ranuras'], ['predictores', 'Predictores', '1 bit, 2 bits, (m,n), torneo'], ['bucles', 'Bucles', 'Planificar y desenrollar'], ['marcador', 'Marcador', 'IS, RO y sus esperas'], ['tomasulo', 'Tomasulo', 'Estaciones y bus común'], ['rob', 'Especulación', 'ROB y confirmación'], ['rendimiento', 'Rendimiento', 'CPI y aceleración'], ['hilos', 'Multihilo', 'Fino, grueso y SMT']];
})(globalThis);
