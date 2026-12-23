/* Teoría con modo Estudio y modo Repaso.
   En los textos, [[palabra]] es un hueco; [[palabra|variante|otra]] acepta varias respuestas. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;

  function hueco(txt, alTerminar) {
    const ops = txt.split('|'), sol = ops[0];
    const caja = h('span.hueco');
    const inp = h('input', { size: Math.max(4, Math.min(24, sol.length)), 'aria-label': 'Hueco', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' });
    let fallos = 0, hecho = false, ultimo = null;
    const llano = s => AE.norma(s).replace(/-/g, '').replace(/(\d)\.(?=\d{3}$)/, '$1');
    const raices = s => { s = llano(s); return [s, s.replace(/s$/, ''), s.replace(/es$/, '')]; }; // singular y plural
    const mismo = (a, b) => { const x = raices(a); return raices(b).some(r => x.includes(r)); };
    const acaba = (cl, ok) => { if (hecho) return; hecho = true; caja.className = 'hueco ' + cl; AE.vaciar(caja, sol); alTerminar(ok); };
    const mira = () => {
      const t = AE.norma(inp.value);
      if (!t || hecho || t === ultimo) return;
      ultimo = t;
      if (ops.some(o => AE.norma(o) === t || mismo(o, t))) return acaba('ok', fallos === 0);
      fallos++; caja.classList.add('no');
      inp.title = `Empieza por «${sol[0]}» y tiene ${sol.length} caracteres`;
      if (fallos === 1) inp.placeholder = sol[0] + '…';
    };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const xs = [...document.querySelectorAll('.hueco input')], s = xs[xs.indexOf(inp) + 1]; mira(); if (hecho && s) s.focus(); } });
    inp.addEventListener('input', () => caja.classList.remove('no'));
    inp.addEventListener('blur', mira);
    AE.poner(caja, inp, h('button', { type: 'button', title: 'Ver la respuesta', onmousedown: e => e.preventDefault(), onclick: () => acaba('visto', false) }, 'ver'));
    return caja;
  }

  /** Convierte un texto con huecos en nodos */
  AE.frase = function (s, repaso, alTerminar) {
    let negrita = false; // un hueco puede ir dentro de **negrita**
    return s.split(/(\[\[.+?\]\]|\*\*)/).map(p => {
      if (p === '**') { negrita = !negrita; return null; }
      const m = p.match(/^\[\[(.+?)\]\]$/);
      if (!m) return p && h(negrita ? 'b' : 'span', { html: AE.md(p) });
      return repaso ? hueco(m[1], alTerminar) : h('mark', m[1].split('|')[0]);
    });
  };

  /** AE.teoria(el, unidades, sub)
   *  unidad: {t, pdf, idea, bloques:[{t, f:[['texto','L3_1 · 3'], …], ojo:['texto','fuente'], extra:()=>nodo}]} */
  AE.teoria = function (el, uds, sub) {
    const i = Math.max(0, Math.min(uds.length - 1, (parseInt(sub, 10) || 1) - 1)), u = uds[i];
    let repaso = AE.leer('modoRepaso', false), bien = 0, vistos = 0, total = 0;
    const cuerpo = h('div'), marca = h('span.nota', { 'aria-live': 'polite' });
    const bE = h('button.mini', { type: 'button', onclick: () => modo(false) }, 'Estudio'), bR = h('button.mini', { type: 'button', onclick: () => modo(true) }, 'Repaso');
    const cuenta = () => {
      marca.textContent = repaso ? `${bien} de ${total} huecos a la primera${vistos ? ` · ${vistos} vistos o corregidos` : ''}` : 'La palabra resaltada es la que hay que saber decir.';
      if (repaso && total && bien + vistos === total) { AE.progreso.marcar('teoria-' + (i + 1), bien / total); marca.textContent = `Unidad terminada: ${bien} de ${total} a la primera.`; }
    };
    const fin = ok => { ok ? bien++ : vistos++; cuenta(); };
    function modo(r) {
      repaso = r; AE.guardar('modoRepaso', r); bien = vistos = 0;
      bE.setAttribute('aria-pressed', String(!r)); bR.setAttribute('aria-pressed', String(r));
      total = u.bloques.reduce((s, b) => s + [...b.f, ...(b.ojo ? [b.ojo] : [])].reduce((q, f) => q + (f[0].match(/\[\[/g) || []).length, 0), 0);
      AE.vaciar(cuerpo, u.bloques.map(b => h('section.bloque', h('h3', b.t),
        h('ul', b.f.map(f => h('li', AE.frase(f[0], r, fin), AE.fuente(f[1]))), b.ojo && h('li.ojo', AE.frase(b.ojo[0], r, fin), AE.fuente(b.ojo[1]))),
        b.extra && h('div.extra', b.extra()))));
      cuenta();
    }
    AE.poner(el, h('h2', 'Teoría'), h('p', 'Lee una unidad en Estudio y pásala después a Repaso para escribir los huecos de memoria.'),
      h('nav.unidades', { 'aria-label': 'Unidades' }, uds.map((x, j) => { const p = AE.progreso.ver()['teoria-' + (j + 1)]; return h('a', { href: `#teoria-${j + 1}`, 'aria-current': j === i ? 'true' : null }, x.t, h('span', x.pdf + (p != null ? ` · repasada (${Math.round(p * 100)} %)` : ''))); })),
      h('h2', u.t), h('p.idea', { html: AE.md(u.idea) }),
      h('div.barra-modo.fila', h('div.fila', { role: 'group', 'aria-label': 'Modo' }, bE, bR), marca), cuerpo,
      h('div.fila.sep', { style: 'margin-top:26px' }, i > 0 ? h('a.boton', { href: `#teoria-${i}` }, '◀ ' + uds[i - 1].t) : h('span'), i < uds.length - 1 ? h('a.boton.pri', { href: `#teoria-${i + 2}` }, uds[i + 1].t + ' ▶') : h('a.boton.pri', { href: '#ejercicios' }, 'Ir a los ejercicios ▶')));
    modo(repaso);
    AE.centrar(el);
  };
})(globalThis);
