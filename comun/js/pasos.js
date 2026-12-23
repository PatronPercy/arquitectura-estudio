/* Control paso a paso: botones, deslizador, reproducción y flechas del teclado */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const vivos = new Set(); // si hay varios controles en pantalla, las flechas mueven solo uno
  const enPantalla = c => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  /** const p = AE.pasos({nombre:'Ciclo', alCambiar:t=>…}); p.fijar(max, t) */
  AE.pasos = function ({ nombre = 'Paso', alCambiar, min = 0 }) {
    let max = 1, t = min, reloj = null;
    const out = h('output', { 'aria-live': 'off' });
    const rango = h('input', { type: 'range', min, max, value: min, step: 1, 'aria-label': nombre, oninput: () => ir(+rango.value) });
    const b = (txt, tit, f, c = '') => h('button' + c, { type: 'button', title: tit, 'aria-label': tit, onclick: f }, txt);
    const play = b('Reproducir', 'Reproducir', () => reloj ? parar() : arrancar());
    const ini = b('⏮', 'Ir al principio', () => ir(min)), ant = b('◀', 'Paso anterior (flecha izquierda)', () => ir(t - 1));
    const sig = b('Siguiente ▶', 'Paso siguiente (flecha derecha)', () => ir(t + 1), '.pri'), fin = b('⏭', 'Ir al final', () => ir(max));
    const caja = h('div.pasos', ini, ant, out, sig, fin, rango, play);
    const pintar = () => { out.textContent = `${nombre} ${t}/${max}`; rango.max = max; rango.value = t; ini.disabled = ant.disabled = t <= min; sig.disabled = fin.disabled = t >= max; };
    function ir(n, callar) { t = Math.max(min, Math.min(max, n)); if (t >= max) parar(); pintar(); if (!callar) alCambiar(t); }
    function arrancar() { if (t >= max) ir(min); play.textContent = 'Pausa'; reloj = setInterval(() => ir(t + 1), 900); }
    function parar() { clearInterval(reloj); reloj = null; play.textContent = 'Reproducir'; }
    const tecla = e => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target !== rango) return;
      const visible = c => c.isConnected && c.offsetParent !== null;
      if (!visible(caja) || e.altKey || e.ctrlKey || e.metaKey) return;
      const xs = [...vivos].filter(visible), mio = xs.find(c => c.contains(e.target)) || xs.find(enPantalla) || xs[0];
      if (mio !== caja) return;
      if (e.key === 'ArrowRight' && e.target !== rango) { ir(t + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft' && e.target !== rango) { ir(t - 1); e.preventDefault(); }
    };
    document.addEventListener('keydown', tecla); vivos.add(caja);
    return { caja, fijar(m, n = min) { parar(); max = Math.max(min, m); ir(n); }, get t() { return t; }, get max() { return max; }, ir, limpiar() { parar(); vivos.delete(caja); document.removeEventListener('keydown', tecla); } };
  };
})(globalThis);
