/* Ejercicios con casillas que se corrigen, pistas y solución por pasos */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const nodo = x => typeof x === 'function' ? x() : typeof x === 'string' ? h('p', { html: AE.md(x) }) : x;

  /** campo: {t, r: número o texto, tol, u, op:[[v,t]], oficial: valor de la solución oficial si difiere,
   *  norma: función para comparar textos en lugar de AE.norma}  →  {caja, corregir()} */
  AE.casillas = function (campos, pre) {
    const xs = campos.map((c, i) => {
      const id = `r-${pre}-${i}`, inp = c.op ? h('select', { id }, h('option', { value: '' }, 'Elige…'), c.op.map(([v, t]) => h('option', { value: v }, t))) : h('input', { id, autocomplete: 'off', inputmode: typeof c.r === 'number' ? 'decimal' : null });
      const s = h('small'), l = h('label', { for: id }, c.t + (c.u ? ` (${c.u})` : ''), inp, s);
      inp.addEventListener('input', () => { l.className = ''; s.textContent = ''; });
      return { c, inp, l, s };
    });
    return {
      caja: h('div.resp', xs.map(x => x.l)),
      corregir() {
        let ok = 0;
        for (const { c, inp, l, s } of xs) {
          const v = inp.value.trim();
          if (!v) { l.className = ''; s.textContent = 'Sin responder'; continue; }
          const sin = v.replace(/\s*([a-zµ]+\.?|[€$])$/i, ''); // «16 ns», «2.501» y «28.650 €» también valen
          const pct = /%/.test(v) && c.u !== '%'; // «25 %» en una casilla de tanto por uno es 0,25, no 25
          const n = [v, sin, /^\d{1,3}(\.\d{3})+$/.test(sin) ? sin.replace(/\./g, '') : sin].map(x => AE.num(x) / (pct ? 100 : 1));
          const uno = c.u === '%' && !/%/.test(v) ? n.filter(x => Math.abs(x) <= 1).map(x => 100 * x) : []; // en una casilla de %, 1/6 vale por 16,7
          const cerca = r => n.some(x => Number.isFinite(x) && AE.igual(x, r, c.tol == null ? 0.01 : c.tol)) || (Math.abs(r) > 1 && uno.some(x => AE.igual(x, r, c.tol == null ? 0.01 : c.tol)));
          const bien = c.op ? v === String(c.r) : typeof c.r === 'number' ? cerca(c.r) : [].concat(c.r).some(r => (c.norma || AE.norma)(r) === (c.norma || AE.norma)(v));
          const oficial = !bien && c.oficial != null && cerca(c.oficial);
          l.className = bien || oficial ? 'si' : 'no'; s.textContent = bien ? 'Correcto' : oficial ? 'Es lo que pone la solución oficial. Lee el aviso.' : 'Revisa este valor'; ok += bien || oficial;
        }
        return { ok, total: xs.length };
      },
    };
  };

  /** ej: {id, t, fte, tipo, enun:[…], campos:[…], pistas:[…], sol:[…], aviso} */
  AE.ejercicios = function (el, lista, sub) {
    const tipos = [...new Set(lista.map(e => e.tipo))];
    const cont = h('div');
    const filtro = AE.casos([{ t: 'Todos' }, ...tipos.map(t => ({ t }))], c => pinta(c.t === 'Todos' ? null : c.t));
    const pinta = t => AE.vaciar(cont, lista.filter(e => !t || e.tipo === t).map(uno));
    function uno(e) {
      const r = e.campos && AE.casillas(e.campos, e.id), msg = h('span.nota', { 'aria-live': 'polite' }), extra = h('div');
      let np = 0;
      const bP = e.pistas && e.pistas.length ? h('button.mini', { type: 'button', onclick: () => { extra.append(h('p.nota', h('b', `Pista ${++np}: `), h('span', { html: AE.md(e.pistas[np - 1]) }))); if (np >= e.pistas.length) bP.disabled = true; } }, 'Pista') : null;
      const sol = h('div.sol.oculto');
      const bS = h('button.mini', { type: 'button', 'aria-expanded': 'false', onclick: () => { const ab = sol.classList.toggle('oculto'); bS.textContent = ab ? 'Ver la solución' : 'Ocultar la solución'; bS.setAttribute('aria-expanded', String(!ab)); if (!sol.childNodes.length) AE.poner(sol, h('ol', e.sol.map(s => h('li', nodo(s)))), e.aviso && h('div.aviso', h('b', 'Ojo con la solución oficial. '), h('span', { html: AE.md(e.aviso) }))); } }, 'Ver la solución');
      return h('article.ejer', { id: 'ej-' + e.id }, h('h3', e.t), h('p.nota', AE.fuente(e.fte), ' ', e.puntos && `${AE.fmt(e.puntos, 2)} ${e.puntos === 1 ? 'punto' : 'puntos'} en el examen`),
        e.enun.map(nodo), r && r.caja,
        h('div.fila', r && h('button.pri.mini', { type: 'button', onclick: () => { const q = r.corregir(); msg.textContent = `${q.ok} de ${q.total} bien`; if (q.ok === q.total) AE.progreso.marcar('ej-' + e.id); } }, 'Corregir'), bP, bS, msg), extra, sol);
    }
    AE.poner(el, h('h2', 'Ejercicios tipo examen'), h('p', 'Haz los cálculos en papel, escribe el resultado y corrige. Vale coma o punto, fracciones y porcentajes.'), filtro.caja, cont);
    filtro.elegir(0);
    if (sub) { const d = document.getElementById('ej-' + sub); if (d) setTimeout(() => d.scrollIntoView(), 0); }
  };
})(globalThis);
