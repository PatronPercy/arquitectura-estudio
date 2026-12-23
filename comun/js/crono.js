/* Cronograma: filas de instrucciones por ciclos. Se puede revelar poco a poco o rellenar a mano. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const clase = e => /^IF/.test(e) ? 'IF' : /^ID/.test(e) ? 'ID' : /^EX/.test(e) ? 'EX' : /^(M|MEM)\d*$/.test(e) ? 'M' : /^WB/.test(e) ? 'WB' : e === 'Cancel' || e === '✕' ? 'X' : e;
  AE.claseEtapa = clase;

  /** filas: [{texto, celdas:{ciclo:{e:'IF', x:'IF'|'-', }}, mala}]   e = etapa real, x = lo que se escribe
   *  op: {n: ciclos, hasta: ciclo revelado (Infinity), hoy: ciclo marcado} */
  AE.crono = function (filas, op) {
    const n = op.n, hasta = op.hasta == null ? Infinity : op.hasta;
    const cic = Array.from({ length: n }, (_, i) => i + 1);
    return h('div.rueda', { tabindex: '0', role: 'region', 'aria-label': 'Cronograma' }, h('table.crono',
      h('thead', h('tr', h('th', ''), cic.map(c => h('th' + (c === op.hoy ? '.hoy' : ''), { scope: 'col' }, c)))),
      h('tbody', filas.map(f => h('tr' + (f.mala ? '.mala' : ''), h('th', { scope: 'row' }, f.texto), cic.map(c => {
        const k = f.celdas[c];
        if (!k) return h('td');
        if (c > hasta) return h('td.oculta');
        return h('td' + (k.x === '-' ? '.esp' : '') + (c === op.hoy ? '.hoy' : ''), { 'data-e': clase(k.e), title: k.x === '-' ? `Espera en ${k.e}` : k.x === 'Cancel' ? 'Cancelada' : k.e }, k.x === 'Cancel' ? '✕' : k.x);
      }))))));
  };

  AE.leyenda = etapas => h('div.leyenda', etapas.map(([e, t]) => h('span', { style: `--c:var(--e-${e})` }, t)), h('span', { style: '--c:var(--fondo3)' }, 'guion: espera en esa etapa'));

  /** Cronograma para rellenar. Devuelve {caja, corregir()} */
  AE.cronoHueco = function (filas, op) {
    const n = op.n, cic = Array.from({ length: n }, (_, i) => i + 1), casillas = [];
    const tabla = h('table.crono', h('thead', h('tr', h('th', ''), cic.map(c => h('th', c)))),
      h('tbody', filas.map((f, i) => h('tr', h('th', f.texto), cic.map(c => {
        const inp = h('input', { 'aria-label': `${f.texto}, ciclo ${c}`, maxlength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
        const td = h('td', inp);
        casillas.push({ i, c, inp, td });
        inp.addEventListener('keydown', e => {
          const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0], Enter: [0, 1], ' ': [0, 1] }[e.key];
          if (!d) return;
          const s = casillas.find(k => k.i === i + d[0] && k.c === c + d[1]);
          e.preventDefault(); if (s) s.inp.focus();
        });
        inp.addEventListener('focus', () => inp.select());
        inp.addEventListener('input', () => { td.className = ''; });
        return td;
      })))));
    const norma = s => { s = s.trim().toUpperCase().replace('MEM', 'M').replace(/^F$/, 'IF').replace(/^D$/, 'ID').replace(/^X$/, 'EX').replace(/^W$/, 'WB').replace(/^S$/, 'IS').replace(/^R$/, 'RO'); return s === '—' || s === '–' ? '-' : s; };
    const anulada = s => /^(X|✕|CANCEL)$/.test(s.trim().toUpperCase());
    const quiere = k => { const v = filas[k.i].celdas[k.c]; return v ? norma(v.x) : ''; };
    return {
      caja: h('div.rueda', tabla),
      corregir() {
        let bien = 0, total = 0, mal = 0;
        for (const k of casillas) {
          const q = quiere(k), t = norma(k.inp.value);
          if (q) total++;
          if (!q && !t) { k.td.className = ''; continue; }
          const ok = q === 'CANCEL' ? anulada(k.inp.value) : q === t; k.td.className = ok ? 'si' : 'no';
          ok ? bien++ : mal++;
        }
        return { bien, mal, total };
      },
      resolver() { for (const k of casillas) { const v = filas[k.i].celdas[k.c]; k.inp.value = v ? (v.x === 'Cancel' ? '✕' : v.x) : ''; k.td.className = ''; } },
      vaciar() { for (const k of casillas) { k.inp.value = ''; k.td.className = ''; } },
    };
  };
})(globalThis);
