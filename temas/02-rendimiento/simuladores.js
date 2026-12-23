/* Pantallas de los simuladores del tema 02. El cálculo está en motores/. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, T = AE.m.t02, f = AE.fmt;
  const S = AE.sims02 = {};
  const COL = i => `var(--s${i % 5 + 1})`;
  const fn = (x, d = 3) => f(x, d);

  /* ── Piezas comunes ── */
  function pinta(err, vista, fun) {
    try { fun(); AE.vaciar(err); vista.classList.remove('oculto'); return true; }
    catch (e) { AE.vaciar(err, h('div.error', { role: 'alert' }, e.message)); vista.classList.add('oculto'); if (!(e instanceof Error) || e instanceof TypeError) console.error(e); return false; }
  }
  /** Control paso a paso: los pasos se van acumulando y el total solo sale en el último */
  function porPasos(cifras, dibujo) {
    const lista = h('ol.pasoslista', { 'aria-live': 'polite' }), res = h('div.cifras'), dib = h('div');
    let ps = [], fin = () => [], dib0 = null, al0 = null;
    const pasos = AE.pasos({ nombre: 'Paso', alCambiar: t => ver(t) });
    function ver(t) {
      AE.vaciar(res, t >= ps.length ? fin() : h('p.nota', 'El resultado aparece en el último paso. Con ⏭ vas directamente al final.'));
      AE.vaciar(lista, t === 0 ? h('li.nota', 'Pulsa Siguiente o la flecha derecha. Antes de avanzar, intenta calcular el paso.') : ps.slice(0, t).map((p, i) => h('li' + (i === t - 1 ? '.on' : ''), p())));
      if (dib0) AE.vaciar(dib, dib0(t));
      if (al0) al0(t, ps.length);          // lo que se dibuja fuera del control, al ritmo de los pasos
    }
    return {
      caja: h('div', res, dib, pasos.caja, lista),
      poner(nuevos, cifra, desde0, dibuja, alPaso) { ps = nuevos; fin = cifra; dib0 = dibuja || null; al0 = alPaso || null; pasos.fijar(ps.length, desde0 ? 0 : ps.length); },
      limpiar: () => pasos.limpiar(),
    };
  }
  const paso = (titulo, ...cuerpo) => () => [h('b', titulo), ...cuerpo.map(c => typeof c === 'string' ? h('div', c) : c)];
  const formula = t => h('div.formula', t);

  /** Filas editables. cols: [{k, t, tipo:'txt'|'num'|'si'}]. Devuelve {caja, datos, poner} */
  function filas(cols, alCambiar, nueva, nombre = 'parte') {
    let datos = [];
    const cuerpo = h('div.filas');
    function dibuja() {
      AE.vaciar(cuerpo, datos.map((d, i) => h('div.filaed', cols.map(c => {
        if (c.tipo === 'si') return h('label.casilla', h('input', { type: 'checkbox', checked: !!d[c.k], 'aria-label': `${c.t}, ${nombre} ${i + 1}`, onchange: e => { d[c.k] = e.target.checked; alCambiar(); } }), c.t);
        return h('label', c.t, h('input', { value: String(d[c.k] ?? ''), 'aria-label': `${c.t}, ${nombre} ${i + 1}`, autocomplete: 'off', inputmode: c.tipo === 'num' ? 'decimal' : null, oninput: e => { d[c.k] = e.target.value; alCambiar(); } }));
      }), h('button.mini', { type: 'button', disabled: datos.length < 2, 'aria-label': `Quitar ${nombre} ${i + 1}`, onclick: () => { datos.splice(i, 1); dibuja(); alCambiar(); } }, 'Quitar'))));
    }
    const mas = h('button.mini', { type: 'button', onclick: () => { if (datos.length >= 8) return; datos.push(nueva(datos.length)); dibuja(); alCambiar(); } }, `Añadir ${nombre}`);
    return { caja: h('div', cuerpo, mas), get datos() { return datos; }, poner(d) { datos = d.map(x => ({ ...x })); dibuja(); } };
  }
  const n2 = (x, nombre) => { const v = AE.num(x); if (!Number.isFinite(v)) throw new Error(`«${x}» no es un número válido en ${nombre}.`); return v; };

  /** Barra apilada horizontal. trozos: [{n, v, i, pend}] sobre un total «max» */
  const barra = (rotulo, trozos, max, total) => h('div.barraap', h('span', rotulo),
    h('div.pista', { role: 'img', 'aria-label': `${rotulo}: ${trozos.map(t => `${t.n} ${fn(t.v, 2)}`).join(', ')}` }, trozos.filter(t => t.v > 0).map(t => h('i' + (t.pend ? '.pend' : ''), { style: `width:${100 * t.v / max}%;--c:${COL(t.i)}`, title: `${t.n}: ${fn(t.v, 2)}` }))),
    h('b', total));
  const leyenda = nombres => h('div.graf-leyenda', nombres.map((n, i) => h('span', h('i', { style: `background:${COL(i)}` }), n)));

  /* ── 1. Amdahl por partes ── */
  const P_SRV = [{ t: 'Cómputo', p: '90', par: false, vel: '5' }, { t: 'E/S', p: '10', par: false, vel: '1' }];
  S.amdahl = el => {
    const err = h('div'), vista = h('div'), nota = h('p.nota'), extra = h('div');
    const P = AE.campos([{ id: 'n0', t: 'Núcleos de la máquina original', tipo: 'num', v: 4, min: 1, max: 100000 }, { id: 'n', t: 'Núcleos de la máquina nueva', tipo: 'num', v: 16, min: 1, max: 100000 }, { id: 'T', t: 'Tiempo original (s)', tipo: 'num', v: 100, min: .001, max: 1e9, paso: .001, mas: true }].map(d => ({ ...d, pre: 'am-' })), () => { casos.soltar(); calc(); });
    const F = filas([{ k: 't', t: 'Parte', tipo: 'txt' }, { k: 'p', t: '% del tiempo', tipo: 'num' }, { k: 'par', t: 'Se reparte entre núcleos', tipo: 'si' }, { k: 'vel', t: 'Factor por núcleo', tipo: 'num' }], () => { casos.soltar(); calc(); }, () => ({ t: 'Nueva parte', p: '0', par: false, vel: '1' }));
    const casos = AE.casos([
      { t: 'Junio 2025 · P1', n0: 4, n: 16, r: [{ t: 'Secuencial', p: '5', par: false, vel: '1' }, { t: 'Paralela sin coma flotante', p: '190/3', par: true, vel: '1' }, { t: 'Paralela de coma flotante', p: '95/3', par: true, vel: '0,5' }], nota: 'Un tercio de la parte paralela es coma flotante, y en la máquina nueva es el doble de lenta. Se supone que la parte secuencial no tiene coma flotante.' },
      { t: 'E2_2 · ej. 1 A (SSD)', n0: 8, n: 8, r: [{ t: 'Secuencial', p: '30', par: false, vel: '1' }, { t: 'Cálculo paralelo', p: '45', par: true, vel: '1' }, { t: 'E/S', p: '25', par: false, vel: '5' }], nota: 'Un SSD que tarda la quinta parte en la E/S.' },
      { t: 'E2_2 · ej. 1 B (40 núcleos)', n0: 8, n: 40, r: [{ t: 'Secuencial', p: '30', par: false, vel: '1' }, { t: 'Cálculo paralelo', p: '45', par: true, vel: '1' }, { t: 'E/S', p: '25', par: false, vel: '1' }], nota: 'Se pasa de 8 a 40 núcleos.' },
      { t: 'Servidor web', n0: 1, n: 1, r: P_SRV, nota: 'Rendimiento · 14: el cómputo (90 %) mejora 5 veces.' },
    ], c => { P.poner({ n0: c.n0, n: c.n }); F.poner(c.r); nota.textContent = c.nota; calc(true); }, nota);
    const PP = porPasos();
    function calc(desde0) {
      pinta(err, vista, () => {
        const v = P.leer(), partes = F.datos.map(d => ({ t: d.t || 'Sin nombre', p: n2(d.p, 'el porcentaje'), par: d.par, vel: n2(d.vel, 'el factor') }));
        const R = T.partes(partes, v.n0, v.n), nombres = partes.map(q => q.t), seg = s => `${fn(s * v.T / 100, 2)} s`;
        const max = Math.max(100, ...R.filas.map((_, k) => R.hasta(k + 1).t), R.despues);
        const dibujo = t => h('div', leyenda(nombres),
          barra('Antes', R.filas.map((x, i) => ({ n: x.t, v: x.antes, i })), max, '100 %'),
          barra('Después', R.filas.map((x, i) => i < t ? { n: x.t, v: x.despues, i } : { n: x.t + ' (pendiente)', v: x.antes, i, pend: true }), max, `${fn(R.hasta(Math.min(t, R.filas.length)).t, 2)} %`));
        const ps = R.filas.map((x, i) => paso(`${x.t}: ${fn(x.antes, 2)} % del tiempo (${seg(x.antes)})`,
          x.par ? `Aceleración de la parte: (${v.n} / ${v.n0} núcleos) · ${fn(x.vel)} = ${fn(x.acel)}.` : `No se reparte: su aceleración es solo el factor, ${fn(x.acel)}.`,
          formula(`Después: ${fn(x.antes, 2)} / ${fn(x.acel)} = ${fn(x.despues, 3)} % (${seg(x.despues)}). Aceleración acumulada: ${fn(R.hasta(i + 1).S)}.`)));
        ps.push(paso('Se suman los tiempos nuevos',
          formula(`T nuevo = ${R.filas.map(x => fn(x.despues, 3)).join(' + ')} = ${fn(R.despues, 3)} %`),
          formula(`S = 100 / ${fn(R.despues, 3)} = ${fn(R.S)}`)));
        const hayPar = partes.some(q => q.par), ns = T.potencias(Math.max(64, v.n, v.n0));
        const sinPar = h('p.nota', 'Ninguna parte se reparte entre núcleos: cambiar el número de núcleos no tiene efecto.');
        const curva = () => [h('h3', 'Aceleración según los núcleos de la máquina nueva'), h('p.nota', 'La línea discontinua es el límite: con infinitos núcleos solo queda lo que no se reparte.'),
          AE.grafica02({ series: [{ n: 'S', pts: ns.map(p => [p, T.partes(partes, v.n0, p).S]) }].concat(Number.isFinite(R.limite) ? [{ n: 'Límite', guion: true, pts: ns.map(p => [p, R.limite]) }] : []), x: { t: 'Núcleos de la máquina nueva', corto: 'Núcleos', log2: true }, y: { t: 'Aceleración global', min: 0 }, fx: v => f(v, 0) }),
          h('details', h('summary', 'Ver los datos en una tabla'), AE.tabla(['Núcleos', 'Aceleración'], ns.map(p => [f(p, 0), fn(T.partes(partes, v.n0, p).S)]), { num: [0, 1] }))];
        PP.poner(ps, () => [AE.cifra(fn(R.S), 'aceleración global', true), AE.cifra(seg(R.despues), `tiempo nuevo (antes ${fn(v.T, 2)} s)`), ...(hayPar ? [AE.cifra(fn(R.limite), 'límite con núcleos infinitos')] : [])], desde0, dibujo,
          (t, max) => AE.vaciar(extra, !hayPar ? sinPar : t >= max ? curva() : null));
      });
    }
    AE.poner(vista, PP.caja, extra);
    AE.poner(el, h('h2', 'Amdahl por partes'), h('p', 'Reparte el tiempo original en partes. Cada una puede acelerar de forma distinta, o incluso ir más despacio.'), casos.caja, nota, P.caja, F.caja, err, vista);
    casos.elegir(0);
    return () => PP.limpiar();
  };

  /* ── 2. Amdahl, Gustafson y eficiencia ── */
  S.escalado = el => {
    const err = h('div'), vista = h('div'), nota = h('p.nota'), graf = h('div'), errC = h('div'), vistaC = h('div');
    const P = AE.campos([{ id: 'F', t: 'Fracción paralela F (%)', tipo: 'num', v: 80, min: 0, max: 100, paso: .01 }, { id: 'M', t: 'Procesadores M', tipo: 'num', v: 100, min: 1, max: 1000000 }].map(d => ({ ...d, pre: 'es-' })), () => { casos.soltar(); calc(); });
    const C = AE.campos([{ id: 'Fs', t: 'Valores de F a comparar (%), separados por espacios', tipo: 'txt', v: '50 60 70 80 90' }, { id: 'max', t: 'Máximo de procesadores', tipo: 'num', v: 128, min: 2, max: 65536 },
      { id: 'met', t: 'Qué se dibuja', tipo: 'sel', v: 'amdahl', op: [['amdahl', 'Aceleración (Amdahl)'], ['gustafson', 'Aceleración (Gustafson)'], ['efA', 'Eficiencia (Amdahl)'], ['efG', 'Eficiencia (Gustafson)']] }].map(d => ({ ...d, pre: 'cu-' })), () => { casos.soltar(); curvas(); });
    const casos = AE.casos([
      { t: 'E2_2 · M = 10', F: 80, M: 10, nota: 'E2_2 · ej. 2 y 3: aplicación paralelizable al 80 %.' },
      { t: 'E2_2 · M = 100', F: 80, M: 100, nota: 'Pasar de 10 a 100 procesadores apenas mejora con Amdahl.' },
      { t: 'E2_2 · M = 1000', F: 80, M: 1000, nota: 'Amdahl se acerca al límite, 5.' },
      { t: 'F = 95 %', F: 95, M: 64, nota: 'Con un 5 % secuencial el límite es 20.' },
    ], c => { P.poner({ F: c.F, M: c.M }); nota.textContent = c.nota; calc(true); }, nota);
    const PP = porPasos();
    function calc(desde0) {
      pinta(err, vista, () => {
        const v = P.leer(), F = v.F / 100, M = v.M, SA = T.amdahl(F, M), SG = T.gustafson(F, M);
        PP.poner([
          paso('Parte secuencial y paralela', `Secuencial: 1 − F = ${fn(1 - F, 4)}. Paralela: F = ${fn(F, 4)}.`),
          paso('Amdahl: el problema no cambia', formula(`S = 1 / ((1 − F) + F / M) = 1 / (${fn(1 - F, 4)} + ${fn(F, 4)} / ${M}) = 1 / ${fn(1 - F + F / M, 6)} = ${fn(SA, 4)}`)),
          paso('Eficiencia de Amdahl', formula(`E = S / M = ${fn(SA, 4)} / ${M} = ${fn(100 * SA / M, 3)} %`)),
          paso('Gustafson: el problema crece', formula(`S = M − (1 − F) · (M − 1) = ${M} − ${fn(1 - F, 4)} · ${M - 1} = ${fn(SG, 4)}`), formula(`E = ${fn(SG, 4)} / ${M} = ${fn(100 * SG / M, 3)} %`)),
          paso('Límites', F < 1 ? `Amdahl no puede pasar de 1 / (1 − F) = ${fn(1 / (1 - F), 4)}.` : 'Sin parte secuencial Amdahl no tiene límite.', `La eficiencia de Gustafson tiende a F = ${fn(100 * F, 3)} %.`),
        ], () => [AE.cifra(fn(SA, 4), 'aceleración de Amdahl', true), AE.cifra(fn(100 * SA / M, 2) + ' %', 'eficiencia de Amdahl'), AE.cifra(fn(SG, 4), 'aceleración de Gustafson'), AE.cifra(fn(100 * SG / M, 2) + ' %', 'eficiencia de Gustafson'), AE.cifra(F < 1 ? fn(1 / (1 - F), 2) : '∞', 'límite de Amdahl')], desde0);
      });
    }
    function curvas() {
      pinta(errC, vistaC, () => {
        const v = C.leer(), Fs = String(v.Fs).split(/[\s;]+/).filter(Boolean).map(x => n2(x, 'F') / 100);
        if (!Fs.length || Fs.length > 5) throw new Error('Pon entre 1 y 5 valores de F separados por espacios.');
        Fs.forEach(F => T.pide(F, 'F', 0, 1));
        const ns = T.potencias(v.max), cs = T.curvas(Fs, ns, v.met), ef = v.met.startsWith('ef');
        const nom = F => `F = ${fn(F, 3)}`, tit = { amdahl: 'Aceleración (Amdahl)', gustafson: 'Aceleración (Gustafson)', efA: 'Eficiencia (Amdahl)', efG: 'Eficiencia (Gustafson)' }[v.met];
        AE.vaciar(graf, AE.grafica02({ series: cs.map(c => ({ n: nom(c.F), pts: c.pts })), x: { t: 'Número de procesadores (escala logarítmica)', corto: 'M', log2: true }, y: { t: tit, min: 0, max: ef ? 1 : null }, fx: x => f(x, 0), fy: y => f(y, ef ? 3 : 2) }),
          AE.tabla(['M', ...Fs.map(nom)], ns.map((p, i) => [f(p, 0), ...cs.map(c => fn(c.pts[i][1], ef ? 4 : 3))]), { num: Fs.map((_, i) => i + 1).concat(0) }));
      });
    }
    AE.poner(vista, PP.caja); AE.poner(vistaC, graf);
    AE.poner(el, h('h2', 'Amdahl, Gustafson y eficiencia'), h('p', 'Primero un punto concreto, paso a paso. Debajo, las curvas para comparar varias fracciones paralelas.'), casos.caja, nota, P.caja, err, vista,
      h('h3', { style: 'margin-top:34px' }, 'Curvas comparadas'), C.caja, errC, vistaC);
    casos.elegir(1); curvas();
    return () => PP.limpiar();
  };

  /* ── 3. CPI por clases ── */
  S.cpi = el => {
    const err = h('div'), vista = h('div'), nota = h('p.nota');
    const P = AE.campos([{ id: 'ic', t: 'Instrucciones (millones)', tipo: 'num', v: 25000, min: .001, max: 1e9, paso: .000001 }, { id: 'fa', t: 'Frecuencia original (GHz)', tipo: 'num', v: 5, min: .01, max: 100, paso: .01 }, { id: 'fb', t: 'Frecuencia nueva (GHz)', tipo: 'num', v: 5, min: .01, max: 100, paso: .01 },
      { id: 'cpim', t: 'CPI medio conocido (vacío si no)', tipo: 'txt', v: '' }, { id: 'tm', t: 'Tiempo medido en s (vacío si no)', tipo: 'txt', v: '30' }].map(d => ({ ...d, pre: 'cp-' })), () => { casos.soltar(); calc(); });
    const F = filas([{ k: 't', t: 'Clase', tipo: 'txt' }, { k: 'pct', t: '% de instrucciones', tipo: 'num' }, { k: 'a', t: 'CPI (? si no se sabe)', tipo: 'num' }, { k: 'b', t: 'CPI nuevo (vacío: igual)', tipo: 'num' }], () => { casos.soltar(); calc(); }, () => ({ t: 'Nueva clase', pct: '0', a: '1', b: '' }), 'clase');
    const c4 = (cp) => [{ t: 'Carga y almacenamiento', pct: '20', a: cp[0], b: '' }, { t: 'Coma flotante', pct: '15', a: cp[1], b: '' }, { t: 'Aritmética entera', pct: '40', a: cp[2], b: cp[3] }, { t: 'Saltos', pct: '25', a: cp[4], b: '' }];
    const casos = AE.casos([
      { t: 'Enero 2026 · C7', ic: 25000, fa: 5, fb: 5, cpim: '', tm: '30', r: [{ t: 'FP simple', pct: '20', a: '6', b: '' }, { t: 'FP avanzada', pct: '5', a: '20', b: '5' }, { t: 'Resto', pct: '75', a: '?', b: '' }], nota: 'Falta el CPI del resto. Sale del tiempo medido: 30 s.' },
      { t: 'Junio 2026 · C4', ic: 2, fa: 2, fb: 2, cpim: '1,5', tm: '', r: c4(['?', '?', '?', '0,5', '?']), nota: 'No se da el CPI de cada clase. La única forma de resolverlo es suponer que todas tienen CPI 1,5.' },
      { t: 'C4 con CPI distintos', ic: 2, fa: 2, fb: 2, cpim: '', tm: '', r: c4(['3', '2', '0,75', '0,25', '1,2']), nota: 'Ejemplo propio con el mismo CPI medio (1,5). El ahorro ya no es el del examen.' },
    ], c => { P.poner({ ic: c.ic, fa: c.fa, fb: c.fb, cpim: c.cpim, tm: c.tm }); F.poner(c.r); nota.textContent = c.nota; calc(true); }, nota);
    const PP = porPasos(), aviso = h('div');
    function calc(desde0) {
      pinta(err, vista, () => {
        const v = P.leer(), ic = v.ic * 1e6, fa = v.fa * 1e9, fb = v.fb * 1e9;
        const falta = [], crudas = F.datos.map((d, i) => { const q = String(d.a).trim(), x = q === '' || q === '?' ? null : n2(q, 'el CPI'); if (x == null) falta.push(i); return { t: d.t || 'Sin nombre', pct: n2(d.pct, 'el porcentaje'), cpi: x, b: String(d.b).trim() === '' ? null : n2(d.b, 'el CPI nuevo') }; });
        T.suman100(crudas.map(c => c.pct));
        const medio = () => {
          if (String(v.cpim).trim()) return { x: T.pide(n2(v.cpim, 'el CPI medio'), 'El CPI medio', 1e-6), de: null };
          if (String(v.tm).trim()) { const t = T.pide(n2(v.tm, 'el tiempo medido'), 'El tiempo medido', 1e-12); return { x: T.cpiMedido(t, fa, ic), de: t }; }
          throw new Error('Falta el CPI de alguna clase. Da el CPI medio o el tiempo medido para poder calcularlo.');
        };
        AE.vaciar(aviso);
        const dados = [String(v.cpim).trim() && 'el CPI medio', String(v.tm).trim() && 'el tiempo medido'].filter(Boolean);
        if (!falta.length && dados.length) AE.poner(aviso, h('p.nota', `No falta el CPI de ninguna clase: no se usa ${dados.join(' ni ')}.`));
        else if (falta.length && dados.length === 2) AE.poner(aviso, h('p.nota', 'Has dado el CPI medio y el tiempo: se usa el CPI medio.'));
        const ps = [];
        if (falta.length) {
          const M = medio();
          if (M.de != null) ps.push(paso('CPI medio a partir del tiempo', formula(`CPI = t · f / IC = ${fn(M.de)} · ${fn(v.fa)}·10⁹ / ${f(v.ic, 6)}·10⁶ = ${fn(M.x, 4)}`)));
          if (falta.length === crudas.length) {
            crudas.forEach(c => { c.cpi = M.x; });
            AE.poner(aviso, h('div.aviso', h('b', 'Suposición. '), `No se sabe el CPI de ninguna clase: se toma ${fn(M.x, 4)} para todas. Solo así la fracción de instrucciones coincide con la de tiempo.`));
            ps.push(paso('Sin CPI por clase hay que suponer', `Todas las clases tienen CPI ${fn(M.x, 4)}.`));
          } else {
            if (falta.length > 1) throw new Error('Solo puede faltar el CPI de una clase (o el de todas).');
            const i = falta[0], conocidas = crudas.filter((_, k) => k !== i), R = T.cpiResto(M.x, conocidas);
            crudas[i].cpi = R.cpi;
            ps.push(paso(`CPI de «${crudas[i].t}»`, formula(`${fn(M.x, 4)} = ${conocidas.map(c => `${fn(c.pct / 100, 4)}·${fn(c.cpi, 4)}`).join(' + ')} + ${fn(crudas[i].pct / 100, 4)}·x`), formula(`x = ${fn(R.cpi, 4)}`)));
          }
        }
        const A = T.porClases(crudas, { ic, f: fa }), B = T.porClases(crudas.map(c => ({ ...c, cpi: c.b == null ? c.cpi : c.b })), { ic, f: fb }), S_ = A.t / B.t;
        // una sola unidad para todos los tiempos, elegida por el original
        const [por, uni] = A.t >= 1 ? [1, 's'] : A.t >= 1e-3 ? [1e3, 'ms'] : [1e6, 'µs'], tt = t => `${fn(t * por, 4)} ${uni}`;
        ps.push(paso('CPI medio', formula(`CPI = Σ (% · CPI) = ${crudas.map(c => `${fn(c.pct / 100, 4)}·${fn(c.cpi, 4)}`).join(' + ')} = ${fn(A.cpi, 4)}`)));
        const iFrac = ps.length;
        ps.push(paso('Fracción de tiempo de cada clase', 'No es la fracción de instrucciones: pesa cada clase por su CPI.',
          AE.tabla(['Clase', '% de instrucciones', 'CPI', '% del tiempo'], A.filas.map(x => [x.t, fn(x.pct, 2), fn(x.cpi, 4), fn(100 * x.fracT, 2)]), { num: [1, 2, 3] })));
        ps.push(paso('Tiempo original', formula(`t = IC · CPI / f = ${f(v.ic, 6)}·10⁶ · ${fn(A.cpi, 4)} / ${fn(v.fa)}·10⁹ = ${tt(A.t)}`)));
        ps.push(paso('Máquina nueva', formula(`CPI nuevo = ${fn(B.cpi, 4)}; t = ${tt(B.t)}`), formula(`S = ${tt(A.t)} / ${tt(B.t)} = ${fn(S_, 4)}`)));
        const cambiadas = crudas.map((c, i) => i).filter(i => crudas[i].b != null && crudas[i].b !== crudas[i].cpi);
        if (cambiadas.length === 1 && v.fa === v.fb && crudas[cambiadas[0]].b > 0) {
          const i = cambiadas[0], R = T.acelerarClase(crudas, i, crudas[i].cpi / crudas[i].b, { ic, f: fa }), k = crudas[i].cpi / crudas[i].b;
          ps.push(paso('Comprobación con Amdahl', `Solo cambia «${crudas[i].t}», que mejora ${fn(k, 4)} veces.`,
            formula(`Con la fracción de tiempo: 1 / (${fn(1 - R.fracT, 4)} + ${fn(R.fracT, 4)} / ${fn(k, 4)}) = ${fn(R.S, 4)}`),
            Math.abs(R.fracT - R.fracI) > 1e-6 ? formula(`Con la fracción de instrucciones saldría ${fn(R.Smal, 4)}. Está mal.`) : 'Aquí las dos fracciones coinciden porque su CPI es igual al CPI medio.'));
        }
        const dibujo = t => t > iFrac ? h('div', leyenda(crudas.map(c => c.t)), barra('Instrucciones', A.filas.map((x, i) => ({ n: x.t, v: x.pct, i })), 100, '100 %'), barra('Tiempo', A.filas.map((x, i) => ({ n: x.t, v: 100 * x.fracT, i })), 100, '100 %')) : null;
        PP.poner(ps, () => [AE.cifra(fn(S_, 4), 'aceleración global', true), AE.cifra(fn(A.cpi, 4), 'CPI original'), AE.cifra(fn(B.cpi, 4), 'CPI nuevo'), AE.cifra(tt(A.t), 'tiempo original'), AE.cifra(tt(B.t), 'tiempo nuevo'), AE.cifra(tt(Math.abs(A.t - B.t)), A.t >= B.t ? 'tiempo ahorrado' : 'tiempo de más')], desde0, dibujo);
      });
    }
    AE.poner(vista, aviso, PP.caja);
    AE.poner(el, h('h2', 'CPI por clases de instrucción'), h('p', 'El tiempo es IC · CPI / f. La fracción de instrucciones de una clase casi nunca es su fracción de tiempo.'), casos.caja, nota, F.caja, P.caja, err, vista);
    casos.elegir(0);
    return () => PP.limpiar();
  };

  /* ── 4. Potencia y energía: dos sistemas ── */
  S.potencia = el => {
    const err = h('div'), vista = h('div'), nota = h('p.nota'), zona = h('div');
    const modo = h('select', { id: 'po-modo', onchange: () => { casos.soltar(); monta(); calc(); } }, h('option', { value: 'ciclos' }, 'Mismo trabajo: ciclos'), h('option', { value: 'tiempo' }, 'Sé el tiempo de cada uno'), h('option', { value: 'directo' }, 'Sé potencia y tiempo'));
    let PA, PB;
    const defs = m => (m === 'directo' ? [{ id: 'p', t: 'Potencia (W)', tipo: 'num', v: 100, min: 0, max: 1e9, paso: .001 }, { id: 't', t: 'Tiempo (s)', tipo: 'num', v: 10, min: .001, max: 1e12, paso: .001 }]
      : [{ id: 'C', t: 'Capacidad conmutada (nF)', tipo: 'num', v: 40, min: 0, max: 1e6, paso: .001 }, { id: 'V', t: 'Voltaje (V)', tipo: 'num', v: 1.2, min: .001, max: 100, paso: .001 }, { id: 'f', t: 'Frecuencia (GHz)', tipo: 'num', v: 3, min: .001, max: 1000, paso: .001 }, { id: 'I', t: 'Corriente estática (A)', tipo: 'num', v: 0, min: 0, max: 1e6, paso: .001 },
        m === 'ciclos' ? { id: 'w', t: 'Trabajo (miles de millones de ciclos)', tipo: 'num', v: 30, min: .001, max: 1e9, paso: .000001 } : { id: 't', t: 'Tiempo (s)', tipo: 'num', v: 10, min: .001, max: 1e12, paso: .001 }]);
    function monta() {
      PA = AE.campos(defs(modo.value).map(d => ({ ...d, pre: 'poa-' })), () => { casos.soltar(); calc(); });
      PB = AE.campos(defs(modo.value).map(d => ({ ...d, pre: 'pob-' })), () => { casos.soltar(); calc(); });
      AE.vaciar(zona, h('div.dos', h('section', h('h3', 'Sistema A (referencia)'), PA.caja), h('section', h('h3', 'Sistema B'), PB.caja)));
    }
    const base = { C: 40, V: 1.2, f: 3, I: 0, w: 30 };
    const casos = AE.casos([
      { t: 'E2_1 · ej. 3', m: 'ciclos', a: base, b: { ...base, V: .84, f: 1.8 }, nota: 'B baja el voltaje al 70 % y la frecuencia al 60 %. Solo potencia dinámica.' },
      { t: 'Tendencias · 10', m: 'ciclos', a: base, b: { ...base, V: 1.02, f: 2.55 }, nota: 'Voltaje y frecuencia al 85 %.' },
      { t: 'Con 20 % estática', m: 'ciclos', a: { ...base, I: 18 }, b: { ...base, V: .84, f: 1.8, I: 18 }, nota: 'Como en E2_1 · ej. 3, pero con fugas: la estática es el 20 % en A (Tendencias · 14).' },
      { t: 'Tendencias · 8', m: 'directo', a: { p: 100, t: 10 }, b: { p: 150, t: 2 }, nota: 'El segundo usa un 50 % más de potencia y tarda el 20 %. Aquí es el sistema B; A es la referencia.' },
    ], c => { modo.value = c.m; monta(); PA.poner(c.a); PB.poner(c.b); nota.textContent = c.nota; calc(true); }, nota);
    const PP = porPasos();
    function calc(desde0) {
      pinta(err, vista, () => {
        const m = modo.value, lee = q => { const v = q.leer(); return m === 'directo' ? { p: v.p, t: v.t, e: v.p * v.t, edp: v.p * v.t * v.t } : T.sistema({ C: v.C, V: v.V, f: v.f, I: v.I, ...(m === 'ciclos' ? { ciclos: v.w } : { t: v.t }) }); };
        const va = PA.leer(), vb = PB.leer(), A = lee(PA), B = lee(PB);
        const r = (a, b) => a > 0 ? `${fn(b / a, 4)}` : '—';
        const ps = [];
        if (m !== 'directo') {
          ps.push(paso('Potencia dinámica', formula(`A: ½ · ${fn(va.C)} · ${fn(va.V)}² · ${fn(va.f)} = ${fn(A.pd, 3)} W`), formula(`B: ½ · ${fn(vb.C)} · ${fn(vb.V)}² · ${fn(vb.f)} = ${fn(B.pd, 3)} W`), `B / A = ${r(A.pd, B.pd)}`));
          ps.push(paso('Potencia estática', formula(`P = I · V. A: ${fn(A.ps, 3)} W. B: ${fn(B.ps, 3)} W.`)));
          ps.push(paso('Tiempo', m === 'ciclos' ? formula(`t = ciclos / f. A: ${fn(A.t, 4)} s. B: ${fn(B.t, 4)} s.`) : `A: ${fn(A.t, 4)} s. B: ${fn(B.t, 4)} s.`));
          ps.push(paso('Energía', formula(`E = P · t. A: ${fn(A.p, 3)} · ${fn(A.t, 4)} = ${fn(A.e, 3)} J`), formula(`B: ${fn(B.p, 3)} · ${fn(B.t, 4)} = ${fn(B.e, 3)} J`),
            `Parte dinámica: A ${fn(A.ed, 3)} J y B ${fn(B.ed, 3)} J. Estática: A ${fn(A.es, 3)} J y B ${fn(B.es, 3)} J.`));
        } else ps.push(paso('Energía', formula(`A: ${fn(A.p)} W · ${fn(A.t, 4)} s = ${fn(A.e, 3)} J`), formula(`B: ${fn(B.p)} W · ${fn(B.t, 4)} s = ${fn(B.e, 3)} J`)));
        ps.push(paso('Producto energía–tiempo', formula(`EDP = E · t. A: ${fn(A.edp, 3)} J·s. B: ${fn(B.edp, 3)} J·s.`)));
        PP.poner(ps, () => [AE.cifra(r(A.e, B.e), 'energía de B respecto a A', true), AE.cifra(r(A.p, B.p), 'potencia de B respecto a A'), AE.cifra(r(A.t, B.t), 'tiempo de B respecto a A'),
          ...(m !== 'directo' ? [AE.cifra(r(A.pd, B.pd), 'potencia dinámica B / A')] : []), AE.cifra(r(A.edp, B.edp), 'energía–tiempo B / A')], desde0,
          t => t < ps.length ? null : h('div', AE.tabla(['', 'Sistema A', 'Sistema B', 'B / A'], (m === 'directo' ? [['Potencia (W)', 'p']] : [['Dinámica (W)', 'pd'], ['Estática (W)', 'ps'], ['Potencia total (W)', 'p']]).concat([['Tiempo (s)', 't'], ['Energía (J)', 'e']]).map(([n, k]) => [n, fn(A[k], 3), fn(B[k], 3), r(A[k], B[k])]), { num: [1, 2, 3] })));
      });
    }
    AE.poner(vista, PP.caja);
    AE.poner(el, h('h2', 'Potencia y energía'), h('p', 'Compara dos sistemas. La potencia se suma (dinámica más estática) y la energía es potencia por tiempo.'), casos.caja, nota,
      h('label', { for: 'po-modo', class: 'campos-area', style: 'max-width:340px' }, 'Qué datos tienes', modo), zona, err, vista);
    casos.elegir(0);
    return () => PP.limpiar();
  };

  /* ── 5. DVFS ── */
  S.dvfs = el => {
    const err = h('div'), vista = h('div'), nota = h('p.nota'), graf = h('div');
    const P = AE.campos([{ id: 'x', t: 'Frecuencia que pruebas (% de la máxima)', tipo: 'num', v: 50, min: 5, max: 100, paso: .1 }, { id: 'est', t: 'Potencia estática del procesador (%)', tipo: 'num', v: 20, min: 0, max: 100, paso: .1 },
      { id: 'resto', t: 'Resto del equipo encendido (%)', tipo: 'num', v: 50, min: 0, max: 1000, paso: .1 }, { id: 'plazo', t: 'Plazo (veces el tiempo a máxima frecuencia)', tipo: 'num', v: 3, min: 1, max: 100, paso: .01 },
      { id: 'vmin', t: 'Voltaje mínimo (%)', tipo: 'num', v: 60, min: 5, max: 100, paso: .1, mas: true }, { id: 'reposo', t: 'Potencia al terminar (%)', tipo: 'num', v: 5, min: 0, max: 1000, paso: .1, mas: true }, { id: 'fmin', t: 'Frecuencia mínima (%)', tipo: 'num', v: 20, min: 5, max: 100, paso: .1, mas: true }].map(d => ({ ...d, pre: 'dv-' })), () => { casos.soltar(); calc(); });
    const base = { x: 50, est: 20, resto: 0, plazo: 3, vmin: 60, reposo: 0, fmin: 20 };
    const casos = AE.casos([
      { t: 'Solo el procesador', c: base, nota: 'Lo que más ahorra es bajar hasta el voltaje mínimo. Más abajo ya no compensa: las fugas duran más.' },
      { t: 'Sin fugas', c: { ...base, est: 0 }, nota: 'Sin potencia estática, por debajo del voltaje mínimo la energía ya no cambia: todas esas frecuencias empatan y se muestra la más baja.' },
      { t: 'Con el resto del equipo', c: { ...base, resto: 50, reposo: 5 }, nota: 'El resto del equipo gasta mientras la tarea corre. El mejor punto está en medio.' },
      { t: 'Conviene terminar pronto', c: { ...base, x: 40, resto: 200, reposo: 5 }, nota: 'Si el resto gasta mucho, lo mejor es correr al máximo y apagar.' },
    ], c => { P.poner(c.c); nota.textContent = c.nota; calc(true); }, nota);
    const PP = porPasos();
    function calc(desde0) {
      pinta(err, vista, () => {
        const v = P.leer(), c = { est: v.est / 100, vmin: v.vmin / 100, resto: v.resto / 100, reposo: v.reposo / 100, plazo: v.plazo, fmin: v.fmin / 100 };
        const R = T.dvfs(c), x = v.x / 100;
        if (x < R.lo - 1e-9) throw new Error(`Con ese plazo y esa frecuencia mínima no se puede bajar del ${fn(100 * R.lo, 1)} %.`);
        const q = T.dvfsPunto(c, x), top = R.tope, ahorro = 1 - R.mejor.e / top.e, pc = y => `${fn(100 * y, 1)} %`;
        const serie = (n, k) => ({ n, pts: R.curva.map(p => [+(100 * p.x).toFixed(3), p[k]]) });
        const ss = [serie('Total', 'e'), serie('Dinámica', 'ed')];
        if (c.est > 0) ss.push(serie('Estática', 'es'));
        if (c.resto > 0) ss.push(serie('Resto', 'er'));
        if (c.reposo > 0) ss.push(serie('Reposo', 'eo'));
        let conMin = null;
        const dibujaCurva = fin => {
          if (fin === conMin) return;
          conMin = fin;
          AE.vaciar(graf, AE.grafica02({ series: ss, x: { t: 'Frecuencia (% de la máxima)', corto: 'f (%)' }, y: { t: 'Energía', min: 0 }, fx: z => f(z, 1), fy: z => f(z, 3), ...(fin ? { vx: +(100 * R.mejor.x).toFixed(3), vt: 'mínimo' } : {}) }),
            h('details', h('summary', 'Ver los datos en una tabla'), AE.tabla(['f (%)', 'V (%)', 'Tiempo', 'Energía'], R.curva.filter((_, i) => i % 4 === 0).map(p => [fn(100 * p.x, 1), fn(100 * p.V, 1), fn(p.t, 3), fn(p.e, 4)]), { num: [0, 1, 2, 3] })));
        };
        PP.poner([
          paso(`Voltaje a una frecuencia del ${pc(x)}`, formula(`V = max(V mínimo, f) = ${pc(q.V)}`)),
          paso('Potencia (1 = procesador a máxima frecuencia)', formula(`Dinámica: (1 − ${fn(c.est)}) · ${fn(q.V)}² · ${fn(x)} = ${fn(q.pd, 4)}`), formula(`Estática: ${fn(c.est)} · ${fn(q.V)} = ${fn(q.ps, 4)}. Resto: ${fn(c.resto)}.`)),
          paso('Tiempo', formula(`t = 1 / ${fn(x)} = ${fn(q.t, 4)} veces el original. Margen hasta el plazo: ${fn(Math.max(0, c.plazo - q.t), 4)}.`)),
          paso('Energía en todo el plazo', formula(`dinámica ${fn(q.ed, 4)} + estática ${fn(q.es, 4)} + resto ${fn(q.er, 4)} + reposo ${fn(q.eo, 4)} = ${fn(q.e, 4)}`), `A máxima frecuencia serían ${fn(top.e, 4)}.`),
          paso('El mejor ritmo', `Se prueban todas las frecuencias permitidas, del ${pc(R.lo)} al 100 %. El mínimo de energía está en el ${pc(R.mejor.x)}.`),
        ], () => [AE.cifra(pc(R.mejor.x), 'frecuencia que menos energía gasta', true), AE.cifra(fn(R.mejor.e, 3), 'energía en el mejor punto'), AE.cifra(fn(q.e, 3), `energía al ${pc(x)}`), AE.cifra(fn(top.e, 3), 'energía al 100 %'), AE.cifra(pc(ahorro), 'ahorro del mejor frente al 100 %')], desde0, null, (t, max) => dibujaCurva(t >= max));
      });
    }
    AE.poner(vista, PP.caja, h('h3', 'Energía según la frecuencia'), graf);
    AE.poner(el, h('h2', 'DVFS: ¿a qué ritmo conviene correr?'), h('p', 'Una tarea tiene un plazo. Ir despacio baja el voltaje; ir deprisa permite apagar antes.'),
      h('div.aviso', h('b', 'Modelo propio. '), 'Las diapositivas dan las fórmulas y la idea de DVFS (Tendencias · 9, 13 y 14). Aquí se supone además que el voltaje sigue a la frecuencia hasta un mínimo, que la corriente de fuga es constante y que el resto del equipo gasta una potencia fija.'),
      casos.caja, nota, P.caja, err, vista);
    casos.elegir(2);
    return () => PP.limpiar();
  };

  /* ── 6. Disponibilidad ── */
  S.disponibilidad = el => {
    const err = h('div'), vista = h('div'), nota = h('p.nota');
    const P = AE.campos([{ id: 'dato', t: 'Dato de fiabilidad', tipo: 'sel', v: 'fit', op: [['fit', 'FIT (fallos en 10⁹ horas)'], ['mttf', 'MTTF (horas)']] }, { id: 'val', t: 'Valor del FIT o del MTTF', tipo: 'num', v: 240000, min: .001, max: 1e15, paso: .000001 }, { id: 'mttr', t: 'MTTR (horas)', tipo: 'num', v: 24, min: 0, max: 1e9, paso: .000001 }, { id: 'ventas', t: 'Ventas al año (€)', tipo: 'num', v: 5000000, min: 0, max: 1e15, paso: .01 }].map(d => ({ ...d, pre: 'di-' })), () => { casos.soltar(); calc(); });
    const casos = AE.casos([
      { t: 'Enero 2025 · P1', c: { dato: 'fit', val: 240000, mttr: 24, ventas: 5000000 }, nota: 'Reparar cuesta un día. Las ventas se reparten por igual en el año.' },
      { t: 'Reparar en 4 h', c: { dato: 'fit', val: 240000, mttr: 4, ventas: 5000000 }, nota: 'El mismo servidor, con un técnico a mano.' },
      { t: 'Fallar menos', c: { dato: 'fit', val: 24000, mttr: 24, ventas: 5000000 }, nota: 'Diez veces menos fallos.' },
      { t: 'Con MTTF', c: { dato: 'mttf', val: 999, mttr: 1, ventas: 1000000 }, nota: 'Ejemplo propio: tres nueves justos.' },
    ], c => { P.poner(c.c); nota.textContent = c.nota; calc(true); }, nota);
    const PP = porPasos();
    function calc(desde0) {
      pinta(err, vista, () => {
        const v = P.leer(), mttf = v.dato === 'fit' ? T.mttfDeFit(v.val) : T.pide(v.val, 'El MTTF', 1e-6), A = T.disponibilidad(mttf, v.mttr), caida = T.caidaAnual(A), coste = T.costeCaida(A, v.ventas);
        const red = Math.round(A * 1e5) / 1e5;
        const ps = [
          paso('MTTF', v.dato === 'fit' ? formula(`MTTF = 10⁹ / FIT = 10⁹ / ${f(v.val, 6)} = ${fn(mttf, 3)} horas`) : `Te lo dan: ${fn(mttf, 3)} horas. Su FIT es ${fn(T.fitDeMttf(mttf), 2)}.`),
          paso('Disponibilidad', formula(`A = MTTF / (MTTF + MTTR) = ${fn(mttf, 3)} / (${fn(mttf, 3)} + ${fn(v.mttr, 3)}) = ${fn(A, 6)}`)),
          paso('Indisponibilidad', formula(`1 − A = ${fn(1 - A, 6)}`)),
          paso('Tiempo sin servicio al año', formula(`(1 − A) · 8760 h = ${fn(caida, 3)} horas`)),
          paso('Coste de las ventas perdidas', formula(`${f(v.ventas, 2)} · ${fn(1 - A, 6)} = ${f(coste, 2)} €`), Math.abs(coste - T.costeCaida(red, v.ventas)) >= 1 ? `Ojo al redondear: con A = ${fn(red, 5)} saldrían ${f(T.costeCaida(red, v.ventas), 0)} €.` : ''),
        ];
        PP.poner(ps, () => [AE.cifra(fn(100 * A, 4) + ' %', 'disponibilidad', true), AE.cifra(fn(mttf, 2) + ' h', 'MTTF'), AE.cifra(fn(caida, 2) + ' h', 'sin servicio al año'), AE.cifra(f(Math.round(coste), 0) + ' €', 'ventas perdidas al año')], desde0,
          t => t < ps.length ? null : h('details', h('summary', 'Cuánto es cada nivel de disponibilidad'), AE.tabla(['Disponibilidad', 'Sin servicio al año'], [.98, .99, .998, .999, .9999, .99999, .999999].map(a => { const hs = T.caidaAnual(a); return [fn(100 * a, 4) + ' %', hs >= 48 ? `${fn(hs / 24, 2)} días` : hs >= 1 ? `${fn(hs, 2)} horas` : hs * 60 >= 1 ? `${fn(hs * 60, 2)} minutos` : `${fn(hs * 3600, 1)} segundos`]; }), { num: [1] }), h('p.nota', 'Apuntes 2 · p. 10. Año de 365 días.')));
      });
    }
    AE.poner(vista, PP.caja);
    AE.poner(el, h('h2', 'Disponibilidad, MTTF y FIT'), h('p', 'Del FIT o del MTTF al dinero que se pierde.'), casos.caja, nota, P.caja, err, vista);
    casos.elegir(0);
    return () => PP.limpiar();
  };

  /* ── 7. Serie y paralelo ── */
  S.serie = el => {
    const err = h('div'), vista = h('div'), nota = h('p.nota'), compo = h('div');
    let etapas = [], modo = 'disp';
    const sel = h('select', { id: 'se-modo', onchange: () => { casos.soltar(); cambiaModo(sel.value); monta(); calc(); } }, h('option', { value: 'disp' }, 'Disponibilidad en %'), h('option', { value: 'mttf' }, 'MTTF y MTTR en horas'));
    const horas = h('input', { id: 'se-horas', inputmode: 'decimal', value: '1000', autocomplete: 'off', oninput: () => { casos.soltar(); calc(); } });
    const cajaH = h('label', { for: 'se-horas', class: 'campos-area' }, 'Fiabilidad a las … horas', horas);
    const nuevo = n => modo === 'disp' ? { t: n, a: '99,9' } : { t: n, mttf: '10000', mttr: '24' };
    const aviso = h('p.nota', { 'aria-live': 'polite' }), MTTR = 24;
    const texto = x => String(+x.toPrecision(10)).replace('.', ',');   // sin restos de coma flotante
    // al cambiar de forma de dar los datos, cada componente conserva su disponibilidad
    const cambiaModo = m => {
      if (m === modo) return;
      const raros = [];
      etapas = etapas.map(e => e.map(c => {
        if (m === 'disp') {
          const x = AE.num(c.mttf), y = AE.num(c.mttr);
          if (x > 0 && y >= 0) return { t: c.t, a: texto(100 * x / (x + y)) };
          raros.push(c.t); return { t: c.t, a: '99,9' };
        }
        const a = AE.num(c.a) / 100;
        if (a === 1) return { t: c.t, mttf: '10000', mttr: '0' };
        if (a > 0 && a < 1) return { t: c.t, mttf: texto(a * MTTR / (1 - a)), mttr: String(MTTR) };
        raros.push(c.t); return { t: c.t, mttf: '10000', mttr: String(MTTR) };
      }));
      modo = m;
      aviso.textContent = [m === 'mttf' ? `Los MTTF son equivalentes: se ha supuesto un MTTR de ${MTTR} h y cada disponibilidad no cambia. Con otro MTTR cambiaría la fiabilidad R(t).` : '',
        raros.length ? `No se ha podido convertir ${raros.join(', ')}: se le ha puesto un valor de ejemplo.` : ''].join(' ').trim();
    };
    const letra = () => { const usados = new Set(etapas.flat().map(c => c.t)); for (let i = 0; i < 100; i++) { const n = 'C' + (i + 1); if (!usados.has(n)) return n; } return 'C'; };
    const total = () => etapas.reduce((s, e) => s + e.length, 0);
    function monta() {
      cajaH.classList.toggle('oculto', modo !== 'mttf');
      const inp = (c, k, t) => h('label', t, h('input', { value: c[k], 'aria-label': `${t} de ${c.t}`, autocomplete: 'off', inputmode: k === 't' ? null : 'decimal', oninput: e => { c[k] = e.target.value; casos.soltar(); calc(); } }));
      AE.vaciar(compo, etapas.map((e, i) => [i ? h('div.enserie', { 'aria-hidden': 'true' }, '▼ en serie') : null, h('fieldset.etapa', h('legend', `Etapa ${i + 1}${e.length > 1 ? ' · en paralelo' : ''}`),
        e.map((c, j) => h('div.filaed.' + modo, inp(c, 't', 'Nombre'), modo === 'disp' ? inp(c, 'a', 'Disponibilidad (%)') : [inp(c, 'mttf', 'MTTF (h)'), inp(c, 'mttr', 'MTTR (h)')],
          h('button.mini', { type: 'button', disabled: total() < 2, 'aria-label': `Quitar ${c.t}`, onclick: () => { e.splice(j, 1); if (!e.length) etapas.splice(i, 1); casos.soltar(); monta(); calc(); } }, 'Quitar'))),
        h('button.mini', { type: 'button', disabled: total() >= 12, 'aria-label': `Añadir copia en paralelo a la etapa ${i + 1}`, onclick: () => { e.push({ ...e[e.length - 1], t: letra() }); casos.soltar(); monta(); calc(); } }, '+ Copia en paralelo'))]),
        h('button.mini', { type: 'button', disabled: total() >= 12, style: 'margin-top:8px', onclick: () => { etapas.push([nuevo(letra())]); casos.soltar(); monta(); calc(); } }, 'Añadir etapa en serie'));
    }
    const ap = [['Hardware', '99,99'], ['Disco', '99,9'], ['Sistema operativo', '99,99'], ['Aplicación', '99,9'], ['Comunicaciones', '99,9']].map(([t, a]) => [{ t, a }]);
    const casos = AE.casos([
      { t: 'Apuntes 2 · p. 11', m: 'disp', e: ap, nota: 'Cinco elementos en serie. Falla uno y cae todo.' },
      { t: 'Con el disco duplicado', m: 'disp', e: [ap[0], [{ t: 'Disco 1', a: '99,9' }, { t: 'Disco 2', a: '99,9' }], ap[2], ap[3], ap[4]], nota: 'La etapa del disco solo falla si fallan los dos.' },
      { t: 'Dos servidores en paralelo', m: 'mttf', e: [[{ t: 'Servidor 1', mttf: '1000', mttr: '24' }, { t: 'Servidor 2', mttf: '1000', mttr: '24' }]], nota: 'Ejemplo propio. Se ve la disponibilidad y la fiabilidad a las 1000 horas.' },
      { t: 'Tres en serie', m: 'mttf', e: [[{ t: 'Fuente', mttf: '100000', mttr: '24' }], [{ t: 'Placa', mttf: '200000', mttr: '24' }], [{ t: 'Disco', mttf: '1000000', mttr: '24' }]], nota: 'Ejemplo propio. En serie los FIT se suman.' },
    ], c => { etapas = c.e.map(e => e.map(x => ({ ...x }))); modo = c.m; sel.value = c.m; horas.value = '1000'; aviso.textContent = ''; nota.textContent = c.nota; monta(); calc(true); }, nota);
    const PP = porPasos();
    function calc(desde0) {
      pinta(err, vista, () => {
        const hs = modo === 'mttf' ? T.pide(AE.num(horas.value), 'El número de horas', 0) : undefined;
        const R = T.compuesto(etapas.map(e => e.map(c => modo === 'disp' ? { t: c.t, a: T.pide(n2(c.a, `la disponibilidad de ${c.t}`), `La disponibilidad de «${c.t}» (en %)`, 0, 100) / 100 } : { t: c.t, mttf: n2(c.mttf, `el MTTF de ${c.t}`), mttr: n2(c.mttr, `el MTTR de ${c.t}`) })), hs);
        const pc = x => fn(100 * x, 6) + ' %';
        const ps = R.etapas.map((e, i) => paso(`Etapa ${i + 1}: ${e.cs.map(c => c.t).join(' y ')}`,
          ...(modo === 'mttf' ? e.cs.map(c => formula(`A de ${c.t} = ${fn(c.mttf)} / (${fn(c.mttf)} + ${fn(c.mttr)}) = ${pc(c.a)}`)) : []),
          e.cs.length > 1 ? formula(`En paralelo: 1 − ${e.cs.map(c => `(1 − ${fn(c.a, 6)})`).join(' · ')} = ${pc(e.a)}`) : `Un solo componente: ${pc(e.a)}.`,
          e.r != null ? `Fiabilidad a las ${f(hs, 0)} h: ${pc(e.r)}.` : ''));
        ps.push(paso('Las etapas en serie se multiplican', formula(`A = ${R.etapas.map(e => fn(e.a, 6)).join(' · ')} = ${pc(R.a)}`)));
        const soloSerie = R.etapas.every(e => e.cs.length === 1) && modo === 'mttf';
        PP.poner(ps, () => [AE.cifra(pc(R.a), 'disponibilidad del sistema', true), AE.cifra(fn(R.caida, 3) + ' h', 'sin servicio al año'),
          ...(R.r != null ? [AE.cifra(pc(R.r), `fiabilidad a las ${f(hs, 0)} h`)] : []), ...(soloSerie ? [AE.cifra(fn(1 / R.etapas.reduce((s, e) => s + 1 / e.cs[0].mttf, 0), 1) + ' h', 'MTTF del sistema')] : [])], desde0);
      });
    }
    AE.poner(vista, PP.caja);
    AE.poner(el, h('h2', 'Serie y paralelo'), h('p', 'Compón el sistema. Las etapas van una detrás de otra; las copias de una etapa trabajan en paralelo.'), casos.caja, nota,
      h('div.campos', h('label', { for: 'se-modo' }, 'Cada componente se da por', sel), cajaH), aviso, compo, err, vista,
      h('p.nota', 'Fórmulas en Apuntes 2 · p. 9 y 11. Se supone que los fallos son independientes. R(t) supone tasa de fallos constante: R(t) = e^(−t/MTTF). En paralelo, R(t) es sin reparación: la copia que se rompe no se arregla.'));
    casos.elegir(0);
    return () => PP.limpiar();
  };

  /* ── 8. Tendencias ── */
  S.tendencias = el => {
    const err = h('div'), vista = h('div'), nota = h('p.nota'), graf = h('div'), err2 = h('div'), vista2 = h('div'), o2 = h('div');
    const P = AE.campos([{ id: 'cpu', t: 'CPU en 2020 (GFLOPS)', tipo: 'num', v: 200, min: .001, max: 1e12, paso: .001 }, { id: 'bw', t: 'Ancho de banda (GB/s)', tipo: 'num', v: 50, min: .001, max: 1e12, paso: .001 }, { id: 'lat', t: 'Latencia (ns)', tipo: 'num', v: 100, min: .001, max: 1e12, paso: .001 },
      { id: 'mcpu', t: 'Cada 5 años, la CPU se multiplica por', tipo: 'num', v: 2, min: .001, max: 100, paso: .001 }, { id: 'mbw', t: 'El ancho de banda, por', tipo: 'num', v: 1.5, min: .001, max: 100, paso: .001 }, { id: 'mlat', t: 'La latencia, por', tipo: 'num', v: .8, min: .001, max: 100, paso: .001 },
      { id: 'periodos', t: 'Periodos de 5 años', tipo: 'num', v: 2, min: 1, max: 8 }, { id: 'datos', t: 'Datos a transferir (GB)', tipo: 'num', v: 100, min: 0, max: 1e12, paso: .001, mas: true }, { id: 'acc', t: 'Accesos a memoria (millones)', tipo: 'num', v: 500, min: 0, max: 1e12, paso: .001, mas: true }].map(d => ({ ...d, pre: 'te-' })), () => { casos.soltar(); calc(); });
    const b = { cpu: 200, bw: 50, lat: 100, mcpu: 2, mbw: 1.5, mlat: .8, periodos: 2, datos: 100, acc: 500 };
    const casos = AE.casos([{ t: 'E2_1 · ej. 2', c: b, nota: 'Los datos del boletín: 2020, 2025 y 2030.' }, { t: 'Hasta 2050', c: { ...b, periodos: 6 }, nota: 'El mismo ritmo durante treinta años. La brecha no para de crecer.' }, { t: 'Memoria al mismo ritmo', c: { ...b, mbw: 2, periodos: 4 }, nota: 'Si el ancho de banda creciera como la CPU, la relación no cambiaría.' }], c => { P.poner(c.c); nota.textContent = c.nota; calc(true); }, nota);
    const PP = porPasos();
    function calc(desde0) {
      pinta(err, vista, () => {
        const v = P.leer(), R = T.decada({ base: { cpu: v.cpu, bw: v.bw, lat: v.lat }, mult: { cpu: v.mcpu, bw: v.mbw, lat: v.mlat }, periodos: v.periodos, datos: v.datos, accesos: v.acc * 1e6 });
        const ps = R.map((r, i) => paso(`Año ${r.anio}`,
          formula(`CPU ${fn(r.cpu, 2)} GFLOPS · ancho de banda ${fn(r.bw, 3)} GB/s · latencia ${fn(r.lat, 3)} ns`),
          `Transferir: ${fn(v.datos)} / ${fn(r.bw, 3)} = ${fn(r.tTransf, 3)} s. Latencia: ${fn(v.acc)} M · ${fn(r.lat, 3)} ns = ${fn(r.tLat, 3)} s.`,
          `CPU / ancho de banda = ${fn(r.ratio, 3)} FLOP/byte.`));
        const ult = R[R.length - 1];
        const brecha = t => t === 0 ? [h('p.nota', 'La tabla se rellena año a año. La gráfica aparece en el último paso.')] : [
          AE.tabla(['Año', 'CPU (GFLOPS)', 'Ancho (GB/s)', 'Latencia (ns)', 'Transferir (s)', 'Latencia (s)', 'FLOP/byte'], R.slice(0, t).map(r => [String(r.anio), fn(r.cpu, 2), fn(r.bw, 2), fn(r.lat, 2), fn(r.tTransf, 3), fn(r.tLat, 3), fn(r.ratio, 2)]), { num: [1, 2, 3, 4, 5, 6] }),
          t < R.length ? null : AE.grafica02({ series: [{ n: 'CPU', pts: R.map(r => [r.anio, r.cpu / R[0].cpu]) }, { n: 'Ancho de banda', pts: R.map(r => [r.anio, r.bw / R[0].bw]) }, { n: 'Latencia (mejora)', pts: R.map(r => [r.anio, R[0].lat / r.lat]) }], x: { t: 'Año', corto: 'Año', datos: true }, y: { t: `Veces mejor que en ${R[0].anio} (escala logarítmica)`, log: true }, fx: z => String(Math.round(z)) })];
        PP.poner(ps, () => [AE.cifra(fn(ult.ratio, 2), `CPU / ancho de banda en ${ult.anio} (antes ${fn(R[0].ratio, 2)})`, true), AE.cifra(fn(ult.tTransf, 3) + ' s', 'transferencia'), AE.cifra(fn(ult.tLat, 3) + ' s', 'latencia acumulada')], desde0, null, t => AE.vaciar(graf, brecha(t)));
      });
    }
    // Crecimiento compuesto y ley de Moore
    const Q = AE.campos([{ id: 'ini', t: 'Transistores al empezar (millones)', tipo: 'num', v: 1170, min: 0, max: 1e12, paso: .001 }, { id: 'anios', t: 'Años que pasan', tipo: 'num', v: 6, min: 0, max: 100, paso: .1 }, { id: 'como', t: 'Cómo crece', tipo: 'sel', v: 'doblar', op: [['doblar', 'Se duplica cada … años'], ['tasa', 'Tasa anual en %']] }, { id: 'k', t: 'Valor (años o %)', tipo: 'num', v: 2, min: .01, max: 1000, paso: .01 }].map(d => ({ ...d, pre: 'mo-' })), () => { cm.soltar(); moore(); });
    const cm = AE.casos([{ t: 'E2_1 · ej. 1', c: { ini: 1, anios: 8, como: 'tasa', k: 42 } }, { t: 'Cada 2 años', c: { ini: 1170, anios: 6, como: 'doblar', k: 2 } }, { t: 'Cada 18 meses', c: { ini: 1170, anios: 6, como: 'doblar', k: 1.5 } }, { t: 'Cada 3 años', c: { ini: 1170, anios: 6, como: 'doblar', k: 3 } }], c => { Q.poner(c.c); moore(); });
    function moore() {
      pinta(err2, vista2, () => {
        const v = Q.leer(), tasa = v.como === 'tasa' ? v.k / 100 : T.tasaDeDoblar(v.k), factor = v.como === 'tasa' ? T.crece(v.k / 100, v.anios) : T.doblando(v.anios, v.k);
        AE.vaciar(o2, h('p.formula', v.como === 'tasa' ? `factor = (1 + ${fn(tasa, 4)})^${fn(v.anios)} = ${fn(factor, 2)}` : `factor = 2^(${fn(v.anios)} / ${fn(v.k)}) = ${fn(factor, 2)}`),
          h('div.cifras', AE.cifra(fn(factor, 2), 'factor de crecimiento', true), AE.cifra(f(v.ini * factor, 0), 'millones de transistores'), AE.cifra(fn(100 * tasa, 1) + ' %', 'equivale a esta tasa anual')));
      });
    }
    AE.poner(vista, PP.caja, h('h3', 'La brecha'), graf); AE.poner(vista2, o2);
    AE.poner(el, h('h2', 'Tendencias: brecha entre CPU y memoria'), h('p', 'Aplica las tendencias periodo a periodo y mira cómo se separan.'), casos.caja, nota, P.caja, err, vista,
      h('h2', { style: 'margin-top:44px' }, 'Crecimiento compuesto y ley de Moore'), h('p', 'Tendencias · 3: en 2010 había 1 170 millones de transistores y la previsión para 2016 era de 18 720.'), cm.caja, Q.caja, err2, vista2);
    casos.elegir(0); cm.elegir(1);
    return () => PP.limpiar();
  };

  /* ── 9. Roofline ── */
  S.roofline = el => {
    const err = h('div'), vista = h('div'), nota = h('p.nota'), graf = h('div');
    const P = AE.campos([{ id: 'pico', t: 'Rendimiento máximo (GFLOP/s)', tipo: 'num', v: 200, min: .001, max: 1e9, paso: .001 }, { id: 'bw', t: 'Ancho de banda de memoria (GB/s)', tipo: 'num', v: 50, min: .001, max: 1e9, paso: .001 }].map(d => ({ ...d, pre: 'ro-' })), () => { casos.soltar(); calc(); });
    const F = filas([{ k: 't', t: 'Kernel', tipo: 'txt' }, { k: 'fl', t: 'FLOP por vuelta', tipo: 'num' }, { k: 'by', t: 'Bytes por vuelta', tipo: 'num' }], () => { casos.soltar(); calc(); }, () => ({ t: 'Otro', fl: '2', by: '16' }), 'kernel');
    const ks = [{ t: 'Tríada a=b+s·c', fl: '2', by: '24' }, { t: 'Suma de un vector', fl: '1', by: '8' }, { t: 'Polinomio largo', fl: '64', by: '8' }];
    const casos = AE.casos([{ t: 'Máquina de 200 GFLOP/s', pico: 200, bw: 50, k: ks, nota: 'Los dos primeros kernels están limitados por la memoria.' }, { t: 'Memoria más rápida', pico: 200, bw: 400, k: ks, nota: 'El punto de corte se mueve a la izquierda.' }, { t: 'E2_1 en 2030', pico: 800, bw: 112.5, k: ks, nota: 'Con los números de E2_1 · ej. 2 el corte queda en 7,11 FLOP/byte.' }], c => { P.poner({ pico: c.pico, bw: c.bw }); F.poner(c.k); nota.textContent = c.nota; calc(true); }, nota);
    const PP = porPasos();
    function calc(desde0) {
      pinta(err, vista, () => {
        const v = P.leer(), ks = F.datos.map(d => { const fl = T.pide(n2(d.fl, 'los FLOP'), 'Los FLOP', 1e-9), by = T.pide(n2(d.by, 'los bytes'), 'Los bytes', 1e-9); return { t: d.t || 'Sin nombre', fl, by, i: fl / by, r: T.roofline(v.pico, v.bw, fl / by) }; });
        const corte = v.pico / v.bw;
        const lo = Math.min(1 / 16, ...ks.map(k => k.i / 2)), hi = Math.max(16, corte * 4, ...ks.map(k => k.i * 2));
        const xs = [...new Set([...Array.from({ length: Math.ceil(Math.log2(hi)) - Math.floor(Math.log2(lo)) + 1 }, (_, i) => Math.pow(2, Math.floor(Math.log2(lo)) + i)), corte])].sort((a, b) => a - b);
        const grafica = (t, max) => [AE.grafica02({ series: [{ n: 'Techo', pts: xs.map(x => [x, Math.min(v.pico, v.bw * x)]) }], x: { t: 'Intensidad aritmética, FLOP/byte (escala logarítmica)', corto: 'I', log2: true }, y: { t: 'GFLOP/s (escala logarítmica)', log: true }, fx: z => f(z, 3), fy: z => f(z, 2), ...(t > 0 ? { vx: corte, vt: 'corte' } : {}), marcas: ks.slice(0, Math.max(0, t - 1)).map(k => ({ x: k.i, y: k.r.rend, t: k.t.split(' ')[0] })), nombre: 'Gráfica Roofline' }),
          t < max ? null : AE.tabla(['Kernel', 'FLOP/byte', 'GFLOP/s', '% del máximo', 'Límite'], ks.map(k => [k.t, fn(k.i, 4), fn(k.r.rend, 3), fn(100 * k.r.uso, 1), k.r.limita]), { num: [1, 2, 3] })];
        PP.poner([
          paso('Punto de corte', formula(`I* = máximo / ancho de banda = ${fn(v.pico)} / ${fn(v.bw)} = ${fn(corte, 4)} FLOP/byte`)),
          ...ks.map(k => paso(k.t, formula(`I = ${fn(k.fl)} / ${fn(k.by)} = ${fn(k.i, 4)} FLOP/byte`), formula(`min(${fn(v.pico)}, ${fn(v.bw)} · ${fn(k.i, 4)}) = ${fn(k.r.rend, 3)} GFLOP/s`), `Lo limita ${k.r.limita}.`)),
        ], () => [AE.cifra(fn(corte, 3), 'FLOP/byte en el punto de corte', true), ...ks.map(k => AE.cifra(fn(k.r.rend, 2), `GFLOP/s: ${k.t}`))], desde0, null, (t, max) => AE.vaciar(graf, grafica(t, max)));
      });
    }
    AE.poner(vista, PP.caja, h('h3', 'La gráfica'), graf);
    AE.poner(el, h('h2', 'Modelo Roofline'), h('div.aviso', h('b', 'Visto solo en examen. '), 'Enero 2025 · C5 pide la intensidad aritmética y el máximo, y sus unidades. No está en las diapositivas. La regla min(máximo, ancho de banda · intensidad) es la del modelo estándar.'), casos.caja, nota, P.caja, F.caja, err, vista);
    casos.elegir(0);
    return () => PP.limpiar();
  };

  /* ── 10. Coste ── */
  S.coste = el => {
    const err = h('div'), vista = h('div'), nota = h('p.nota'), graf = h('div');
    const P = AE.campos([{ id: 'oblea', t: 'Coste de la oblea (€)', tipo: 'num', v: 6000, min: 0, max: 1e9, paso: .01 }, { id: 'diam', t: 'Diámetro de la oblea (cm)', tipo: 'num', v: 30, min: 1, max: 100, paso: .1 }, { id: 'area', t: 'Área del dado (cm²)', tipo: 'num', v: 1.5, min: .01, max: 100, paso: .001 }, { id: 'defectos', t: 'Defectos por cm²', tipo: 'num', v: .05, min: 0, max: 10, paso: .001 },
      { id: 'n', t: 'Complejidad del proceso (N)', tipo: 'num', v: 10, min: 1, max: 40, paso: .1, mas: true }, { id: 'prueba', t: 'Probar el dado (€)', tipo: 'num', v: 2, min: 0, max: 1e6, paso: .01, mas: true }, { id: 'empaq', t: 'Encapsulado y prueba final (€)', tipo: 'num', v: 3, min: 0, max: 1e6, paso: .01, mas: true }, { id: 'yf', t: 'Yield de la prueba final (%)', tipo: 'num', v: 95, min: .1, max: 100, paso: .1, mas: true }].map(d => ({ ...d, pre: 'co-' })), () => { casos.soltar(); calc(); });
    const b = { oblea: 6000, diam: 30, area: 1.5, defectos: .05, n: 10, prueba: 2, empaq: 3, yf: 95 };
    const casos = AE.casos([{ t: 'Dado mediano', c: b, nota: 'Valores de ejemplo, elegidos para la web.' }, { t: 'Dado grande', c: { ...b, area: 6 }, nota: 'Cuatro veces más área cuesta mucho más del cuádruple.' }, { t: 'Proceso maduro', c: { ...b, defectos: .02 }, nota: 'La curva de aprendizaje baja los defectos.' }], c => { P.poner(c.c); nota.textContent = c.nota; calc(true); }, nota);
    const PP = porPasos();
    function calc(desde0) {
      pinta(err, vista, () => {
        const v = P.leer(), cfg = { oblea: v.oblea, diam: v.diam, area: v.area, defectos: v.defectos, n: v.n, prueba: v.prueba, empaq: v.empaq, yfinal: v.yf / 100 }, R = T.coste(cfg);
        const pts = [], areas = [.5, 1, 1.5, 2, 3, 4, 5, 6];
        for (const a of [...new Set([...areas, v.area])].sort((x, y) => x - y)) { try { pts.push([a, T.coste({ ...cfg, area: a }).ci]); } catch (e) { /* no cabe en la oblea */ } }
        const grafica = () => [h('h3', 'Coste según el área'), AE.grafica02({ series: [{ n: 'Coste', pts }], x: { t: 'Área del dado (cm²)', corto: 'cm²' }, y: { t: '€ por circuito', min: 0 }, marcas: [{ x: v.area, y: R.ci, t: `${fn(R.ci, 1)} €` }] }),
          h('details', h('summary', 'Ver los datos en una tabla'), AE.tabla(['Área (cm²)', 'Coste (€)'], pts.map(p => [fn(p[0], 3), fn(p[1], 2)]), { num: [0, 1] }))];
        PP.poner([
          paso('Dados que caben en la oblea (modelo)', formula(`π·(d/2)²/A − π·d/√(2A) = ${f(R.dados, 0)}`)),
          paso('Yield del dado (modelo)', formula(`1 / (1 + D·A)^N = 1 / (1 + ${fn(v.defectos)}·${fn(v.area)})^${fn(v.n)} = ${fn(100 * R.y, 2)} %`), `Dados buenos: ${fn(R.buenos, 2)}. Se supone que todas las obleas salen bien (yield de oblea del 100 %).`),
          paso('Coste de un dado bueno', formula(`${f(v.oblea, 2)} / ${fn(R.buenos, 2)} = ${fn(R.dado, 2)} €`)),
          paso('Coste del circuito integrado (Tendencias · 15)', formula(`(${fn(R.dado, 2)} + ${fn(v.prueba, 2)} + ${fn(v.empaq, 2)}) / ${fn(v.yf / 100, 3)} = ${fn(R.ci, 2)} €`)),
        ], () => [AE.cifra(fn(R.ci, 2) + ' €', 'coste del circuito integrado', true), AE.cifra(fn(100 * R.y, 1) + ' %', 'yield del dado'), AE.cifra(f(R.dados, 0), 'dados por oblea'), AE.cifra(fn(R.dado, 2) + ' €', 'coste de un dado bueno')], desde0, null, (t, max) => AE.vaciar(graf, t >= max ? grafica() : null));
      });
    }
    AE.poner(vista, PP.caja, graf);
    AE.poner(el, h('h2', 'Coste de un circuito integrado'), h('div.aviso', h('b', 'Qué es del material. '), 'La fórmula final del circuito integrado está en Tendencias · 15. Cómo se calculan los dados por oblea y el yield del dado es un modelo sencillo (el de Hennessy y Patterson) que las diapositivas no desarrollan. Se supone un yield de oblea del 100 %.'), casos.caja, nota, P.caja, err, vista);
    casos.elegir(0);
    return () => PP.limpiar();
  };

  S.lista = [['amdahl', 'Amdahl por partes', 'Antes y después de cada parte'], ['escalado', 'Amdahl y Gustafson', 'Curvas y eficiencia'], ['cpi', 'CPI por clases', 'Tiempo frente a instrucciones'], ['potencia', 'Potencia y energía', 'Dos sistemas'], ['dvfs', 'DVFS', '¿A qué ritmo correr?'],
    ['disponibilidad', 'Disponibilidad', 'MTTF, FIT y coste'], ['serie', 'Serie y paralelo', 'Compón el sistema'], ['tendencias', 'Tendencias', 'Brecha CPU y memoria'], ['roofline', 'Roofline', 'Solo en examen'], ['coste', 'Coste del chip', 'Yield y oblea']];
})(globalThis);
