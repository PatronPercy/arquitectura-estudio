/* Test de opción múltiple con explicación. pregunta: {p, o:[…], c:índice correcto, e:'explicación', f:'fuente'} */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  AE.test = function (el, preguntas) {
    const cont = h('div'), pie = h('div.panel', { 'aria-live': 'polite' });
    let sem = 1 + (AE.leer('semilla', 0) || 0);
    const baraja = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    function pinta(lista) {
      const r = AE.azar(sem * 7919); let hechas = 0; const falladas = []; let ok = 0;
      const resumen = () => {
        const m = AE.progreso.ver()['test'];
        AE.vaciar(pie, h('p', h('b', `${ok} aciertos de ${hechas} respondidas`), ` · quedan ${lista.length - hechas}`, m != null && ` · tu mejor marca: ${Math.round(m * 15)} de 15`));
        if (hechas === lista.length) {
          if (lista.length === preguntas.length) AE.progreso.marcar('test', ok / lista.length);
          AE.poner(pie, h('div.fila', falladas.length ? h('button.pri', { type: 'button', onclick: () => otra(falladas) }, `Repetir las ${falladas.length} falladas`) : h('b', 'Todas bien.'), h('button', { type: 'button', onclick: () => otra(preguntas) }, 'Empezar de nuevo')));
        }
      };
      AE.vaciar(cont, lista.map((q, i) => {
        const ex = h('div'), ops = baraja(q.o.map((t, k) => ({ t, k })), r), ls = [];
        const nombre = `p-${sem}-${i}`;
        const caja = h('div.preg', h('fieldset', h('legend', { html: `${i + 1}. ` + AE.md(q.p) }), q.x && q.x(), ops.map(o => {
          const inp = h('input', { type: 'radio', name: nombre, value: o.k, onchange: () => {
            hechas++; const bien = o.k === q.c; bien ? ok++ : falladas.push(q);
            ls.forEach(l => { l.i.disabled = true; if (l.k === q.c) l.l.classList.add('si'); });
            if (!bien) lab.classList.add('no');
            AE.poner(ex, h('p.expl', h('b', bien ? 'Correcto. ' : 'No. '), h('span', { html: AE.md(q.e) }), ' ', AE.fuente(q.f)));
            resumen();
          } });
          const lab = h('label.op', inp, h('span', { html: AE.md(o.t) }));
          ls.push({ i: inp, l: lab, k: o.k }); return lab;
        })), ex);
        return caja;
      }));
      resumen();
    }
    const otra = l => { sem++; AE.guardar('semilla', sem); pinta(l); scrollTo(0, 0); };
    AE.poner(el, h('h2', '15 preguntas'), h('p', 'Una respuesta correcta por pregunta. La explicación sale al contestar.'), cont, pie);
    pinta(preguntas);
  };
})(globalThis);
