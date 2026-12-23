/* Utilidades compartidas. Todo cuelga de AE para que funcione sin módulos (también con doble clic). */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {};

  /** Crea un elemento: h('p.nota', {title:'x'}, 'texto', otroNodo) */
  AE.h = function (sel, at, ...hijos) {
    if (at == null || typeof at !== 'object' || at.nodeType || Array.isArray(at)) { if (at != null) hijos.unshift(at); at = {}; }
    const [tag, ...cl] = sel.split('.');
    const e = document.createElement(tag || 'div');
    if (cl.length) e.className = cl.join(' ');
    for (const k in at) {
      const v = at[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'html') e.innerHTML = v;             // solo para textos propios, nunca para lo que escribe el usuario
      else if (k === 'value' || k === 'checked' || k === 'disabled') e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    AE.poner(e, ...hijos);
    return e;
  };
  AE.poner = function (e, ...hijos) {
    for (const x of hijos.flat(Infinity)) if (x != null && x !== false) e.append(x.nodeType ? x : document.createTextNode(String(x)));
    return e;
  };
  AE.vaciar = (e, ...hijos) => { e.replaceChildren(); return AE.poner(e, ...hijos); };
  AE.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Marcado mínimo para textos propios: **negrita**, `código` */
  AE.md = s => AE.esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');

  /** Número con coma decimal y sin ceros sobrantes */
  AE.fmt = (x, d = 3) => {
    if (x === Infinity) return '∞';
    if (!Number.isFinite(x)) return '—';
    return x.toLocaleString('es-ES', { maximumFractionDigits: d, useGrouping: Math.abs(x) >= 10000 });
  };
  /** Lee «1,5», «1.5», «3/32», «25 %» o «1e9». Devuelve NaN si no es un número. */
  AE.num = s => {
    if (typeof s === 'number') return s;
    s = String(s).trim().replace(/\s|%|€/g, '');
    if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, ''); // 31.481,48
    s = s.includes('/') ? s.replace(/,/g, '.') : s.replace(',', '.'); // 3,8/0,75
    const f = s.match(/^(-?[\d.]+)\/([\d.]+)$/);
    if (f) return Number(f[1]) / Number(f[2]);
    return s === '' ? NaN : Number(s);
  };
  AE.igual = (a, b, tol = 0.01) => Math.abs(a - b) <= Math.max(Math.abs(b) * tol, 1e-9);

  /** Quita tildes, mayúsculas y signos para comparar respuestas escritas */
  AE.norma = s => String(s).toLowerCase().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, x => '^' + x.normalize('NFKC')).replace(/[×*]/g, ' x ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9+\-/.,%·^]+/g, ' ').replace(/(\d),(\d)/g, '$1.$2').trim();

  const PRE = 'ae.';
  AE.leer = (k, def) => { try { const v = localStorage.getItem(PRE + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } };
  AE.guardar = (k, v) => { try { localStorage.setItem(PRE + k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: la web sigue funcionando */ } };

  AE.fuente = t => AE.h('span.fte', { title: 'PDF y diapositiva o página de origen' }, t);
  AE.cifra = (v, t, clave) => AE.h('div' + (clave ? '.clave' : ''), AE.h('b', v), AE.h('span', t));

  /** Tabla sencilla: tabla(['A','B'], [[1,2]], {num:[1], activa:fila}) */
  AE.tabla = (cab, filas, op = {}) => AE.h('div.rueda', AE.h('table', op.id ? { id: op.id } : {},
    AE.h('thead', AE.h('tr', cab.map((c, i) => AE.h('th' + (op.num && op.num.includes(i) ? '.n' : ''), c)))),
    AE.h('tbody', filas.map((f, j) => AE.h('tr' + (op.activa === j ? '.on' : ''), f.map((c, i) => AE.h('td' + (op.num && op.num.includes(i) ? '.n' : ''), c)))))));

  /** Campos de un simulador. defs: [{id,t,tipo:'num'|'sel'|'si'|'txt', v, min,max,paso, op:[[valor,texto]], mas:true}]
   *  Los que llevan «mas» van en un desplegable. */
  AE.campos = function (defs, alCambiar) {
    const uno = AE.h('div.campos'), dos = AE.h('div.campos'), el = {};
    const caja = defs.some(d => d.mas) ? AE.h('div', uno, AE.h('details.mas', AE.h('summary', 'Más parámetros'), dos)) : uno;
    const leer = () => {
      const r = {};
      for (const d of defs) {
        const e = el[d.id];
        if (d.tipo === 'si') r[d.id] = e.checked;
        else if (d.tipo === 'num') {
          const x = AE.num(e.value);
          const mal = !Number.isFinite(x) || (d.min != null && x < d.min) || (d.max != null && x > d.max) || (d.entero !== false && d.paso == null && !Number.isInteger(x));
          e.setAttribute('aria-invalid', mal);
          e.style.borderColor = mal ? 'var(--mal)' : '';
          if (mal) { const er = new Error(`«${d.t}» tiene que ser un número${d.paso == null ? ' entero' : ''}${d.min != null ? ` desde ${AE.fmt(d.min)}` : ''}${d.max != null ? ` hasta ${AE.fmt(d.max)}` : ''}.`); er.campo = d.id; throw er; }
          r[d.id] = x;
        } else r[d.id] = e.value;
      }
      return r;
    };
    for (const d of defs) {
      const id = 'c-' + (d.pre || '') + d.id;
      let e;
      if (d.tipo === 'si') e = AE.h('input', { type: 'checkbox', id, checked: !!d.v });
      else if (d.tipo === 'sel') { e = AE.h('select', { id }, d.op.map(([v, t]) => AE.h('option', { value: v }, t))); e.value = d.v; }
      else if (d.tipo === 'num') e = AE.h('input', { id, inputmode: 'decimal', value: String(d.v).replace('.', ','), autocomplete: 'off' });
      else e = AE.h('input.mono', { id, value: d.v, autocomplete: 'off', spellcheck: 'false' });
      el[d.id] = e;
      e.addEventListener(d.tipo === 'si' || d.tipo === 'sel' ? 'change' : 'input', () => alCambiar && alCambiar());
      (d.mas ? dos : uno).append(d.tipo === 'si' ? AE.h('label.casilla', { for: id, title: d.ayuda }, e, d.t) : AE.h('label', { for: id, title: d.ayuda }, d.t, e));
    }
    return { caja, leer, poner: vals => { for (const k in vals) if (el[k]) { if (el[k].type === 'checkbox') el[k].checked = vals[k]; else el[k].value = typeof vals[k] === 'number' ? String(vals[k]).replace('.', ',') : vals[k]; } }, el };
  };

  /** Botones de casos preparados. casos: [{t, ...}]. nota: párrafo (o función que lo da) con la nota del caso;
   *  al soltar() el caso porque la persona ha cambiado algo, la nota deja de valer y se sustituye. */
  AE.casos = function (casos, alElegir, nota) {
    const bs = casos.map((c, i) => AE.h('button.mini', { type: 'button', 'aria-pressed': 'false', onclick: () => elegir(i) }, c.t));
    const elegir = i => { bs.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); if (i >= 0) alElegir(casos[i], i); };
    return { caja: AE.h('div.casos', { role: 'group', 'aria-label': 'Casos preparados' }, bs), elegir, soltar() {
      if (nota && bs.some(b => b.getAttribute('aria-pressed') === 'true')) (typeof nota === 'function' ? nota() : nota).textContent = 'Has cambiado el caso: pulsa su botón para volver a él.';
      elegir(-1);
    } };
  };

  /** Generador pseudoaleatorio con semilla, para que los resultados se puedan repetir */
  AE.azar = semilla => { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
})(typeof globalThis !== 'undefined' ? globalThis : this);
