/* Pantallas del simulacro: inicio, examen (o repaso sin tiempo), resultados y avisos. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, f = AE.fmt, B = AE.banco08, E = AE.m.ex08;
  const K = { actual: 'sim08.actual', entregas: 'sim08.entregas', repaso: 'sim08.repaso', latido: 'sim08.latido', mejor: 'sim08.mejor' };
  const MIN = 60000;

  let guardaBien = true;
  try { localStorage.setItem('ae.sim08.prueba', '1'); localStorage.removeItem('ae.sim08.prueba'); } catch (e) { guardaBien = false; }

  /* ── estado ── */
  let actual = null, entregas = {}, repasos = {}, vista = null; // vista: lo que hay en pantalla y necesita el reloj
  // «id» distingue un examen de otro: «inicio» puede moverse si se atrasa el reloj del equipo
  const valido = s => s && (s.modelo === 'mezcla' ? s.version > 0 : s.modelo in B.MODELOS) && s.id && s.inicio > 0 && s.dur > 0 && s.resp;
  function cargar() {
    if (!guardaBien) return; // sin almacenamiento, la única copia es la de memoria
    actual = AE.leer(K.actual, null);
    if (!valido(actual)) actual = null;
    entregas = AE.leer(K.entregas, {});
    repasos = AE.leer(K.repaso, {});
    const l = AE.leer(K.latido, null);
    if (actual && l && l.id === actual.id) actual.ult = Math.max(actual.ult || 0, l.ult);
  }
  /** Guarda el examen en curso. Si en otra pestaña ya se ha entregado o descartado, no lo resucita. */
  function guardar(nuevo) {
    if (!actual) return false;
    if (!nuevo && guardaBien) {
      const otro = AE.leer(K.actual, null);
      if (!otro || otro.id !== actual.id) { cargar(); setTimeout(repinta); return false; }
    }
    const { ult, ...resto } = actual;
    AE.guardar(K.actual, resto);
    if (ult != null) AE.guardar(K.latido, { id: actual.id, ult });
    return true;
  }
  const olvida = () => { actual = null; try { localStorage.removeItem('ae.' + K.actual); localStorage.removeItem('ae.' + K.latido); } catch (e) { /* sin almacenamiento */ } };
  const repinta = () => dispatchEvent(new HashChangeEvent('hashchange'));
  const ve = r => { if (location.hash === '#' + r) repinta(); else location.hash = r; };

  let mejorMemoria = {};
  const mejores = () => mejorMemoria = guardaBien ? AE.leer(K.mejor, {}) : mejorMemoria;
  const nombre = s => s.modelo === 'mezcla' ? `Mezcla n.º ${s.version}` : B.MODELOS[s.modelo].t;
  const memoQ = {};
  const cuestiones = s => {
    if (s.modelo !== 'mezcla') return B.modelo(s.modelo);
    return memoQ[s.version] || (memoQ[s.version] = B.mezcla(s.version).cuestiones);
  };
  const pts = x => `${f(x, 3)} ${x === 1 ? 'punto' : 'puntos'}`;
  const duracion = ms => { const t = Math.round(ms / 1000), hh = Math.floor(t / 3600), mm = Math.floor(t % 3600 / 60); return (hh ? `${hh} h ` : '') + `${mm} min${!hh && mm < 1 ? ` ${t % 60} s` : ''}`; };

  /* ── reloj: cuenta tiempo real desde la hora de inicio ── */
  function entregar(porTiempo) {
    if (!actual) return;
    const s = actual, ahora = Date.now(), tope = s.dur * MIN;
    const usado = porTiempo ? tope : Math.min(tope, E.gastado(s, ahora));
    const enPausa = (s.pausado || 0) + (s.pausaDesde != null ? ahora - s.pausaDesde : 0);
    const e = { ...s, entregado: porTiempo ? Math.min(ahora, s.inicio + (s.pausado || 0) + tope) : ahora, usado, enPausa, porTiempo: !!porTiempo, pausaDesde: null };
    const nota = E.examen(cuestiones(s), s.resp).nota;
    if (guardaBien) entregas = AE.leer(K.entregas, {});
    entregas[s.modelo] = e;
    AE.guardar(K.entregas, entregas);
    const mejor = mejores();
    mejor[s.modelo] = Math.max(mejor[s.modelo] || 0, nota);
    AE.guardar(K.mejor, mejor);
    AE.progreso.marcar('ej-' + s.modelo, nota);
    olvida();
    document.querySelectorAll('dialog').forEach(d => d.remove());
    ve('resultados-' + s.modelo);
  }

  function tic() {
    if (!actual) return;
    const ahora = Date.now();
    if (actual.pausaDesde == null) {
      const corregido = E.atraso(actual, ahora);
      if (corregido !== actual) { Object.assign(actual, corregido); guardar(); } // en el mismo objeto: la hoja lo tiene a mano
      actual.ult = ahora;
      AE.guardar(K.latido, { id: actual.id, ult: ahora });
      if (E.queda(actual, ahora) <= 0) { entregar(true); return; }
    }
    if (vista && vista.reloj) vista.reloj();
  }

  /* ═════════════ casillas ═════════════ */
  const hash = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };
  function opciones(c, semilla) {
    if (c.orden) return c.op;
    const r = AE.azar(hash(semilla)), v = [...c.op];
    for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
    return v;
  }
  function entrada(c, clave, ctx, enTabla) {
    const id = 'r-' + clave, semilla = `${ctx.semilla}/${ctx.q.id}/${c.conj || clave}`;
    let e;
    if (c.op) {
      e = h('select', { id }, h('option', { value: '' }, enTabla ? '…' : 'Elige…'), opciones(c, semilla).map(([v, t]) => h('option', { value: v }, t)));
    } else e = h('input', { id, autocomplete: 'off', spellcheck: 'false', autocapitalize: 'none', inputmode: typeof c.r === 'number' && !c.tasa ? 'decimal' : null, size: enTabla ? 7 : null });
    if (enTabla) e.setAttribute('aria-label', c.t);
    e.value = ctx.resp[clave] == null ? '' : ctx.resp[clave];
    e.addEventListener(c.op ? 'change' : 'input', () => ctx.pone(clave, e.value));
    return e;
  }

  /** Una casilla suelta con su etiqueta. Las opciones largas no caben en un desplegable: van como botones. */
  function campoNodo(c, clave, ctx) {
    const largo = c.op ? Math.max(...c.op.map(o => o[1].length)) : 0;
    if (largo > 44 && !c.conj) {
      return h('fieldset.larga', { id: 'r-' + clave }, h('legend', c.t),
        opciones(c, `${ctx.semilla}/${ctx.q.id}/${clave}`).map(([v, t]) => h('label.op', h('input', { type: 'radio', name: 'r-' + clave, value: v, checked: ctx.resp[clave] === String(v), onchange: () => ctx.pone(clave, String(v)) }), h('span', t))));
    }
    const e = entrada(c, clave, ctx), eco = h('small.eco');
    const repite = () => { eco.textContent = largo > 30 && e.value ? (c.op.find(o => String(o[0]) === e.value) || [])[1] || '' : ''; };
    if (c.op) { e.addEventListener('change', repite); repite(); }
    return h('label' + (largo > 44 ? '.entera' : largo > 26 ? '.media' : ''), { for: 'r-' + clave }, c.t + (c.u ? ` (${c.u})` : ''), e, c.op && eco);
  }

  function parteNodo(p, n, ctx) {
    const clave = `${ctx.q.id}.${n}`, cab = p.t ? h('h4', p.t, ' ', h('span.pts', pts(p.puntos))) : null;
    let cuerpo;
    if (p.campos) cuerpo = h('div.resp', p.campos.map((c, i) => campoNodo(c, `${clave}.${i}`, ctx)));
    else if (p.tabla) cuerpo = tablaNodo(p.tabla, clave, ctx);
    else cuerpo = cronoNodo(p.crono, clave, ctx);
    return h('section.parte', { 'data-p': n }, cab, cuerpo);
  }

  function tablaNodo(t, clave, ctx) {
    return h('div.rueda', { tabindex: '0', role: 'region', 'aria-label': 'Tabla para rellenar' }, h('table.llena',
      h('thead', h('tr', t.cab.map(c => h('th', { scope: 'col' }, c)))),
      h('tbody', t.filas.map((fi, i) => h('tr', h('th', { scope: 'row' }, fi.t), fi.celdas.map((c, j) => c ? h('td', { 'data-k': `${clave}.${i}_${j}` }, entrada(c, `${clave}.${i}_${j}`, ctx, true)) : h('td.fija', String(fi.fija[j]))))))));
  }

  function cronoNodo(cr, clave, ctx) {
    const C = AE.cronoHueco(cr.filas.map(t => ({ texto: t, celdas: {} })), { n: cr.n });
    const xs = C.caja.querySelectorAll('input');
    xs.forEach((e, k) => {
      const fi = Math.floor(k / cr.n), c = k % cr.n + 1, kk = `${clave}/${fi},${c}`;
      e.id = 'r-' + kk;
      if (cr.dadas.includes(fi)) { e.value = cr.sol[0][`${fi},${c}`] || ''; e.disabled = true; return; }
      e.value = ctx.resp[kk] || '';
      e.addEventListener('input', () => ctx.pone(kk, e.value));
    });
    return C.caja;
  }

  /** Enunciado y casillas de una cuestión. Nada de lo que pinta depende de la respuesta correcta. */
  const enunciado = q => q.enun.map(x => typeof x === 'function' ? x() : h('p', { html: AE.md(x).replace(/\n/g, '<br>') }));
  function cuestionNodo(q, ctx) {
    return h('article.cuestion', { id: 'q-' + q.id },
      h('h3', { tabindex: '-1' }, q.etq, ' ', h('span.pts', pts(q.puntos))),
      h('div.enun', enunciado(q)),
      q.partes.map((p, n) => parteNodo(p, n, { ...ctx, q })));
  }

  /* ═════════════ examen y repaso ═════════════ */
  const ESTADO = { blanco: ['○', 'en blanco'], medias: ['◐', 'a medias'], hecha: ['●', 'respondida'] };
  function examen(el, sub) {
    const rep = sub.startsWith('repaso-') ? sub.slice(7) : null;
    if (rep) return repaso(el, rep);
    cargar();
    if (actual && actual.pausaDesde == null && E.queda(actual, Date.now()) <= 0) { setTimeout(() => entregar(true)); return; }
    if (!actual) {
      AE.poner(el, h('h2', 'Examen'), h('p', 'No hay ningún examen en marcha.'), h('p', h('a.boton.pri', { href: '#inicio' }, 'Elegir un modelo')));
      return;
    }
    if (actual.pausaDesde != null) {
      const queda = E.queda(actual, Date.now());
      AE.poner(el, h('div.pausa', h('h2', 'Examen en pausa'), h('p', `${nombre(actual)}. El reloj está parado. ${actual.ocultaReloj ? '' : `Quedan ${E.reloj(queda)}.`}`), h('p', 'Las preguntas no se ven mientras dura la pausa. Los resultados dirán que la has usado.'),
        h('button.pri', { type: 'button', id: 'seguir', onclick: () => { actual = E.seguir(actual, Date.now()); actual.ult = Date.now(); guardar(); repinta(); } }, 'Seguir con el examen')));
      return;
    }
    return hoja(el, actual, {
      guarda: guardar,
      barra: barraExamen,
      pie: null,
    });
  }

  /** La hoja de examen: navegación entre cuestiones y la cuestión elegida */
  function hoja(el, s, op) {
    const qs = cuestiones(s), nav = h('nav.indice', { 'aria-label': 'Cuestiones' }), zona = h('div'), cuenta = h('span.cuenta');
    let actualQ;
    const botones = qs.map((q, i) => h('button', { type: 'button', onclick: () => ir(i, true) }, h('b', q.id && q.etq.replace('Cuestión ', 'C').replace('Problema ', 'P')), h('i', { 'aria-hidden': 'true' }), h('small', f(q.puntos, 2))));
    function estado(i) {
      const q = qs[i], e = E.estado(q, s.resp), marca = !!s.marcas[q.id], b = botones[i];
      b.dataset.estado = e; b.classList.toggle('marcada', marca);
      b.querySelector('i').textContent = ESTADO[e][0] + (marca ? ' ⚑' : '');
      b.setAttribute('aria-label', `${q.etq}, ${pts(q.puntos)}, ${ESTADO[e][1]}${marca ? ', marcada para revisar' : ''}`);
      i === s.actual ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current');
      const n = qs.filter(x => E.estado(x, s.resp) === 'hecha').length;
      cuenta.textContent = `${nombre(s)} · ${n} de ${qs.length} respondidas`;
    }
    const ctx = {
      semilla: s.modelo === 'mezcla' ? s.version : s.inicio,
      resp: s.resp,
      pone: (k, v) => {
        if (s === actual && E.queda(s, Date.now()) <= 0 && s.pausaDesde == null) { entregar(true); return; }
        v === '' ? delete s.resp[k] : s.resp[k] = v;
        op.guarda(); estado(s.actual);
        if (actualQ) actualQ();
      },
    };
    function ir(i, foco) {
      const antes = s.actual;
      s.actual = Math.max(0, Math.min(qs.length - 1, i));
      if (s.actual !== antes) op.guarda();
      const q = qs[s.actual], n = cuestionNodo(q, ctx);
      const marca = h('input', { type: 'checkbox', checked: !!s.marcas[q.id], onchange: () => { marca.checked ? s.marcas[q.id] = true : delete s.marcas[q.id]; op.guarda(); estado(s.actual); } });
      const extra = op.pie ? op.pie(q, n) : null;
      actualQ = extra && extra.limpia;
      AE.vaciar(zona, n, extra && extra.caja,
        h('div.fila.sep.mueve', h('button', { type: 'button', disabled: s.actual === 0, onclick: () => ir(s.actual - 1, true) }, '◀ Anterior'),
          h('label.casilla', marca, 'Marcar para revisar'),
          h('button', { type: 'button', disabled: s.actual === qs.length - 1, onclick: () => ir(s.actual + 1, true) }, 'Siguiente ▶')));
      qs.forEach((x, j) => estado(j));
      if (foco) { const t = n.querySelector('h3'); t.focus({ preventScroll: true }); n.scrollIntoView(); }
    }
    s.actual = Math.max(0, Math.min(qs.length - 1, s.actual || 0));
    s.marcas = s.marcas || {};
    const barra = op.barra(s, qs, cuenta);
    AE.poner(el, barra.caja, !guardaBien && h('div.error', { role: 'alert' }, 'Este navegador no deja guardar. Si recargas o cierras la página, se pierden las respuestas.'), barra.avisos, nav, zona);
    AE.poner(nav, botones);
    ir(s.actual);
    if (barra.reloj) { vista = barra; barra.reloj(); }
    return () => { vista = null; document.querySelectorAll('dialog').forEach(d => d.remove()); };
  }

  function barraExamen(s, qs, cuenta) {
    const reloj = h('output.reloj', { id: 'reloj', 'aria-label': 'Tiempo que queda', 'aria-live': 'off' }), avisos = h('div', { 'aria-live': 'polite', id: 'avisos-tiempo' });
    const oculta = h('button.mini', { type: 'button', id: 'ocultar', onclick: () => { actual.ocultaReloj = !actual.ocultaReloj; guardar(); pinta(); } });
    const aviso = (m, texto) => AE.vaciar(avisos, h('div.aviso', { 'data-aviso': m }, h('b', texto), ' ', h('button.mini', { type: 'button', onclick: () => { actual.avisado = { ...actual.avisado, [m]: true }; guardar(); AE.vaciar(avisos); } }, 'Vale')));
    let puesto = null;
    function pinta() {
      if (!actual) return;
      const q = E.queda(actual, Date.now());
      reloj.textContent = actual.ocultaReloj ? 'Reloj oculto' : E.reloj(q);
      reloj.classList.toggle('poco', !actual.ocultaReloj && q <= 10 * MIN);
      reloj.classList.toggle('tapado', !!actual.ocultaReloj);
      oculta.textContent = actual.ocultaReloj ? 'Ver reloj' : 'Ocultar';
      oculta.setAttribute('aria-label', actual.ocultaReloj ? 'Ver el reloj' : 'Ocultar el reloj');
      const m = q <= 10 * MIN ? 10 : q <= 30 * MIN ? 30 : null;
      if (m && puesto !== m && !(actual.avisado || {})[m]) { puesto = m; aviso(m, `Quedan menos de ${m} minutos.`); }
    }
    const caja = h('div.barra', h('div.fila', reloj, oculta), cuenta,
      h('div.fila', h('button.mini', { type: 'button', id: 'pausa', onclick: () => { actual = E.pausar(actual, Date.now()); guardar(); repinta(); } }, 'Pausa'),
        h('button.pri.mini', { type: 'button', id: 'entregar', onclick: () => confirmar(qs) }, 'Entregar')));
    return { caja, avisos, reloj: pinta };
  }

  function confirmar(qs) {
    const s = actual, n = e => qs.filter(q => E.estado(q, s.resp) === e).length, marcadas = qs.filter(q => (s.marcas || {})[q.id]).length;
    const d = h('dialog', { 'aria-labelledby': 'conf-t' },
      h('h3', { id: 'conf-t' }, '¿Entregar el examen?'),
      h('p', { id: 'conf-cuenta' }, `En blanco: ${n('blanco')}. A medias: ${n('medias')}. Respondidas: ${n('hecha')}.${marcadas ? ` Marcadas para revisar: ${marcadas}.` : ''}`),
      h('p', 'Después de entregar no podrás cambiar nada.'),
      h('div.fila', h('button.pri', { type: 'button', id: 'conf-si', onclick: () => entregar(false) }, 'Entregar definitivamente'), h('button', { type: 'button', id: 'conf-no', onclick: () => d.close() }, 'Seguir con el examen')));
    d.addEventListener('close', () => { d.remove(); const b = document.getElementById('entregar'); if (b) b.focus(); });
    document.body.append(d);
    d.showModal();
    d.querySelector('#conf-no').focus();
  }

  /* ── repaso sin tiempo ── */
  const bloqueado = el => {
    if (!actual) return false;
    AE.poner(el, h('h2', 'No disponible durante el examen'), h('p', `Tienes un examen en marcha (${nombre(actual)}). Aquí se ven respuestas, así que se abre cuando lo entregues o lo descartes.`), h('p', h('a.boton.pri', { href: '#examen' }, 'Volver al examen')));
    return true;
  };
  function repaso(el, k) {
    cargar();
    if (bloqueado(el)) return;
    const s = repasos[k];
    if (!(k in B.MODELOS || k === 'mezcla') || !s) { AE.poner(el, h('h2', 'Repaso'), h('p', h('a.boton.pri', { href: '#inicio' }, 'Elegir un modelo'))); return; }
    const guarda = () => { if (guardaBien) repasos = AE.leer(K.repaso, {}); repasos[k] = s; AE.guardar(K.repaso, repasos); };
    AE.poner(el, h('h2', `Repaso · ${nombre(s)}`), h('p', 'Sin reloj y sin nota. Cada cuestión se corrige por separado.'));
    return hoja(el, s, {
      guarda,
      barra: (x, qs, cuenta) => ({ caja: h('div.barra', h('strong', 'Sin tiempo'), cuenta, h('button.mini', { type: 'button', id: 'borrar', onclick: e => { const b = e.target; if (b.dataset.seguro) { s.resp = {}; s.marcas = {}; guarda(); repinta(); } else { b.dataset.seguro = '1'; b.textContent = 'Pulsa otra vez para borrar'; } } }, 'Borrar respuestas')), avisos: null }),
      pie: q => {
        const res = h('div'), sol = h('div');
        const bc = h('button.pri.mini', { type: 'button', onclick: () => AE.vaciar(res, correccion(q, s.resp)) }, 'Corregir');
        const bs = h('button.mini', { type: 'button', 'aria-expanded': 'false', onclick: () => { const ab = bs.getAttribute('aria-expanded') !== 'true'; bs.setAttribute('aria-expanded', String(ab)); bs.textContent = ab ? 'Ocultar la solución' : 'Ver la solución'; AE.vaciar(sol, ab ? [solucion(q), correctas(q)] : null); } }, 'Ver la solución');
        return { caja: h('div.pie-repaso', h('div.fila', bc, bs), res, sol), limpia: () => AE.vaciar(res) };
      },
    });
  }

  /* ═════════════ corrección ═════════════ */
  const fraccion = x => { for (let d = 1; d <= 4096; d++) if (Math.abs(x * d - Math.round(x * d)) < 1e-9) return d === 1 ? String(Math.round(x)) : `${Math.round(x * d)}/${d}`; return null; };
  function texto(c, v) {
    if (Array.isArray(v)) return c.conj ? v.map(x => texto(c, x)).join(' · ') : texto(c, v[0]);
    if (c.op) { const o = c.op.find(x => String(x[0]) === String(v)); return o ? o[1] : String(v); }
    if (typeof v === 'number') {
      if (c.tasa) { const q = fraccion(v); return q && q.includes('/') ? `${q} (${f(v, 4)})` : f(v, 4); }
      return f(v, Math.abs(v) < 1.5 && !Number.isInteger(v) ? 5 : 3) + (c.u ? ' ' + c.u : '');
    }
    return String(v);
  }
  const VEREDICTO = { bien: ['si', 'Bien'], oficial: ['si', 'Puntúa: es la de la solución oficial'], alt: ['si', 'Puntúa: también vale'], mal: ['no', 'Mal'], vacia: ['no', 'En blanco'], repetida: ['no', 'Repetida: cuenta una vez'] };
  const correcta = c => c.conj ? 'una de: ' + texto(c, c.r) : texto(c, c.r) + (c.alt != null ? ` (también: ${[].concat(c.alt).map(x => texto(c, x)).join(', ')})` : '') + (c.oficial != null ? ` (oficial: ${[].concat(c.oficial).map(x => texto(c, x)).join(', ')})` : '');

  function cronoMio(cr, resp, clave, r) {
    const cic = Array.from({ length: cr.n }, (_, i) => i + 1);
    return h('div.rueda', { tabindex: '0', role: 'region', 'aria-label': 'Tu cronograma' }, h('table.crono.mio',
      h('thead', h('tr', h('th', ''), cic.map(c => h('th', c)))),
      h('tbody', cr.filas.map((t, i) => h('tr', h('th', { scope: 'row' }, t), cic.map(c => {
        if (cr.dadas.includes(i)) return h('td', cr.sol[0][`${i},${c}`] || '');
        const v = String(resp[`${clave}/${i},${c}`] || '').toUpperCase(), m = r.marcas[`${i},${c}`];
        return h('td' + (m ? '.' + m : ''), { title: m === 'si' ? 'Bien' : m === 'no' ? 'Mal' : m === 'opc' ? 'No puntúa ni resta' : null }, v);
      }))))));
  }
  const solCrono = cr => AE.crono(cr.motor.filas.map((x, i) => ({ ...x, texto: cr.motor.filas.length === cr.filas.length ? cr.filas[i] : x.texto, mala: x.mala })), { n: cr.motor.n });

  /** Puntos y casillas de una cuestión, ya corregida */
  function correccion(q, resp) {
    const res = E.cuestion(q, resp);
    return h('div.corr', h('p.nota-q', h('b', `${f(E.red(res.puntos), 2)} de ${pts(q.puntos)}`)),
      res.partes.map((r, n) => {
        const p = q.partes[n], clave = `${q.id}.${n}`, cab = h('h4', p.t || 'Casillas', ' ', h('span.pts', `${f(E.red(r.puntos), 2)} de ${f(p.puntos, 2)}`));
        if (p.crono) {
          const x = r.crono;
          return h('section', cab, h('p.nota', `${x.bien} de ${x.total} celdas bien.${x.fuera ? ` ${x.fuera} ${x.fuera === 1 ? 'escrita' : 'escritas'} donde no iba nada.` : ''}${x.sobra ? ` Has escrito ${x.puestas}, más del doble de las que tiene la solución: no puntúa.` : x.puestas > x.total ? ` Como has escrito ${x.puestas}, se puntúa sobre ${x.puestas}.` : ''}${x.i ? ' Puntuado con la tabla de la solución oficial.' : ''}`),
            h('p.nota', 'Tu cronograma:'), cronoMio(p.crono, resp, clave, x), h('p.nota', 'El correcto:'), solCrono(p.crono));
        }
        if (p.tabla) {
          const por = new Map(r.casillas.map(x => [x.k, x]));
          return h('section', cab, h('p.nota', 'En verde, bien. En rojo, mal o en blanco, con la respuesta correcta debajo. En gris, lo que no puntúa.'),
            h('div.rueda', { tabindex: '0', role: 'region', 'aria-label': 'Tabla corregida' }, h('table.llena.corregida',
              h('thead', h('tr', p.tabla.cab.map(c => h('th', { scope: 'col' }, c)))),
              h('tbody', p.tabla.filas.map((fi, i) => h('tr', h('th', { scope: 'row' }, fi.t), fi.celdas.map((c, j) => {
                if (!c) return h('td.fija', String(fi.fija[j]));
                const x = por.get(`${clave}.${i}_${j}`), v = resp[x.k];
                if (c.neutra) return h('td.neutra', v ? texto(c, v) : '—');
                const [cl] = VEREDICTO[x.estado];
                return h('td.' + cl, h('span', v ? texto(c, v) : '—'), x.estado !== 'bien' && h('small', (x.estado === 'oficial' ? 'oficial. Correcta: ' : '→ ') + texto(c, c.r)));
              })))))));
        }
        return h('section', cab, h('div.rueda', h('table.casillas',
          h('thead', h('tr', ['Casilla', 'Tu respuesta', 'Respuesta correcta', 'Puntos'].map(t => h('th', t)))),
          h('tbody', r.casillas.map(x => {
            const [cl, v] = VEREDICTO[x.estado], mia = resp[x.k], nota = x.c.notas && x.c.notas[mia];
            return h('tr.' + cl, h('td', { 'data-t': 'Casilla' }, x.c.t), h('td', { 'data-t': 'Tu respuesta' }, mia ? texto({ ...x.c, tasa: false }, mia) : '—', h('small', v), nota && h('small', nota)), h('td', { 'data-t': 'Correcta' }, correcta(x.c)), h('td.n', { 'data-t': 'Puntos' }, `${f(E.red(x.puntos), 2)} / ${f(E.red(x.max), 2)}`));
          })))));
      }));
  }

  /** La respuesta correcta sin corregir nada (repaso) */
  function correctas(q) {
    return q.partes.map((p, n) => {
      if (p.crono) return h('div', h('p.nota', p.t || 'Cronograma correcto'), solCrono(p.crono));
      const xs = E.casillas(p, `${q.id}.${n}`);
      return h('details', h('summary', `Respuestas${p.t ? ' · ' + p.t : ''}`), h('ul', xs.filter(x => !x.c.neutra).map(x => h('li', `${x.c.t}: `, h('b', correcta(x.c))))));
    });
  }

  function solucion(q) {
    const caja = h('div.sol', h('ol', q.sol().map(x => h('li', typeof x === 'function' ? x() : typeof x === 'string' ? h('p', { html: AE.md(x) }) : x))));
    const av = q.aviso();
    if (av) caja.append(h('div.aviso', h('b', 'Ojo con la solución oficial. '), h('span', { html: AE.md(av) })));
    // Los enlaces «#…» de una solución apuntan a su propia web
    const base = q.web ? `../${B.WEBS[q.web]}/index.html` : null;
    if (base) caja.querySelectorAll('a[href^="#"]').forEach(a => a.setAttribute('href', base + a.getAttribute('href')));
    return caja;
  }

  /* ── de qué web es cada cuestión ── */
  function enlaces(q) {
    if (!q.web) return null;
    const base = `../${B.WEBS[q.web]}/index.html`;
    return h('p.repasa', `Repasar en la web ${q.web} (${B.NOMBRE_WEB[q.web]}): `, q.ej && h('a', { href: `${base}#ejercicios-${q.ej}` }, 'ejercicio'), q.ej ? ' · ' : '', h('a', { href: base + '#teoria' }, 'teoría'), ' · ', h('a', { href: base + '#sim' }, 'simuladores'));
  }

  /* ═════════════ resultados ═════════════ */
  function resultados(el, sub) {
    cargar();
    if (bloqueado(el)) return;
    const claves = Object.keys(entregas).sort((a, b) => entregas[b].entregado - entregas[a].entregado);
    const k = entregas[sub] ? sub : claves[0];
    AE.poner(el, h('h2', 'Resultados'));
    if (!k) { AE.poner(el, h('p', 'Todavía no has entregado ningún examen.'), h('p', h('a.boton.pri', { href: '#inicio' }, 'Elegir un modelo'))); return; }
    const s = entregas[k], qs = cuestiones(s), res = E.examen(qs, s.resp);
    if (claves.length > 1) AE.poner(el, h('nav.casos', { 'aria-label': 'Exámenes entregados' }, claves.map(c => h('a.boton', { href: '#resultados-' + c, 'aria-current': c === k ? 'true' : null }, nombre(entregas[c])))));
    const enBlanco = res.qs.filter(x => x.estado === 'blanco').length;
    AE.poner(el, h('h3', nombre(s)),
      s.porTiempo && h('div.aviso', { id: 'por-tiempo' }, h('b', 'Se acabó el tiempo. '), 'El examen se entregó solo.'),
      h('div.cifras', AE.cifra(f(res.nota, 2), 'nota sobre 10', true), AE.cifra(duracion(s.usado), `de ${duracion(s.dur * MIN)}`), AE.cifra(String(enBlanco), enBlanco === 1 ? 'cuestión en blanco' : 'cuestiones en blanco')),
      h('p', { id: 'uso-pausa' }, s.pausas ? `Usaste la pausa ${s.pausas} ${s.pausas === 1 ? 'vez' : 'veces'} (${duracion(s.enPausa)} parado).` : 'No usaste la pausa.', ` Entregado el ${new Date(s.entregado).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}.`),
      h('p.nota', 'La nota reparte los puntos de cada apartado entre sus casillas y no resta fallos. El profesorado puede puntuar de otra forma.'));

    const abre = id => { const d = document.getElementById('res-' + id); d.open = true; d.querySelector('summary').focus(); d.scrollIntoView(); };
    AE.poner(el, h('h3.sep', 'Puntos por cuestión'), h('div.rueda', h('table.resumen',
      h('thead', h('tr', h('th', 'Cuestión'), h('th', 'Sobre qué'), h('th.n', 'Puntos'), h('th', 'Apartados'))),
      h('tbody', res.qs.map(x => h('tr', h('td', h('button.mini', { type: 'button', onclick: () => abre(x.q.id) }, x.q.etq)), h('td', x.q.titulo), h('td.n', `${f(E.red(x.puntos), 2)} / ${f(x.max, 2)}`),
        h('td', x.partes.length > 1 ? x.partes.map((p, i) => `${((x.q.partes[i].t || '').match(/^([a-z]|\d)[).]/) || [])[1] || i + 1}: ${f(E.red(p.puntos), 2)}/${f(p.max, 2)}`).join(' · ') : '—')))),
      h('tfoot', h('tr', h('th', 'Total'), h('th', ''), h('th.n', `${f(res.nota, 2)} / ${f(res.max, 2)}`), h('th', ''))))));

    // qué repasar: las webs donde más puntos se han perdido
    const porWeb = {};
    for (const x of res.qs) if (x.max - x.puntos > 1e-9 && x.q.web) (porWeb[x.q.web] = porWeb[x.q.web] || []).push(x);
    const webs = Object.entries(porWeb).map(([w, xs]) => [w, xs, xs.reduce((a, x) => a + x.max - x.puntos, 0)]).sort((a, b) => b[2] - a[2]);
    AE.poner(el, h('h3.sep', 'Qué repasar'), webs.length ? h('ul.temas', webs.map(([w, xs, perdido]) => {
      const base = `../${B.WEBS[w]}/index.html`;
      return h('li', h('b', `${B.NOMBRE_WEB[w]}: ${f(E.red(perdido), 2)} ${E.red(perdido) === 1 ? 'punto perdido' : 'puntos perdidos'}. `), h('a', { href: base + '#teoria' }, 'Teoría'), ' · ', h('a', { href: base + '#sim' }, 'Simuladores'), ' · ',
        xs.map((x, i) => [i ? ', ' : 'Ejercicios: ', h('a', { href: x.q.ej ? `${base}#ejercicios-${x.q.ej}` : base + '#ejercicios' }, x.q.etq)]));
    })) : h('p', 'Nada: has sacado todos los puntos.'));

    AE.poner(el, h('h3.sep', 'Cuestión a cuestión'), res.qs.map(x => {
      const cuerpo = h('div'), d = h('details.res', { id: 'res-' + x.q.id }, h('summary', h('b', x.q.etq), ` · ${x.q.titulo} · ${f(E.red(x.puntos), 2)} de ${f(x.max, 2)}`), cuerpo);
      d.addEventListener('toggle', () => {
        if (!d.open || cuerpo.childNodes.length) return;
        AE.poner(cuerpo, h('p.nota', AE.fuente(s.modelo === 'mezcla' ? (x.q.variante ? `números nuevos sobre ${x.q.origen}` : x.q.origen) : x.q.origen)),
          h('details', h('summary', 'Enunciado'), h('div.enun', enunciado(x.q))),
          correccion(x.q, s.resp), h('h4', 'Solución por pasos'), solucion(x.q), enlaces(x.q));
      });
      return d;
    }),
    h('div.fila.sep', h('button', { type: 'button', id: 'abrir-todo', onclick: () => document.querySelectorAll('details.res').forEach(d => { d.open = true; }) }, 'Abrir todas las soluciones'), h('a.boton.pri', { href: '#inicio' }, 'Hacer otro examen')));
  }

  /* ═════════════ inicio ═════════════ */
  function reparto(k) {
    const ps = B.MODELOS[k].qs.map(id => B.fichas()[id].puntos), out = [];
    ps.forEach(p => { const u = out[out.length - 1]; if (u && u[0] === p && p === .5) u[1]++; else out.push([p, 1]); });
    return out.map(([p, n]) => n > 1 ? `${n} × ${f(p)}` : f(p, 2)).join(' · ');
  }
  function empezar(k, dur, version) {
    cargar();
    if (actual) { ve('examen'); return; }
    const ahora = Date.now();
    actual = { v: 1, id: `${ahora}-${alAzar()}`, modelo: k, version: version || null, dur, inicio: ahora, ult: ahora, pausado: 0, pausaDesde: null, pausas: 0, resp: {}, marcas: {}, actual: 0, avisado: {}, ocultaReloj: false };
    cuestiones(actual); // si algo fallara al construir el examen, que falle antes de guardar
    guardar(true);
    ve('examen');
  }
  function repasar(k, version) {
    cargar();
    if (actual) { ve('examen'); return; }
    const s = repasos[k];
    if (!s || (k === 'mezcla' && version && s.version !== version)) repasos[k] = { modelo: k, version: version || null, inicio: Date.now(), resp: {}, marcas: {}, actual: 0 };
    AE.guardar(K.repaso, repasos);
    ve('examen-repaso-' + k);
  }
  const alAzar = () => 1 + Math.floor(Math.random() * 999999);

  function inicio(el) {
    cargar();
    if (actual && actual.pausaDesde == null && E.queda(actual, Date.now()) <= 0) { setTimeout(() => entregar(true)); return; }
    const mejor = mejores();
    AE.poner(el, h('h2', 'Simulacro de examen'), h('p', 'Cuatro modelos, uno por cada examen real, con las mismas cuestiones y puntos. Un quinto modelo mezcla y cambia los números.'),
      !guardaBien && h('div.error', { role: 'alert' }, 'Este navegador no deja guardar. Si recargas o cierras la página, se pierde el examen.'));

    if (actual) {
      const conf = h('div');
      AE.poner(el, h('div.panel', { id: 'en-curso' }, h('h3', 'Tienes un examen en marcha'), h('p', `${nombre(actual)}${actual.pausaDesde != null ? ', en pausa' : ''}. ${actual.ocultaReloj ? '' : `Quedan ${E.reloj(E.queda(actual, Date.now()))}.`}`),
        h('div.fila', h('a.boton.pri', { href: '#examen' }, 'Continuar'), h('button', { type: 'button', id: 'descartar', onclick: () => AE.vaciar(conf, h('p', 'Se borrarán las respuestas y no habrá nota.'), h('div.fila', h('button', { type: 'button', id: 'descartar-si', onclick: () => { olvida(); repinta(); } }, 'Sí, descartar'), h('button', { type: 'button', onclick: () => AE.vaciar(conf) }, 'No'))) }, 'Descartar')), conf));
    }

    const tarjeta = (k, titulo, texto, extra, dur, version) => {
      const base = k === 'mezcla' ? null : k;
      const sel = h('select', { id: 'dur-' + k }, dur.map(([v, t]) => h('option', { value: v }, t)));
      return h('article.modelo', { 'data-m': k }, h('h3', titulo), texto,
        mejor[k] != null && h('p.nota', `Tu mejor nota: ${f(mejor[k], 2)}. `, entregas[k] && !actual && h('a', { href: '#resultados-' + k }, 'Ver el último')),
        extra,
        dur.length > 1 ? h('label.dur', { for: 'dur-' + k }, 'Duración', sel) : h('p.nota', `Duración: ${dur[0][0]} minutos.`),
        h('div.fila', h('button.pri', { type: 'button', disabled: !!actual, onclick: () => { const v = version ? version() : null; if (version && !v) return; empezar(k, +sel.value, v); } }, 'Empezar'),
          h('button', { type: 'button', disabled: !!actual, onclick: () => {
          // sin versión escrita, se sigue con el repaso que ya estaba empezado
          const seguido = version && !ver.value.trim() && (AE.leer(K.repaso, repasos)[k] || {}).version;
          const v = seguido || (version ? version() : null); if (version && !v) return; repasar(base || k, v);
        } }, 'Repasar sin tiempo')));
    };
    const dur = k => k === 'jun25' ? [[120, '120 minutos, como el original'], [150, '150 minutos']] : [[B.MODELOS[k].min, `${B.MODELOS[k].min} minutos`]];
    const ver = h('input', { id: 'version', inputmode: 'numeric', autocomplete: 'off', placeholder: 'al azar' }), verErr = h('p.nota', { 'aria-live': 'polite' });
    const leeVersion = () => {
      const t = ver.value.trim();
      if (!t) { const v = alAzar(); ver.value = v; return v; }
      const n = Number(t);
      if (!/^\d{1,6}$/.test(t) || n < 1) { verErr.textContent = 'La versión es un número entero del 1 al 999999.'; ver.setAttribute('aria-invalid', 'true'); ver.focus(); return null; }
      verErr.textContent = ''; ver.removeAttribute('aria-invalid');
      return n;
    };
    AE.poner(el, h('div.modelos',
      Object.entries(B.MODELOS).map(([k, x]) => tarjeta(k, x.t, [h('p', `${x.qs.length} cuestiones · 10 puntos`), h('p.reparto', reparto(k)), k === 'jun25' && h('p.nota', 'El examen original duraba 120 minutos.')], null, dur(k))),
      tarjeta('mezcla', 'Mezcla con valores nuevos', [h('p', 'El reparto de uno de los cuatro exámenes. Las cuestiones se sortean por tipo y puntos. Las de cálculo llevan números nuevos.')],
        h('div', h('label.dur', { for: 'version' }, 'Versión (para repetir un examen)', ver), verErr), [[150, '150 minutos'], [120, '120 minutos']], leeVersion)));

    AE.poner(el, h('h3.sep', 'Cómo funciona'), h('ul.reglas',
      h('li', 'El reloj cuenta tiempo real desde que empiezas. Puedes ocultarlo. Avisa a los 30 y a los 10 minutos.'),
      h('li', 'Si recargas o cierras la página, vuelves con tus respuestas. El tiempo sigue corriendo, salvo en pausa.'),
      h('li', 'La pausa para el reloj y tapa las preguntas. Los resultados dicen si la has usado.'),
      h('li', 'Al acabar el tiempo, el examen se entrega solo.'),
      h('li', 'Durante el examen no se ven soluciones, avisos ni resultados anteriores.')),
      h('h3.sep', 'Cómo se puntúa'), h('ul.reglas',
        h('li', 'Los puntos de cada apartado se reparten entre sus casillas. No restan los fallos.'),
        h('li', 'En los cronogramas puntúa cada celda bien puesta, sobre las celdas que tiene la solución. Si escribes más, se divide entre las escritas. Con más del doble, no puntúa.'),
        h('li', 'En una espera vale un guion o la etapa repetida.'),
        h('li', 'Si la solución oficial y la correcta difieren, valen las dos. Se explica en los resultados.'),
        h('li', 'Escribe los números con coma o punto. Las tasas valen como 3/32, 0,094 o 9,4 %.'),
        h('li', 'Lo que en el examen pedía escribir C++ aquí se lee, se elige o se completa, con los mismos puntos.'),
        h('li', 'El profesorado puede puntuar de otra forma. Toma la nota como orientación.')));
  }

  /* ═════════════ avisos ═════════════ */
  function avisos(el) {
    cargar();
    if (bloqueado(el)) return;
    AE.poner(el, h('h2', 'Avisos'), h('p', 'Puntos de las soluciones oficiales que conviene revisar. En todos ellos el simulacro da por buena también la respuesta publicada, o explica por qué.'),
      h('p.nota', 'Este apartado cuenta respuestas: léelo después de hacer los exámenes.'));
    for (const [k, x] of Object.entries(B.MODELOS)) {
      const xs = B.modelo(k).map(q => [q, q.aviso()]).filter(a => a[1]);
      if (!xs.length) continue;
      AE.poner(el, h('details.av', h('summary', `${x.t} (${xs.length})`), xs.map(([q, a]) => h('div.avisoitem', h('h4', `${q.etq} · ${q.titulo}`), h('p', { html: AE.md(a) }), enlaces(q)))));
    }
  }

  /* ═════════════ marco ═════════════ */
  cargar();
  AE.montar({ id: '08', titulo: '08 · Simulacro', color: '#5eead4', secciones: [
    { id: 'inicio', t: 'Inicio', render: inicio },
    { id: 'examen', t: 'Examen', render: examen },
    { id: 'resultados', t: 'Resultados', render: resultados },
    { id: 'avisos', t: 'Avisos', render: avisos },
  ] });
  setInterval(tic, 500);
  addEventListener('visibilitychange', tic);
  addEventListener('focus', tic);
  // si otra pestaña cambia el examen, esta no puede quedarse con una copia vieja
  // Solo se repinta si cambia algo que se ve: no basta con que la otra pestaña haya pasado de cuestión.
  const visible = t => { try { const s = JSON.parse(t); return JSON.stringify([s.id, s.inicio, s.resp, s.marcas, s.pausaDesde, s.ocultaReloj, s.avisado]); } catch (err) { return t; } };
  addEventListener('storage', e => {
    if (e.key === 'ae.' + K.actual && e.oldValue && e.newValue && visible(e.oldValue) === visible(e.newValue)) return;
    if (e.key === null || ['ae.' + K.actual, 'ae.' + K.entregas, 'ae.' + K.repaso].includes(e.key)) {
      const aqui = actual && actual.actual;
      cargar();
      if (actual && aqui != null) actual.actual = aqui;
      repinta();
    }
  });
})(globalThis);
