/* Gráfica de líneas en SVG para el tema 02. Se dibuja al ancho real para que el texto se lea también en el móvil.
   AE.grafica02({series:[{n, pts:[[x,y]], guion}], x:{t, log2}, y:{t, log}, marcas:[{x,y,t}], vx, vt, fx, fy, nombre}) */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, NS = 'http://www.w3.org/2000/svg';
  const s = (tag, at, ...hijos) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); AE.poner(e, ...hijos); return e; };
  const color = i => `var(--s${i % 5 + 1})`;

  function escalones(min, max, n) {
    const bruto = (max - min) / n, p = Math.pow(10, Math.floor(Math.log10(bruto))), paso = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= bruto);
    const r = []; for (let v = Math.ceil(min / paso - 1e-9) * paso; v <= max + paso * 1e-6; v += paso) r.push(+v.toFixed(10));
    return r;
  }

  AE.grafica02 = function (cfg) {
    const fx = cfg.fx || (v => AE.fmt(v, 2)), fy = cfg.fy || (v => AE.fmt(v, 2));
    const series = cfg.series.filter(q => q.pts.length);
    const xs = [...new Set(series.flatMap(q => q.pts.map(p => p[0])))].sort((a, b) => a - b);
    const ys = series.flatMap(q => q.pts.map(p => p[1]));
    const zona = h('div.graf-zona'), pista = h('div.graf-pista.oculto', { role: 'status' });
    const caja = h('figure.graf',
      series.length > 1 ? h('div.graf-leyenda', series.map((q, i) => h('span', h('i', { style: `background:${color(i)}` }), q.n))) : null,
      h('div.graf-eje', cfg.y.t), h('div', { style: 'position:relative' }, zona, pista), h('div.graf-eje.x', cfg.x.t));
    let ancho = 0;
    function dibuja() {
      const W = Math.max(280, Math.floor(zona.clientWidth || 640));
      if (W === ancho) return;
      ancho = W;
      const H = Math.round(Math.max(230, Math.min(340, W * .5)));
      const larga = Math.max(...series.map(q => q.n.length));
      const mi = 52, md = series.length > 1 ? Math.min(W < 500 ? 64 : 140, larga * 7 + 14) : 16, ms = 10, mb = 26;
      const x0 = xs[0], x1 = xs[xs.length - 1];
      let y0 = cfg.y.min != null ? cfg.y.min : Math.min(...ys), y1 = cfg.y.max != null ? cfg.y.max : Math.max(...ys);
      if (y1 <= y0) y1 = y0 + 1;
      const tx = cfg.x.log2 ? Math.log2 : v => v, ty = cfg.y.log ? Math.log10 : v => v;
      let marcasY;
      if (cfg.y.log) {
        y0 = Math.pow(10, Math.floor(Math.log10(y0) + 1e-9)); y1 = Math.pow(10, Math.ceil(Math.log10(y1) - 1e-9));
        marcasY = []; const finas = Math.log10(y1 / y0) <= 2.01 ? [1, 2, 5] : [1];
        for (let v = y0; v <= y1 * 1.0001; v *= 10) finas.forEach(k => { if (k * v <= y1 * 1.0001) marcasY.push(+(k * v).toPrecision(6)); });
      } else {
        marcasY = escalones(y0, y1, 5);
        const paso = marcasY.length > 1 ? marcasY[1] - marcasY[0] : y1 - y0;
        if (marcasY[marcasY.length - 1] < y1 - 1e-9) marcasY.push(+(marcasY[marcasY.length - 1] + paso).toFixed(10));
        y1 = marcasY[marcasY.length - 1]; y0 = Math.min(y0, marcasY[0]);
      }
      const X = v => mi + (tx(x1) === tx(x0) ? .5 : (tx(v) - tx(x0)) / (tx(x1) - tx(x0))) * (W - mi - md);
      const Y = v => H - mb - (ty(Math.max(v, cfg.y.log ? y0 : -Infinity)) - ty(y0)) / (ty(y1) - ty(y0)) * (H - mb - ms);
      const marcasX = cfg.x.log2 || (cfg.x.datos && xs.length <= 12) ? xs.slice() : escalones(x0, x1, Math.max(3, Math.floor((W - mi - md) / 80)));
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': cfg.nombre || cfg.y.t });
      marcasY.forEach(v => svg.append(s('line', { x1: mi, x2: W - md, y1: Y(v), y2: Y(v), class: 'rej' }), s('text', { x: mi - 6, y: Y(v) + 4, 'text-anchor': 'end' }, fy(v))));
      let ult = -99;
      marcasX.forEach(v => { if (X(v) - ult < Math.max(28, fx(v).length * 8 + 6)) return; ult = X(v); svg.append(s('text', { x: X(v), y: H - 8, 'text-anchor': 'middle' }, fx(v))); });
      if (cfg.vx != null && cfg.vx >= x0 && cfg.vx <= x1) {
        svg.append(s('line', { x1: X(cfg.vx), x2: X(cfg.vx), y1: ms, y2: H - mb, class: 'ref' }));
        if (cfg.vt) svg.append(s('text', { x: X(cfg.vx) + (X(cfg.vx) > W / 2 ? -5 : 5), y: ms + 11, 'text-anchor': X(cfg.vx) > W / 2 ? 'end' : 'start' }, cfg.vt));
      }
      series.forEach((q, i) => svg.append(s('path', { d: q.pts.map((p, k) => `${k ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(' '), fill: 'none', style: `stroke:${color(i)}`, class: 'linea' + (q.guion ? ' guion' : '') })));
      // puntos destacados: cada nombre busca un hueco (arriba o abajo, a un lado u otro) para no pisar a otro
      const marcas = cfg.marcas || [], ocupado = marcas.map(m => [X(m.x) - 6, Y(m.y) - 6, X(m.x) + 6, Y(m.y) + 6]);
      const choca = q => q[0] < mi || q[2] > W - 2 || q[1] < 0 || q[3] > H - mb || ocupado.some(o => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1]);
      marcas.forEach(m => {
        const px = X(m.x), py = Y(m.y);
        svg.append(s('circle', { cx: px, cy: py, r: 5, class: 'punto' }));
        if (!m.t) return;
        const an = m.t.length * 7.6, sitios = [];
        for (const dy of [-8, 18, -24, 34, -40, 50]) for (const lado of [1, -1]) sitios.push({ x: px + lado * 8, y: py + dy, lado });
        const caja = q => [q.lado > 0 ? q.x : q.x - an, q.y - 11, q.lado > 0 ? q.x + an : q.x, q.y + 3];
        const q = sitios.find(z => !choca(caja(z))) || sitios[0];
        ocupado.push(caja(q));
        svg.append(s('text', { x: q.x, y: q.y, 'text-anchor': q.lado > 0 ? 'start' : 'end', class: 'fuerte' }, m.t));
      });
      // nombres al final de cada línea, separados para que no se pisen
      if (series.length > 1) {
        const et = series.map((q, i) => ({ i, n: q.n, y: Y(q.pts[q.pts.length - 1][1]) })).sort((a, b) => a.y - b.y);
        et.forEach((e, k) => { if (k && e.y - et[k - 1].y < 14) e.y = et[k - 1].y + 14; });
        const sobra = et.length ? et[et.length - 1].y - (H - mb) : 0;
        if (sobra > 0) for (let k = et.length - 1; k >= 0; k--) { et[k].y = Math.min(et[k].y - (k === et.length - 1 ? sobra : 0), k === et.length - 1 ? H - mb : et[k + 1].y - 14); }
        const caben = Math.floor((md - 8) / 7);
        et.forEach(e => svg.append(s('text', { x: W - md + 7, y: e.y + 4, class: 'nom' }, e.n.length > caben ? e.n.slice(0, caben - 1) + '…' : e.n)));
      }
      const guia = s('line', { y1: ms, y2: H - mb, class: 'guia', visibility: 'hidden' });
      svg.append(guia);
      const fuera = () => { guia.setAttribute('visibility', 'hidden'); pista.classList.add('oculto'); };
      svg.addEventListener('pointerleave', fuera);
      const mira = ev => {
        const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * W / r.width;
        const x = xs.reduce((a, b) => Math.abs(X(b) - px) < Math.abs(X(a) - px) ? b : a, xs[0]);
        guia.setAttribute('x1', X(x)); guia.setAttribute('x2', X(x)); guia.setAttribute('visibility', 'visible');
        AE.vaciar(pista, h('b', `${cfg.x.corto || cfg.x.t}: ${fx(x)}`), series.map((q, i) => { const p = q.pts.find(z => z[0] === x); return p ? h('div', h('i', { style: `background:${color(i)}` }), `${q.n}: ${fy(p[1])}`) : null; }));
        pista.classList.remove('oculto');
        pista.style.left = X(x) > W / 2 ? '' : `${X(x) + 10}px`; pista.style.right = X(x) > W / 2 ? `${W - X(x) + 10}px` : '';
      };
      svg.addEventListener('pointermove', mira); svg.addEventListener('pointerdown', mira);
      AE.vaciar(zona, svg);
    }
    // el primer dibujo espera a que el nodo esté en la página para medir su ancho
    if (g.ResizeObserver) new ResizeObserver(() => dibuja()).observe(zona); else setTimeout(dibuja, 0);
    return caja;
  };
})(globalThis);
