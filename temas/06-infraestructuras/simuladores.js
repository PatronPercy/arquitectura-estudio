/* Pantallas de los simuladores de la web 06. El cálculo está en motores/. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, m = AE.m, f = AE.fmt;
  const S = AE.sims06 = {};
  const R = m.raid06, D = m.disco06, B = m.bus06, C = m.calculo06, E = m.energia06, K = m.casos06;

  /* ── Utilidades ── */
  const NS = 'http://www.w3.org/2000/svg';
  function s(tag, at, ...hijos) {
    const e = document.createElementNS(NS, tag);
    for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]);
    AE.poner(e, ...hijos);
    return e;
  }
  const error = e => { if (!(e instanceof Error) || e instanceof TypeError) console.error(e); return h('div.error', { role: 'alert' }, e.message); };
  const sub = t => h('h3', { style: 'margin:34px 0 8px' }, t);
  const pendiente = t => h('p.nota', t || 'El resultado aparece en el último paso. Con ⏭ vas directamente al final.');
  /** Repinta sin perder el foco del teclado: vuelve al botón que ocupa el mismo sitio */
  const conFoco = S.conFoco = (cont, pinta) => {
    const bs = () => [...cont.querySelectorAll('button, summary')], i = bs().indexOf(document.activeElement);
    pinta();
    const b = i >= 0 && bs()[i];
    if (b) b.focus({ preventScroll: true });
  };
  /* los vectores se separan con espacios; la coma queda para los decimales */
  const vector = t => String(t).trim().split(/[\s;]+/).filter(Boolean).map(x => { const v = AE.num(x); if (!Number.isFinite(v)) throw new Error(`«${x}» no es un número. Separa los elementos con espacios.`); return v; });

  /* ══ 1. RAID ══ */
  const NIVELES = [['0', 'RAID 0'], ['1', 'RAID 1'], ['3', 'RAID 3'], ['4', 'RAID 4'], ['5', 'RAID 5'], ['6', 'RAID 6'], ['10', 'RAID 10 (1+0)'], ['01', 'RAID 0+1']];
  const SEIS = '23 92 200 7 61 158', DOCE = '23 92 200 7 61 158 99 4 250 17 33 128';
  S.raid = el => {
    let cfg = null, L = null, est = null, fallos = [], P = null;
    const X = AE.campos([
      { id: 'nivel', t: 'Nivel', tipo: 'sel', v: '5', op: NIVELES },
      { id: 'n', t: 'Número de discos', tipo: 'num', v: 3, min: 2, max: 8 },
      { id: 'bloques', t: 'Bloques lógicos (bytes, 0 a 255)', tipo: 'txt', v: SEIS },
      { id: 'tb', t: 'Capacidad de cada disco (TB)', tipo: 'num', v: 4, min: 0.001, max: 1000, paso: .001, mas: true },
      { id: 'mezcla', t: 'En 0+1, la controladora mezcla copias de los dos grupos', tipo: 'si', v: false, mas: true },
    ].map(d => ({ ...d, pre: 'raid-' })), () => { casos.soltar(); montar(); });
    const CASOS = [
      { t: 'RAID 5 como en clase', c: { nivel: '5', n: 3, bloques: SEIS }, op: ['escribir', 1, '255'], nota: 'El reparto de la figura de L6_2 · 27: la paridad va rotando.' },
      { t: 'RAID 4: leer con un disco roto', c: { nivel: '4', n: 3, bloques: SEIS }, roto: [0], op: ['leer', 2, ''], nota: 'L6_2 · 29: con el disco caído, se leen los demás y la paridad.' },
      { t: 'RAID 5: escribir en un disco roto', c: { nivel: '5', n: 5, bloques: DOCE }, roto: [1], op: ['escribir', 1, '10'], nota: 'La paridad tiene que reflejar el dato nuevo aunque no se pueda guardar.' },
      { t: 'RAID 6: dos discos rotos', c: { nivel: '6', n: 5, bloques: DOCE }, roto: [0, 1], op: ['reconstruir', 0, ''], nota: 'L6_2 · 28: tolera dos fallos. Aquí se ve cómo se despejan.' },
      { t: 'RAID 10 con 4 discos', c: { nivel: '10', n: 4, bloques: DOCE }, roto: [0], op: ['reconstruir', 0, ''], nota: 'L6_2 · 30: espejos por parejas y reparto entre parejas.' },
      { t: 'RAID 0+1 con 4 discos', c: { nivel: '01', n: 4, bloques: DOCE }, roto: [0], op: ['reconstruir', 0, ''], nota: 'L6_2 · 30: dos grupos en RAID 0, uno espejo del otro.' },
      { t: 'RAID 3: una franja entera', c: { nivel: '3', n: 3, bloques: SEIS }, op: ['escribir', 0, '255 1'], nota: 'L6_2 · 24 y 26: cada byte del bloque va a un disco.' },
      { t: 'RAID 0: sin redundancia', c: { nivel: '0', n: 2, bloques: SEIS }, roto: [1], op: ['leer', 1, ''], nota: 'L6_2 · 21.' },
    ];
    const casos = AE.casos(CASOS, c => {
      X.poner({ tb: 4, mezcla: false, ...c.c });
      nota.textContent = c.nota;
      montar(c);
    }, () => nota);
    const descarte = h('div', { 'aria-live': 'polite' });
    const nota = h('p.nota'), err = h('div'), resumen = h('div.cifras'), zonaDiscos = h('div.rueda', { tabindex: '0', role: 'region', 'aria-label': 'Contenido de los discos' });
    const relato = h('div.panel.relato', { 'aria-live': 'polite' }), cifrasOp = h('div.cifras'), combos = h('div'), cuerpo = h('div');
    const oOp = h('select', { id: 'raid-op', onchange: () => { casos.soltar(); sugiere(); preparar(); } }, [['leer', 'Leer un bloque'], ['escribir', 'Escribir un bloque'], ['reconstruir', 'Sustituir y reconstruir los discos rotos']].map(([v, t]) => h('option', { value: v }, t)));
    const oB = h('input.corto', { id: 'raid-bloque', inputmode: 'numeric', value: '1', autocomplete: 'off', oninput: () => { casos.soltar(); sugiere(); preparar(); } });
    const oV = h('input.mono', { id: 'raid-valor', value: '255', autocomplete: 'off', oninput: () => { casos.soltar(); preparar(); } });
    const pasos = AE.pasos({ nombre: 'Paso', alCambiar: pinta });

    function sugiere() {
      const b = AE.num(oB.value);
      if (oOp.value !== 'escribir' || !L || !Number.isInteger(b)) return;
      if (L.k === '3' && b >= 0 && b < L.filas) oV.value = Array.from({ length: L.porFila }, (_, i) => est[i][b] == null ? 0 : 255 - est[i][b]).join(' ');
      else if (L.k !== '3' && /\s/.test(oV.value.trim())) oV.value = '255';
    }
    /* lo que ya se ha ejecutado hasta el final pasa a ser el contenido de los discos */
    function consolidar() {
      if (!P || pasos.t < pasos.max) return;
      est = P.despues.map(c => c.slice());
      if (P.tipo === 'reconstruir') fallos = [];
      P = null;
    }
    /* una escritura o una reconstrucción empezada y sin acabar */
    const aMedias = () => !!P && P.tipo !== 'leer' && pasos.t > 0 && pasos.t < pasos.max;
    const avisaDescarte = () => AE.vaciar(descarte, h('div.aviso', h('b', 'Operación descartada. '), 'No había terminado: los discos se quedan como estaban antes de empezarla.'));
    function preparar() {
      if (!L) return;
      const medias = aMedias();
      consolidar();
      try {
        const tipo = oOp.value, b = AE.num(oB.value);
        if (tipo === 'reconstruir') P = R.reconstruir(L, est, fallos);
        else {
          if (!Number.isInteger(b)) throw new Error('El número de bloque tiene que ser un entero.');
          P = tipo === 'leer' ? R.leerBloque(L, est, fallos, b) : R.escribirBloque(L, est, fallos, b, R.leeValores(oV.value));
        }
        P.tipo = tipo;
        AE.vaciar(err); oOp.disabled = false;
        pasos.fijar(P.pasos.length, 0);
      } catch (e) { P = null; AE.vaciar(err, error(e)); pasos.fijar(0, 0); pinta(0); }
      if (medias) avisaDescarte();
    }
    function alternar(d) {
      if (fallos.includes(d)) return;
      const medias = aMedias();
      casos.soltar(); consolidar(); P = null;
      fallos = [...fallos, d].sort((a, b) => a - b); est = R.romper(est, [d]);
      preparar();
      if (medias) avisaDescarte();
    }
    function montar(caso) {
      AE.vaciar(descarte);
      try {
        const v = X.leer();
        cfg = { nivel: v.nivel, n: v.n, bloques: R.leeValores(v.bloques), mezcla: v.mezcla };
        L = R.reparto(cfg); est = R.inicial(cfg, L); P = null; fallos = [];
        cfg.tb = v.tb;
        if (caso) {
          fallos = (caso.roto || []).slice(); est = R.romper(est, fallos);
          [oOp.value] = caso.op; oB.value = String(caso.op[1]); oV.value = caso.op[2] || '255';
        } else {
          const max = L.k === '3' ? L.filas : L.sitio.length;
          if (!(AE.num(oB.value) < max)) oB.value = '0';
          sugiere();
        }
        AE.vaciar(err); cuerpo.classList.remove('oculto');
        preparar();
      } catch (e) { L = null; P = null; AE.vaciar(err, error(e)); cuerpo.classList.add('oculto'); }
    }
    function estadoEn(t) {
      const v = est.map(c => c.slice());
      if (P) for (const p of P.pasos.slice(0, t)) if (p.tipo === 'escribir' || p.tipo === 'reconstruir') v[p.d][p.r] = p.v;
      return v;
    }
    function pinta(t) {
      if (!L) return;
      if (t > 0) AE.vaciar(descarte);
      const v = estadoEn(t), paso = P && t > 0 ? P.pasos[t - 1] : null, acabada = P && t >= P.pasos.length;
      const rotos = P && P.tipo === 'reconstruir' && acabada ? [] : fallos;
      const lee = new Set(), esc = new Set();
      if (paso) {
        if (paso.tipo === 'leer') lee.add(paso.d + ':' + paso.r);
        if (paso.tipo === 'escribir') esc.add(paso.d + ':' + paso.r);
        if (paso.tipo === 'reconstruir') { esc.add(paso.d + ':' + paso.r); paso.leer.forEach(x => lee.add(x + ':' + paso.r)); }
      }
      conFoco(zonaDiscos, () => AE.vaciar(zonaDiscos, h('div.discos', Array.from({ length: L.n }, (_, d) => {
        const roto = rotos.includes(d), fuera = !roto && !R.disponible(L, rotos, d);
        const grupo = L.k === '10' ? `Pareja ${Math.floor(d / 2) + 1}` : L.k === '01' ? `Grupo ${d < L.n / 2 ? 'A' : 'B'}` : L.k === '4' || L.k === '3' ? (d === L.n - 1 ? 'Paridad' : 'Datos') : '';
        return h('div.disco' + (roto ? '.roto' : ''), h('header', h('span', `Disco ${d + 1}`), h('small', roto ? 'Roto' : fuera ? 'Grupo fuera de servicio' : grupo),
          h('button.mini', { type: 'button', 'aria-disabled': roto ? 'true' : null, 'aria-label': `Romper el disco ${d + 1}`, onclick: () => alternar(d) }, 'Romper')),
          Array.from({ length: L.filas }, (_, r) => {
            const c = L.mapa[d][r], val = v[d][r], k = d + ':' + r;
            return h(`div.bq${c.t === 'D' ? '' : '.' + c.t}${val == null ? '.roto' : ''}${fuera ? '.fuera' : ''}${lee.has(k) ? '.lee' : ''}${esc.has(k) ? '.esc' : ''}`,
              h('b', R.nombreCelda(L, d, r)), h('span', val == null ? '✕' : String(val)), h('code', val == null ? 'sin datos' : R.bin(val)));
          }));
      }))));
      /* resumen del conjunto */
      const cap = R.capacidad(L), tol = R.tolerancia(L), huecos = R.perdidos(v, rotos), vivo = !huecos && R.sobrevive(L, rotos);
      AE.vaciar(resumen,
        AE.cifra(`${f(cap.utiles * cfg.tb, 2)} TB`, `útiles de ${f(cap.total * cfg.tb, 2)} TB (${f(100 * cap.fraccion, 1)} %)`),
        AE.cifra(String(tol), tol === 1 ? 'fallo tolerado sea cual sea' : 'fallos tolerados sean cuales sean'),
        AE.cifra(!vivo ? 'Perdidos' : rotos.length ? 'A salvo' : 'Completo', rotos.length ? `datos con ${rotos.length === 1 ? 'un disco roto' : rotos.length + ' discos rotos'}` : huecos ? 'datos: quedan bloques sin recuperar' : 'ningún disco roto'));
      const cuerpoRelato = [];
      if (!P) cuerpoRelato.push(h('p', 'Corrige la operación para seguir.'));
      else if (t === 0) cuerpoRelato.push(h('p', 'Pulsa Siguiente o la flecha derecha. Antes, piensa qué discos habrá que leer y cuáles escribir.'));
      else {
        cuerpoRelato.push(h('b', `Paso ${t}: ${({ leer: 'lectura de disco', escribir: 'escritura en disco', calc: 'cálculo', aviso: 'aviso', reconstruir: 'reconstrucción' })[paso.tipo]}`), h('p', paso.txt));
        if (acabada && P.tipo === 'leer' && P.ok) cuerpoRelato.push(h('p', h('b', `Resultado leído: ${P.valores.join(' ')}`)));
      }
      AE.vaciar(relato, cuerpoRelato);
      AE.vaciar(cifrasOp, !P ? null : !acabada ? pendiente('El recuento de operaciones aparece en el último paso.') : [
        AE.cifra(P.R + P.W, 'operaciones de disco', true), AE.cifra(P.R, 'lecturas'), AE.cifra(P.W, 'escrituras'),
        P.tipo === 'leer' && AE.cifra(P.ok ? P.valores.join(' ') : 'Perdido', 'valor leído'),
        P.tipo === 'reconstruir' && AE.cifra(P.perdidos || 0, 'bloques sin recuperar')]);
      conFoco(combos, () => pintaCombos(rotos));
    }
    function pintaCombos(rotos) {
      const todos = R.combinaciones(L), clave = x => x.join(',');
      const abierto = combos.querySelector('details') && combos.querySelector('details').open;
      AE.vaciar(combos,
        AE.tabla(['Discos rotos a la vez', 'Combinaciones', 'Se sobreviven', 'Se pierden datos'], todos.slice(1).map(x => [x.k, x.total, x.ok, x.total - x.ok]), { num: [0, 1, 2, 3], activa: rotos.length - 1 }),
        h('details', abierto ? { open: true } : {}, h('summary', 'Ver las combinaciones una a una'),
          todos.slice(1).map(x => [h('p.nota', `${x.k} ${x.k === 1 ? 'disco' : 'discos'}: ${x.ok} de ${x.total}`), h('div.combos', x.lista.map(c => h('span' + (c.ok ? '.si' : ''), { style: clave(c.discos) === clave(rotos) ? 'outline:2px solid var(--tinta)' : null }, `${c.discos.map(d => d + 1).join('+')} ${c.ok ? '✓' : '✕'}`)))])));
    }

    AE.poner(cuerpo, resumen,
      h('div.campos', h('label', { for: 'raid-op' }, 'Operación', oOp), h('label', { for: 'raid-bloque' }, 'Bloque (en RAID 3, franja)', oB), h('label', { for: 'raid-valor' }, 'Valor nuevo, si se escribe', oV)),
      h('div.fila', h('p.nota', { style: 'margin:0' }, 'Pulsa «Romper» sobre un disco. Un disco roto pierde su contenido.'), h('button.mini', { type: 'button', onclick: () => { casos.soltar(); montar(); } }, 'Reiniciar los discos')),
      descarte, h('div', zonaDiscos, pasos.caja, relato), cifrasOp,
      sub('Qué combinaciones de fallos se sobreviven'), h('p.nota', 'Se prueban todas, una por una.'), combos);
    AE.poner(el, h('h2', 'RAID: reparto, paridad y fallos'), h('p', 'Cada bloque es un byte, así que la paridad se comprueba a mano bit a bit. Cambia el nivel, rompe discos y sigue cada operación.'),
      casos.caja, nota, X.caja, err, cuerpo,
      h('p.nota', 'Niveles en L6_2 · 20 a 30. La segunda paridad de RAID 6 se calcula aquí con Reed-Solomon en GF(2^8). Las diapositivas no dicen cómo se hace.'));
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ══ 2. Disco magnético ══ */
  S.disco = el => {
    const X = AE.campos([
      { id: 'rpm', t: 'Revoluciones por minuto', tipo: 'num', v: 7200, min: 1, max: 100000 },
      { id: 'spt', t: 'Sectores por pista', tipo: 'num', v: 500, min: 1, max: 100000 },
      { id: 'tb', t: 'Búsqueda por pista (ms)', tipo: 'num', v: 0.01, min: 0, max: 100, paso: .001 },
      { id: 'de', t: 'Pista donde está la cabeza', tipo: 'num', v: 100, min: 0, max: 1e7 },
      { id: 'a', t: 'Pista que se quiere', tipo: 'num', v: 400, min: 0, max: 1e7 },
      { id: 'k', t: 'Sectores a transferir', tipo: 'num', v: 1, min: 1, max: 1e7 },
      { id: 'sector', t: 'Bytes por sector', tipo: 'num', v: 512, min: 1, max: 1e6, mas: true },
      { id: 'pistas', t: 'Pistas por superficie', tipo: 'num', v: 1000, min: 2, max: 1e7, mas: true },
      { id: 'sup', t: 'Superficies (una cabeza en cada una)', tipo: 'num', v: 4, min: 1, max: 40, mas: true },
    ].map(d => ({ ...d, pre: 'dis-' })), () => { casos.soltar(); calcula(); });
    const CASOS = [
      { t: 'Un sector lejos', c: { de: 100, a: 400, k: 1 } },
      { t: 'En la misma pista', c: { de: 400, a: 400, k: 1 }, nota: 'n = 0: solo quedan latencia y transferencia.' },
      { t: 'De un extremo a otro', c: { de: 999, a: 0, k: 1 } },
      { t: 'Fichero grande', c: { de: 100, a: 101, k: 2048 }, nota: 'Ocupa varias pistas: pesa la transferencia.' },
      { t: 'Gira más deprisa', c: { rpm: 15000, de: 100, a: 400, k: 1 }, nota: 'Baja la latencia y la transferencia. La búsqueda no cambia.' },
    ];
    const casos = AE.casos(CASOS, c => { X.poner({ rpm: 7200, spt: 500, tb: 0.01, sector: 512, pistas: 1000, sup: 4, ...c.c }); nota.textContent = c.nota || ''; calcula(); }, () => nota);
    const nota = h('p.nota'), err = h('div'), dibujo = h('div'), barra = h('div'), res = h('div.cifras'), relato = h('div.panel.relato', { 'aria-live': 'polite' }), comp = h('div'), tabla = h('div'), cuerpo = h('div');
    let v = null, r = null;
    const pasos = AE.pasos({ nombre: 'Fase', alCambiar: pinta });
    const Y = AE.campos([
      { id: 'kb', t: 'Datos a leer (KB de 1000 bytes)', tipo: 'num', v: 1000, min: 0.001, max: 1e9, paso: .001 },
      { id: 'por', t: 'Sectores por acceso aleatorio', tipo: 'num', v: 1, min: 1, max: 1e6 },
      { id: 'medio', t: 'Pistas medias de cada búsqueda aleatoria', tipo: 'num', v: 333, min: 0, max: 1e7 },
    ].map(d => ({ ...d, pre: 'dis2-' })), () => { casos.soltar(); compara(); });

    function calcula() {
      try {
        v = X.leer();
        if (v.de >= v.pistas || v.a >= v.pistas) throw new Error(`Las pistas van de 0 a ${f(v.pistas - 1, 0)}.`);
        D.cabe({ pistas: v.pistas, spt: v.spt, desde: v.a, sectores: v.k });
        r = D.acceso({ rpm: v.rpm, spt: v.spt, tb: v.tb, n: Math.abs(v.a - v.de), sectores: v.k });
        AE.vaciar(err); cuerpo.classList.remove('oculto'); pasos.fijar(3, 0); compara();
      } catch (e) { r = null; AE.vaciar(err, error(e)); cuerpo.classList.add('oculto'); }
    }
    function plato(t) {
      const cx = 150, cy = 150, R0 = 36, R1 = 130;
      const radio = p => R1 - (R1 - R0) * p / (v.pistas - 1);
      const pista = t === 0 ? v.de : v.a, rp = radio(pista);
      /* la cabeza queda fija a la derecha; el sector gira hasta llegar a ella */
      const ang = t >= 2 ? 0 : -Math.PI, ancho = Math.max(0.12, Math.min(2 * Math.PI * 0.98, 2 * Math.PI * v.k / v.spt));
      const pt = (rr, a) => `${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
      const rd = radio(v.a), arco = `M ${pt(rd, ang)} A ${rd} ${rd} 0 ${ancho > Math.PI ? 1 : 0} 1 ${pt(rd, ang + ancho)}`;
      const sup = Math.min(v.sup, 8), alto = 26;
      return s('svg', { class: 'dib', viewBox: '0 0 440 300', width: 480, role: 'img', 'aria-label': `Plato visto desde arriba con la cabeza en la pista ${pista}, y ${v.sup} superficies vistas de lado` },
        s('circle', { cx, cy, r: R1 + 8, fill: 'var(--fondo2)', stroke: 'var(--linea)' }),
        Array.from({ length: 7 }, (_, i) => s('circle', { cx, cy, r: R0 + i * (R1 - R0) / 6, fill: 'none', stroke: 'var(--linea)' })),
        s('circle', { cx, cy, r: rp, fill: 'none', stroke: 'var(--tinta)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }),
        s('path', { d: arco, fill: 'none', stroke: '#e0447a', 'stroke-width': 11, opacity: t === 3 ? 1 : .75 }),
        s('circle', { cx, cy, r: 12, fill: 'var(--gris)' }),
        s('line', { x1: 292, y1: 40, x2: cx + rp, y2: cy, stroke: 'var(--tinta)', 'stroke-width': 7, 'stroke-linecap': 'round' }),
        s('circle', { cx: 292, cy: 40, r: 9, fill: 'var(--gris)' }),
        s('rect', { x: cx + rp - 8, y: cy - 8, width: 16, height: 16, rx: 3, fill: t === 3 ? '#e0447a' : 'var(--tinta)' }),
        s('text', { x: 150, y: 296, 'text-anchor': 'middle' }, `Pista ${pista} de 0 a ${v.pistas - 1}`),
        s('text', { x: 370, y: 34, 'text-anchor': 'middle' }, 'Cilindro, de lado'),
        s('line', { x1: 325, y1: 46, x2: 325, y2: 56 + sup * alto, stroke: 'var(--gris)', 'stroke-width': 5 }),
        Array.from({ length: sup }, (_, i) => {
          const y = 62 + i * alto, x = 327 + 90 * (1 - pista / (v.pistas - 1)) + 6;
          return s('g', {}, s('ellipse', { cx: 375, cy: y, rx: 52, ry: 6, fill: 'var(--fondo2)', stroke: 'var(--gris)' }),
            s('line', { x1: 436, y1: y - 9, x2: 375 + 52 * (x - 327) / 100 - 4, y2: y - 4, stroke: 'var(--tinta)', 'stroke-width': 2 }),
            s('rect', { x: 375 + 52 * (x - 327) / 100 - 8, y: y - 7, width: 8, height: 6, fill: 'var(--tinta)' }));
        }),
        s('line', { x1: 436, y1: 46, x2: 436, y2: 56 + sup * alto, stroke: 'var(--tinta)', 'stroke-width': 4 }),
        s('text', { class: 'tenue', x: 370, y: 78 + sup * alto, 'text-anchor': 'middle' }, `${v.sup} ${v.sup === 1 ? 'cabeza' : 'cabezas a la vez'}`));
    }
    function pinta(t) {
      if (!r) return;
      AE.vaciar(dibujo, plato(t));
      const partes = [['Búsqueda', r.busqueda, 'var(--e-IF)'], ['Latencia', r.latencia, 'var(--e-EX)'], ['Transferencia', r.transferencia + r.saltos, 'var(--e-M)']];
      AE.vaciar(barra, h('div.tiempo', partes.map(([, x, c], i) => h('i', { style: `width:${i < t ? 100 * x / r.total : 0}%;background:${c}` }))),
        h('div.fila', partes.map(([n, x, c], i) => h('span.fte', { style: `background:${c};color:var(--tinta)` }, `${n}: ${i < t ? f(x, 4) + ' ms' : '¿?'}`))));
      const n = Math.abs(v.a - v.de);
      const textos = [
        [h('p', `La cabeza está en la pista ${v.de} y hace falta la ${v.a}. Calcula antes de avanzar.`)],
        [h('b', 'Búsqueda'), h('p', `Se mueve ${f(n, 0)} ${n === 1 ? 'pista' : 'pistas'}: n · Tbúsqueda = ${f(n, 0)} · ${f(v.tb, 4)} = ${f(r.busqueda, 4)} ms.`)],
        [h('b', 'Latencia de rotación'), h('p', `Una vuelta tarda 60000 / ${f(v.rpm, 0)} = ${f(r.vuelta, 4)} ms. De media se espera media vuelta: ${f(r.latencia, 4)} ms.`)],
        [h('b', 'Transferencia'), h('p', `Un sector tarda ${f(r.vuelta, 4)} / ${f(v.spt, 0)} = ${f(r.tsector, 5)} ms. Son ${f(v.k, 0)}: ${f(r.transferencia, 4)} ms.`),
          r.pistas > 1 && h('p.nota', `Ocupa ${f(r.pistas, 0)} pistas. Suponemos un salto de una pista por cada pista de más, sin nueva latencia: ${f(r.saltos, 4)} ms. La fórmula de la diapositiva no lo detalla.`)],
      ];
      AE.vaciar(relato, textos[t]);
      AE.vaciar(res, t < 3 ? pendiente() : [AE.cifra(f(r.total, 3) + ' ms', 'tiempo de acceso', true), AE.cifra(f(v.k * v.sector / r.total / 1000, 2) + ' MB/s', 'ancho de banda de este acceso'),
        AE.cifra(f(D.capacidad({ superficies: v.sup, pistas: v.pistas, spt: v.spt, sector: v.sector }) / 1e9, 3) + ' GB', 'capacidad del disco'), AE.cifra(f(v.sup * v.spt * v.sector / 1000, 1) + ' KB', 'un cilindro')]);
    }
    function compara() {
      if (!r) return;
      try {
        const y = Y.leer(), bytes = y.kb * 1000;
        AE.vaciar(tabla, AE.tabla(['Dispositivo', 'Lectura secuencial', 'IOPS de 4 KB', 'Latencia', `Secuencial: ${f(y.kb, 0)} KB`, 'Aleatorio, a trozos de 4 KB'],
          D.TABLA.map(x => { const t = D.porTabla(x, bytes); const d = z => { const [n, u] = E.duracion(z); return `${f(n, 2)} ${u}`; }; return [h('b', x.t), `${f(x.mbs, 0)} MB/s`, f(x.iops, 0), x.lat, d(t.secuencial), d(t.aleatorio)]; }), { num: [1, 2, 4, 5] }));
        D.cabe({ pistas: v.pistas, spt: v.spt, desde: v.a, sectores: Math.ceil(bytes / v.sector), busqueda: y.medio });
        D.cabe({ pistas: v.pistas, spt: v.spt, desde: 0, sectores: y.por });
        const c = D.compara({ rpm: v.rpm, spt: v.spt, tb: v.tb, sector: v.sector, n: Math.abs(v.a - v.de), bytes, porAcceso: y.por, nMedio: y.medio });
        AE.vaciar(comp, h('div.cifras', AE.cifra(f(c.secuencial, 2) + ' ms', `secuencial: un acceso de ${f(c.sectores, 0)} sectores`), AE.cifra(f(c.aleatorio, 1) + ' ms', `aleatorio: ${f(c.accesos, 0)} accesos`), AE.cifra(f(c.veces, 1) + ' veces', 'más lento el aleatorio', true)),
          h('p.nota', `Cada acceso aleatorio: ${f(c.detalleUno.busqueda, 3)} + ${f(c.detalleUno.latencia, 3)} + ${f(c.detalleUno.transferencia, 4)} = ${f(c.detalleUno.total, 3)} ms, unas ${f(c.iops, 0)} operaciones por segundo.`));
      } catch (e) { AE.vaciar(comp, error(e)); }
    }
    AE.poner(cuerpo, h('div', dibujo, pasos.caja, barra, relato), res,
      sub('Secuencial frente a aleatorio'), h('p', 'Los mismos datos, leídos de un tirón o sector a sector. Usa el disco de arriba.'), Y.caja, comp,
      sub('Comparación con un SSD'), h('p.nota', 'Las cifras de cada dispositivo son las de la tabla de L6_2 · 17. El tiempo es datos / ancho de banda, o accesos / IOPS.'), tabla);
    AE.poner(el, h('h2', 'Disco magnético y tiempo de acceso'), h('p', 'Tacceso = n · Tbúsqueda + Tlatencia + Ttransferencia (L6_2 · 11). Mueve la cabeza, espera al sector y léelo.'),
      h('p.nota', 'Una lectura larga usa aquí una sola superficie y sigue por las pistas de número mayor.'), casos.caja, nota, X.caja, err, cuerpo);
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ══ 3. Bus ══ */
  const DISP = ['CPU', 'Memoria', 'E/S'];
  S.bus = el => {
    /* triestado */
    const val = ['1010 1010', '0000 1111', '1100 0011'], activo = [true, false, false];
    const tri = h('div'), est3 = h('div', { 'aria-live': 'polite' });
    function pintaTri() {
      try {
        const limpio = val.map(x => x.replace(/\s/g, ''));
        const q = B.triestado(limpio, activo), N = limpio[0].length, W = Math.max(384, N * 24 + 8), paso = W / 3;
        AE.vaciar(tri, s('svg', { class: 'dib', viewBox: `0 0 ${W} 190`, width: W, role: 'img', 'aria-label': 'Tres dispositivos conectados a un bus por triestados' },
          limpio.map((v, i) => {
            const x = paso * i + paso / 2, on = activo[i];
            return s('g', {}, s('rect', { x: x - 58, y: 8, width: 116, height: 52, rx: 6, fill: 'var(--fondo2)', stroke: on ? 'var(--tinta)' : 'var(--linea)', 'stroke-width': on ? 2 : 1 }),
              s('text', { x, y: 28, 'text-anchor': 'middle' }, DISP[i]), s('text', { class: 'm', x, y: 49, 'text-anchor': 'middle', style: N > 12 ? 'font-size:11px' : null }, v),
              s('line', { x1: x, y1: 60, x2: x, y2: 78, stroke: 'var(--tinta)', 'stroke-width': 2 }),
              s('path', { d: `M ${x - 14} 78 L ${x + 14} 78 L ${x} 102 Z`, fill: on ? '#e0447a' : 'var(--papel)', stroke: 'var(--tinta)', 'stroke-width': 2 }),
              s('text', { class: 'tenue', x: x + 20, y: 94 }, on ? 'Ta = 1' : 'Ta = 0'),
              s('line', { x1: x, y1: 102, x2: x, y2: on ? 130 : 114, stroke: on ? 'var(--tinta)' : 'var(--linea)', 'stroke-width': 2 }));
          }),
          s('line', { x1: 10, y1: 132, x2: W - 10, y2: 132, stroke: q.estado === 'conflicto' ? 'var(--mal)' : 'var(--tinta)', 'stroke-width': 6 }),
          q.lineas.map((b, j) => { const x = W / 2 + (j - (N - 1) / 2) * 24; return s('g', {}, s('rect', { x: x - 11, y: 146, width: 22, height: 26, rx: 4, fill: b === 'X' ? 'var(--mal-suave)' : 'var(--fondo2)', stroke: b === 'X' ? 'var(--mal)' : 'var(--linea)' }), s('text', { class: 'm', x, y: 164, 'text-anchor': 'middle' }, b)); }),
          s('text', { class: 'tenue', x: W / 2, y: 188, 'text-anchor': 'middle' }, 'Lo que hay en cada línea del bus')));
        AE.vaciar(est3, q.estado === 'libre' ? h('p.panel', h('b', 'Bus libre. '), 'Nadie lo maneja: las líneas quedan en alta impedancia (Z).')
          : q.estado === 'ok' ? h('p.panel', h('b', `Transmite ${DISP[q.emisores[0]]}. `), 'Los demás pueden leer el mismo valor a la vez.')
            : h('div.error', { role: 'alert' }, h('b', 'Conflicto. '), `Hay ${q.emisores.length} triestados abiertos a la vez. ${q.choques ? `En ${q.choques} líneas un dispositivo pone 0 y otro 1.` : 'Aunque aquí los bits coinciden, sigue estando prohibido.'}`));
      } catch (e) { AE.vaciar(tri); AE.vaciar(est3, error(e)); }
    }
    const mandos = h('div.campos', DISP.map((n, i) => h('div', h('label', { for: 'bus-v' + i, style: 'display:grid;gap:4px;color:var(--gris)' }, `Bits de ${n}`, h('input.mono', { id: 'bus-v' + i, value: val[i], autocomplete: 'off', oninput: e => { val[i] = e.target.value; pintaTri(); } })),
      h('label.casilla', { for: 'bus-t' + i }, h('input', { type: 'checkbox', id: 'bus-t' + i, checked: activo[i], onchange: e => { activo[i] = e.target.checked; pintaTri(); } }), `Abrir el triestado de ${n}`))));

    /* envío y recepción */
    const X = AE.campos([
      { id: 'tipo', t: 'Operación de A', tipo: 'sel', v: 'recepcion', op: [['envio', 'A envía datos a B'], ['recepcion', 'A pide datos a B']] },
      { id: 'espera', t: 'Turnos que tarda B en tener los datos', tipo: 'num', v: 2, min: 0, max: 8 },
      { id: 'dir', t: 'Dirección', tipo: 'txt', v: '0x2F00' },
      { id: 'dato', t: 'Dato', tipo: 'txt', v: '0x5A' },
      { id: 'ack', t: 'Con asentimiento (ACK)', tipo: 'si', v: true },
    ].map(d => ({ ...d, pre: 'tra-' })), prepara);
    const lineas = h('div'), relato = h('div.panel.relato', { 'aria-live': 'polite' }), err = h('div');
    let T = [];
    const pasos = AE.pasos({ nombre: 'Paso', alCambiar: t => pinta(t) });
    function prepara() {
      try { const v = X.leer(); T = B.transaccion({ ...v, ack: v.ack }); AE.vaciar(err); pasos.fijar(T.length - 1, 0); } catch (e) { T = []; AE.vaciar(err, error(e)); pasos.fijar(0, 0); AE.vaciar(lineas); AE.vaciar(relato); }
    }
    function pinta(t) {
      const p = T[t]; if (!p) return;
      const celda = x => x ? h('b', `${x.de}: ${x.v}`) : h('span.nota', 'libre (Z)');
      AE.vaciar(lineas, h('div.rueda.lineas-bus', AE.tabla(['Líneas', 'Quién las maneja y con qué'], [['Direcciones', celda(p.direcciones)], ['Datos', celda(p.datos)], ['Control', celda(p.control)]])));
      AE.vaciar(relato, h('b', `${t}. ${p.t}`), h('p', p.txt));
    }

    /* arbitraje */
    const Z = AE.campos([...DISP.map((n, i) => ({ id: 'q' + i, t: `Transferencias de ${n}`, tipo: 'num', v: [3, 2, 1][i], min: 0, max: 8 })), { id: 'pol', t: 'Cómo decide el árbitro', tipo: 'sel', v: 'fija', op: [['fija', 'Prioridad fija: CPU, Memoria, E/S'], ['turno', 'Por turnos']] }].map(d => ({ ...d, pre: 'arb-' })), prepArb);
    const arb = h('div'), errA = h('div');
    let A = null;
    const pasosA = AE.pasos({ nombre: 'Ciclo', alCambiar: t => pintaArb(t) });
    function prepArb() {
      try { const v = Z.leer(); A = B.arbitraje([v.q0, v.q1, v.q2], v.pol); AE.vaciar(errA); pasosA.fijar(A.ciclos.length, 0); } catch (e) { A = null; AE.vaciar(errA, error(e)); pasosA.fijar(0, 0); AE.vaciar(arb); }
    }
    function pintaArb(t) {
      if (!A) return;
      const n = A.ciclos.length;
      const filas = DISP.map((nombre, i) => ({ texto: nombre, celdas: Object.fromEntries(A.ciclos.map((c, k) => [k + 1, c.gana === i ? { e: 'EX', x: 'BUS' } : c.esperan.includes(i) ? { e: 'IF', x: '-' } : null]).filter(x => x[1])) }));
      const c = t > 0 ? A.ciclos[t - 1] : null;
      AE.vaciar(arb, n ? AE.crono(filas, { n, hasta: t, hoy: t }) : null,
        h('p', { 'aria-live': 'polite' }, !n ? 'Nadie pide el bus.' : !c ? 'Tres dispositivos piden el bus. El árbitro concede un ciclo cada vez.' : `Ciclo ${t}: piden ${c.piden.map(i => DISP[i]).join(', ')}. Transmite ${DISP[c.gana]}${c.esperan.length ? ` y ${c.esperan.length === 1 ? 'espera' : 'esperan'} ${c.esperan.map(i => DISP[i]).join(' y ')}` : ''}.`),
        t >= n && n > 0 && h('p.nota', `Cada uno termina en el ciclo: ${A.fin.map((x, i) => `${DISP[i]} ${x || '—'}`).join(' · ')}.`));
    }

    /* ancho de banda */
    const W = AE.campos([
      { id: 'bits', t: 'Paralelo: líneas de datos', tipo: 'num', v: 32, min: 1, max: 4096 },
      { id: 'mhz', t: 'Paralelo: frecuencia (MHz)', tipo: 'num', v: 100, min: .001, max: 100000, paso: .001 },
      { id: 'gbps', t: 'Serie: Gb/s por línea', tipo: 'num', v: 5, min: .001, max: 10000, paso: .001 },
      { id: 'lin', t: 'Serie: número de líneas', tipo: 'num', v: 1, min: 1, max: 64 },
      { id: 'util', t: 'Serie: % de bits que son datos', tipo: 'num', v: 80, min: .1, max: 100, paso: .1 },
      { id: 'mb', t: 'Datos a mover (MB)', tipo: 'num', v: 64, min: .001, max: 1e9, paso: .001 },
    ].map(d => ({ ...d, pre: 'abw-' })), ancho);
    const anc = h('div');
    function ancho() {
      try {
        const v = W.leer(), p = B.paralelo({ bits: v.bits, mhz: v.mhz }), q = B.serie({ gbps: v.gbps, lineas: v.lin, util: v.util }), tp = B.tiempo(v.mb * 1e6, p), tq = B.tiempo(v.mb * 1e6, q);
        const u = B.turnos({ dir: v.bits, datos: v.bits, control: 4 });
        AE.vaciar(anc, h('div.cifras', AE.cifra(f(p, 1) + ' MB/s', 'bus paralelo', true), AE.cifra(f(tp, 3) + ' ms', 'en mover los datos'), AE.cifra(f(q, 1) + ' MB/s', 'bus serie', true), AE.cifra(f(tq, 3) + ' ms', 'en mover los datos')),
          h('p.nota', `Paralelo: ${f(v.bits, 0)} bits · ${f(v.mhz, 3)} MHz / 8. Serie: ${f(v.gbps, 3)} Gb/s · ${f(v.lin, 0)} · ${f(v.util, 1)} % / 8. 1 MB son 10⁶ bytes.`),
          h('p.nota', `Con ${f(v.bits, 0)} bits de dirección, ${f(v.bits, 0)} de datos y 4 de control, el paralelo usa ${u.lineas} líneas y lo manda todo en un turno. Una sola línea serie necesita ${u.serie} turnos, pero cada turno suele ser mucho más corto.`));
      } catch (e) { AE.vaciar(anc, error(e)); }
    }
    const PARTES = [
      ['Triestados', [h('p', 'Cada dispositivo se conecta por un triestado. Abre uno, o dos, y mira las líneas (L6_2 · 4).'), mandos, tri, est3]],
      ['Envío y recepción', [h('p.nota', 'La secuencia es la de L6_2 · 6. El ACK es opcional.'), X.caja, err, h('div', pasos.caja, relato, lineas)]],
      ['Arbitraje', [h('p.nota', 'Las diapositivas piden que solo transmita uno, pero no dan políticas de árbitro. Estas dos son un añadido nuestro.'), Z.caja, errA, h('div', arb, pasosA.caja)]],
      ['Ancho de banda', [h('p.nota', 'Las líneas paralelas y serie están en L6_2 · 5. La cuenta del ancho de banda es un añadido nuestro.'), W.caja, anc]],
    ];
    const zonas = PARTES.map(([t, hijos]) => h('section', sub(t), hijos));
    const elige = AE.casos(PARTES.map(([t]) => ({ t })), (c, i) => zonas.forEach((z, j) => z.classList.toggle('oculto', i !== j)));
    AE.poner(el, h('h2', 'Bus compartido'), h('p', 'Un bus conecta varios dispositivos. Solo uno puede transmitir en cada instante (L6_2 · 2).'), elige.caja, zonas);
    elige.elegir(0);
    pintaTri(); prepara(); prepArb(); ancho();
    return () => { pasos.limpiar(); pasosA.limpiar(); };
  };

  /* ══ 4. Escalar, SIMD y MIMD ══ */
  S.simd = el => {
    const X = AE.campos([
      { id: 'a', t: 'Vector a', tipo: 'txt', v: '1 2 3 4 5 6 7 8 9 10 11 12' },
      { id: 'b', t: 'Vector b', tipo: 'txt', v: '12 11 10 9 8 7 6 5 4 3 2 1' },
      { id: 'op', t: 'Operación', tipo: 'sel', v: 'suma', op: [['suma', 'c = a + b'], ['producto', 'c = a · b']] },
      { id: 'modo', t: 'Máquina', tipo: 'sel', v: 'simd', op: [['escalar', 'Escalar: un dato por instrucción'], ['simd', 'SIMD: un núcleo'], ['mimd', 'MIMD: varios núcleos escalares'], ['ambos', 'MIMD con SIMD en cada núcleo']] },
      { id: 'reg', t: 'Ancho del registro SIMD (bits)', tipo: 'sel', v: '128', op: ['64', '128', '256', '512'].map(x => [x, x]) },
      { id: 'elem', t: 'Tamaño de cada elemento', tipo: 'sel', v: '32', op: [['64', '64 bits'], ['32', '32 bits'], ['16', '16 bits'], ['8', '8 bits']] },
      { id: 'nuc', t: 'Núcleos (MIMD)', tipo: 'num', v: 4, min: 1, max: 8 },
    ].map(d => ({ ...d, pre: 'simd-' })), () => { casos.soltar(); calcula(); });
    const CASOS = [
      { t: 'Escalar', c: { modo: 'escalar' } }, { t: 'SIMD de 128 bits', c: { modo: 'simd' } }, { t: 'SIMD de 256 bits', c: { modo: 'simd', reg: '256' } },
      { t: 'Mismo registro, 8 bits', c: { modo: 'simd', elem: '8' } }, { t: 'MIMD de 4 núcleos', c: { modo: 'mimd' } }, { t: 'MIMD y SIMD', c: { modo: 'ambos' } },
    ];
    const casos = AE.casos(CASOS, c => { X.poner({ modo: 'simd', reg: '128', elem: '32', nuc: 4, op: 'suma', ...c.c }); calcula(); });
    const err = h('div'), res = h('div.cifras'), vista = h('div'), relato = h('div.panel.relato', { 'aria-live': 'polite' }), comp = h('div'), cuerpo = h('div');
    let v = null, Q = null, a = null, b = null;
    const pasos = AE.pasos({ nombre: 'Ciclo', alCambiar: pinta });
    const conf = (modo, ancho) => ({ a, b, op: v.op, ancho: modo === 'simd' || modo === 'ambos' ? ancho : 1, nucleos: modo === 'mimd' || modo === 'ambos' ? v.nuc : 1 });
    const carriles = () => C.carriles(Number(v.reg), Number(v.elem));
    function calcula() {
      try {
        v = X.leer(); a = vector(v.a); b = vector(v.b);
        Q = C.vectores(conf(v.modo, carriles()));
        AE.vaciar(err); cuerpo.classList.remove('oculto'); pasos.fijar(Q.total, 0);
      } catch (e) { Q = null; AE.vaciar(err, error(e)); cuerpo.classList.add('oculto'); }
    }
    function pinta(t) {
      if (!Q) return;
      const de = {}; Q.ciclos.forEach((c, k) => c.forEach(x => x.indices.forEach(i => { de[i] = { n: x.nucleo, k: k + 1 }; })));
      const fila = (nombre, vals) => h('div', { style: 'margin:8px 0' }, h('b', nombre), h('div.celdas', vals));
      AE.vaciar(vista,
        fila('a', a.map((x, i) => h('div.cel' + (de[i].k === t ? '.hoy' : ''), { 'data-n': de[i].k <= t ? de[i].n : null }, f(x), h('small', `[${i}]`)))),
        fila('b', b.map((x, i) => h('div.cel' + (de[i].k === t ? '.hoy' : ''), { 'data-n': de[i].k <= t ? de[i].n : null }, f(x), h('small', `[${i}]`)))),
        fila('c', Q.c.map((x, i) => h('div.cel' + (de[i].k === t ? '.hoy' : ''), { 'data-n': de[i].k <= t ? de[i].n : null }, de[i].k <= t ? f(x) : '?', h('small', de[i].k <= t ? `núcleo ${de[i].n + 1}` : `[${i}]`)))));
      const c = t > 0 ? Q.ciclos[t - 1] : null;
      AE.vaciar(relato, !c ? h('p', `Cada núcleo ejecuta como mucho una instrucción aritmética por ciclo${v.modo === 'simd' || v.modo === 'ambos' ? `, sobre ${carriles()} ${carriles() === 1 ? 'elemento' : 'elementos'}` : ', sobre un elemento'}.`)
        : [h('b', `Ciclo ${t}`), h('ul', c.filter(x => x.indices.length).map(x => h('li', `Núcleo ${x.nucleo + 1}: elementos ${x.indices.join(', ')}.`)))]);
      const n = a.length;
      AE.vaciar(res, t < Q.total ? pendiente() : [AE.cifra(Q.total, 'ciclos', true), AE.cifra(Q.instrucciones, 'instrucciones aritméticas'), AE.cifra(f(Q.aceleracion, 2), 'aceleración frente al escalar'), AE.cifra(f(100 * Q.uso, 0) + ' %', 'huecos usados')]);
      AE.vaciar(comp, t < Q.total ? null : [h('h3', { style: 'margin:20px 0 8px' }, 'El mismo cálculo en las cuatro máquinas'),
        AE.tabla(['Máquina', 'Elementos por instrucción', 'Núcleos', 'Instrucciones', 'Ciclos'], [['escalar', 'Escalar'], ['simd', 'SIMD'], ['mimd', 'MIMD'], ['ambos', 'MIMD con SIMD']].map(([k, t]) => { const q = C.vectores(conf(k, carriles())), c = conf(k, carriles()); return [t, c.ancho, c.nucleos, q.instrucciones, q.total]; }), { num: [1, 2, 3, 4], activa: ['escalar', 'simd', 'mimd', 'ambos'].indexOf(v.modo) }),
        h('p.nota', `Registro de ${v.reg} bits y elementos de ${v.elem} bits: caben ${carriles()}. Con ${n} elementos, SIMD necesita ${n} / ${carriles()} instrucciones, redondeando hacia arriba. No se cuentan los accesos a memoria ni el coste de repartir.`)]);
    }
    AE.poner(cuerpo, h('div', vista, pasos.caja, relato), res, comp);
    AE.poner(el, h('h2', 'Escalar, SIMD y MIMD'), h('p', 'El mismo cálculo, cambiando cuántos datos toca cada instrucción y cuántos flujos de instrucciones hay (L6_1 · 4 y 12).'),
      h('p.nota', 'Los elementos se separan con espacios. El color indica qué núcleo hizo cada uno.'), casos.caja, X.caja, err, cuerpo);
    casos.elegir(1);
    return () => pasos.limpiar();
  };

  /* ══ 5. Array sistólico ══ */
  S.matriz = el => {
    const area = (id, t, v) => h('textarea', { id, rows: 4, spellcheck: 'false', oninput: () => { casos.soltar(); calcula(); } }, v);
    const tA = area('mat-a', 'A', ''), tB = area('mat-b', 'B', '');
    const CASOS = [
      { t: '2×2 por 2×2', a: '1 2\n3 4', b: '5 6\n7 8' }, { t: '3×3 por 3×3', a: '1 2 3\n4 5 6\n7 8 9', b: '1 0 1\n0 1 0\n2 0 1' },
      { t: '2×3 por 3×2', a: '1 2 3\n4 5 6', b: '7 8\n9 10\n11 12' }, { t: '4×4 por la identidad', a: '1 2 3 4\n5 6 7 8\n9 1 2 3\n4 5 6 7', b: '1 0 0 0\n0 1 0 0\n0 0 1 0\n0 0 0 1' },
    ];
    const casos = AE.casos(CASOS, c => { tA.value = c.a; tB.value = c.b; calcula(); });
    const err = h('div'), res = h('div.cifras'), vista = h('div.rueda'), relato = h('div.panel.relato', { 'aria-live': 'polite' }), salida = h('div'), cuerpo = h('div');
    let Q = null, A = null, Bm = null;
    const pasos = AE.pasos({ nombre: 'Ciclo', alCambiar: pinta });
    function calcula() {
      try { A = C.leeMatriz(tA.value); Bm = C.leeMatriz(tB.value); Q = C.sistolico(A, Bm); AE.vaciar(err); cuerpo.classList.remove('oculto'); pasos.fijar(Q.total, 0); }
      catch (e) { Q = null; AE.vaciar(err, error(e)); cuerpo.classList.add('oculto'); }
    }
    function pinta(t) {
      if (!Q) return;
      const c = t > 0 ? Q.ciclos[t - 1] : null, hijos = [h('div')];
      /* primera fila: lo que entra por arriba en el ciclo siguiente */
      for (let j = 0; j < Q.J; j++) { const k = t - j, ok = k >= 0 && k < Q.K && t < Q.total; hijos.push(h('div.ent', h('span', `B col. ${j + 1}`), h('b', ok ? `↓ ${f(Bm[k][j])}` : '·'))); }
      for (let i = 0; i < Q.I; i++) {
        const k = t - i, ok = k >= 0 && k < Q.K && t < Q.total;
        hijos.push(h('div.ent', h('span', `A fila ${i + 1}`), h('b', ok ? `${f(A[i][k])} →` : '·')));
        for (let j = 0; j < Q.J; j++) {
          const p = c ? c[i][j] : null;
          hijos.push(h('div.pe' + (p && p.activa ? '.on' : ''), h('div', p && p.activa ? `${f(p.a.v)} × ${f(p.b.v)}` : '—'), h('b', p ? f(p.s) : '0'), h('div', `c${i + 1}${j + 1}`)));
        }
      }
      AE.vaciar(vista, h('div.sist', { style: `grid-template-columns:repeat(${Q.J + 1},minmax(0,auto))`, role: 'img', 'aria-label': `Array de ${Q.I} por ${Q.J} celdas en el ciclo ${t}` }, hijos));
      const act = c ? c.flatMap((fila, i) => fila.map((p, j) => p.activa ? h('li', `Celda ${i + 1},${j + 1}: ${f(p.antes)} + a${i + 1}${p.a.k + 1} (${f(p.a.v)}) × b${p.b.k + 1}${j + 1} (${f(p.b.v)}) = ${f(p.s)}`) : null)).filter(Boolean) : [];
      AE.vaciar(relato, !c ? h('p', 'Cada celda multiplica lo que le llega y lo acumula. Encima y a la izquierda está lo que entrará en el primer ciclo.') : [h('b', `Ciclo ${t}: ${act.length} ${act.length === 1 ? 'celda trabaja' : 'celdas trabajan'}`), h('ul', act)]);
      AE.vaciar(res, t < Q.total ? pendiente() : [AE.cifra(Q.total, 'ciclos en el array', true), AE.cifra(Q.macs, 'multiplicaciones y sumas: con una sola unidad, otros tantos ciclos'), AE.cifra(Q.lecturas, 'elementos leídos de memoria'), AE.cifra(Q.lecturasSinReuso, 'si cada operación leyera sus dos datos')]);
      AE.vaciar(salida, t < Q.total ? null : [h('h3', { style: 'margin:18px 0 8px' }, 'Resultado C = A × B'), AE.tabla(['', ...Q.C[0].map((_, j) => 'col. ' + (j + 1))], Q.C.map((r, i) => [`fila ${i + 1}`, ...r.map(x => f(x))]), { num: Q.C[0].map((_, j) => j + 1) })]);
    }
    AE.poner(cuerpo, h('div', vista, pasos.caja, relato), res, salida);
    AE.poner(el, h('h2', 'Array sistólico: multiplicar matrices celda a celda'), h('p', 'Los datos pasan de celda en celda sin volver a memoria. Cada celda hace una multiplicación y una suma por ciclo (L6_1 · 20 y 55).'),
      h('p.nota', 'Es un modelo didáctico: aquí cada celda guarda su suma, y hay otras organizaciones. Las diapositivas no detallan la de una TPU. Filas separadas por saltos de línea o punto y coma; números, por espacios; decimales, con punto.'),
      casos.caja, h('div.campos', h('label', { for: 'mat-a' }, 'Matriz A', tA), h('label', { for: 'mat-b' }, 'Matriz B', tB)), err, cuerpo);
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ══ 6. Elegir acelerador ══ */
  S.elegir = el => {
    const NOMBRES = ['Latencia', 'Consumo y sitio', 'Tipo de cálculo', 'Flexibilidad'];
    let caso = K.CASOS[0], elegido = null;
    const vistos = new Set();
    const desc = h('p.idea'), reqs = h('ul.reqs'), ops = h('div.opciones', { role: 'group', 'aria-label': 'Procesadores' }), fb = h('div', { 'aria-live': 'polite' }), cuenta = h('p.nota');
    const pasos = AE.pasos({ nombre: 'Requisitos vistos', alCambiar: pinta });
    const casos = AE.casos(K.CASOS.map(c => ({ ...c })), c => { caso = K.CASOS.find(x => x.id === c.id); elegido = null; pasos.fijar(caso.req.length, 0); });
    function pinta(t) {
      desc.textContent = caso.desc;
      AE.vaciar(reqs, caso.req.map((x, i) => h('li' + (i < t ? '' : '.tapado'), h('b', NOMBRES[i]), i < t ? x : '…')));
      conFoco(ops, () => AE.vaciar(ops, Object.entries(K.OPCIONES).map(([k, o]) => h('button' + (elegido === k ? (caso.bien.includes(k) ? '.si' : '.no') : ''), { type: 'button', onclick: () => { elegido = k; if (K.corrige(caso, k).bien) vistos.add(caso.id); pinta(pasos.t); } }, o[0]))));
      if (!elegido) AE.vaciar(fb, h('p.nota', t < caso.req.length ? 'Descubre los requisitos de uno en uno. Puedes elegir cuando creas saberlo.' : 'Ya están los cuatro requisitos. Elige.'));
      else {
        const q = K.corrige(caso, elegido), o = K.OPCIONES[elegido];
        AE.vaciar(fb, h('div.' + (q.bien ? 'panel' : 'error'), h('p', h('b', q.bien ? `Sí: ${o[0]}. ` : `No encaja: ${o[0]}. `), q.texto), h('p', AE.fuente(caso.f))),
          h('p.nota', `${o[0]}: ${o[1]} `, AE.fuente(o[2])),
          q.bien && h('details', h('summary', 'Comparar con las demás'), AE.tabla(['Procesador', 'Para qué es', 'Fuente'], Object.values(K.OPCIONES).map(x => [h('b', x[0]), x[1], AE.fuente(x[2])]))));
      }
      cuenta.textContent = `${vistos.size} de ${K.CASOS.length} casos resueltos.`;
    }
    AE.poner(el, h('h2', 'Elegir el procesador adecuado'), h('p', 'Lee los requisitos, elige y mira por qué. Los casos son propios; las características son las de L6_1.'),
      casos.caja, desc, h('div', pasos.caja, reqs, ops, fb), cuenta);
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ══ 7. Energía y coste ══ */
  S.energia = el => {
    const FILAS = [['CPU', 'CPU', 'AMD EPYC 9654', 360], ['GPU', 'GPU', 'NVIDIA B200', 1000], ['TPU', 'TPU / NPU', 'TPU v6e', 350], ['NPU', 'TPU / NPU', 'Hailo-8', 2.5]];
    const X = AE.campos([
      { id: 'ops', t: 'Operaciones de la carga (× 10¹⁸)', tipo: 'num', v: 36, min: 1e-6, max: 1e12, paso: .001 },
      { id: 'precio', t: 'Precio de la energía (€/kWh)', tipo: 'num', v: 0.2, min: 0, max: 100, paso: .001 },
    ].map(d => ({ ...d, pre: 'ene-' })), calcula);
    const caja = (v, t) => h('input.corto', { inputmode: 'decimal', value: String(v).replace('.', ','), 'aria-label': t, oninput: calcula });
    const inp = FILAS.map(([n, clase, , w]) => ({ a: caja(E.TOPSW[clase][0], `TOPS por vatio mínimo de ${n}`), b: caja(E.TOPSW[clase][1], `TOPS por vatio máximo de ${n}`), w: caja(w, `Vatios de ${n}`) }));
    const out = h('div');
    const tramo = ([a, b], g) => a === b ? g(a) : `${g(a)} a ${g(b)}`;
    const dur = z => { const [n, u] = E.duracion(z); return `${f(n, 2)} ${u}`; };
    function calcula() {
      try {
        const v = X.leer(), ops = v.ops * 1e18;
        const q = FILAS.map(([n], i) => { const a = AE.num(inp[i].a.value), b = AE.num(inp[i].b.value), w = AE.num(inp[i].w.value); if (![a, b, w].every(x => x > 0) || a > b) throw new Error(`Revisa la fila de ${n}: valores mayores que 0, y el mínimo no puede pasar del máximo.`); return { n, ...E.intervalo({ ops, tw: [a, b], w, precio: v.precio }) }; });
        const ganan = E.ganan(q.map(x => x.julios)).map(i => q[i].n), resto = q.map(x => x.n).filter(n => !ganan.includes(n)).join(' y ');
        AE.vaciar(out, h('div.cifras', AE.cifra(ganan.length ? ganan.join(' y ') : 'Depende', ganan.length ? `${ganan.length > 1 ? 'gastan' : 'gasta'} menos energía que ${resto} con cualquier valor de los intervalos` : 'quién gasta menos cambia con el valor elegido', true)),
          AE.tabla(['', 'TOPS', 'Tiempo', 'Energía (kWh)', 'Coste (€)'], q.map(x => [h('b', x.n), tramo(x.tops, z => f(z, 1)), tramo(x.segundos, dur), tramo(x.kwh, z => f(z, 3)), tramo(x.coste, z => f(z, 3))]), { num: [1, 2, 3, 4] }),
          h('p.nota', 'Si dos intervalos de tiempo se cruzan, con estos datos no se sabe cuál de los dos acaba antes.'));
      } catch (e) { AE.vaciar(out, error(e)); }
    }
    AE.poner(el, h('h2', 'Energía y coste de una carga'), h('p', 'Energía = operaciones / (TOPS/W · 10¹²). Tiempo = energía / potencia. TOPS son billones de operaciones por segundo.'),
      h('div.aviso', h('b', 'Es una estimación. '), 'Los TOPS/W son intervalos por familia (L6_1 · 55) y los vatios son de un modelo (L6_1 · 56). Por eso cada resultado es un intervalo. Las diapositivas no dan los TOPS de esos modelos.'),
      X.caja, h('div.rueda', h('table', h('thead', h('tr', ['Procesador', 'Modelo de la tabla', 'TOPS/W desde', 'hasta', 'Vatios'].map((x, i) => h('th' + (i === 1 ? '.ancho' : ''), x)))), h('tbody', FILAS.map(([n, , mod], i) => h('tr', h('td', h('b', n), h('small.movil', mod.split(' ').slice(-2).join(' '))), h('td.ancho', mod), h('td', inp[i].a), h('td', inp[i].b), h('td', inp[i].w)))))), out,
      h('p.nota', 'No se cuentan la refrigeración, el resto del servidor ni la precisión de los números. El precio de la energía es un valor inventado que puedes cambiar.'));
    calcula();
  };

  S.lista = [['raid', 'RAID', 'Paridad, fallos y reconstrucción'], ['disco', 'Disco magnético', 'Búsqueda, giro y transferencia'], ['bus', 'Bus', 'Triestado, arbitraje y ancho'], ['elegir', 'Elegir acelerador', 'Diez casos'], ['matriz', 'Array sistólico', 'Matrices ciclo a ciclo'], ['simd', 'SIMD y MIMD', 'El mismo cálculo'], ['energia', 'Energía', 'TOPS/W y coste']];
})(globalThis);
