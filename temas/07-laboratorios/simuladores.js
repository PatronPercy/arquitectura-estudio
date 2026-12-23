/* Pantallas de los simuladores del tema 07. El cálculo está en motores/. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, m = AE.m, f = AE.fmt;
  const S = AE.sims07 = {};
  const lineas = a => a.join('\n');
  const color = k => `--c:var(--h${k % 8})`;
  const pct = x => f(x * 100, 1) + ' %';

  S.lista = [
    ['perf', 'perf y energía', 'Potencia, speedup y energía'],
    ['planificacion', 'Planificaciones', 'static, dynamic y guided en una línea de tiempo'],
    ['ambito', 'Ámbito de variables', 'shared, private, lastprivate, reduction…'],
    ['carrera', 'Condición de carrera', 'Intercala los hilos y pierde sumas'],
    ['region', 'single, master y barreras', 'Quién ejecuta y quién espera'],
    ['slurm', 'Scripts de Slurm', 'Cambia las directivas y mira qué pasa'],
    ['lab2', 'Lab 2 en Ripes', 'Ciclos, CPI e IPC en tres procesadores'],
    ['csc', 'Matriz dispersa CSC', 'Los tres vectores, el producto y el reparto'],
  ];

  /* ── Marco común: casos, formulario, errores, cifras y paso a paso ── */
  function marco(el, o) {
    const err = h('div'), res = h('div.cifras'), vista = h('div'), nota = h('p.nota'), relato = h('div.panel.relato', { 'aria-live': 'polite' }), fin = h('div');
    const zona = h('div'), pasos = AE.pasos({ nombre: o.paso || 'Paso', alCambiar: pinta });
    let R = null;
    const tocado = () => casos.soltar();   // la persona ha cambiado algo: el caso y su nota ya no valen
    const P = o.campos ? AE.campos(o.campos.map(d => ({ ...d, pre: o.id + '-' })), () => { tocado(); calcula(); }) : null;
    if (P) P.defs = o.campos;
    const casos = AE.casos(o.casos, c => { nota.textContent = c.nota || ''; o.pon(c, P); calcula(0); }, nota);
    function calcula(desde) {
      try {
        if (o.ajusta) o.ajusta(P);
        R = o.calcula(P ? P.leer() : {});
        AE.vaciar(err); vista.classList.remove('oculto');
        pasos.fijar(R.n, desde === 0 ? 0 : R.n);
      } catch (e) { R = null; if (e.campo) { const d = P.el[e.campo].closest('details'); if (d) d.open = true; } AE.vaciar(err, h('div.error', { role: 'alert' }, e.message)); vista.classList.add('oculto'); if (e instanceof TypeError || e instanceof ReferenceError || e instanceof RangeError) console.error(e); }
    }
    function pinta(t) {
      if (!R) return;
      AE.vaciar(res, t >= R.n ? R.cifras() : h('p.nota', 'El resultado aparece en el último paso. Con ⏭ vas directamente al final.'));
      AE.vaciar(zona, R.dibuja(t));
      AE.vaciar(relato, t === 0 ? h('p', 'Pulsa Siguiente o la flecha derecha. Antes de avanzar, intenta adivinar qué pasará.') : R.relato(t));
      AE.vaciar(fin, t >= R.n && R.final ? R.final() : null);
    }
    AE.poner(vista, res, zona, pasos.caja, relato, fin);
    // «encima» (elegir modo) va fuera de la vista: un error no puede esconderlo
    AE.poner(el, h('h2', o.t), h('p', o.intro), casos.caja, nota, o.encima, o.entrada && o.entrada(() => { tocado(); calcula(); }), P && P.caja, err, vista);
    casos.elegir(o.inicial || 0);
    return { limpiar: () => pasos.limpiar(), calcula, pasos, P, tocado, get R() { return R; } };
  }
  const area = (id, etiqueta, filas, alCambiar) => { const a = h('textarea', { id, rows: filas, spellcheck: 'false', autocapitalize: 'none', oninput: () => alCambiar && alCambiar() }); return { a, caja: h('label.campos-area', { for: id }, etiqueta, a) }; };
  /** Si un campo desactivado se quedó mal escrito, se le devuelve su valor por defecto */
  const activa = (P, id, si) => {
    const e = P.el[id], d = P.defs.find(x => x.id === id); e.disabled = !si;
    if (si) return;
    if (d.tipo === 'num') { const x = AE.num(e.value); if (!Number.isFinite(x) || x < d.min || x > d.max || (d.paso == null && !Number.isInteger(x))) e.value = String(d.v).replace('.', ','); }
    e.removeAttribute('aria-invalid'); e.style.borderColor = '';
  };

  /** Líneas de tiempo por hilo. seg: [{hilo, ini, fin, txt, clase, col, tit, hoy}] */
  function gantt(p, total, seg, nombre = 'Hilo') {
    const T = total || 1;
    return h('div.rueda', { tabindex: '0', role: 'region', 'aria-label': 'Línea de tiempo' }, h('div.gantt',
      Array.from({ length: p }, (_, k) => h('div.gfila', h('b', `${nombre} ${k}`), h('div.gpista', seg.filter(s => s.hilo === k && s.fin > s.ini).map(s => h('i' + (s.clase ? '.' + s.clase : '') + (s.hoy ? '.hoy' : ''), { style: `left:${s.ini / T * 100}%;width:${(s.fin - s.ini) / T * 100}%;${color(s.col == null ? k : s.col)}`, title: s.tit || `${s.txt}: de ${f(s.ini)} a ${f(s.fin)}` }, (s.fin - s.ini) / T > 0.045 ? s.txt : ''))))),
      h('div.geje', h('span', '0'), h('span', `tiempo: ${f(total)}`))));
  }
  const barras = (filas, col) => { const max = Math.max(...filas.map(x => x[1]), 1e-9); return h('div.barras', filas.map(([t, v, txt], i) => [h('span', t), h('i', { style: `width:${v / max * 100}%;${color(col == null ? i : col)}` }), h('b', txt || f(v, 2))])); };

  /* ── 1. Planificaciones ── */
  const NOMBRE = (tipo, c) => tipo === 'static' ? 'static' : `${tipo === 'staticc' ? 'static' : tipo},${c}`;
  const plan = (v, costes, tipo) => m.ompPlan({ costes, p: v.p, tipo: tipo === 'staticc' ? 'static' : tipo, chunk: tipo === 'static' ? 0 : v.chunk, sobrecarga: v.sobre });
  S.planificacion = el => {
    const base = { tipo: 'static', n: 16, p: 4, chunk: 2, perfil: 'uniforme', sobre: 0, base: 1, ini: 4, largo: 3, factor: 8, lista: '5 1 1 1 4 1 1 1' };
    const M = marco(el, {
      id: 'pla', paso: 'Bloque', t: 'Planificación de un bucle en OpenMP', intro: 'Elige la planificación y el coste de cada iteración. Cada paso reparte un bloque. El bucle acaba cuando termina el último hilo.',
      campos: [{ id: 'tipo', t: 'Planificación', tipo: 'sel', v: 'static', op: [['static', 'static'], ['staticc', 'static con chunk'], ['dynamic', 'dynamic'], ['guided', 'guided']] },
        { id: 'n', t: 'Iteraciones', tipo: 'num', v: 16, min: 1, max: 200 }, { id: 'p', t: 'Hilos', tipo: 'num', v: 4, min: 1, max: 8 }, { id: 'chunk', t: 'Chunk', tipo: 'num', v: 2, min: 1, max: 200 },
        { id: 'perfil', t: 'Coste por iteración', tipo: 'sel', v: 'uniforme', op: [['uniforme', 'Uniforme'], ['creciente', 'Creciente'], ['decreciente', 'Decreciente'], ['densa', 'Zona densa'], ['mano', 'Escrito a mano']] },
        { id: 'sobre', t: 'Sobrecarga por petición', tipo: 'num', v: 0, min: 0, max: 100, paso: 0.1 },
        { id: 'lista', t: 'Costes a mano', tipo: 'txt', v: base.lista, mas: true }, { id: 'base', t: 'Coste base', tipo: 'num', v: 1, min: 0, max: 100, paso: 0.5, mas: true },
        { id: 'ini', t: 'Zona densa: primera i', tipo: 'num', v: 4, min: 0, max: 199, mas: true }, { id: 'largo', t: 'Zona densa: cuántas', tipo: 'num', v: 3, min: 0, max: 200, mas: true }, { id: 'factor', t: 'Zona densa: veces más cara', tipo: 'num', v: 8, min: 1, max: 1000, mas: true }],
      casos: [
        { t: 'Uniforme, static', nota: 'Todas cuestan lo mismo: static ya es perfecto.', cfg: {} },
        { t: 'Zona densa, static', nota: 'La zona cara cae entera en un hilo.', cfg: { perfil: 'densa', ini: 4, largo: 4 } },
        { t: 'Zona densa, dynamic,1', nota: 'Los bloques pequeños reparten la zona cara. Las peticiones salen gratis aquí.', cfg: { perfil: 'densa', ini: 4, largo: 4, tipo: 'dynamic', chunk: 1 } },
        { t: 'Creciente, static', nota: 'El último hilo recibe las iteraciones más caras.', cfg: { perfil: 'creciente' } },
        { t: 'Creciente, static,1', nota: 'El reparto cíclico mezcla baratas y caras.', cfg: { perfil: 'creciente', tipo: 'staticc', chunk: 1 } },
        { t: 'guided con 40', nota: 'Bloques cada vez más pequeños.', cfg: { n: 40, tipo: 'guided', chunk: 1 } },
        { t: 'dynamic,1 caro', nota: 'Con 3 unidades de sobrecarga por petición, pedir de una en una sale carísimo.', cfg: { tipo: 'dynamic', chunk: 1, sobre: 3 } },
        { t: 'A mano', nota: 'Escribe tus costes en «Más parámetros».', cfg: { perfil: 'mano', tipo: 'dynamic', chunk: 1, p: 2 } }],
      pon: (c, P) => P.poner({ ...base, ...c.cfg }),
      ajusta: P => {
        const tipo = P.el.tipo.value, perfil = P.el.perfil.value;
        activa(P, 'chunk', tipo !== 'static'); activa(P, 'sobre', tipo === 'dynamic' || tipo === 'guided');
        activa(P, 'lista', perfil === 'mano'); activa(P, 'n', perfil !== 'mano'); activa(P, 'base', perfil !== 'mano');
        for (const k of ['ini', 'largo', 'factor']) activa(P, k, perfil === 'densa');
      },
      calcula: v => {
        const costes = m.ompCostes(v), R = plan(v, costes, v.tipo), B = R.bloques;
        return {
          n: B.length,
          dibuja: t => {
            const vis = B.slice(0, t), dueno = Array(costes.length);
            for (const b of vis) for (let i = b.desde; i < b.hasta; i++) dueno[i] = b.hilo;
            const seg = vis.flatMap((b, k) => [{ hilo: b.hilo, ini: b.ini, fin: b.ini + b.sobre, clase: 'sobre', txt: '', tit: `petición: ${f(b.sobre)}` }, { hilo: b.hilo, ini: b.ini + b.sobre, fin: b.fin, txt: b.hasta - b.desde > 1 ? `${b.desde}–${b.hasta - 1}` : String(b.desde), hoy: k === t - 1 && t < B.length }]);
            return [h('h3', { style: 'margin-top:14px' }, `${NOMBRE(v.tipo, v.chunk)} con ${v.p} hilos`), h('p.nota', 'Cada casilla es una iteración, del color del hilo que la hace. Pasa el ratón para ver su coste.'),
              h('div.iters', costes.map((c, i) => h('span', { 'data-h': dueno[i], style: dueno[i] == null ? null : color(dueno[i]), title: `iteración ${i}: coste ${f(c)}` }, i))), gantt(v.p, R.total, seg)];
          },
          relato: t => { const b = B[t - 1], n = b.hasta - b.desde; return h('p', h('b', `Bloque ${t}. `), `El hilo ${b.hilo} ${v.tipo === 'dynamic' || v.tipo === 'guided' ? 'pide trabajo' : 'recibe su parte'} en t = ${f(b.ini)}: ${n === 1 ? `la iteración ${b.desde}` : `las iteraciones ${b.desde} a ${b.hasta - 1} (${n})`}. Termina en t = ${f(b.fin)}.`); },
          cifras: () => [AE.cifra(f(R.total, 2), 'tiempo del bucle', true), AE.cifra(f(R.speedup, 2), `speedup (en serie: ${f(R.serie, 2)})`), AE.cifra(pct(R.desequilibrio), 'desequilibrio'), AE.cifra(f(R.espera, 2), 'tiempo de hilos esperando al final'), AE.cifra(R.peticiones, 'peticiones de bloque')],
          final: () => [h('h3', { style: 'margin-top:18px' }, 'Las cuatro con los mismos datos'),
            AE.tabla(['Planificación', 'Tiempo', 'Speedup', 'Desequilibrio', 'Peticiones'], ['static', 'staticc', 'dynamic', 'guided'].map(k => { const q = plan({ ...v, chunk: v.tipo === 'static' ? 2 : v.chunk }, costes, k); return [NOMBRE(k, v.tipo === 'static' ? 2 : v.chunk), f(q.total, 2), f(q.speedup, 2), pct(q.desequilibrio), q.peticiones]; }), { num: [1, 2, 3, 4], activa: ['static', 'staticc', 'dynamic', 'guided'].indexOf(v.tipo) }),
            h('p.nota', 'Desequilibrio = tiempo del hilo más lento / media − 1. La sobrecarga solo la pagan dynamic y guided. guided sigue la regla de GCC: max(chunk, ⌈restantes / hilos⌉).')],
        };
      },
    });
    return M.limpiar;
  };

  /* ── 2. Ámbito de variables ── */
  const CLAUS = [['shared', 'shared(x)'], ['private', 'private(x)'], ['firstprivate', 'firstprivate(x)'], ['lastprivate', 'lastprivate(x)'], ['ambas', 'firstprivate + lastprivate'], ['reduction', 'reduction']];
  const val = v => v === null ? '?' : v === -Infinity ? '−∞ (mínimo)' : f(v);
  S.ambito = el => {
    const base = { clausula: 'shared', cuerpo: 'suma', inicial: 3, desde: 1, hasta: 8, p: 4 };
    const M = marco(el, {
      id: 'amb', paso: 'Paso', t: 'Ámbito de las variables', intro: 'Un bucle pequeño repartido con static. Mira la copia de cada hilo y qué queda en la variable original al salir. «?» es un valor indeterminado.',
      campos: [{ id: 'clausula', t: 'Cláusula', tipo: 'sel', v: 'shared', op: CLAUS }, { id: 'cuerpo', t: 'Cuerpo del bucle', tipo: 'sel', v: 'suma', op: [['suma', 'x = x + i'], ['max', 'if (i > x) x = i'], ['asigna', 'x = 10 * i']] },
        { id: 'inicial', t: 'x antes del bucle', tipo: 'num', v: 3, min: -100000, max: 100000 }, { id: 'desde', t: 'Primera i', tipo: 'num', v: 1, min: -1000, max: 1000 }, { id: 'hasta', t: 'Última i', tipo: 'num', v: 8, min: -1000, max: 1000 }, { id: 'p', t: 'Hilos', tipo: 'num', v: 4, min: 1, max: 8 }],
      casos: [
        { t: 'Ej. 6 mal: shared', nota: 'Acumular en una compartida sin proteger.', cfg: {} },
        { t: 'Ej. 6 mal: private', nota: 'La original no cambia, aunque las copias sean basura.', cfg: { clausula: 'private', inicial: 44 } },
        { t: 'Ej. 6 bien: reduction', cfg: { clausula: 'reduction', hasta: 4 } },
        { t: 'Ej. 6: firstprivate', cfg: { clausula: 'firstprivate', inicial: 44, hasta: 4 } },
        { t: 'Ej. 6: first + last', cfg: { clausula: 'ambas', inicial: 22, hasta: 4 } },
        { t: 'Ej. 6: solo lastprivate', nota: 'Sin firstprivate la copia arranca con basura.', cfg: { clausula: 'lastprivate', inicial: 11, hasta: 4 } },
        { t: 'Ej. 9: sumar 1…100', cfg: { clausula: 'reduction', inicial: 0, hasta: 100 } },
        { t: 'Escribir en una compartida', nota: 'Gana el último que escriba: no se sabe cuál.', cfg: { cuerpo: 'asigna', hasta: 4 } }],
      pon: (c, P) => P.poner({ ...base, ...c.cfg }),
      calcula: v => {
        const R = m.ompAmbito(v), compartida = v.clausula === 'shared', op = R.op, n = R.rondas + 1;
        const clausula = v.clausula === 'ambas' ? 'firstprivate(x) lastprivate(x)' : v.clausula === 'reduction' ? `reduction(${op}:x)` : `${v.clausula}(x)`;
        const codigo = `int x = ${f(v.inicial)};\n#pragma omp parallel for num_threads(${v.p}) ${clausula}\nfor (int i = ${v.desde}; i <= ${v.hasta}; i++)\n    ${R.sentencia}`;
        const final = () => compartida ? (R.fuera === null ? (R.posibles ? R.posibles.join(' o ') : '?') : val(R.fuera)) : val(R.fuera);
        return {
          n,
          dibuja: t => [h('pre', codigo),
            t < n ? h('div.cifras', AE.cifra(compartida && t > 0 && R.carrera ? '?' : val(v.inicial), 'x original ahora')) : null,
            AE.tabla(['Hilo', 'Sus i', compartida ? 'x que usa' : 'Su copia de x'], R.hilos.map((th, k) => {
              const hechas = Math.min(t, th.i.length), i = th.i;
              return [h('span', { style: `${color(k)};background:var(--c);border-radius:3px;padding:0 6px` }, `${k}`), i.length ? (i.length > 6 ? `${i[0]}…${i[i.length - 1]}` : i.join(', ')) : 'ninguna',
                t >= n && !compartida ? 'destruida' : compartida ? 'la original' : !i.length ? val(R.arranque) : val(hechas ? th.valores[hechas - 1] : th.copia)];
            }))],
          relato: t => {
            if (t < n) return [h('b', `Iteración ${t} de cada hilo`), h('ul', R.hilos.map((th, k) => th.i[t - 1] == null ? null : h('li', `Hilo ${k}, i = ${th.i[t - 1]}: `, compartida ? (v.cuerpo === 'asigna' ? `escribe ${10 * th.i[t - 1]} en la x de todos.` : 'lee y escribe la x de todos, sin turno.') : `su copia pasa de ${val(t > 1 ? th.valores[t - 2] : th.copia)} a ${val(th.valores[t - 1])}.`)))];
            const ult = R.hilos.map((th, k) => [k, th]).filter(x => x[1].i.length).pop();
            const texto = compartida ? (R.carrera ? (R.posibles ? `Cada hilo escribe varias veces. El último en escribir gana: puede quedar ${R.posibles.join(' o ')}.` : `Hay carrera. Si ningún hilo pisara a otro saldría ${val(R.secuencial)}, pero no está garantizado.`) : 'Con un solo hilo trabajando no hay carrera.')
              : v.clausula === 'private' ? 'Las copias desaparecen. La original se queda como estaba.' : v.clausula === 'firstprivate' ? 'Las copias empezaron con el valor previo y desaparecen. La original no cambia.'
                : v.clausula === 'reduction' ? `Se combina con ${op}: el valor previo (${val(v.inicial)}) y ${R.hilos.filter(x => x.i.length).map(x => val(x.final)).join(', ')}.`
                  : `Se copia a la original la copia del hilo ${ult[0]}, que hizo i = ${v.hasta}.${R.fuera === null ? ' Esa copia arrancó con basura, así que el resultado es indeterminado.' : ''}`;
            return h('p', h('b', 'Salida del bucle. '), texto);
          },
          cifras: () => [AE.cifra(final(), 'x al salir', true), AE.cifra(val(R.secuencial), 'lo que daría el bucle sin hilos')],
          final: () => v.clausula === 'reduction' && v.cuerpo === 'asigna' ? h('div.aviso', h('b', 'Cuidado. '), 'El cuerpo no acumula: reduction combina lo último que escribió cada hilo, y eso no significa nada.') : h('p.nota', 'El valor inicial de una copia private o lastprivate es indeterminado aunque alguna vez veas un 0.'),
        };
      },
    });
    return M.limpiar;
  };

  /* ── 3. Condición de carrera ── */
  const ORDEN = s => String(s).trim().split(/[\s,;]+/).filter(Boolean).map(x => { if (!/^\d+$/.test(x)) throw new Error(`En el orden solo van números de hilo separados por espacios. No entiendo «${x}».`); return Number(x); });
  S.carrera = el => {
    const base = { protege: 'nada', hilos: 2, veces: 1, inicial: 0, suma: 1, orden: '' };
    let antes = '';
    const forma = P => [P.el.protege.value, P.el.hilos.value, P.el.veces.value].join();
    const OPTXT = { lee: 'leer x', suma: 'sumar', escribe: 'escribir x', atomico: 'leer-sumar-escribir de golpe', entra: 'entrar en la sección crítica', sale: 'salir de la sección crítica', local: 'sumar en su copia', combina: 'añadir su copia a x' };
    const M = marco(el, {
      id: 'car', paso: 'Paso', t: 'Condición de carrera, paso a paso', intro: 'Cada hilo hace x += 1. En la máquina son tres pasos: leer, sumar y escribir. Tú decides qué hilo avanza y puedes ver todos los resultados posibles.',
      campos: [{ id: 'protege', t: 'Protección', tipo: 'sel', v: 'nada', op: [['nada', 'Ninguna'], ['atomic', '#pragma omp atomic'], ['critical', '#pragma omp critical'], ['reduction', 'reduction(+:x)']] },
        { id: 'hilos', t: 'Hilos', tipo: 'num', v: 2, min: 2, max: 4 }, { id: 'veces', t: 'Sumas de cada hilo', tipo: 'num', v: 1, min: 1, max: 3 }, { id: 'inicial', t: 'x al empezar', tipo: 'num', v: 0, min: -1000, max: 1000 }, { id: 'suma', t: 'Cantidad que suma', tipo: 'num', v: 1, min: -100, max: 100 },
        { id: 'orden', t: 'Orden de los hilos (se completa solo)', tipo: 'txt', v: '' }],
      casos: [
        { t: 'Los dos leen antes de escribir', nota: 'Se pierde una suma.', cfg: { orden: '0 1 0 1 0 1' } },
        { t: 'Uno detrás de otro', nota: 'Sin pisarse, el resultado es correcto.', cfg: { orden: '0 0 0 1 1 1' } },
        { t: 'El peor caso, 2 sumas', nota: 'Cada hilo suma 2 veces y x acaba en 2.', cfg: { veces: 2, orden: '0 1 1 1 0 0 1 0 0 0 1 1' } },
        { t: 'Con atomic', cfg: { protege: 'atomic' } }, { t: 'Con critical', cfg: { protege: 'critical' } }, { t: 'Con reduction', cfg: { protege: 'reduction', veces: 2 } }],
      pon: (c, P) => { P.poner({ ...base, ...c.cfg }); antes = forma(P); },
      ajusta: P => { if (forma(P) !== antes) { antes = forma(P); P.el.orden.value = ''; } },
      calcula: v => {
        const cfg = { protege: v.protege, hilos: v.hilos, veces: v.veces, inicial: v.inicial, suma: v.suma };
        const todo = m.ompCarrera(cfg), R = m.ompIntercalado(cfg, ORDEN(v.orden)), n = R.orden.length;
        const elige = t => h('div.fila', { role: 'group', 'aria-label': 'Elegir qué hilo avanza' }, h('span.nota', 'Que avance ahora:'), Array.from({ length: v.hilos }, (_, k) => {
          const e = R.estados[t], puede = t < n && e.pc[k] < R.prog.length && !(R.prog[e.pc[k]] === 'entra' && e.dueno >= 0);
          return h('button.mini', { type: 'button', disabled: !puede, onclick: () => { M.P.el.orden.value = R.orden.slice(0, t).concat(k).join(' '); M.tocado(); M.calcula(); M.pasos.ir(t + 1); } }, `Hilo ${k}`);
        }));
        return {
          n,
          dibuja: t => {
            const e = R.estados[t];
            return [h('div.cifras', AE.cifra(f(e.mem), 'x en memoria'), v.protege === 'critical' ? AE.cifra(e.dueno < 0 ? 'libre' : `hilo ${e.dueno}`, 'sección crítica') : null),
              AE.tabla(['Hilo', v.protege === 'reduction' ? 'Su copia' : 'Su registro', 'Lo siguiente que hará'], Array.from({ length: v.hilos }, (_, k) => [`Hilo ${k}`, v.protege === 'reduction' ? f(e.loc[k]) : e.reg[k] === null ? '—' : f(e.reg[k]), e.pc[k] >= R.prog.length ? 'ha terminado' : R.prog[e.pc[k]] === 'entra' && e.dueno >= 0 ? 'esperar a que quede libre' : OPTXT[R.prog[e.pc[k]]]]), { activa: t ? R.orden[t - 1] : -1 }),
              elige(t)];
          },
          relato: t => { const k = R.orden[t - 1], ant = R.estados[t - 1], e = R.estados[t], op = R.prog[ant.pc[k]];
            const det = op === 'lee' ? `lee ${f(e.reg[k])} y lo guarda en su registro.` : op === 'suma' ? `suma en su registro: ${f(e.reg[k])}. La memoria no cambia.` : op === 'escribe' ? `escribe ${f(e.mem)} en x.${e.mem <= ant.mem && v.suma > 0 ? ' Acaba de borrar el trabajo de otro.' : ''}` : op === 'atomico' ? `actualiza x de ${f(ant.mem)} a ${f(e.mem)} sin que nadie pueda meterse en medio.` : op === 'entra' ? 'toma el cerrojo. Los demás tendrán que esperar.' : op === 'sale' ? 'suelta el cerrojo.' : op === 'local' ? `suma en su copia privada: ${f(e.loc[k])}. No toca x.` : `añade su copia a x: ${f(e.mem)}. Esta unión ya la protege OpenMP.`;
            return h('p', h('b', `Paso ${t}. Hilo ${k}: `), det); },
          cifras: () => [AE.cifra(f(R.estados[n].mem), 'x final en este orden', true), AE.cifra(f(todo.correcto), 'valor correcto'), AE.cifra(todo.resultados.length, todo.resultados.length === 1 ? 'resultado posible' : 'resultados posibles')],
          final: () => [h('h3', { style: 'margin-top:18px' }, 'Todos los finales posibles'),
            AE.tabla(['x final', 'Intercalados', ''], todo.resultados.map(r => [h('b', f(r.valor)), `${f(r.casos, 0)} de ${f(todo.total, 0)}`, h('button.mini', { type: 'button', onclick: () => { M.P.el.orden.value = r.orden.join(' '); M.tocado(); M.calcula(0); } }, `Ver cómo sale ${f(r.valor)}`)]), { num: [0] }),
            h('p.nota', 'Contar intercalados no da probabilidades: en una máquina real unos órdenes salen mucho más que otros.')],
        };
      },
    });
    return M.limpiar;
  };

  /* ── 4. single, master, barreras y nowait ── */
  S.region = el => {
    let A;
    const EJ = {
      single: lineas(['todos 3 5 2 4', 'single 4', 'todos 4 2 1 3']),
      nowait: lineas(['todos 3 5 2 4', 'single 4 nowait', 'todos 4 2 1 3']),
      master: lineas(['todos 3 5 2 4', 'master 4', 'todos 2']),
      critical: lineas(['todos 1 2 3 4', 'critical 2', 'todos 1']),
      for: lineas(['for 1 1 1 1 4 4 4 4 nowait', 'for 4 4 4 4 1 1 1 1']),
      forb: lineas(['for 1 1 1 1 4 4 4 4', 'for 4 4 4 4 1 1 1 1']),
      secc: lineas(['sections 6 2 3', 'todos 1']),
    };
    const M = marco(el, {
      id: 'reg', paso: 'Línea', t: 'single, master, barreras y nowait', intro: 'Escribe lo que hay dentro de una región paralela, una construcción por línea. Las rayas son tiempo de espera.',
      campos: [{ id: 'p', t: 'Hilos', tipo: 'num', v: 4, min: 1, max: 8 }],
      entrada: alCambiar => { A = area('reg-prog', 'Dentro de la región paralela', 6, alCambiar); A.a.classList.add('ancho'); return [A.caja, h('p.nota', h('code', 'todos d…'), ', ', h('code', 'single d [nowait]'), ', ', h('code', 'master d'), ', ', h('code', 'critical d'), ', ', h('code', 'barrier'), ', ', h('code', 'for c c c… [nowait]'), ', ', h('code', 'sections d d… [nowait]'), '. Los números son duraciones.')]; },
      casos: [{ t: 'single', k: 'single', nota: 'Uno ejecuta y los demás esperan. Con la barrera la región tarda 10.' }, { t: 'single nowait', k: 'nowait', nota: 'El mismo sin barrera: nadie espera y la región tarda 7.' }, { t: 'master', k: 'master', nota: 'Solo el hilo 0. No hay barrera: los demás siguen.' }, { t: 'critical', k: 'critical', nota: 'Todos, de uno en uno.' }, { t: 'Dos for con nowait', k: 'for', nota: 'Los desequilibrios se compensan.' }, { t: 'Dos for con barrera', k: 'forb', nota: 'La barrera de en medio alarga el total.' }, { t: 'sections', k: 'secc', nota: 'Tres secciones para cuatro hilos.' }],
      pon: (c, P) => { A.a.value = EJ[c.k]; P.poner({ p: 4 }); },
      calcula: v => {
        const B = m.ompLeeRegion(A.a.value), R = m.ompRegion(B, v.p), n = B.length + 1, NOM = { espera: 'espera', todos: 'todos', single: 'single', master: 'master', critical: 'crit.', for: 'for', sections: 'secc.' };
        const COL = { todos: null, single: 1, master: 2, critical: 4, for: 5, sections: 6 };
        return {
          n,
          dibuja: t => [gantt(v.p, R.total, R.seg.filter(s => s.k < t).map(s => ({ hilo: s.hilo, ini: s.ini, fin: s.fin, clase: s.tipo === 'espera' ? 'espera' : '', col: s.tipo === 'todos' || s.tipo === 'espera' ? 0 : COL[s.tipo], txt: s.tipo === 'espera' ? '' : s.tipo === 'for' || s.tipo === 'sections' ? s.txt : NOM[s.tipo], tit: `${s.txt}: de ${f(s.ini)} a ${f(s.fin)}`, hoy: s.k === t - 1 && t < n }))),
            h('ol.guion', B.map((b, i) => h('li' + (i === t - 1 ? '.on' : ''), h('b', i + 1), h('code', b.texto))), h('li' + (t === n ? '.on' : ''), h('b', '}'), h('code', 'fin de la región (barrera implícita)')))],
          relato: t => h('p', h('b', t <= B.length ? `Línea ${t}, «${B[t - 1].texto}». ` : 'Final. '), R.notas[t - 1]),
          cifras: () => [AE.cifra(f(R.total, 2), 'tiempo de la región', true), AE.cifra(f(R.espera, 2), 'tiempo total de espera')],
          final: () => h('p.nota', 'Supuestos: single lo coge el primer hilo en llegar (empate, el de menor número), las secciones se cogen en orden de llegada y for usa static sin chunk. La implementación real puede elegir otro hilo.'),
        };
      },
    });
    return M.limpiar;
  };

  /* ── 5. CSC ── */
  S.csc = el => {
    let A, modo = 'producto';
    const MAT = {
      peque: lineas(['2 0 0 1', '0 3 0 0', '4 0 0 5', '0 6 7 0']),
      densa: lineas(['1 0 2 3 0 0 0 0', '0 0 4 5 0 0 0 0', '0 1 6 7 0 2 0 0', '0 0 8 9 0 0 0 0', '3 0 1 2 0 0 0 0', '0 0 3 4 5 0 0 0', '0 0 5 6 0 0 1 0', '0 0 7 8 0 0 0 9']),
      enorme: lineas(['1 . . . . .', '2 . 1 . . .', '3 . . . 1 .', '4 1 . . . .', '5 . . 1 . .', '6 . . . . 1', '7 . . . . .', '8 . . . . .']),
      vacias: lineas(['1 0 2 0 3 0 4 0', '5 0 6 0 7 0 8 0', '1 0 2 0 3 0 4 0']),
    };
    const uno = n => Array(n).fill(1).join(' ');
    const bProd = h('button.mini', { type: 'button', onclick: () => cambia('producto') }, 'Producto y = A·x'), bRep = h('button.mini', { type: 'button', onclick: () => cambia('reparto') }, 'Reparto entre hilos');
    let M = null;
    function cambia(x) { modo = x; marca(); M.calcula(0); }
    const marca = () => { bProd.setAttribute('aria-pressed', String(modo === 'producto')); bRep.setAttribute('aria-pressed', String(modo === 'reparto')); };
    marca();
    M = marco(el, {
      id: 'csc', paso: 'Paso', t: 'Matriz dispersa en formato CSC', intro: 'Edita la matriz y mira sus tres vectores. Recorre el producto no nulo a no nulo, o reparte las columnas entre hilos de tres maneras.',
      encima: h('div.fila', { role: 'group', 'aria-label': 'Qué simular', style: 'margin-top:14px' }, bProd, bRep),
      campos: [{ id: 'x', t: 'Vector x', tipo: 'txt', v: '1 2 3 4' }, { id: 'p', t: 'Hilos', tipo: 'num', v: 2, min: 1, max: 8 },
        { id: 'reparto', t: 'Reparto', tipo: 'sel', v: 'columnas', op: [['columnas', 'static'], ['nnz', 'No nulos (opt1)'], ['dynamic', 'dynamic,1 (opt2)']] },
        { id: 'coste', t: 'Tiempo por no nulo', tipo: 'num', v: 1, min: 0.1, max: 100, paso: 0.1, mas: true }, { id: 'sobre', t: 'Sobrecarga por petición', tipo: 'num', v: 0, min: 0, max: 100, paso: 0.1, mas: true }],
      entrada: alCambiar => { A = area('csc-mat', 'Matriz A (una fila por línea; 0 o punto es un hueco)', 8, alCambiar); A.a.classList.add('ancho'); return A.caja; },
      casos: [{ t: 'Pequeña', k: 'peque', nota: 'La del ejercicio de la práctica.' }, { t: 'Zona densa', k: 'densa', nota: 'Dos columnas seguidas concentran el trabajo, como en la práctica.' }, { t: 'Columna enorme', k: 'enorme', nota: 'Ningún reparto puede partir una columna.' }, { t: 'Columnas vacías', k: 'vacias', nota: 'Las columnas sin no nulos no dan trabajo.' }],
      pon: (c, P) => { A.a.value = MAT[c.k]; A.a.rows = MAT[c.k].split('\n').length + 1; const n = MAT[c.k].split('\n')[0].split(' ').length; P.poner({ x: c.k === 'peque' ? '1 2 3 4' : uno(n), p: 2, coste: 1, sobre: 0, reparto: 'columnas' }); },
      ajusta: P => { activa(P, 'x', modo === 'producto'); activa(P, 'p', modo === 'reparto'); activa(P, 'reparto', modo === 'reparto'); activa(P, 'coste', modo === 'reparto'); activa(P, 'sobre', modo === 'reparto' && P.el.reparto.value === 'dynamic'); },
      calcula: v => {
        const Mz = m.cscLee(A.a.value), C = m.cscDe(Mz);
        if (!C.nnz) throw new Error('La matriz no tiene ningún elemento distinto de cero.');
        const matriz = (hoyI, hoyJ, dueno) => h('div.rueda', h('table.matriz', h('thead', h('tr', h('th', ''), Mz[0].map((_, j) => h('th', `j=${j}`)))), h('tbody', Mz.map((fila, i) => h('tr', h('th', `i=${i}`), fila.map((x, j) => h('td' + (x ? '.nn' : '') + (i === hoyI && j === hoyJ ? '.hoy' : ''), { style: x && dueno && dueno[j] != null ? color(dueno[j]) : null }, x ? f(x) : '·')))))));
        const vec = (nombre, a, hoy) => h('div.vec', h('b', nombre), h('div', a.map((x, i) => h('span' + (hoy && hoy.includes(i) ? '.hoy' : ''), x))));
        const tres = (k, j) => h('div.rueda', vec('values', C.values.map(x => f(x)), [k]), vec('row_ind', C.rowInd, [k]), vec('col_ptr', C.colPtr, j == null ? [] : [j, j + 1]));
        if (modo === 'producto') {
          const x = String(v.x).trim().split(/[\s;]+/).filter(Boolean).map(t => Number(t.replace(',', '.')));
          if (x.some(a => !Number.isFinite(a))) throw new Error('El vector x son números separados por espacios.');
          const R = m.cscProducto(C, x), n = R.pasos.length;
          return {
            n,
            dibuja: t => { const p = R.pasos[t - 1], y = Array(C.M).fill(0); for (const q of R.pasos.slice(0, t)) y[q.i] = q.despues;
              return [h('div.dos', matriz(p && p.i, p && p.j), h('div', vec('x', x.map(a => f(a)), p ? [p.j] : []), vec('y', y.map(a => f(a)), p ? [p.i] : []))), tres(p ? p.k : -1, p ? p.j : null)]; },
            relato: t => { const p = R.pasos[t - 1]; return h('p', h('b', `Columna j = ${p.j}, k = ${p.k}. `), h('code', `y[${p.i}] += values[${p.k}] * x[${p.j}]`), `: ${f(p.antes)} + ${f(p.v)} · ${f(p.x)} = ${f(p.despues)}. Los k de esta columna van de ${C.colPtr[p.j]} a ${C.colPtr[p.j + 1] - 1}.`); },
            cifras: () => [AE.cifra(C.nnz, 'no nulos', true), AE.cifra(`(${R.y.map(a => f(a)).join(', ')})`, 'y = A·x')],
            final: () => h('p.nota', `Densidad: ${C.nnz} de ${C.M * C.N} (${pct(C.nnz / (C.M * C.N))}). El kernel de la práctica repite cada suma 99 veces dividiendo por l: hace el mismo recorrido con más cálculo.`),
          };
        }
        const de = k => m.cscReparto({ colPtr: C.colPtr, p: v.p, modo: k, coste: v.coste, sobrecarga: k === 'dynamic' ? v.sobre : 0 }), R = de(v.reparto);
        const cols = R.bloques.flatMap(b => Array.from({ length: b.hasta - b.desde }, (_, q) => { const j = b.desde + q, previo = C.colPtr[j] - C.colPtr[b.desde]; return { j, hilo: b.hilo, ini: b.ini + b.sobre + previo * v.coste, fin: b.ini + b.sobre + (C.colPtr[j + 1] - C.colPtr[b.desde]) * v.coste, sobre: v.reparto === 'dynamic' ? [b.ini, b.ini + b.sobre] : null }; })).sort((a, b) => a.j - b.j);
        return {
          n: cols.length,
          dibuja: t => { const vis = cols.slice(0, t), dueno = []; for (const c of vis) dueno[c.j] = c.hilo;
            return [h('div.dos', matriz(null, null, dueno), h('div', tres(-1, t ? cols[t - 1].j : null))),
              gantt(v.p, R.total, vis.flatMap((c, k) => [c.sobre ? { hilo: c.hilo, ini: c.sobre[0], fin: c.sobre[1], clase: 'sobre', txt: '' } : null, { hilo: c.hilo, ini: c.ini, fin: c.fin, txt: `j=${c.j}`, hoy: k === t - 1 && t < cols.length }].filter(Boolean)))]; },
          relato: t => { const c = cols[t - 1], z = C.colPtr[c.j + 1] - C.colPtr[c.j]; return h('p', h('b', `Columna ${c.j} → hilo ${c.hilo}. `), z ? `Tiene ${z} ${z === 1 ? 'no nulo' : 'no nulos'}: ${f(z * v.coste)} de trabajo.` : 'Está vacía: no da trabajo.'); },
          cifras: () => [AE.cifra(f(R.total, 2), 'tiempo (el del hilo más lento)', true), AE.cifra(f(R.speedup, 2), 'speedup'), AE.cifra(pct(R.desequilibrio), 'desequilibrio'), AE.cifra(R.hilos.map(x => f(x.trabajo / v.coste)).join(' · '), 'no nulos por hilo')],
          final: () => [h('h3', { style: 'margin-top:18px' }, 'Los tres repartos'),
            AE.tabla(['Reparto', 'Tiempo', 'Speedup', 'Desequilibrio', 'No nulos por hilo'], [['columnas', 'static por columnas'], ['nnz', 'por no nulos (opt1)'], ['dynamic', 'dynamic,1 (opt2)']].map(([k, t]) => { const q = de(k); return [t, f(q.total, 2), f(q.speedup, 2), pct(q.desequilibrio), q.hilos.map(x => f(x.trabajo / v.coste)).join(' · ')]; }), { num: [1, 2, 3], activa: ['columnas', 'nnz', 'dynamic'].indexOf(v.reparto) }),
            h('p.nota', 'El modelo cuenta solo no nulos. No incluye fallos de caché ni la suma final de los y_local.')],
        };
      },
    });
    return M.limpiar;
  };

  /* ── 6. perf y energía ── */
  S.perf = el => {
    let A;
    const DAT = {
      uno: lineas(['mi programa; 2,5; 320,5; 9,4']),
      k2: lineas(['1 hilo; 6,4; 1200', '2 hilos; 4,3; 800', '4 hilos; 3,3; 630', '8 hilos; 2,9; 570', '16 hilos; 2,5; 500']),
      dyn: lineas(['1 hilo; 6,4; 1200', '2 hilos; 3,4; 640', '4 hilos; 1,8; 360', '8 hilos; 1,0; 220', '16 hilos; 0,6; 150']),
      cmp: lineas(['secuencial; 6,2; 1150', 'static, 16 hilos; 2,5; 500', 'por no nulos, 16 hilos; 0,65; 160', 'dynamic,1, 16 hilos; 0,6; 150', 'atomic static, 16 hilos; 11,5; 2200']),
    };
    const M = marco(el, {
      id: 'perf', paso: 'Medida', t: 'perf: tiempo, energía y potencia', intro: 'Una medida por línea: «nombre; segundos; julios» y, si la tienes, «; segundos de user». La primera línea es la referencia.',
      campos: [{ id: 'reposo', t: 'Potencia del nodo en reposo (W)', tipo: 'txt', v: '0' }],
      entrada: alCambiar => { A = area('perf-dat', 'Medidas', 6, alCambiar); A.a.classList.add('ancho'); return A.caja; },
      casos: [{ t: 'Una sola medida', k: 'uno', r: 0, nota: 'Cifras inventadas, para practicar la división.' },
        { t: 'Reparto estático', k: 'k2', r: 75, nota: 'Valores de ejemplo: un bucle mal repartido apenas mejora con más hilos.' },
        { t: 'Reparto dinámico', k: 'dyn', r: 75, nota: 'Valores de ejemplo: el mismo bucle bien repartido.' },
        { t: 'Comparar versiones', k: 'cmp', r: 75, nota: 'Valores de ejemplo: el programa secuencial frente a cuatro versiones con 16 hilos.' }],
      pon: (c, P) => { A.a.value = DAT[c.k]; P.poner({ reposo: String(c.r) }); },
      calcula: v => {
        const rep = m.perfNum(v.reposo);
        if (!(rep.x >= 0 && rep.x <= 2000)) throw new Error('«Potencia del nodo en reposo» tiene que ser un número desde 0 hasta 2000.');
        v.reposo = rep.x;
        const leidas = m.perfLee(A.a.value), F = m.perfCalcula(leidas, v.reposo), n = F.length;
        const dudas = leidas.avisos.concat(rep.aviso ? [`Reposo: ${rep.aviso}`] : []);
        const hayUser = F.some(x => x.cpus !== null);
        return {
          n,
          dibuja: t => [dudas.length ? h('div.aviso', h('b', 'Cómo se han leído las cifras. '), h('ul', dudas.map(x => h('li', x)))) : null, AE.tabla(['Medida', 'Tiempo (s)', 'Energía (J)', 'Potencia (W)', 'Speedup', 'Veces menos energía', v.reposo ? 'J por encima del reposo' : null, hayUser ? 'CPU ocupadas' : null].filter(x => x !== null), F.map((x, i) => [x.nombre, f(x.t, 2), f(x.E, 1), i < t ? f(x.P, 1) : '?', i < t ? f(x.speedup, 2) : '?', i < t ? f(x.ahorro, 2) : '?', v.reposo ? (i < t ? f(x.extra, 1) : '?') : null, hayUser ? (i < t ? (x.cpus === null ? '—' : f(x.cpus, 2)) : '?') : null].filter(y => y !== null)), { num: [1, 2, 3, 4, 5, 6, 7], activa: t - 1 })],
          relato: t => { const x = F[t - 1], b = F[0]; return [h('b', x.nombre), h('ul', h('li', `Potencia = ${f(x.E, 1)} J / ${f(x.t, 2)} s = ${f(x.P, 1)} W.`), t > 1 ? h('li', `Speedup = ${f(b.t, 2)} / ${f(x.t, 2)} = ${f(x.speedup, 2)}. Energía: ${f(b.E, 1)} / ${f(x.E, 1)} = ${f(x.ahorro, 2)} veces menos.`) : h('li', 'Es la referencia.'), x.cpus !== null ? h('li', `CPU ocupadas = user / tiempo = ${f(x.user, 2)} / ${f(x.t, 2)} = ${f(x.cpus, 2)}.`) : null)]; },
          cifras: () => { const men = F.reduce((a, b) => b.E < a.E ? b : a), rap = F.reduce((a, b) => b.t < a.t ? b : a); return n === 1 ? [AE.cifra(f(F[0].P, 1) + ' W', 'potencia media', true), F[0].cpus === null ? null : AE.cifra(f(F[0].cpus, 2), 'CPU ocupadas de media')] : [AE.cifra(f(men.E, 1) + ' J', `menos energía: ${men.nombre}`, true), AE.cifra(f(rap.t, 2) + ' s', `más rápida: ${rap.nombre}`)]; },
          final: () => n > 1 ? h('div.dos', h('div', h('h3', 'Energía (J)'), barras(F.map(x => [x.nombre, x.E, f(x.E, 0)]), 0)), h('div', h('h3', 'Potencia media (W)'), barras(F.map(x => [x.nombre, x.P, f(x.P, 0)]), 1))) : null,
        };
      },
    });
    return M.limpiar;
  };

  /* ── 7. Scripts de Slurm ── */
  S.slurm = el => {
    let A, M = null;
    const cab = (extra = [], part = 'avignon') => ['#!/bin/bash', '#SBATCH --job-name=medida', `#SBATCH --partition=${part}`, '#SBATCH --nodes=1', '#SBATCH --ntasks=1', ...extra, '#SBATCH --time=00:05:00', '#SBATCH --output=./salida/medida_%j.out', '#SBATCH --error=./salida/medida_%j.err'];
    const BM = './benchmark $N $ITER 0.10 $NUM_HILOS', CC = 'gcc -O3 -o benchmark benchmark.c -lm -lpthread', RES = 'salloc --partition=avignon --nodes=1 --time=00:05:00', VARS = hilos => ['N=2000', 'ITER=100', `NUM_HILOS=${hilos}`];
    const SC = {
      info: lineas([...cab(), '', 'echo "Nodo: $(hostname)"', 'lscpu', 'free -h']),
      gpu: lineas([...cab([], 'gpus'), '', 'echo "Nodo: $(hostname)"', 'lscpu', 'free -h']),
      bench: lineas([...cab(['#SBATCH --cpus-per-task=4']), '', CC, ...VARS(4), BM]),
      perf: lineas([...cab(['#SBATCH --cpus-per-task=4']), '', CC, ...VARS(4), `perf stat -e task-clock,duration_time ${BM}`]),
      mal: lineas(['#!/bin/bash', CC, ...VARS(8), `${RES} perf stat -a -e power/energy-pkg/ ${BM}`]),
      bien: lineas(['#!/bin/bash', CC, ...VARS(8), `${RES} srun perf stat -a -e power/energy-pkg/ ${BM}`]),
      prac: lineas([...cab([], 'stan'), '', 'export OMP_NUM_THREADS=16', 'gcc -fopenmp -O0 -o kernel2 kernel2.c -lm', './kernel2 matriz.bin']),
      sin: lineas(['echo "Nodo: $(hostname)"', 'echo "Trabajo: $SLURM_JOB_ID"', 'lscpu']),
    };
    const DIRS = [['partition', 'Partición'], ['nodes', 'Nodos'], ['ntasks', 'Tareas'], ['cpus-per-task', 'CPU por tarea'], ['time', 'Tiempo límite']];
    const id = k => 'd_' + k.replace(/-/g, '_');
    /** Cambia solo esa directiva, aunque comparta línea con otras */
    const escribe = (clave, valor) => { A.a.value = m.slurmPon(A.a.value, clave, valor); };
    const inputs = {}, avisoDir = h('p.nota');
    const editor = alCambiar => h('div.campos', DIRS.map(([k, t]) => { const e = h('input', { id: 'slu-' + id(k), autocomplete: 'off', oninput: () => { escribe(k, e.value); alCambiar(); } }); inputs[k] = e; return h('label', { for: e.id }, t, e); }));
    M = marco(el, {
      id: 'slu', paso: 'Paso', t: 'Leer un script de Slurm', intro: 'Cambia las directivas en las casillas o edita el script. El lector explica cada línea y avisa de lo que saldría mal.',
      campos: [{ id: 'modo', t: 'Cómo se lanza', tipo: 'sel', v: 'sbatch', op: [['sbatch', 'sbatch script.sh'], ['bash', 'bash script.sh']] }, { id: 'dur', t: 'El programa tarda (s)', tipo: 'num', v: 20, min: 0, max: 100000 }, { id: 'job', t: 'Identificador del trabajo', tipo: 'num', v: 5120, min: 1, max: 9999999 }],
      entrada: alCambiar => { A = area('slu-script', 'Script', 14, alCambiar); A.a.classList.add('ancho'); return [A.caja, avisoDir, editor(alCambiar)]; },
      casos: [{ t: 'Información del nodo', k: 'info', nota: 'Lab 1 · p. 5.' }, { t: 'En una GPU', k: 'gpu', nota: 'Solo cambia la partición.' }, { t: 'Benchmark', k: 'bench', nota: 'Con 4 CPU y 4 hilos.' }, { t: 'Con perf', k: 'perf', nota: 'Mide el tiempo desde fuera.' },
        { t: 'Energía sin srun', k: 'mal', modo: 'bash', nota: 'Así venía una primera versión del script de energía.' }, { t: 'Energía con srun', k: 'bien', modo: 'bash', nota: 'La corregida.' }, { t: 'Práctica sin reservar CPU', k: 'prac', dur: 40, nota: '16 hilos y ninguna línea cpus-per-task.' }, { t: 'Sin #!', k: 'sin', nota: 'Un script pensado para ejecutarse en la terminal, enviado con sbatch.' }],
      pon: (c, P) => { A.a.value = SC[c.k]; P.poner({ modo: c.modo || 'sbatch', dur: c.dur || 20, job: 5120 }); },
      ajusta: P => { const cola = P.el.modo.value === 'sbatch'; activa(P, 'dur', cola); activa(P, 'job', cola); for (const [k] of DIRS) if (inputs[k]) inputs[k].disabled = !cola; avisoDir.textContent = cola ? 'Directivas (vacía: se quita la línea)' : 'Con bash las directivas son comentarios: no se pueden usar aquí.'; },
      calcula: v => {
        const s = m.slurmLee(A.a.value), J = m.slurmJuzga(s, v), L = s.lineas;
        for (const [k] of DIRS) if (inputs[k] && inputs[k] !== document.activeElement) inputs[k].value = s.dir[k] || '';
        if (!L.length) throw new Error('El script está vacío.');
        return {
          n: L.length,
          dibuja: t => h('ol.guion', L.map((l, i) => h('li' + (i === t - 1 ? '.on' : i >= t ? '.tarde' : ''), h('b', l.n), h('code', l.texto)))),
          relato: t => { const l = L[t - 1]; return h('p', h('b', `Línea ${l.n}. `), l.explica || '—'); },
          cifras: () => [AE.cifra(J.falla ? 'Mal' : J.avisos.some(a => a.nivel === 'ojo') ? 'Ojo' : 'Bien', 'veredicto', true), v.modo === 'sbatch' ? AE.cifra(J.cpus * J.tareas, 'CPU reservadas') : null, J.hilos ? AE.cifra(J.hilos, 'hilos del programa') : null],
          final: () => [h('h3', 'Qué ocurre'), AE.tabla(['', ''], [
            v.modo === 'sbatch' ? ['Partición', J.part] : null, ['Dónde se ejecuta', J.donde], ['Salida estándar', J.salida], ['Errores', J.errores],
            v.modo === 'sbatch' ? ['¿Termina a tiempo?', J.sinLimite ? `sí: el script pide no tener límite; el programa tarda ${f(v.dur)} s` : J.lim === null || !Number.isFinite(J.lim) ? `el script no fija un límite válido; el programa tarda ${f(v.dur)} s` : `${v.dur > J.lim ? 'no' : 'sí'}: tarda ${f(v.dur)} s y el límite son ${f(J.lim)} s`] : null].filter(Boolean)),
            J.avisos.length ? J.avisos.map(a => h(a.nivel === 'mal' ? 'div.error' : a.nivel === 'ojo' ? 'div.aviso' : 'p.nota', a.texto)) : h('p', 'No se ve ningún problema.')],
        };
      },
    });
    return M.limpiar;
  };

  /* ── 8. Lab 2 sobre el motor segmentado de la 03 ── */
  const ETAPAS = [['IF', 'IF captación'], ['ID', 'ID decodificación'], ['EX', 'EX ejecución'], ['M', 'M memoria'], ['WB', 'WB post-escritura']];
  S.lab2 = el => {
    let A;
    const P2 = m.lab2Programas;
    const M = marco(el, {
      id: 'lab', paso: 'Ciclo', t: 'Los programas del laboratorio 2', intro: 'Tres procesadores para el mismo programa. El salto se predice no tomado y se resuelve en EX, como en Ripes. Aviso: estos ciclos no se han comparado con Ripes real.',
      campos: [{ id: 'maq', t: 'Procesador', tipo: 'sel', v: 'sin', op: [['mono', 'Ciclo único'], ['sin', 'Sin forwarding'], ['con', 'Con forwarding']] }, { id: 'val', t: 'Dato guardado en val', tipo: 'num', v: 25, min: -1000000, max: 1000000 }],
      entrada: alCambiar => { A = area('lab-prog', 'Programa (puedes editarlo)', 8, alCambiar); A.a.classList.add('ancho'); return A.caja; },
      casos: [{ t: 'Código 1, sin forwarding', k: 'c1', maq: 'sin', nota: 'Actividad 3.' }, { t: 'Código 1, con forwarding', k: 'c1', maq: 'con', nota: 'Actividad 4.' }, { t: 'Código 1, ciclo único', k: 'c1', maq: 'mono', nota: 'Actividad 2.' }, { t: 'Código 2: bucle', k: 'c2', maq: 'con', nota: 'Actividad 5.' }, { t: 'Código 2 sin saltos', k: 'c2b', maq: 'con', nota: 'Alternativa: desenrollar las 3 vueltas.' }, { t: 'Código 3', k: 'c3', maq: 'sin', nota: 'Actividad 6.' }, { t: 'Código 3 reordenado', k: 'c3b', maq: 'sin', nota: 'Alternativa: sumas independientes en los huecos.' }],
      pon: (c, P) => { A.a.value = P2[c.k]; A.a.rows = P2[c.k].split('\n').length + 1; P.poner({ maq: c.maq, val: 25 }); },
      ajusta: P => activa(P, 'val', /\bval\b|0x10000/i.test(A.a.value)),
      calcula: v => {
        const R = m.lab2Corre(A.a.value, { val: v.val }), r = R[v.maq];
        const filas = v.maq === 'mono' ? R.traza.map((s, i) => ({ texto: s.texto, celdas: { [i + 1]: { e: 'EX', x: '●' } } })) : r.filas;
        const n = r.ciclos;
        return {
          n,
          dibuja: t => [AE.crono(filas, { n, hasta: t, hoy: t }), v.maq === 'mono' ? h('p.nota', '● = la instrucción hace todas sus etapas en ese ciclo, que es mucho más largo.') : AE.leyenda(ETAPAS)],
          relato: t => {
            if (v.maq === 'mono') return h('p', h('b', `Ciclo ${t}. `), 'Se ejecuta entera ', h('code', filas[t - 1].texto), '.');
            const act = r.motivos.filter(w => t >= w.desde && t <= w.hasta), env = r.envios.filter(x => x.ciclo === t), txt = k => r.filas[k].texto;
            return [h('b', `Ciclo ${t}`), h('ul', act.map(w => h('li', h('code', txt(w.fila)), w.et === 'X' ? ': ' : ` espera en ${w.et}: `, w.txt + '.')), env.map(x => h('li', 'Forwarding: ', h('code', txt(x.de)), ` entrega ${x.reg} a `, h('code', txt(x.a)), '.')), !act.length && !env.length ? h('li', 'Todo avanza sin esperas.') : null)];
          },
          cifras: () => [AE.cifra(r.ciclos, 'ciclos', true), AE.cifra(f(r.cpi, 2), 'CPI'), AE.cifra(f(r.ipc, 2), 'IPC'), v.maq === 'mono' ? null : AE.cifra(r.detenciones, 'detenciones por datos'), v.maq === 'mono' ? null : AE.cifra(r.porSaltos, 'instrucciones anuladas')],
          final: () => [h('h3', 'Los tres procesadores'), AE.tabla(['Procesador', 'Instrucciones', 'Ciclos', 'CPI', 'IPC'], [['Ciclo único', 'mono'], ['Sin forwarding', 'sin'], ['Con forwarding', 'con']].map(([t, k]) => [t, R.N, R[k].ciclos, f(R[k].cpi, 2), f(R[k].ipc, 2)]), { num: [1, 2, 3, 4], activa: ['mono', 'sin', 'con'].indexOf(v.maq) }),
            h('p.nota', 'Menos ciclos no siempre es menos tiempo: el ciclo único tiene un reloj mucho más lento.'),
            h('h3', 'Registros al terminar'), h('p.mono', R.regs.map(([k, x]) => `${k} = ${f(x, 0)}`).join('  ·  '))],
        };
      },
    });
    return M.limpiar;
  };
})(globalThis);
