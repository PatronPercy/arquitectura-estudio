/* Pantallas de los simuladores del tema 05. El cálculo está en motores/. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, mp = AE.m.mp, f = AE.fmt;
  const S = AE.sims05 = {};
  const lin = (...a) => a.join('\n');

  /* ── utilidades ── */
  const NS = 'http://www.w3.org/2000/svg';
  function sv(tag, at, ...hijos) {
    const e = document.createElementNS(NS, tag);
    for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]);
    for (const x of hijos.flat()) if (x != null && x !== false) e.append(x.nodeType ? x : document.createTextNode(String(x)));
    return e;
  }
  function area(id, etiqueta, filas, alEditar) {
    const t = h('textarea', { id, rows: filas, spellcheck: 'false', autocomplete: 'off', oninput: alEditar });
    return { caja: h('label.texto', { for: id }, etiqueta, t), t };
  }
  const poner = (a, texto, min = 3) => { a.t.value = texto; a.t.rows = Math.max(min, texto.split('\n').length); };
  /* «1 actualización», «2 actualizaciones» */
  const pl = (n, uno, varios) => (n === 1 ? uno : varios);
  /* Lee un formulario sin que un campo que no se ve pueda bloquearlo. ocultos: {id: valor de relleno} */
  function leerSin(P, ocultos) {
    const antes = {};
    for (const id in P.el) { const caja = P.el[id].closest('label'); if (caja) caja.classList.toggle('oculto', id in ocultos); }
    for (const id in ocultos) { antes[id] = P.el[id].value; P.el[id].value = ocultos[id]; }
    try { return P.leer(); } finally { for (const id in antes) { P.el[id].value = antes[id]; P.el[id].removeAttribute('aria-invalid'); P.el[id].style.borderColor = ''; } }
  }
  const fallo = (err, vista, e) => { AE.vaciar(err, h('div.error', { role: 'alert' }, e.message)); vista.classList.add('oculto'); if (e instanceof TypeError) console.error(e); };

  /* ── diagrama de estados ── */
  const POS = { 3: [[170, 48], [285, 208], [55, 208]], 4: [[70, 60], [270, 60], [270, 215], [70, 215]], 5: [[170, 45], [298, 135], [255, 250], [85, 250], [42, 135]] };
  let nDiag = 0;
  S.diagrama = function (titulo, estados, aristas) {
    const uid = 'd' + (++nDiag), R = 25, W = 340, H = estados.length === 5 ? 295 : 265;
    const pos = {}; estados.forEach((e, i) => { pos[e] = POS[estados.length][i]; });
    const centro = [W / 2, estados.length === 3 ? 160 : 145];
    const grupos = [];
    aristas.forEach(a => { let gr = grupos.find(x => x.de === a.de && x.a === a.a); if (!gr) grupos.push(gr = { de: a.de, a: a.a, evs: [] }); gr.evs.push(a); });
    const marca = (id, cl) => sv('marker', { id, class: cl, viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 9, markerHeight: 9, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, sv('path', { d: 'M0,0 L8,4 L0,8 z' }));
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': titulo }, sv('defs', {}, marca(uid, ''), marca(uid + 'on', 'on')));
    const hacia = (p, q, d) => { const dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1; return [p[0] + dx * d / n, p[1] + dy * d / n]; };
    const n2 = v => v.map(x => x.toFixed(1)).join(' ');
    const partes = grupos.map((gr, i) => {
      const p = pos[gr.de], q = pos[gr.a];
      let d, m;
      if (gr.de === gr.a) {
        const ang = Math.atan2(p[1] - centro[1], p[0] - centro[0]), pt = (a, r) => [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r];
        const ini = pt(ang - 0.5, R), fin = pt(ang + 0.5, R + 3), c1 = pt(ang - 0.62, R + 40), c2 = pt(ang + 0.62, R + 40);
        d = `M${n2(ini)} C${n2(c1)} ${n2(c2)} ${n2(fin)}`;
        m = [(ini[0] + 3 * c1[0] + 3 * c2[0] + fin[0]) / 8, (ini[1] + 3 * c1[1] + 3 * c2[1] + fin[1]) / 8];
      } else {
        const doble = grupos.some(x => x.de === gr.a && x.a === gr.de), dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy), k = doble ? 30 : 0;
        const c = [(p[0] + q[0]) / 2 - dy / n * k, (p[1] + q[1]) / 2 + dx / n * k], ini = hacia(p, c, R), fin = hacia(q, c, R + 3);
        d = `M${n2(ini)} Q${n2(c)} ${n2(fin)}`;
        m = [(ini[0] + 2 * c[0] + fin[0]) / 4, (ini[1] + 2 * c[1] + fin[1]) / 4];
      }
      const path = sv('path', { d, 'marker-end': `url(#${uid})` });
      const gsvg = sv('g', { class: 'arista' }, path, sv('circle', { cx: m[0], cy: m[1], r: 9 }), sv('text', { x: m[0], y: m[1] }, i + 1));
      svg.append(gsvg);
      return { gr, gsvg, path };
    });
    estados.forEach(e => svg.append(sv('g', { class: 'nodo' }, sv('circle', { cx: pos[e][0], cy: pos[e][1], r: R }), sv('text', { x: pos[e][0], y: pos[e][1] }, e))));
    const filas = [];
    const lista = h('ol', partes.map((x, i) => x.gr.evs.map(ev => { const li = h('li', h('b', i + 1), h('span', `${ev.de} → ${ev.a} · ${ev.t}${ev.sale ? ' · ' + ev.sale : ''}`)); filas.push({ li, ev }); return li; })));
    const caja = h('figure.diagrama', h('figcaption', titulo), svg, lista);
    return {
      caja,
      /** activas: [{de,a,ev}] */
      marca(activas) {
        const es = ev => activas.some(t => t.de === ev.de && t.a === ev.a && t.ev === ev.ev);
        partes.forEach(x => { const on = x.gr.evs.some(es); x.gsvg.setAttribute('class', on ? 'arista on' : 'arista'); x.path.setAttribute('marker-end', `url(#${uid}${on ? 'on' : ''})`); });
        filas.forEach(x => x.li.classList.toggle('on', es(x.ev)));
      },
    };
  };

  /* ── 1. Espionaje ── */
  const V25 = lin('X 0x40000000 1', 'Z 0x40000008 10');
  const CASOS_MSI = S.casosMSI = [
    { id: 'ene25', t: 'Enero 2025 · P3', vars: V25, ops: lin('P1: lw t1, X', 'P2: lw t2, X', 'P1: sw t1, X', 'P2: sw t2, X', 'P1: sw t1, Z', 'P2: sw t2, Z', 'P1: lw t1, Z', 'P2: lw t2, X', 'P2: sw t2, Z'), nota: 'X y Z caen en la misma línea de 64 bytes. La solución oficial pone «Acierto escritura» en el tercer acceso: mira Avisos.' },
    { id: 'ene26', t: 'Enero 2026 · C11', vars: lin('v0 0x4000 0', 'v1 0x4004 0'), ops: lin('P1: lw v0', 'P2: lw v1', 'P1: sw 1, v0', 'P2: sw 2, v1'), nota: 'v0 es v[0] y v1 es v[1]. Los dos enteros comparten bloque.' },
    { id: 'e52', t: 'Enero 2024 (E5_2)', vars: lin('A 0x10000000 10', 'B 0x10000008 20', 'C 0x10000010 30'), ops: lin('P1: lw t1, A', 'P2: lw t2, B', 'P1: sw t1, B', 'P2: sw t2, C', 'P1: lw t1, B'), nota: 'P2 escribe en C el valor de t2, que es el 20 que leyó de B.' },
    { id: 'falsa', t: 'Compartición falsa', vars: lin('x 0x100 0', 'y 0x104 0'), ops: lin('P1: sw 1, x', 'P2: sw 2, y', 'P1: sw 3, x', 'P2: sw 4, y', 'P1: sw 5, x'), nota: 'Cada procesador escribe solo su variable, pero las dos están en el mismo bloque. Compara con «Bloques distintos».' },
    { id: 'aparte', t: 'Bloques distintos', vars: lin('x 0x100 0', 'y 0x140 0'), ops: lin('P1: sw 1, x', 'P2: sw 2, y', 'P1: sw 3, x', 'P2: sw 4, y', 'P1: sw 5, x'), nota: 'Mismo programa, con y 64 bytes más allá. Solo fallan las dos primeras escrituras.' },
    { id: 'reemplazo', t: 'Reemplazo de línea', vars: lin('a 0x0 1', 'b 0x8000 2'), ops: lin('P1: sw 7, a', 'P1: lw t1, b', 'P2: lw t2, a', 'P1: lw t1, a'), nota: 'a y b distan 32 KiB: en correspondencia directa usan la misma línea.' },
  ];
  S.msi = function (el) {
    const calcula0 = () => { casos.soltar(); calcula(); };
    const vars = area('msi-vars', 'Variables: nombre, dirección y valor inicial', 3, calcula0), ops = area('msi-ops', 'Accesos (puedes editarlos)', 9, calcula0);
    const P = AE.campos([
      { id: 'protocolo', t: 'Protocolo', tipo: 'sel', v: 'MSI', op: [['MSI', 'MSI'], ['MESI', 'MESI'], ['MOESI', 'MOESI']] },
      { id: 'procesos', t: 'Procesadores', tipo: 'sel', v: '2', op: [['2', '2'], ['3', '3'], ['4', '4']] },
      { id: 'linea', t: 'Línea (bytes)', tipo: 'num', v: 64, min: 4, max: 4096, mas: true },
      { id: 'cache', t: 'Caché L1 (bytes)', tipo: 'num', v: 32768, min: 4, max: 1048576, mas: true },
    ], () => calcula0());
    const casos = AE.casos(CASOS_MSI, c => { poner(vars, c.vars, 2); poner(ops, c.ops, 4); nota.textContent = c.nota; calcula(); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), res = h('div.cifras'), tabla = h('div'), relato = h('div.panel.relato', { 'aria-live': 'polite' }), dgs = h('div.diagramas'), paso = h('div'), relleno = h('div.oculto');
    const pasos = AE.pasos({ nombre: 'Acceso', alCambiar: pinta });
    AE.poner(paso, res, tabla, pasos.caja, relato, dgs);
    let R = null, hueco = false, dCPU = null, dBus = null;
    const b1 = h('button.mini', { type: 'button', 'aria-pressed': 'true', onclick: () => modo(false) }, 'Paso a paso'), b2 = h('button.mini', { type: 'button', 'aria-pressed': 'false', onclick: () => modo(true) }, 'Rellenar la tabla');
    function modo(x) { hueco = x; b1.setAttribute('aria-pressed', String(!x)); b2.setAttribute('aria-pressed', String(x)); paso.classList.toggle('oculto', x); relleno.classList.toggle('oculto', !x); if (x && R) rellena(); }
    function calcula() {
      try {
        const c = P.leer(); c.procesos = +c.procesos;
        const v = mp.variables(vars.t.value);
        R = mp.espionaje({ ...c, vars: v, ops: mp.accesos(ops.t.value, c.procesos, v) });
        R.vars = v;
        AE.vaciar(err); vista.classList.remove('oculto');
        const d = mp.diagrama(c.protocolo);
        dCPU = S.diagrama('Peticiones de la CPU', d.estados, d.cpu); dBus = S.diagrama('Peticiones vistas en el bus', d.estados, d.bus);
        AE.vaciar(dgs, dCPU.caja, dBus.caja);
        pasos.fijar(R.pasos.length, 0);
        if (hueco) rellena();
      } catch (e) { R = null; fallo(err, vista, e); }
    }
    const nombreB = b => b.vars.join(', ');
    const estados = c => R.bloques.length === 1 ? h('span.est', c[0].estado) : c.map((l, j) => h('div', h('span.nota', nombreB(R.bloques[j]) + ': '), h('span.est', l.estado)));
    const valores = c => { const xs = c.flatMap(l => l.datos ? Object.entries(l.datos) : []); return xs.length ? xs.map(([n, v]) => h('div', `${n}=${v}`)) : '--'; };
    const enMemoria = m => Object.entries(m).map(([n, v]) => h('div', `${n}=${v}`));
    const cab = () => ['Instrucción', ...Array.from({ length: R.procesos }, (_, p) => [`Estado P${p + 1}`, `Valor P${p + 1}`]).flat(), 'Memoria', 'Mensajes en el bus'];
    function fila(p, i, ant, on) {
      const celda = (txt, cambia) => h('td' + (cambia && on ? '.cambia' : ''), txt);
      return h('tr' + (on ? '.on' : ''),
        h('td', p.o ? p.o.texto : 'Inicial'),
        p.caches.map((c, q) => [celda(estados(c), c.some((l, j) => l.estado !== ant.caches[q][j].estado)),
          h('td', valores(c), p.o && q === p.o.p && p.o.reg ? h('div.nota', `${p.o.reg}=${p.regs[q][p.o.reg]}`) : null)]),
        h('td', enMemoria(p.mem)),
        h('td.ancha', p.o ? (p.msgs.length ? p.msgs.map(m => h('div', m)) : h('span.nota', 'ninguno')) : ''));
    }
    function pinta(t) {
      if (!R) return;
      const todo = [R.inicial, ...R.pasos];
      AE.vaciar(tabla, h('div.rueda', h('table.proto', h('thead', h('tr', cab().map(c => h('th', c)))), h('tbody', todo.slice(0, t + 1).map((p, i) => fila(p, i, todo[Math.max(0, i - 1)], i === t && t > 0))))));
      const c = R.cuenta;
      AE.vaciar(res, t < R.pasos.length ? h('p.nota', 'El recuento de fallos y mensajes aparece en el último acceso.') : [
        AE.cifra(c.fallosLectura + c.fallosEscritura, pl(c.fallosLectura + c.fallosEscritura, 'fallo de caché', 'fallos de caché'), true), AE.cifra(c.invalidaciones, pl(c.invalidaciones, 'invalidación', 'invalidaciones')), AE.cifra(c.escriturasBloque, pl(c.escriturasBloque, 'bloque escrito en memoria', 'bloques escritos en memoria')),
        R.protocolo === 'MOESI' ? AE.cifra(c.transferencias, pl(c.transferencias, 'transferencia entre cachés', 'transferencias entre cachés')) : null, AE.cifra(c.verdadera, pl(c.verdadera, 'fallo por compartición verdadera', 'fallos por compartición verdadera')), AE.cifra(c.falsa, 'por compartición falsa')]);
      if (!t) { AE.vaciar(relato, h('p', 'Pulsa Siguiente. Antes de avanzar, di en voz alta el estado de cada caché y el mensaje.')); dCPU.marca([]); dBus.marca([]); return; }
      const p = R.pasos[t - 1];
      AE.vaciar(relato, h('b', p.o.texto), h('ul',
        h('li', p.o.op === 'des' ? 'Se desaloja la línea.' : p.acierto ? 'Acierto en la caché propia.' : `Fallo en la caché de P${p.o.p + 1}.`),
        p.coh && h('li', p.coh === 'falsa' ? `Fallo por compartición falsa: nadie escribió ${p.o.x} desde que perdió el bloque; escribieron otra palabra.` : `Fallo por compartición verdadera: otro procesador escribió ${p.o.x}.`),
        p.notas.map(n => h('li', n)),
        p.trans.map(x => h('li', `P${x.p + 1}: ${x.de} → ${x.a} (${x.lado === 'cpu' ? 'por su propia CPU' : 'al ver el bus'}).`)),
        h('li', h('b', 'En el bus: '), (p.msgs.join(', ') || 'ningún mensaje') + '.')));
      dCPU.marca(p.trans.filter(x => x.lado === 'cpu')); dBus.marca(p.trans.filter(x => x.lado === 'bus'));
    }
    function rellena() {
      const est = mp.diagrama(R.protocolo).estados;
      const msgs = ['—', 'Fallo de lectura', 'Fallo de escritura', 'Invalidación', 'Fallo de lectura + escribir bloque', 'Fallo de escritura + escribir bloque', 'Escribir bloque', ...(R.protocolo === 'MOESI' ? ['Fallo de lectura + transferir bloque', 'Fallo de escritura + transferir bloque'] : [])];
      const orden = R.bloques.flatMap(b => b.vars);
      const casillas = [], msg = h('p.nota', { 'aria-live': 'polite' }, `En las casillas de valores escribe los números en este orden: ${orden.join(', ')}. Deja un guion si la caché no tiene copia.`);
      const nums = xs => xs.join(' ');
      const nueva = (bien, opciones, etiqueta, compara) => {
        const c = opciones ? h('select', { 'aria-label': etiqueta }, h('option', { value: '' }, '…'), opciones.map(o => h('option', { value: o }, o === '—' ? 'ninguno' : o))) : h('input.mono', { 'aria-label': etiqueta, autocomplete: 'off' });
        const td = h('td', c); c.addEventListener('input', () => { td.className = ''; });
        casillas.push({ c, td, bien, compara });
        return td;
      };
      const mismos = (a, b) => { const l = s => (s.match(/-?\d+/g) || []).join(' '); return b === '-' ? /^\s*(-+|–)\s*$/.test(a) : l(a.replace(/[A-Za-z_]\w*\s*=/g, '')) === b; };
      const cuerpo = R.pasos.map((p, i) => h('tr', h('td', `${i + 1}. ${p.o.texto}`),
        p.caches.map((c, q) => [
          ...R.bloques.length === 1 ? [nueva(c[0].estado, est, `Estado P${q + 1}, acceso ${i + 1}`)] : [h('td', R.bloques.map((b, j) => h('div', h('span.nota', nombreB(b) + ' '), nueva(c[j].estado, est, `Estado P${q + 1} de ${nombreB(b)}, acceso ${i + 1}`).firstChild)))],
          nueva(c.some(l => l.datos) ? nums(c.flatMap((l, j) => l.datos ? R.bloques[j].vars.map(n => l.datos[n]) : [])) : '-', null, `Valores P${q + 1}, acceso ${i + 1}`, mismos)]),
        nueva(nums(orden.map(n => p.mem[n])), null, `Memoria, acceso ${i + 1}`, mismos),
        nueva(p.clave, msgs, `Mensaje, acceso ${i + 1}`)));
      const corrige = () => {
        let bien = 0;
        casillas.forEach(k => { const v = k.c.value.trim(), td = k.c.closest('td'); const ok = v !== '' && (k.compara ? k.compara(v, k.bien) : v === k.bien); const marcaEn = k.c.parentNode.tagName === 'TD' ? k.c.parentNode : k.c; if (marcaEn === td) td.className = v === '' ? '' : ok ? 'si' : 'no'; else k.c.style.borderColor = v === '' ? '' : ok ? 'var(--bien)' : 'var(--mal)'; bien += ok; });
        msg.textContent = bien === casillas.length ? `Perfecto: ${bien} casillas.` : `${bien} de ${casillas.length} casillas bien.`;
        if (bien === casillas.length) AE.progreso.marcar('crono-msi');
      };
      AE.vaciar(relleno, msg, h('div.rueda', h('table.proto', h('thead', h('tr', cab().map(c => h('th', c)))), h('tbody', cuerpo))),
        h('div.fila', { style: 'margin-top:12px' }, h('button.pri', { type: 'button', onclick: corrige }, 'Corregir'),
          h('button', { type: 'button', onclick: () => rellena() }, 'Vaciar'),
          h('button', { type: 'button', onclick: () => { casillas.forEach(k => { k.c.value = k.bien; }); corrige(); msg.textContent = 'Solución del simulador.'; } }, 'Ver la solución')));
    }
    AE.poner(vista, h('div.fila', { role: 'group', 'aria-label': 'Modo', style: 'margin:18px 0 12px' }, b1, b2), paso, relleno);
    AE.poner(el, h('h2', 'Espionaje: MSI, MESI y MOESI'), h('p', 'Varios procesadores leen y escriben variables. El simulador sigue los diagramas de estado de L5_2 · 4, con cachés de correspondencia directa y post-escritura.'),
      casos.caja, nota, h('div.dos', vars.caja, ops.caja), P.caja, err, vista,
      h('p.nota', 'Formato de los accesos: «P1: lw t1, X», «P2: sw t2, X», «P1: sw 5, X» o «P1: desalojar X».'));
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ── 2. Directorio ── */
  const CASOS_DIR = [
    { t: 'Junio 2026 · C12', ops: lin('P1: lw t1, a', 'P3: lw t2, a', 'P2: sw t2, a', 'P4: lw t1, a'), nota: 'La solución oficial deja sin acción el segundo acceso. El diagrama de L5_2 · 14 manda responder con el dato.' },
    { t: 'Diciembre 2022 (E5_2)', ops: lin('P1: lw t1, x', 'P3: lw t2, x', 'P2: sw t2, x', 'P4: lw t1, x'), nota: 'Es la misma secuencia que la de junio de 2026, con la variable x.' },
    { t: 'Acierto de escritura', ops: lin('P1: lw t1, x', 'P2: lw t2, x', 'P1: sw t1, x', 'P2: lw t2, x'), nota: 'P1 ya tiene la copia: solo pide invalidar las demás.' },
    { t: 'Cambio de dueño y post-escritura', ops: lin('P1: sw 1, x', 'P2: sw 2, x', 'P2: desalojar x', 'P3: lw t1, x'), nota: 'Al desalojar un bloque modificado, el dueño lo devuelve a memoria.' },
    { t: 'Dos variables', ops: lin('P1: sw 1, x', 'P2: sw 2, y', 'P1: lw t1, y', 'P2: lw t2, x'), nota: 'Cada variable tiene su propia entrada en el directorio.' },
  ];
  S.directorio = function (el) {
    const editado = () => { casos.soltar(); calcula(); };
    const ops = area('dir-ops', 'Accesos (puedes editarlos)', 6, editado);
    const P = AE.campos([{ id: 'nodos', t: 'Nodos', tipo: 'sel', v: '4', op: [2, 3, 4, 5, 6].map(n => [String(n), String(n)]) }], editado);
    const casos = AE.casos(CASOS_DIR, c => { poner(ops, c.ops, 4); nota.textContent = c.nota; calcula(); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), res = h('div.cifras'), tabla = h('div'), relato = h('div.panel.relato', { 'aria-live': 'polite' });
    const dNodo = S.diagrama('Caché de un nodo', mp.diagramaDir.nodo.estados, mp.diagramaDir.nodo.aristas), dDir = S.diagrama('Entrada del directorio', mp.diagramaDir.dir.estados, mp.diagramaDir.dir.aristas);
    const pasos = AE.pasos({ nombre: 'Acceso', alCambiar: pinta });
    let R = null;
    function calcula() {
      try {
        R = mp.directorio({ nodos: +P.leer().nodos, texto: ops.t.value });
        AE.vaciar(err); vista.classList.remove('oculto'); pasos.fijar(R.pasos.length, 0);
      } catch (e) { R = null; fallo(err, vista, e); }
    }
    function pinta(t) {
      if (!R) return;
      const ps = R.pasos.slice(0, t), varias = R.vars.length > 1, ns = Array.from({ length: R.nodos }, (_, i) => i);
      AE.vaciar(tabla,
        h('h3', 'Cachés y tráfico de cada nodo'),
        h('div.rueda', h('table.proto', h('thead', h('tr', h('th', 'Instrucción'), ns.map(q => [h('th', `Estado P${q + 1}`), h('th', `Envía P${q + 1}`)]))),
          h('tbody', h('tr', h('td', 'Inicial'), ns.map(() => [h('td', h('span.est', 'I')), h('td', '--')])),
            ps.map((p, i) => h('tr' + (i === t - 1 ? '.on' : ''), h('td', p.o.texto), p.nodos.map(n => [h('td', h('span.est', n.estado)), h('td', n.envia.join(', '))])))))),
        h('h3', { style: 'margin-top:16px' }, 'Directorio'),
        h('div.rueda', h('table.proto', h('thead', h('tr', h('th', 'Acción'), varias && h('th', 'Bloque'), h('th', 'Estado'), h('th', 'Lista de nodos'), h('th', 'Acción del directorio'))),
          h('tbody', h('tr', h('td', 'Inicial'), varias && h('td', 'todos'), h('td', h('span.est', 'U')), h('td', '{}'), h('td', '--')),
            ps.map((p, i) => h('tr' + (i === t - 1 ? '.on' : ''), h('td', p.o.texto), varias && h('td', p.x), h('td', h('span.est', p.dir.estado)), h('td', `{${p.dir.lista.map(q => 'P' + (q + 1)).join(', ')}}`), h('td.ancha', p.dir.acciones.join(' · ') || '--')))))));
      AE.vaciar(res, t < R.pasos.length ? h('p.nota', 'El total de mensajes aparece en el último acceso.') : [AE.cifra(R.cuenta.mensajes, pl(R.cuenta.mensajes, 'mensaje por la red', 'mensajes por la red'), true), AE.cifra(R.cuenta.peticiones, pl(R.cuenta.peticiones, 'petición de los nodos', 'peticiones de los nodos')), AE.cifra(R.cuenta.ordenes, pl(R.cuenta.ordenes, 'orden del directorio', 'órdenes del directorio')), AE.cifra(R.cuenta.respuestas, pl(R.cuenta.respuestas, 'dato enviado', 'datos enviados'))]);
      const p = t ? R.pasos[t - 1] : null;
      AE.vaciar(relato, !p ? h('p', 'Pulsa Siguiente. Di antes qué envía el nodo y qué contesta el directorio.') : [h('b', p.o.texto), h('ul', p.red.map(m => h('li', m + '.')), p.notas.map(n => h('li', n)), !p.red.length && !p.notas.length && h('li', 'Sin mensajes.'))]);
      dNodo.marca(p ? p.trans.filter(x => x.lado === 'nodo') : []); dDir.marca(p ? p.trans.filter(x => x.lado === 'dir') : []);
    }
    AE.poner(vista, res, tabla, pasos.caja, relato, h('div.diagramas', dNodo.caja, dDir.caja));
    AE.poner(el, h('h2', 'Coherencia con directorio'), h('p', 'El directorio sabe qué nodos tienen cada bloque y manda mensajes solo a esos. Sigue los diagramas de L5_2 · 14.'),
      casos.caja, nota, h('div.dos', ops.caja, P.caja), err, vista,
      h('p.nota', 'El diagrama del directorio no dibuja qué hacer al recibir una invalidación de quien ya comparte. El simulador invalida las otras copias y pasa a Exclusivo.'));
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ── 3. Invalidación frente a actualización ── */
  const CASOS_TRAF = [
    { t: 'Boletín: alternados', patron: 'P C P C P C P C P C', nota: 'Coherencia 1: productor y consumidor se turnan.' },
    { t: 'Boletín: primero produce', patron: 'P P P P P C C C C C', nota: 'Coherencia 1: cinco escrituras seguidas y después cinco lecturas.' },
    { t: 'Dos consumidores', patron: 'P C C2 P C C2 P C C2', nota: 'La actualización se cuenta una vez: el coste del enunciado ya incluye escribir en las copias.' },
    { t: 'Ráfagas de tres', patron: 'P P P C P P P C', nota: 'Prueba a subir el coste del fallo y mira quién gana.' },
  ];
  S.trafico = function (el) {
    const P = AE.campos([
      { id: 'patron', t: 'Patrón de accesos', tipo: 'txt', v: '' },
      { id: 'actualizacion', t: 'Actualización (B)', tipo: 'num', v: 4, min: 0, max: 100000 },
      { id: 'invalidacion', t: 'Invalidación (B)', tipo: 'num', v: 1, min: 0, max: 100000 },
      { id: 'fallo', t: 'Fallo de caché (B)', tipo: 'num', v: 4, min: 0, max: 100000 },
      { id: 'copias', t: 'Los consumidores empiezan con copia', tipo: 'si', v: true },
    ], () => { casos.soltar(); calcula(); });
    const casos = AE.casos(CASOS_TRAF, c => { P.poner({ patron: c.patron, actualizacion: 4, invalidacion: 1, fallo: 4, copias: true }); nota.textContent = c.nota; calcula(); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), res = h('div.cifras'), tabla = h('div'), concl = h('div.panel', { 'aria-live': 'polite' });
    const pasos = AE.pasos({ nombre: 'Acceso', alCambiar: pinta });
    let R = null, cfg = null;
    function calcula() {
      try { cfg = P.leer(); R = mp.trafico(cfg); AE.vaciar(err); vista.classList.remove('oculto'); pasos.fijar(R.filas.length, 0); } catch (e) { R = null; fallo(err, vista, e); }
    }
    function pinta(t) {
      if (!R) return;
      const fs = R.filas.slice(0, t), u = fs.length ? fs[fs.length - 1] : { ta: 0, ti: 0 };
      AE.vaciar(res, AE.cifra(f(u.ta) + ' B', 'actualización', u.ta <= u.ti), AE.cifra(f(u.ti) + ' B', 'invalidación', u.ti <= u.ta));
      const corto = q => ({ 'actualización': 'actualiza', 'invalidación': 'invalida', 'fallo de caché': 'fallo', 'fallo de caché (primera vez)': 'primer fallo', 'sin mensaje: no queda ninguna otra copia': 'nada' })[q] || q;
      AE.vaciar(tabla, AE.tabla(['Acceso', 'Actualizar', 'B', 'Invalidar', 'B'], fs.map((x, i) => [`${i + 1}. ${x.x === 'C1' ? 'C' : x.x}`, corto(x.qa), x.ca, corto(x.qi), x.ci]), { num: [2, 4], activa: t - 1 }),
        h('p.nota', 'P escribe y C lee. «nada»: no queda ninguna otra copia que invalidar.'));
      const k = cfg.actualizacion ? (cfg.invalidacion + cfg.fallo) / cfg.actualizacion : Infinity;
      AE.vaciar(concl, t < R.filas.length ? h('p', 'Los totales van creciendo. Antes del final, apuesta por un protocolo.') : [
        h('p', h('b', R.actualizacion === R.invalidacion ? 'Empate. ' : R.actualizacion < R.invalidacion ? 'Gana la actualización. ' : 'Gana la invalidación. '), `${R.actualizaciones} ${pl(R.actualizaciones, 'actualización', 'actualizaciones')} frente a ${R.invalidaciones} ${pl(R.invalidaciones, 'invalidación', 'invalidaciones')} y ${R.fallos} ${pl(R.fallos, 'fallo', 'fallos')}.`),
        h('p', `Con estos costes, y con un solo consumidor, una ráfaga de k escrituras seguida de una lectura cuesta k × ${f(cfg.actualizacion)} B actualizando y ${f(cfg.invalidacion + cfg.fallo)} B invalidando. El equilibrio está en k = ${f(k, 2)}.`)]);
    }
    AE.poner(vista, res, tabla, pasos.caja, concl);
    AE.poner(el, h('h2', 'Invalidar o actualizar'), h('p', 'P es el productor y escribe; C es un consumidor y lee la misma dirección. Cambia el patrón y los costes.'), casos.caja, nota, P.caja, err, vista);
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ── 4. Consistencia ── */
  const CASOS_CONS = S.casosCons = [
    { t: 'L5_3 · 9: flag', h: ['A = 66\nflag = 1', 'espera flag == 1\nr1 = A'], nota: '«espera» es el while vacío de la diapositiva. ¿Puede imprimir 0?' },
    { t: 'L5_3 · 12: ejemplo 3', h: ['A = 1\nflag = 1', 'r1 = flag\nr2 = A'], nota: 'r1 es X y r2 es Y de la diapositiva.' },
    { t: 'L5_3 · 10: tres procesadores', h: ['A = 1', 'espera A == 1\nB = 1', 'espera B == 1\nr1 = A'], nota: 'r1 es X. Aquí las escrituras son atómicas: solo cambia el orden dentro de cada hilo.' },
    { t: 'L5_3 · 17 y 18', h: ['addr1 = r1\nr2 = addr2', 'addr2 = r3\nr4 = addr1'], ini: 'r1=1 r3=1', m: 'pc', nota: 'Los resultados son r2 y r4. La diapositiva escribe r1 donde va r2.' },
    { t: 'L5_3 · 19: misma dirección', h: ['addr1 = r1\nr2 = addr1', 'addr1 = r3\nr4 = addr1'], ini: 'r1=1 r3=1', m: 'pc', nota: 'Con la misma dirección cada lectura ve un 1.' },
    { t: 'E5_3 · ej. 2', h: ['x = 1\nr1 = x\nr2 = y', 'y = 1\nr3 = y\nr4 = x'], nota: 'El código del boletín carga z en r4; tiene que ser x.' },
    { t: 'E5_3 · ej. 2 con SYNC', h: ['x = 1\nr1 = x\nSYNC\nr2 = y', 'y = 1\nr3 = y\nSYNC\nr4 = x'], m: 'weak', nota: 'Los SYNC impiden r2 = r4 = 0. No obligan a que los dos valgan 1.' },
    { t: 'ACQUIRE y RELEASE', h: ['A = 66\nRELEASE flag = 1', 'espera ACQUIRE flag == 1\nr1 = A'], m: 'rc', nota: 'Basta con marcar la escritura y la lectura de flag.' },
    { t: 'L5_3 · 24', h: ['a = 1\nACQUIRE\nb = 1\nRELEASE\nc = 1', 'r1 = c\nSYNC\nr2 = b\nSYNC\nr3 = a'], m: 'rc', nota: 'El hilo 2 observa en orden. ¿Qué puede ver antes que qué?' },
  ];
  S.consistencia = function (el) {
    const sucio = () => { casos.soltar(); reinicia(); };
    const areas = [1, 2, 3].map(i => area('cons-h' + i, `Hilo ${i}${i === 3 ? ' (opcional)' : ''}`, 4, sucio));
    const P = AE.campos([
      { id: 'modelo', t: 'Modelo para ver los órdenes', tipo: 'sel', v: 'sc', op: mp.MODELOS },
      { id: 'iniciales', t: 'Valores iniciales (si no, 0)', tipo: 'txt', v: '' },
    ], () => {});
    P.el.iniciales.addEventListener('input', sucio);
    P.el.modelo.addEventListener('change', () => { if (R) calcula(); });
    const casos = AE.casos(CASOS_CONS, c => { areas.forEach((a, i) => poner(a, c.h[i] || '', 4)); P.poner({ iniciales: c.ini || '', modelo: c.m || 'sc' }); nota.textContent = c.nota; reinicia(); }, () => nota);
    const nota = h('p.nota'), err = h('div'), lista = h('div'), orden = h('div'), relato = h('div.panel.relato', { 'aria-live': 'polite' });
    const bCalc = h('button.pri', { type: 'button', onclick: calcula }, 'Enumerar los resultados');
    const pasos = AE.pasos({ nombre: 'Operación', alCambiar: pinta });
    let R = null, sel = null;
    function reinicia() { R = sel = null; AE.vaciar(err); AE.vaciar(lista, h('p.nota', 'Apunta antes los resultados que crees posibles en cada modelo.')); orden.classList.add('oculto'); }
    function calcula() {
      try {
        const c = P.leer(), cfg = { hilos: areas.map(a => a.t.value).filter(t => t.trim()), iniciales: c.iniciales };
        R = Object.fromEntries(mp.MODELOS.map(([m]) => [m, mp.consistencia({ ...cfg, modelo: m })]));
        AE.vaciar(err);
        const base = R.sc, todos = new Map();
        for (const [m] of mp.MODELOS) for (const r of R[m].resultados) if (!todos.has(r.clave)) todos.set(r.clave, r.valores);
        const claves = [...todos.keys()].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
        const nom = base.claves;
        AE.vaciar(lista,
          h('p', h('b', `${R[c.modelo].resultados.length} ${R[c.modelo].resultados.length === 1 ? 'resultado posible' : 'resultados posibles'} con ${mp.MODELOS.find(x => x[0] === c.modelo)[1]}.`), ' La tabla compara los modelos: secuencial, processor, weak y release.'),
          h('div.rueda', h('table', { id: 'cons-tabla' }, h('thead', h('tr', nom.map(n => h('th.n', n)), ['Sec.', 'Proc.', 'Weak', 'Rel.'].map(t => h('th', t)), h('th', ''))),
            h('tbody', claves.map(k => h('tr', todos.get(k).map(v => h('td.n', v)),
              mp.MODELOS.map(([m]) => h('td', R[m].resultados.some(r => r.clave === k) ? 'sí' : h('span.nota', 'no'))),
              h('td', h('button.mini', { type: 'button', onclick: () => ver(k), 'aria-label': 'Ver un orden' }, 'Orden'))))))),
          mp.MODELOS.some(([m]) => R[m].bloqueo) && h('div.aviso', h('b', 'Ojo. '), 'Hay órdenes en los que algún bucle de espera no termina nunca.'),
          !claves.length && h('p', 'Ninguna ejecución termina: hay una espera que nadie cumple.'));
        orden.classList.add('oculto');
      } catch (e) { R = null; AE.vaciar(lista); orden.classList.add('oculto'); AE.vaciar(err, h('div.error', { role: 'alert' }, e.message)); if (e instanceof TypeError) console.error(e); }
    }
    function ver(k) {
      const pedido = P.leer().modelo;
      const m = R[pedido].resultados.some(r => r.clave === k) ? pedido : mp.MODELOS.map(x => x[0]).find(x => R[x].resultados.some(r => r.clave === k));
      sel = { m, res: R[m].resultados.find(r => r.clave === k), R: R[m], pedido };
      orden.classList.remove('oculto'); pasos.fijar(sel.res.traza.length, 0);
      orden.scrollIntoView({ block: 'nearest' });
    }
    function pinta(t) {
      if (!sel) return;
      const { R: r, res, m, pedido } = sel, nombre = x => mp.MODELOS.find(y => y[0] === x)[1];
      const mem = Object.fromEntries(r.vars.map(v => [v, r.ini[v] || 0])), regs = {};
      res.traza.slice(0, t).forEach(p => { if (p.k === 'st') mem[p.x] = p.val; const q = p.texto.match(/r\d+/i); if (p.k === 'ld' && q) regs[(r.claves.includes(`P${p.t + 1}.${q[0]}`) ? `P${p.t + 1}.` : '') + q[0]] = p.val; });
      AE.vaciar(relato,
        h('p', h('b', `Un orden que da ${r.claves.map((c, i) => `${c} = ${res.valores[i]}`).join(', ')} con ${nombre(m)}.`), m !== pedido ? ` Con ${nombre(pedido)} no puede salir.` : ''),
        h('ol', res.traza.slice(0, t).map((p, i) => h('li', { style: i === t - 1 ? 'font-weight:600' : null }, h('code', `P${p.t + 1}: ${p.texto}`),
          p.k === 'ld' ? ` → lee ${p.val}${p.bufer ? ' de su propio búfer de escritura' : ''}` : p.k === 'wait' ? ` → ve ${p.val} y sale` : '',
          p.fueraDeOrden ? h('span.nota', ' · se ha adelantado a una anterior de su hilo') : null))),
        h('p', 'Memoria: ', Object.entries(mem).map(([n, v]) => `${n}=${v}`).join('  '), Object.keys(regs).length ? ` · Registros: ${Object.entries(regs).map(([n, v]) => `${n}=${v}`).join('  ')}` : ''));
    }
    AE.poner(orden, pasos.caja, relato);
    AE.poner(el, h('h2', 'Consistencia: todos los intercalados'), h('p', 'Escribe dos o tres programas cortos. El simulador prueba todos los órdenes que permite cada modelo.'),
      casos.caja, nota, h('div.hilos', areas.map(a => a.caja)), P.caja, h('div.fila', bCalc), err, lista, orden,
      h('details', h('summary', 'Cómo se escriben los programas'), h('ul',
        h('li', h('code', 'x = 1'), ' escribe en memoria. ', h('code', 'r1 = x'), ' lee a un registro. ', h('code', 'x = r1'), ' escribe el registro.'),
        h('li', h('code', 'espera x == 1'), ' o ', h('code', 'while (x == 0) {}'), ' es un bucle de espera.'),
        h('li', h('code', 'SYNC'), ', ', h('code', 'ACQUIRE'), ', ', h('code', 'RELEASE'), ', ', h('code', 'r1 = ACQUIRE x'), ' y ', h('code', 'RELEASE x = 1'), '.'),
        h('li', 'En Weak, ACQUIRE y RELEASE cuentan como SYNC. En Secuencial y Processor no hacen falta.'),
        h('li', 'Las escrituras se ven a la vez en los demás hilos. Un hilo puede leer antes su propia escritura desde el búfer.'))));
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ── 5. Cerrojos ── */
  const CODIGO_LOCK = {
    ts: ['entrar:  while (t&s(m) != 0) {}', 'salir:   m = 0'],
    swap: ['entrar:  r = 1', '         do intercambiar(r, m); while (r != 0)', 'salir:   m = 0'],
    tts: ['entrar:  do { while (leer(m) == 1) {} }', '         while (t&s(m) != 0)', 'salir:   m = 0'],
    llsc: ['entrar:  do { while ((r = ll(m)) != 0) {} }', '         while (!sc(m, 1))   // falla si otro escribió m', 'salir:   m = 0'],
    fa: ['entrar:  while (m.fetch_add(1) != 0) {}', 'salir:   m.store(0)'],
    famal: ['entrar:  while (m.fetch_add(1) == 1) {}', 'salir:   m.store(0)'],
    ticket: ['entrar:  mia = adq.fetch_add(1)', '         while (lib.load() != mia) {}', 'salir:   lib++'],
  };
  const BASE_L = { protocolo: 'inval', hilos: '2', intentos: 1000000, espera: 'no', d: 100, llegada: 'junta', mismoBloque: false, fallo: 2, bloque: 64, invalidacion: 4, actualizacion: 64 };
  const CASOS_CER = S.casosCer = [
    { t: 'E5_4 · 1.1: T&S con invalidación', c: { tipo: 'ts' }, nota: 'Dos hilos y un millón de intentos mientras el primero está dentro. Total: 280 bytes.' },
    { t: 'E5_4 · 1.2: T&S con actualización', c: { tipo: 'ts', protocolo: 'actu' }, nota: 'Cada t&s fallido escribe, y cada escritura manda 64 bytes.' },
    { t: 'E5_4 · 1.3: tres hilos', c: { tipo: 'ts', hilos: '3' }, nota: 'Los dos que esperan se quitan la línea una y otra vez.' },
    { t: 'E5_4 · 2: T&T&S', c: { tipo: 'tts', hilos: '3' }, nota: 'Esperando con lecturas, la línea se queda compartida. El boletín cobra 4 B a los t&s que fallan; aquí son fallos de 70 B. Está explicado en el ejercicio de E5_4.' },
    { t: 'E5_4 · 1.4: retardo exponencial', c: { tipo: 'ts', hilos: '3', espera: 'exp', d: 1 }, nota: 'El retardo se dobla tras cada fallo.' },
    { t: 'LL / SC', c: { tipo: 'llsc', hilos: '3' }, nota: 'sc falla sin tráfico si otro escribió desde su ll.' },
    { t: 'Etiquetas', c: { tipo: 'ticket', hilos: '3' }, nota: 'Entran por orden de llegada.' },
    { t: 'Fetch-and-add correcto', c: { tipo: 'fa', hilos: '3' }, nota: 'Cada intento es una escritura: se comporta como T&S.' },
    { t: 'Junio 2025 · P5 (== 1)', c: { tipo: 'famal', hilos: '2' }, nota: 'El bucle oficial deja entrar a dos hilos. Mira el tercer paso.' },
  ];
  S.cerrojos = function (el) {
    const P = AE.campos([
      { id: 'tipo', t: 'Cerrojo', tipo: 'sel', v: 'ts', op: mp.CERROJOS },
      { id: 'protocolo', t: 'Coherencia', tipo: 'sel', v: 'inval', op: [['inval', 'Invalidación (MSI)'], ['actu', 'Actualización']] },
      { id: 'hilos', t: 'Hilos', tipo: 'sel', v: '2', op: [2, 3, 4, 5, 6].map(n => [String(n), String(n)]) },
      { id: 'intentos', t: 'Intentos mientras otro está dentro', tipo: 'num', v: 1000000, min: 1, max: 1000000000 },
      { id: 'espera', t: 'Retardo (backoff)', tipo: 'sel', v: 'no', op: [['no', 'Sin retardo'], ['cte', 'Constante'], ['exp', 'Exponencial']] },
      { id: 'd', t: 'Retardo inicial (intentos)', tipo: 'num', v: 100, min: 1, max: 1000000, mas: true },
      { id: 'llegada', t: 'Primeras lecturas (T&T&S, LL/SC)', tipo: 'sel', v: 'junta', op: [['junta', 'Todos a la vez'], ['una', 'De uno en uno']], mas: true },
      { id: 'mismoBloque', t: 'Etiquetas: los dos contadores en el mismo bloque', tipo: 'si', v: false, mas: true },
      { id: 'fallo', t: 'Petición de fallo (B)', tipo: 'num', v: 2, min: 0, max: 100000, mas: true },
      { id: 'bloque', t: 'Bloque (B)', tipo: 'num', v: 64, min: 0, max: 100000, mas: true },
      { id: 'invalidacion', t: 'Invalidación (B)', tipo: 'num', v: 4, min: 0, max: 100000, mas: true },
      { id: 'actualizacion', t: 'Actualización (B)', tipo: 'num', v: 64, min: 0, max: 100000, mas: true },
    ], () => { casos.soltar(); calcula(); });
    const casos = AE.casos(CASOS_CER, c => { P.poner({ ...BASE_L, ...c.c }); nota.textContent = c.nota; calcula(); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), res = h('div.cifras'), hil = h('div.estado-hilos'), tabla = h('div'), codigo = h('div'), relato = h('div.panel.relato', { 'aria-live': 'polite' });
    const pasos = AE.pasos({ nombre: 'Paso', alCambiar: pinta });
    let R = null, c = null;
    function calcula() {
      try {
        const v = id => P.el[id].value, fuera = {};
        if (v('espera') === 'no') fuera.d = '1';
        if (v('protocolo') === 'inval') fuera.actualizacion = '64'; else fuera.invalidacion = '4';
        c = leerSin(P, fuera); c.hilos = +c.hilos;
        P.el.llegada.closest('label').classList.toggle('oculto', c.tipo !== 'tts' && c.tipo !== 'llsc');
        P.el.mismoBloque.closest('label').classList.toggle('oculto', c.tipo !== 'ticket');
        R = mp.cerrojos(c);
        AE.vaciar(err); vista.classList.remove('oculto');
        AE.vaciar(codigo, h('div.codigo', CODIGO_LOCK[c.tipo].map(l => h('div', l))));
        pasos.fijar(R.eventos.length, 0);
      } catch (e) { R = null; fallo(err, vista, e); }
    }
    function pinta(t) {
      if (!R) return;
      const ev = R.eventos.slice(0, t), u = t ? ev[t - 1] : null;
      AE.vaciar(res, AE.cifra(f(u ? u.total : 0, 0) + ' B', t < R.eventos.length ? 'tráfico hasta aquí' : 'tráfico total', true),
        t === R.eventos.length ? [AE.cifra(R.maxDentro, pl(R.maxDentro, 'hilo dentro a la vez, como mucho', 'hilos dentro a la vez, como mucho')), AE.cifra(R.orden.map(p => 'H' + (p + 1)).join(' → '), 'orden de entrada')] : null);
      AE.vaciar(hil, Array.from({ length: c.hilos }, (_, p) => h('div' + (u && u.dentro.includes(p) ? '.dentro' : ''), h('b', `H${p + 1}`),
        R.claves.map(k => h('div', `${c.tipo === 'ticket' ? k + ': ' : 'línea: '}${u ? (c.protocolo === 'actu' && u.estados[k][p] === 'S' ? 'válida' : u.estados[k][p]) : 'I'}`)),
        h('span.nota', u && u.dentro.includes(p) ? 'dentro' : ''))));
      const vio = R.violacion && t > R.violacion.evento;
      AE.vaciar(relato,
        vio && h('div.error', { role: 'alert' }, `No hay exclusión mutua: ${R.violacion.hilos.map(p => 'H' + (p + 1)).join(' y ')} están a la vez en la sección crítica.`),
        !u ? h('p', 'Pulsa Siguiente. Antes, di cuánto cuesta el primer acceso.') : u.salto ? h('p', h('b', 'Atajo: '), `${f(u.salto, 0)} vueltas de espera iguales a la anterior. Suman ${f(u.coste, 0)} B.`)
          : h('p', h('b', `H${u.p + 1} · ${u.op}: `), `${u.txt}. `, u.coste ? `${f(u.coste, 0)} B (${u.bus}).` : `Sin tráfico (${u.bus}).`),
        u && h('p.nota', 'Valor: ', Object.entries(u.valor).map(([n, v]) => `${n} = ${f(v, 0)}`).join(', ')));
      const desde = Math.max(0, t - 10);
      AE.vaciar(tabla, t ? [desde > 0 && h('p.nota', `Se muestran los 10 últimos de ${t} pasos.`), AE.tabla(['Nº', 'Hilo', 'Operación', 'Resultado', 'B', 'Acumulado'], ev.slice(desde).map((e, i) => e.salto ? [desde + i + 1, 'todos', '…', `${f(e.salto, 0)} vueltas iguales`, f(e.coste, 0), f(e.total, 0)] : [desde + i + 1, 'H' + (e.p + 1), e.op, e.txt, f(e.coste, 0), f(e.total, 0)]), { num: [0, 4, 5], activa: ev.slice(desde).length - 1 })] : null);
    }
    AE.poner(vista, res, hil, pasos.caja, relato, tabla);
    AE.poner(el, h('h2', 'Cerrojos y tráfico'), h('p', 'Cada hilo hace lock, está dentro un rato y hace unlock. Se cuentan los bytes que pasan por el bus.'),
      casos.caja, nota, P.caja, err, codigo, vista,
      h('p.nota', 'Costes como en E5_4: un fallo es la petición más el bloque; escribir sobre una copia compartida cuesta una invalidación; un fallo de escritura paga las tres cosas.'));
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ── 6. Barreras ── */
  const COD_BAR = {
    simple: ['cerrar(m)', 'if (llegados == 0) bandera = 0', 'puesto = llegados++', 'abrir(m)', 'if (puesto == META)', '    llegados = 0', '    bandera = 1', 'else while (bandera == 0) {}'],
    inversion: ['mi_sentido = !mi_sentido', 'cerrar(m)', 'puesto = llegados++', 'abrir(m)', 'if (puesto == META)', '    llegados = 0', '    bandera = mi_sentido', 'else while (bandera != mi_sentido) {}'],
  };
  const BASE_B = { tipo: 'simple', compara: 'np-1', np: '3', rondas: '2', plan: 'turnos', lento: 2, semilla: 1 };
  const CASOS_BAR = [
    { t: 'L5_5 · 4: compara con np', c: { compara: 'np', rondas: '1' }, nota: 'Con la comparación de la diapositiva. ¿Quién pone la bandera a 1?' },
    { t: 'Corregida, por turnos', c: {}, nota: 'Con np − 1 y los hilos a la par, las dos vueltas terminan.' },
    { t: 'Corregida, un hilo lento', c: { plan: 'lento', np: '2' }, nota: 'El hilo 2 llega a su espera y se queda parado. El rápido vuelve a entrar.' },
    { t: 'Inversión de sentido, hilo lento', c: { tipo: 'inversion', plan: 'lento', np: '2' }, nota: 'Mismo orden de ejecución que el caso anterior.' },
    { t: 'L5_5 · 5: inversión con np', c: { tipo: 'inversion', compara: 'np', rondas: '1' }, nota: 'La diapositiva 5 arrastra la misma comparación.' },
    { t: 'A mano', c: { plan: 'manual', np: '2' }, nota: 'Tú decides qué hilo avanza, con los botones.' },
  ];
  S.barreras = function (el) {
    const P = AE.campos([
      { id: 'tipo', t: 'Barrera', tipo: 'sel', v: 'simple', op: [['simple', 'Simple'], ['inversion', 'Con inversión de sentido']] },
      { id: 'compara', t: 'El último es el que tiene', tipo: 'sel', v: 'np-1', op: [['np-1', 'puesto == np − 1'], ['np', 'puesto == np']] },
      { id: 'np', t: 'Hilos (np)', tipo: 'sel', v: '3', op: [['2', '2'], ['3', '3'], ['4', '4']] },
      { id: 'rondas', t: 'Vueltas del bucle', tipo: 'sel', v: '2', op: [['1', '1'], ['2', '2'], ['3', '3']] },
      { id: 'plan', t: 'Quién avanza', tipo: 'sel', v: 'turnos', op: [['turnos', 'Por turnos'], ['lento', 'Un hilo lento'], ['azar', 'Al azar'], ['manual', 'A mano']] },
      { id: 'lento', t: 'Hilo lento', tipo: 'num', v: 2, min: 1, max: 4 },
      { id: 'semilla', t: 'Semilla del azar', tipo: 'num', v: 1, min: 0, max: 1000000 },
    ], () => { casos.soltar(); orden = []; calcula(); });
    const casos = AE.casos(CASOS_BAR, c => { P.poner({ ...BASE_B, ...c.c }); nota.textContent = c.nota; orden = []; calcula(); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), res = h('div.cifras'), hil = h('div.estado-hilos'), codigo = h('div.codigo'), relato = h('div.panel.relato', { 'aria-live': 'polite' }), manual = h('div.fila'), final = h('div', { 'aria-live': 'polite' });
    const pasos = AE.pasos({ nombre: 'Paso', alCambiar: pinta });
    let R = null, c = null, orden = [];
    function calcula(alFinal) {
      try {
        const fuera = {};
        if (P.el.plan.value !== 'lento') fuera.lento = '1';
        if (P.el.plan.value !== 'azar') fuera.semilla = '1';
        c = leerSin(P, fuera); c.np = +c.np; c.rondas = +c.rondas; c.orden = orden;
        R = mp.barrera(c);
        AE.vaciar(err); vista.classList.remove('oculto'); manual.classList.toggle('oculto', c.plan !== 'manual');
        AE.vaciar(manual, c.plan === 'manual' && [Array.from({ length: c.np }, (_, i) => h('button.mini', { type: 'button', disabled: R.fin !== 'pausa' || R.hilos[i].fin, onclick: () => { orden.push(i + 1); calcula(true); } }, `Avanza H${i + 1}`)), h('button.mini', { type: 'button', onclick: () => { orden = []; calcula(); } }, 'Reiniciar')]);
        pasos.fijar(R.pasos.length, alFinal ? R.pasos.length : 0);
      } catch (e) { R = null; fallo(err, vista, e); }
    }
    function pinta(t) {
      if (!R) return;
      const u = t ? R.pasos[t - 1] : null, inv = c.tipo === 'inversion';
      const hs = u ? u.hilos : Array.from({ length: c.np }, () => ({ pc: 0, ronda: 1, local: null, flocal: 0, fin: false }));
      AE.vaciar(codigo, COD_BAR[c.tipo].map((l, i) => { const aqui = hs.map((x, j) => !x.fin && x.pc === i ? 'H' + (j + 1) : null).filter(Boolean); return h('div' + (aqui.length ? '.on' : ''), h('b', aqui.join(' ')), l.replace('META', c.compara === 'np' ? 'np' : 'np - 1')); }));
      AE.vaciar(hil,
        h('div', h('b', 'Compartido'), h('div', `llegados = ${u ? u.contador : 0}`), h('div', `bandera = ${u ? u.flag : 0}`), h('div', `cerrojo m: ${u && u.duena !== null ? 'H' + (u.duena + 1) : 'libre'}`)),
        hs.map((x, j) => h('div', h('b', `H${j + 1}`), h('div', x.fin ? 'ha terminado' : `vuelta ${x.ronda}`), h('div', `puesto = ${x.local === null ? '—' : x.local}`), inv && h('div', `mi_sentido = ${x.flocal}`))));
      AE.vaciar(relato, !u ? h('p', c.plan === 'manual' ? 'Pulsa los botones para avanzar un hilo cada vez.' : 'Pulsa Siguiente y sigue en qué línea está cada hilo.') : h('p', h('b', `H${u.hilo + 1}, vuelta ${u.ronda}: `), u.txt + '.'));
      const acaba = t === R.pasos.length;
      AE.vaciar(res, !acaba ? h('p.nota', `Con esta comparación, el último es el que recibe puesto = ${R.meta}.`) : AE.cifra(R.rondasHechas.join(' · '), `vueltas completadas (${R.rondasHechas.map((_, i) => 'H' + (i + 1)).join(' · ')})`, true));
      AE.vaciar(final, !acaba ? null : R.fin === 'fin' ? h('div.panel', h('b', 'Todos terminan. '), `Las ${c.rondas} vueltas se completan y nadie se adelanta.`)
        : R.fin === 'bloqueo' ? h('div.error', { role: 'alert' }, 'Interbloqueo: nadie puede avanzar. Todos los que quedan esperan una bandera que ya nadie va a cambiar.')
          : R.fin === 'pausa' ? h('p.nota', 'Sigue avanzando hilos.') : h('p.nota', 'Simulación cortada a los 400 pasos.'));
    }
    AE.poner(vista, res, manual, pasos.caja, relato, final, h('div.dos', codigo, hil));
    AE.poner(el, h('h2', 'Barreras'), h('p', 'Los np hilos llaman a la barrera varias veces dentro de un bucle. Avanza instrucción a instrucción (L5_5 · 4 y 5).'), casos.caja, nota, P.caja, err, vista);
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ── 7. Ocurre-antes ── */
  const RLX = { relaxed: 'rlx', acquire: 'acq', release: 'rel', acq_rel: 'acq_rel', seq_cst: 'sc' };
  const etiqueta = e => { const o = e.o ? ' · ' + RLX[e.o] : ''; return e.k === 'W' ? `${e.x} = ${e.wv}${o}` : e.k === 'R' ? `lee ${e.x} → ${e.rv}${o}` : `${e.x}++ ${e.rv}→${e.wv}${o}`; };
  /** Grafo de una ejecución. ver: 0 solo operaciones, 1 orden del programa, 2 sincroniza-con, 3 carreras */
  let nGrafo = 0;
  S.grafo = function (R, ej, ver = 3) {
    const uid = 'g' + (++nGrafo), E = ej.eventos, nH = R.hilos.length, hayMain = E.some(e => !e.init && e.t === nH), cols = nH + (hayMain ? 1 : 0);
    const AN = 206, AL = 62, W = cols * AN + 8;
    const fila = [];
    const visibles = E.map((e, i) => i).filter(i => !E[i].init);
    const previos = i => visibles.filter(j => (E[j].t === E[i].t && j < i) || ej.sw.some(([a, b]) => a === j && b === i) || (E[i].t === nH && E[j].t !== nH));
    const altura = i => fila[i] != null ? fila[i] : (fila[i] = previos(i).reduce((m, j) => Math.max(m, altura(j) + 1), 0));
    visibles.forEach(altura);
    const H = (Math.max(0, ...visibles.map(i => fila[i])) + 1) * AL + 44;
    const x = i => 4 + E[i].t * AN + AN / 2, y = i => 50 + fila[i] * AL;
    const punta = (id, cl) => sv('marker', { id, class: cl, viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 9, markerHeight: 9, markerUnits: 'userSpaceOnUse', orient: 'auto' }, sv('path', { d: 'M0,0 L8,4 L0,8 z' }));
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, style: `width:100%;max-width:${W}px;min-width:${Math.round(W * 0.84)}px;height:auto`, role: 'img', 'aria-label': 'Grafo de ocurre-antes' }, sv('defs', {}, punta(uid, ''), punta(uid + 'v', 'v')));
    for (let t = 0; t < cols; t++) svg.append(sv('text', { class: 'cab-hilo', x: 4 + t * AN + AN / 2, y: 14 }, t === nH ? 'Tras join' : `Hilo ${t + 1}`));
    if (ver >= 1) visibles.forEach(i => { const j = visibles.find(k => k > i && E[k].t === E[i].t); if (j != null) svg.append(sv('path', { class: 'sb', d: `M${x(i)} ${y(i) + 17} L${x(j)} ${y(j) - 18}`, 'marker-end': `url(#${uid})` })); });
    if (ver >= 2) ej.sw.forEach(([a, b]) => { const d = x(b) > x(a) ? 1 : -1, x1 = x(a) + d * 80, x2 = x(b) - d * 82; svg.append(sv('path', { class: 'sw', d: `M${x1} ${y(a) + 6} C${x1 + d * 30} ${y(a) + 14} ${x2 - d * 30} ${y(b) - 14} ${x2} ${y(b) - 4}`, 'marker-end': `url(#${uid}v)` })); });
    const malas = new Set(ver >= 3 ? ej.carreras.flat() : []);
    if (ver >= 3) ej.carreras.forEach(([a, b]) => svg.append(sv('path', { class: 'race', d: `M${x(a)} ${y(a)} Q${(x(a) + x(b)) / 2} ${(y(a) + y(b)) / 2 + 36} ${x(b)} ${y(b)}` })));
    visibles.forEach(i => svg.append(sv('rect', { x: x(i) - 80, y: y(i) - 17, width: 160, height: 34, rx: 6, class: malas.has(i) ? 'mala' : null }), sv('text', { x: x(i), y: y(i) }, etiqueta(E[i]))));
    return h('div.grafo.rueda', svg);
  };
  S.relaciones = function (R, ej) {
    const E = ej.eventos, q = i => E[i].t === R.hilos.length ? 'tras join' : `hilo ${E[i].t + 1}`;
    const pares = [];
    for (let a = 0; a < E.length; a++) for (let b = a + 1; b < E.length; b++) if (!E[a].init && !E[b].init && E[a].x === E[b].x && !R.atomicas.has(E[a].x) && E[a].t !== E[b].t && (E[a].k === 'W' || E[b].k === 'W')) {
      const [p, s] = ej.hb[b][a] ? [b, a] : [a, b];
      pares.push({ mal: !ej.hb[p][s], txt: ej.hb[p][s] ? `«${etiqueta(E[p])}» (${q(p)}) ocurre antes que «${etiqueta(E[s])}» (${q(s)}).` : `«${etiqueta(E[p])}» (${q(p)}) y «${etiqueta(E[s])}» (${q(s)}) no están ordenadas: carrera de datos.` });
    }
    return { sw: ej.sw.map(([a, b]) => `«${etiqueta(E[a])}» (${q(a)}) sincroniza-con «${etiqueta(E[b])}» (${q(b)}).`), pares };
  };

  // Programas reescritos con nombres propios: dato, listo, paso…
  const E55 = { atomicas: 'dato listo veces', h: ['dato.store(true);\nlisto.store(true);', 'while (!listo.load()) {}\nif (dato.load()) veces.fetch_add(1);'], despues: 'print veces;' };
  const p5 = (e, l) => ({ atomicas: 'x paso', h: [`dato = 1;\nx.store(1, ${e});\npaso.store(2, ${e});`, `while (paso.load(${l}) != 2) {}\ndato = 2;\nwhile (x.load(${l}) != 1) {}\npaso.store(3, ${e});`, `while (paso.load(${l}) != 3) {}\nprint x, paso, dato;`] });
  const c13 = (e, l) => ({ atomicas: 'listo', h: [`dato = 5;\nlisto.store(1, ${e});\nextra = 8;`, `while (listo.load(${l}) < 1) {}\nprint extra, dato;`] });
  const CASOS_OA = S.casosOA = [
    { id: 'l55', t: 'L5_5 · 12', atomicas: 'listo', h: ['dato = 7;\nlisto.store(true);', 'while (!listo.load()) {}\nprint dato;'], nota: 'El escritor y el lector de la diapositiva. Sin orden explícito todo es seq_cst.' },
    { id: 'e55', t: 'E5_5 · ej. 1 y Junio 2025 · P4 a', ...E55, nota: 'dato, listo y veces son val1, val2 y count. El if se cumple siempre.' },
    { id: 'jun25b', t: 'Junio 2025 · P4 b', atomicas: 'dato listo veces', h: ['dato.store(true, relaxed);\nlisto.store(true, release);', 'while (!listo.load(acquire)) {}\nif (dato.load(relaxed)) veces.fetch_add(1, relaxed);'], despues: 'print veces;', nota: 'Solo listo necesita release y acquire. Cámbialos a relaxed y mira la salida.' },
    { id: 'e55b', t: 'E5_5 · ej. 2', atomicas: 'x paso', h: ['x.store(1);\npaso.store(2);', 'while (paso.load() != 2) {}\nwhile (x.load() != 1) {}\npaso.store(3);', 'while (paso.load() != 3) {}\nprint x, paso;'], nota: 'x y paso son a y b. El boletín antiguo dice (1, 2) y es (1, 3).' },
    { id: 'ene25a', t: 'Enero 2025 · P5 a', ...p5('relaxed', 'relaxed'), nota: 'x, paso y dato son a, b y c. Todo relajado: busca las dos escrituras de dato.' },
    { id: 'ene25b', t: 'Enero 2025 · P5 b', ...p5('seq_cst', 'seq_cst'), nota: 'Los mismos hilos con consistencia secuencial.' },
    { id: 'ene25c', t: 'Enero 2025 · P5 c', ...p5('release', 'acquire'), nota: 'Basta release en las escrituras y acquire en las esperas.' },
    { id: 'ene26', t: 'Enero 2026 · C13', ...c13('release', 'acquire'), nota: 'listo, dato y extra son n, x y z. extra se escribe después de publicar.' },
    { id: 'ene26b', t: 'Enero 2026 · C13.2', ...c13('seq_cst', 'seq_cst'), nota: 'Subir a seq_cst no quita la carrera.' },
    { id: 'e531', t: 'E5_3 · ej. 1 corregido', atomicas: 'listo', h: ['dato = 5;\nextra = 8;\nlisto.store(1);', 'while (listo < 1) {}\nprint extra, dato;'], nota: 'Con extra escrita antes de publicar, se imprime 8, 5.' },
    { id: 'e533', t: 'E5_3 · ej. 3', ...{ atomicas: 'x paso', h: ['dato = 1;\nx.store(1);\npaso.store(2);', 'while (paso.load() != 2) {}\ndato = 2;\nwhile (x.load() != 1) {}\npaso.store(3);', 'while (paso.load() != 3) {}\nprint x, paso, dato;'] }, nota: 'Como C11 son seq_cst: 1, 3, 2. El enunciado habla de una máquina weak, y esa lectura da otra respuesta (mira Avisos).' },
  ];
  S.ocurre = function (el) {
    const sucio = () => { casos.soltar(); reinicia(); };
    const atom = h('input.mono', { id: 'oa-atom', autocomplete: 'off', spellcheck: 'false', oninput: sucio });
    const areas = [1, 2, 3].map(i => area('oa-h' + i, `Hilo ${i}`, 4, sucio));
    const despues = area('oa-join', 'Después de join (opcional)', 2, sucio);
    const ordenes = h('div.hilos');
    const casos = AE.casos(CASOS_OA, c => { atom.value = c.atomicas; areas.forEach((a, i) => poner(a, c.h[i] || '', 3)); poner(despues, c.despues || '', 2); nota.textContent = c.nota; reinicia(); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), grafo = h('div'), relato = h('div.panel.relato', { 'aria-live': 'polite' }), elegir = h('div.fila');
    const pasos = AE.pasos({ nombre: 'Paso', alCambiar: pinta });
    let R = null, ej = 0;
    const atomicas = () => new Set(atom.value.split(/[\s,;]+/).filter(Boolean));
    const todas = () => [...areas, despues];
    function selectores() {
      AE.vaciar(ordenes);
      const A = atomicas();
      todas().forEach((a, i) => {
        let ss;
        try { ss = mp.sentencias(a.t.value, A, i < 3 ? `Hilo ${i + 1}` : 'Después de join'); } catch (e) { return; }
        const filas = [];
        const sel = (obj, tipo, txt) => {
          const x = h('select', { 'aria-label': `Orden de ${txt}, ${i < 3 ? 'hilo ' + (i + 1) : 'tras join'}`, onchange: () => { obj.o = x.value; const lineas = ss.map(q => mp.formato(q, A)).join('\n'); casos.soltar(); poner(a, lineas, 3); reinicia(); } }, mp.ORDENES[tipo].map(o => h('option', { value: o }, o)));
          x.value = obj.o; filas.push(h('label', txt, x));
        };
        const op = s => {
          if (!s.x || !A.has(s.x)) return;
          if (s.k === 'st') sel(s, 'escritura', `${s.x}.store`); else if (s.k === 'rmw') sel(s, 'rmw', `${s.x}.fetch_add`); else sel(s, 'carga', `${s.x}.load`);
        };
        ss.forEach(s => {
          if (s.k !== 'if') return op(s);
          if (A.has(s.cond.x)) sel(s.cond, 'carga', `if (${s.cond.x}.load)`);
          op(s.cuerpo);
        });
        if (filas.length) ordenes.append(h('div', h('b', i < 3 ? `Órdenes del hilo ${i + 1}` : 'Órdenes tras join'), h('div.ordenes', filas)));
      });
    }
    function todoA(esc, lec, rmw) {
      const A = atomicas();
      try {
        todas().forEach((a, i) => {
          const ss = mp.sentencias(a.t.value, A, `Hilo ${i + 1}`); if (!ss.length) return;
          const pon = s => { if (!s.x || !A.has(s.x)) return; s.o = s.k === 'st' ? esc : s.k === 'rmw' ? rmw : lec; };
          ss.forEach(s => { if (s.k === 'if') { if (A.has(s.cond.x)) s.cond.o = lec; pon(s.cuerpo); } else pon(s); });
          poner(a, ss.map(q => mp.formato(q, A)).join('\n'), 3);
        });
        casos.soltar(); reinicia();
      } catch (e) { AE.vaciar(err, h('div.error', { role: 'alert' }, e.message)); }
    }
    function reinicia() { R = null; selectores(); AE.vaciar(err); vista.classList.add('oculto'); }
    function calcula() {
      try {
        R = mp.ocurre({ atomicas: atom.value, hilos: areas.map(a => a.t.value).filter(t => t.trim()), despues: despues.t.value });
        AE.vaciar(err); ej = 0;
        if (R.sinFin) { vista.classList.add('oculto'); AE.vaciar(err, h('div.error', { role: 'alert' }, 'Ninguna ejecución termina: hay un bucle que espera un valor que nadie puede escribir.')); return; }
        vista.classList.remove('oculto');
        AE.vaciar(elegir, !R.ub && R.salidas.length > 1 && [h('span.nota', 'Ejecución que se dibuja:'), R.salidas.map((s, i) => h('button.mini', { type: 'button', 'aria-pressed': String(i === 0), onclick: e => { ej = i; elegir.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); pinta(pasos.t); } }, `la que da ${s.clave}`))]);
        pasos.fijar(4, 0);
      } catch (e) { R = null; fallo(err, vista, e); }
    }
    function pinta(t) {
      if (!R) return;
      const e = R.ub ? R.ejecCarrera : R.salidas[ej].ejec, rel = S.relaciones(R, e);
      AE.vaciar(grafo, S.grafo(R, e, Math.min(3, t)));
      const txt = [
        [h('b', 'Las operaciones. '), R.ub ? 'Se dibuja una ejecución posible en la que hay un problema.' : 'Se dibuja una ejecución posible.', ' Di qué flechas pondrías.'],
        [h('b', '1. Orden del programa. '), 'Dentro de un hilo, cada operación ocurre antes que la siguiente (flechas grises).'],
        [h('b', '2. Sincroniza-con. '), rel.sw.length ? h('ul', rel.sw.map(s => h('li', s))) : 'No hay ninguna: hace falta una escritura release (o más fuerte) leída con acquire (o más fuerte).'],
        [h('b', '3. Variables no atómicas. '), rel.pares.length ? h('ul', rel.pares.map(p => h('li', p.txt))) : 'Ningún par de hilos accede a la vez a una variable normal con escritura.'],
        [h('b', '4. Salida. '), R.ub ? h('span', { id: 'oa-salida' }, `Comportamiento indefinido: hay carrera de datos sobre ${[...new Set(R.carreras.map(c => c.x))].join(', ')}. No se puede asegurar nada.`)
          : h('span', { id: 'oa-salida' }, `${R.imprime ? 'Puede imprimir' : 'Registros al final (' + R.claves.join(', ') + ')'}: ${R.salidas.map(s => `(${s.clave})`).join(' o ')}. ${R.salidas.length === 1 ? 'Es el único resultado posible.' : ''}`)],
      ][t];
      AE.vaciar(relato, h('p', txt));
    }
    AE.poner(vista, elegir, grafo, pasos.caja, relato, h('p.leyenda', h('span', { style: '--c:var(--gris)' }, 'ordenado antes'), h('span', { style: '--c:var(--bien)' }, 'sincroniza-con'), h('span', { style: '--c:var(--mal)' }, 'carrera de datos')));
    AE.poner(el, h('h2', 'Ocurre-antes y órdenes de memoria'), h('p', 'Elige el orden de cada operación atómica. El simulador calcula sincroniza-con, ocurre-antes, las carreras y lo que se puede imprimir.'),
      casos.caja, nota,
      h('label.texto', { for: 'oa-atom' }, 'Variables atómicas (las demás son normales)', atom),
      h('div.hilos', areas.map(a => a.caja), despues.caja),
      h('details', h('summary', 'Cambiar los órdenes de memoria'), h('div.fila', h('span.nota', 'Todo a:'), h('button.mini', { type: 'button', onclick: () => todoA('relaxed', 'relaxed', 'relaxed') }, 'relaxed'), h('button.mini', { type: 'button', onclick: () => todoA('release', 'acquire', 'acq_rel') }, 'release / acquire'), h('button.mini', { type: 'button', onclick: () => todoA('seq_cst', 'seq_cst', 'seq_cst') }, 'seq_cst')), ordenes),
      h('div.fila', h('button.pri', { type: 'button', onclick: calcula }, 'Calcular las relaciones')), err, vista);
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  S.lista = [
    ['msi', 'Espionaje MSI', 'Estados, valores y mensajes'],
    ['directorio', 'Directorio', 'Lista de nodos y mensajes'],
    ['trafico', 'Invalidar o actualizar', 'Tráfico con costes propios'],
    ['consistencia', 'Consistencia', 'Todos los intercalados'],
    ['cerrojos', 'Cerrojos', 'T&S, T&T&S, LL/SC, etiquetas'],
    ['barreras', 'Barreras', 'Por qué falla la simple'],
    ['ocurre', 'Ocurre-antes', 'Órdenes de memoria y carreras'],
  ];
})(globalThis);
