/* Pantallas de los simuladores del tema 04. El cálculo está en motores/. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, m = AE.m, f = AE.fmt;
  const S = AE.sims04 = {};
  S.lista = [['campos', 'Campos de la dirección', 'Etiqueta, índice y desplazamiento'], ['cache', 'Caché paso a paso', 'Aciertos, víctimas y clases de fallo'], ['bucles', 'Bucles sobre L1 y L2', 'Tasas local y global'],
    ['tiempo', 'Tiempo medio y CPI', 'Detenciones y escrituras'], ['bufer', 'Búfer y fallos', 'Mezcla, palabra crítica, no bloqueante'], ['compilador', 'Optimizaciones', 'Antes y después, contando fallos']];

  const lineas = a => a.join('\n');
  const error = (donde, e) => { AE.vaciar(donde, h('div.error', { role: 'alert' }, e.message)); if (e instanceof TypeError || e instanceof ReferenceError) console.error(e); };
  const VIAS = [['1', 'Directa (1 vía)'], ['2', '2 vías'], ['4', '4 vías'], ['8', '8 vías'], ['12', '12 vías'], ['16', '16 vías'], ['20', '20 vías'], ['total', 'Totalmente asociativa']];
  const vias = (id, t, v, mas) => ({ id, t, tipo: 'sel', v: String(v), op: VIAS, mas });
  const num = (id, t, v, min, max, mas) => ({ id, t, tipo: 'num', v, min, max, mas });
  const dec = (id, t, v, min, max, mas) => ({ id, t, tipo: 'num', v, min, max, paso: .01, mas });
  const txt = (id, t, v, mas) => ({ id, t, tipo: 'txt', v, mas });
  const con = (pre, defs) => defs.map(d => ({ ...d, pre }));
  const activa = (P, id, si, porque) => { const e = P.el[id]; e.disabled = !si; e.closest('label').title = si ? '' : porque; e.closest('label').style.opacity = si ? '' : '.5'; };
  const ve = (P, id, si) => P.el[id].closest('label').classList.toggle('oculto', !si);
  /** P.leer(), pero un valor no válido en un campo oculto o apagado no bloquea: se usa el de partida.
   *  Si el campo que falla está en «Más parámetros», se abre para que se vea. */
  const lee = (P, defs) => {
    const tocados = [];
    try {
      for (;;) {
        try { return P.leer(); } catch (err) {
          const e = P.el[err.campo];
          if (!e || !(e.disabled || e.closest('label').classList.contains('oculto'))) { const d = e && e.closest('details'); if (d) d.open = true; throw err; }
          tocados.push([e, e.value]); e.value = String(defs.find(x => x.id === err.campo).v).replace('.', ',');
        }
      }
    } finally { tocados.forEach(([e, v]) => e.value = v); }
  };
  const area = (id, etiqueta, filas, alCambiar) => { const a = h('textarea', { id, rows: filas, spellcheck: 'false', autocomplete: 'off', oninput: alCambiar }); return { a, caja: h('label.campos-area', { for: id }, etiqueta, a) }; };
  /** Tasa como fracción grande, o en porcentaje si la fracción es ilegible */
  const cifraTasa = (a, b, texto, clave) => {
    if (!b) return AE.cifra('—', texto + ' · no llega ningún acceso', clave);
    const fr = m.fraccion(a, b), pc = f(100 * a / b, 2) + ' %';
    return fr.length <= 9 ? AE.cifra(fr, `${texto} · ${pc}`, clave) : AE.cifra(pc, `${texto} · ${f(a)} de ${f(b)}`, clave);
  };
  const boton = (t, alPulsar, c = '.mini') => h('button' + c, { type: 'button', onclick: alPulsar }, t);
  /** Trozos de la dirección con su color. ver: qué campos se distinguen ya */
  const bits = (p, ver = { e: true, i: true, d: true }) => {
    const grupos = s => s.replace(/(?=(?:[01]{4})+$)/g, ' ').trim();
    const trozo = (cl, t, s, on) => s.length ? h('span.' + (on ? cl : 'b-0'), h('small', on ? `${t} · ${s.length}` : ' '), h('code', grupos(s))) : null;
    return h('div.bits', { 'aria-label': 'Dirección en binario' }, !ver.e && !ver.i && !ver.d ? trozo('b-0', '', p.bin.todo, false) : [trozo('b-e', 'etiqueta', p.bin.e, ver.e), trozo('b-i', 'índice', p.bin.i, ver.i), trozo('b-d', 'desplaz.', p.bin.d, ver.d)]);
  };
  const enunciado = (el, t, intro) => AE.poner(el, h('h2', t), h('p', intro));

  /* ── 1. Campos de la dirección ── */
  S.campos = el => {
    const P = AE.campos(con('dir-', [txt('tam', 'Capacidad (bytes, K o M)', '1K'), num('linea', 'Línea (bytes)', 16, 1, 4096), vias('vias', 'Asociatividad', 1), num('bits', 'Bits de la dirección', 16, 1, 52), txt('dir', 'Dirección (decimal o 0x…)', '0x3A7C')]), () => { casos.soltar(); calcula(); });
    const c = (t, tam, linea, v, b, dir, nota) => ({ t, v: { tam, linea, vias: String(v), bits: b, dir }, nota });
    const casos = AE.casos([
      c('E4_1 directa', '1K', 16, 1, 16, '0x3A7C', 'Boletín E4_1, ejercicio 1.'), c('E4_1 de 4 vías', '1K', 16, 4, 16, '0x3A7C', 'Boletín E4_1, ejercicio 2.'), c('E4_1 totalmente asociativa', '1K', 16, 'total', 16, '0x3A7C', 'Boletín E4_1, ejercicio 3.'),
      c('Junio 2026: L1', '32K', 64, 8, 40, '0x12345678AC', 'Examen de junio de 2026, cuestión 8. La dirección es de ejemplo.'), c('Junio 2026: L2', '1M', 64, 16, 40, '0x12345678AC', 'Examen de junio de 2026, cuestión 8. La dirección es de ejemplo.'),
      c('Enero 2026: L1d', '48K', 64, 12, 46, '0x3A7C1F40', 'Examen de enero de 2026, cuestión 1: 2 752 512 B entre 56 núcleos son 48 KiB. La dirección es de ejemplo.'), c('Enero 2026: L2', '1280K', 64, 20, 46, '0x3A7C1F40', 'Examen de enero de 2026, cuestión 1: 73 400 320 B entre 56 son 1280 KiB. La dirección es de ejemplo.')],
      k => { P.poner(k.v); nota.textContent = k.nota; calcula(0); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), tira = h('div'), lista = h('ol.cuentas', { 'aria-live': 'polite' }), res = h('div.cifras'), comp = h('div');
    let R = null;
    const pasos = AE.pasos({ nombre: 'Paso', alCambiar: pinta });
    function calcula(desde) {
      try {
        const v = P.leer(), geo = m.geometria({ tam: m.tamano(v.tam), linea: v.linea, vias: v.vias }), dir = m.direccion(v.dir);
        R = { geo, p: m.partir(dir, geo, v.bits), bits: v.bits };
        AE.vaciar(err); vista.classList.remove('oculto'); pasos.fijar(6, desde === 0 ? 0 : 6);
      } catch (e) { R = null; error(err, e); vista.classList.add('oculto'); }
    }
    function pinta(t) {
      if (!R) return;
      const { geo, p } = R;
      AE.vaciar(tira, bits(p, { d: t >= 2, i: t >= 4, e: t >= 5 }));
      const cuentas = [
        `Líneas = ${f(geo.tam)} B / ${geo.linea} B = ${f(geo.lineas)}.`,
        `Bits de desplazamiento = log₂ ${geo.linea} = ${geo.bd}. Son los de la derecha.`,
        `Conjuntos = ${f(geo.lineas)} líneas / ${f(geo.vias)} ${geo.vias === 1 ? 'vía' : 'vías'} = ${f(geo.conj)}.`,
        geo.bi ? `Bits de índice = log₂ ${geo.conj} = ${geo.bi}.` : 'Un solo conjunto: 0 bits de índice.',
        `Bits de etiqueta = ${R.bits} − ${geo.bi} − ${geo.bd} = ${p.bt}.`,
        `Bloque = ${p.dir} / ${geo.linea} = ${p.bloque} (${m.hex(p.bloque)}). Conjunto = bloque mod ${geo.conj} = ${p.indice}. Etiqueta = bloque / ${geo.conj} = ${p.etiqueta}.`];
      AE.vaciar(lista, cuentas.slice(0, t).map(x => h('li', x)), t === 0 && h('p.nota', 'Haz la cuenta en papel y avanza para comprobar cada paso.'));
      if (t < 6) { AE.vaciar(res, h('p.nota', 'Los campos salen al llegar al último paso. Con ⏭ vas directamente.')); AE.vaciar(comp); return; }
      AE.vaciar(res, AE.cifra(p.etiqueta, `etiqueta · ${m.hex(p.etiqueta)} · ${p.bt} bits`, true), AE.cifra(geo.bi ? p.indice : '—', geo.bi ? `índice (conjunto) · ${m.hex(p.indice)} · ${geo.bi} bits` : 'sin índice'), AE.cifra(p.desp, `desplazamiento · ${m.hex(p.desp)} · ${geo.bd} bits`), AE.cifra(geo.conj, geo.conj === 1 ? 'conjunto' : 'conjuntos'));
      const filas = [['Directa', 1], [`${[2, 4, 8, 16].includes(geo.vias) ? geo.vias : 4} vías`, [2, 4, 8, 16].includes(geo.vias) ? geo.vias : 4], ['Totalmente asociativa', 'total']].map(([n, v]) => {
        try { const gg = m.geometria({ tam: geo.tam, linea: geo.linea, vias: v }), q = m.partir(p.dir, gg, R.bits); return [n, f(gg.conj), q.bt, gg.bi, gg.bd, q.etiqueta, gg.bi ? q.indice : '—']; } catch (e) { return [n, 'no se puede', '—', '—', '—', '—', '—']; }
      });
      AE.vaciar(comp, h('h3', { style: 'margin:22px 0 8px' }, 'La misma dirección en las tres organizaciones'), AE.tabla(['Organización', 'Conjuntos', 'Bits de etiqueta', 'de índice', 'de desplaz.', 'Etiqueta', 'Conjunto'], filas, { num: [1, 2, 3, 4, 5, 6] }));
    }
    AE.poner(vista, tira, pasos.caja, lista, res, comp);
    enunciado(el, 'Campos de la dirección', 'Elige la caché y una dirección. Sigue las cuentas en el orden en que se hacen en el examen.');
    AE.poner(el, casos.caja, nota, P.caja, err, vista);
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ── 2. Caché paso a paso ── */
  S.cache = el => {
    const defs = con('cac-', [txt('tam', 'Capacidad (bytes, K o M)', '256'), num('linea', 'Línea (bytes)', 16, 1, 4096), vias('vias', 'Asociatividad', 1),
      { id: 'reemplazo', t: 'Reemplazo', tipo: 'sel', v: 'lru', op: [['lru', 'LRU'], ['fifo', 'FIFO'], ['azar', 'Aleatorio']] },
      { id: 'escritura', t: 'Escritura', tipo: 'sel', v: 'wb', op: [['wb', 'Write-back'], ['wt', 'Write-through']] },
      { id: 'asigna', t: 'Al fallar una escritura, traer la línea', tipo: 'si', v: true, mas: true },
      num('bits', 'Bits de la dirección', 16, 1, 52, true), { id: 'palabra', t: 'Bytes por acceso', tipo: 'sel', v: '4', op: [['1', '1'], ['2', '2'], ['4', '4'], ['8', '8']], mas: true }, num('semilla', 'Semilla del azar', 1, 0, 1e9, true)]);
    const P = AE.campos(defs, () => { casos.soltar(); calcula(); });
    const acc = area('acc-cac', 'Accesos: R o W y la dirección, separados por comas o líneas', 4, () => { casos.soltar(); calcula(); });
    const R4 = s => s.split(' ').map(x => (x[0] === 'W' ? 'W ' : 'R ') + x.replace(/^[RW]/, '')).join(', ');
    const base = { tam: '256', linea: 16, vias: '1', reemplazo: 'lru', escritura: 'wb', asigna: true, bits: 16, palabra: '4', semilla: 1 };
    const c = (t, a, v, nota) => ({ t, a, v, nota });
    const casos = AE.casos([
      c('Conflicto en directa', R4('0x000 0x100 0x000 0x100 0x004 0x104'), {}, 'Dos bloques que comparten línea se van echando, aunque el resto de la caché está vacía.'),
      c('Lo mismo con 2 vías', R4('0x000 0x100 0x000 0x100 0x004 0x104'), { vias: '2' }, 'Mismos accesos y capacidad. Ahora los dos bloques conviven en el conjunto.'),
      c('Capacidad', R4('0x00 0x10 0x20 0x30 0x40 0x00 0x10 0x20 0x30 0x40'), { tam: '64', vias: 'total' }, 'Cinco bloques en una caché de cuatro líneas, recorridos en círculo: con LRU siempre sale el que viene ahora.'),
      c('LRU', R4('0x00 0x10 0x00 0x20 0x00'), { tam: '32', vias: '2' }, 'Al llegar el tercer bloque sale el que lleva más tiempo sin usarse.'),
      c('FIFO', R4('0x00 0x10 0x00 0x20 0x00'), { tam: '32', vias: '2', reemplazo: 'fifo' }, 'Los mismos accesos que en «LRU». FIFO echa el que entró primero, aunque se acabe de usar. En una totalmente asociativa como esta no hay conflictos: se cuenta como capacidad.'),
      c('Aleatorio', R4('0x00 0x10 0x20 0x00 0x10 0x20 0x00 0x10'), { tam: '32', vias: '2', reemplazo: 'azar', semilla: 7 }, 'La víctima sale al azar. Con la misma semilla se repite.'),
      c('Write-back', 'W 0x00, W 0x04, W 0x08, W 0x0C, W 0x00, W 0x04, W 0x08, W 0x0C, R 0x20, R 0x00', { tam: '32' }, 'Ocho escrituras en la misma línea y después la expulsan. La línea baja una sola vez.'),
      c('Write-through', 'W 0x00, W 0x04, W 0x08, W 0x0C, W 0x00, W 0x04, W 0x08, W 0x0C, R 0x20, R 0x00', { tam: '32', escritura: 'wt' }, 'Los mismos accesos que en «Write-back»: cada escritura baja en el momento. Se escriben abajo 32 B en vez de 16, el doble. Contando lo leído, viajan 80 B frente a 64.'),
      c('Sin traer la línea al escribir', 'W 0x00, W 0x04, R 0x00, W 0x08', { escritura: 'wt', asigna: false }, 'Una escritura que falla va al nivel inferior y no ocupa línea. Salen tres fallos «obligatorios» del mismo bloque: aquí significa que nunca había estado en la caché, y no entra hasta que se lee. El material del curso no desarrolla esta opción: está como contraste.'),
      c('Dirección de E4_1', 'R 0x3A7C, R 0x3A70, W 0x3A80, R 0x3A7F', { tam: '1K', vias: '4' }, 'La caché del boletín E4_1 con 4 vías. 0x3A70 está en la misma línea que 0x3A7C.')],
      k => { acc.a.value = k.a; P.poner({ ...base, ...k.v }); nota.textContent = k.nota; calcula(0); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), res = h('div.cifras'), relato = h('div.panel.relato', { 'aria-live': 'polite' }), estado = h('div'), hist = h('div'), juego = h('div.panel.oculto');
    let R = null, predecir = false, t = 0, ok = 0, dichos = 0;
    const pasos = AE.pasos({ nombre: 'Paso', alCambiar: n => { t = n; pinta(); } });
    const b1 = h('button.mini', { type: 'button', 'aria-pressed': 'true', onclick: () => modo(false) }, 'Paso a paso'), b2 = h('button.mini', { type: 'button', 'aria-pressed': 'false', onclick: () => modo(true) }, 'Predecir acierto o fallo');
    function modo(x) { predecir = x; b1.setAttribute('aria-pressed', String(!x)); b2.setAttribute('aria-pressed', String(x)); pasos.caja.classList.toggle('oculto', x); juego.classList.toggle('oculto', !x); ok = dichos = 0; t = 0; if (R) pasos.fijar(R.pasos.length, 0); }
    function calcula(desde) {
      try {
        activa(P, 'reemplazo', P.el.vias.value !== '1', 'En correspondencia directa no hay nada que elegir.');
        activa(P, 'semilla', P.el.vias.value !== '1' && P.el.reemplazo.value === 'azar', 'Solo sirve con reemplazo aleatorio.');
        activa(P, 'palabra', P.el.escritura.value === 'wt' || !P.el.asigna.checked, 'Con write-back y trayendo la línea, al nivel inferior solo bajan líneas enteras.');
        const v = lee(P, defs), cfg = { tam: m.tamano(v.tam), linea: v.linea, vias: v.vias, reemplazo: v.reemplazo, semilla: v.semilla, wb: v.escritura === 'wb', asigna: v.asigna };
        if (cfg.tam / cfg.linea > 4096) throw new Error('Para verla paso a paso, como máximo 4096 líneas. Baja la capacidad.');
        R = m.traza(m.leeAccesos(acc.a.value, 200), cfg, { bits: v.bits, palabra: Math.min(+v.palabra, v.linea) }); R.cfg = cfg;
        AE.vaciar(err); vista.classList.remove('oculto'); ok = dichos = 0; t = desde === 0 || predecir ? 0 : R.pasos.length; pasos.fijar(R.pasos.length, t);
      } catch (e) { R = null; error(err, e); vista.classList.add('oculto'); }
    }
    const etq = e => `${e} (${m.hex(e)})`;
    function cuenta(p) {
      const trae = p.relleno ? `Se trae el bloque ${p.bloque} a la vía ${p.via}.` : p.acierto ? `Está en la vía ${p.via}.` : 'No se trae: la escritura va directa al nivel inferior.';
      return [h('p', h('b', `Acceso ${p.n}: ${p.w ? 'escribe' : 'lee'} ${m.hex(p.dir)}`), ` · bloque ${p.bloque}`), bits(p),
        h('p', `Conjunto ${p.indice}, etiqueta ${etq(p.etiqueta)}, desplazamiento ${p.desp}.`),
        h('p', h('b.' + (p.acierto ? 'si-txt' : 'no-txt'), p.acierto ? 'Acierto' : `Fallo ${p.clase === 'obligatorio' ? 'obligatorio' : 'de ' + p.clase}`), '. ', trae),
        h('ul', p.victima && h('li', `Sale el bloque ${p.victima.bloque} (etiqueta ${p.victima.etiqueta}), ${p.victima.sucia ? 'sucio: hay que escribirlo abajo' : 'limpio: se descarta'}.`),
          h('li', 'Tráfico con el nivel inferior: ', p.leidos || p.post || p.directo ? [p.leidos ? `lee ${p.leidos} B` : null, p.post ? `escribe ${p.post} B de la víctima` : null, p.directo ? `escribe ${p.directo} B del dato` : null].filter(Boolean).join(', ') : 'ninguno', '.'),
          p.via >= 0 && R.cfg.wb && h('li', `Bit sucio de la línea: ${p.sucia ? 1 : 0}.`))];
    }
    function tablaCache() {
      const fotos = {}; for (let i = 0; i < t; i++) fotos[R.pasos[i].indice] = R.pasos[i].foto;
      const geo = R.geo, conjs = geo.conj <= 16 ? Array.from({ length: geo.conj }, (_, i) => i) : R.conjuntos, act = t ? R.pasos[t - 1] : null;
      const usadas = Math.max(1, ...R.pasos.map(p => p.via + 1)), nv = geo.vias <= 8 ? geo.vias : Math.max(8, usadas);
      return [h('h3', { style: 'margin:20px 0 6px' }, `Contenido de la caché tras ${t} ${t === 1 ? 'acceso' : 'accesos'}`), geo.conj > 16 && h('p.nota', `Hay ${geo.conj} conjuntos: solo se muestran los que usa la secuencia.`), nv < geo.vias && h('p.nota', `Se muestran las primeras ${nv} de ${geo.vias} vías; las demás siguen vacías.`),
        h('div.rueda', { tabindex: '0', role: 'region', 'aria-label': 'Contenido de la caché' }, h('table.lineas', h('thead', h('tr', h('th', 'Conjunto'), Array.from({ length: nv }, (_, i) => h('th', `Vía ${i}`)))),
          h('tbody', conjs.map(cj => h('tr', h('th', { scope: 'row' }, cj), Array.from({ length: nv }, (_, v) => {
            const l = fotos[cj] && fotos[cj][v], on = act && act.indice === cj && act.via === v;
            return h('td' + (on ? (act.acierto ? '.acierto' : '.fallo') : ''), l ? [h('b', `etq ${l.etiqueta}`), h('small', `bloque ${l.bloque}`), R.cfg.wb && h('small' + (l.sucia ? '.sucia' : ''), l.sucia ? 'sucia' : 'limpia'), geo.vias > 1 && R.cfg.reemplazo !== 'azar' && h('small', `sale ${l.orden}.º`)] : h('span.nota', 'vacía'));
          }))))))];
    }
    function pinta() {
      if (!R) return;
      const N = R.pasos.length, T = R.tot;
      if (t >= N) AE.vaciar(res, cifraTasa(T.fallos, T.accesos, 'tasa de fallos', true), AE.cifra(T.obligatorios, 'obligatorios'), AE.cifra(T.capacidad, 'de capacidad'), AE.cifra(T.conflicto, 'de conflicto'), AE.cifra(T.leidos, 'bytes leídos abajo'), AE.cifra(T.escritos, T.sucias ? `bytes escritos abajo · quedan ${T.sucias} líneas sucias` : 'bytes escritos abajo'));
      else AE.vaciar(res, h('p.nota', 'Los totales salen en el último acceso.'));
      AE.vaciar(relato, t === 0 ? h('p', predecir ? 'Antes de cada acceso, di si acierta o falla.' : 'Pulsa Siguiente o la flecha derecha. Antes de avanzar, di si acertará o fallará.') : cuenta(R.pasos[t - 1]));
      AE.vaciar(estado, tablaCache());
      AE.vaciar(hist, t ? h('details.junta', h('summary', `Historial de los ${t} accesos`), AE.tabla(['N.º', 'Acceso', 'Conj.', 'Etiqueta', 'Resultado', 'Sale', 'Lee', 'Escribe'], R.pasos.slice(0, t).map(p => [p.n, `${p.w ? 'W' : 'R'} ${m.hex(p.dir)}`, p.indice, p.etiqueta, p.acierto ? 'acierto' : p.clase, p.victima ? `${p.victima.bloque}${p.victima.sucia ? ' (sucio)' : ''}` : '—', p.leidos, p.post + p.directo]), { num: [0, 2, 3, 6, 7] })) : null);
      if (predecir) pintaJuego();
    }
    function pintaJuego() {
      const N = R.pasos.length, p = R.pasos[t];
      const responde = dice => { const bien = dice === p.acierto; dichos++; if (bien) ok++; t++; juego.dataset.ultimo = bien ? 'Bien. ' : 'No. '; pinta(); };
      AE.vaciar(juego, dichos ? h('p', h('b', juego.dataset.ultimo), `Llevas ${ok} de ${dichos}.`) : null,
        p ? [h('p', `Acceso ${p.n} de ${N}: `, h('b', `${p.w ? 'escribe' : 'lee'} ${m.hex(p.dir)}`), '. ¿Qué pasa?'), h('div.fila', boton('Acierto', () => responde(true), ''), boton('Fallo', () => responde(false), ''))]
          : [h('p', h('b', `Terminado: ${ok} de ${N}.`)), boton('Empezar otra vez', () => { ok = dichos = t = 0; pinta(); })]);
    }
    AE.poner(vista, h('div.fila', { role: 'group', 'aria-label': 'Modo', style: 'margin:16px 0 8px' }, b1, b2), res, juego, pasos.caja, relato, estado, hist,
      h('p.nota', 'Clase de cada fallo: obligatorio si el bloque nunca había estado en la caché; de conflicto si una caché totalmente asociativa LRU del mismo tamaño habría acertado; si no, de capacidad. En una totalmente asociativa no se cuentan conflictos.'));
    enunciado(el, 'Caché paso a paso', 'Escribe una secuencia de accesos, elige la caché y mira dónde cae cada bloque, qué sale y qué viaja al nivel inferior.');
    AE.poner(el, casos.caja, nota, h('p.nota', 'Para ver el azar, cambia la semilla en «Más parámetros» con el caso «Aleatorio».'), acc.caja, P.caja, err, vista);
    casos.elegir(0);
    return () => pasos.limpiar();
  };

  /* ── 3. Bucles sobre L1 y L2 ── */
  S.bucles = el => {
    const P = AE.campos(con('buc-', [num('N', 'Iteraciones de cada bucle (N)', 2048, 1, 5e6), txt('t1', 'L1: capacidad', '32K'), vias('v1', 'L1: asociatividad', 8), txt('t2', 'L2: capacidad', '1M'), vias('v2', 'L2: asociatividad', 16),
      num('l1', 'L1: línea (bytes)', 64, 1, 4096, true), num('l2', 'L2: línea (bytes)', 64, 1, 4096, true), txt('base', 'Dirección del primer array', '0x10000000', true)]), () => { casos.soltar(); pronto(); });
    const ar = area('arr-buc', 'Arrays: nombre y bytes por elemento, o campos (x:8)', 4, () => { casos.soltar(); pronto(); }), bu = area('buc-buc', 'Bucles: uno por línea, accesos de una iteración en orden', 4, () => { casos.soltar(); pronto(); });
    const caso = (t, id, nota, mas = {}) => ({ t, k: { ...m.BUCLES[id], ...mas }, nota });
    const casos = AE.casos([
      caso('Enero 2026: C8', 'ene8', 'Array de estructuras, dos bucles. Examen de enero de 2026, cuestión 8, y boletín E4_4.'),
      caso('Enero 2026: C9 (SoA)', 'ene9', 'El mismo cálculo con una estructura de arrays. Examen de enero de 2026, cuestión 9.'),
      caso('Bucles fusionados', 'fundido', 'La otra solución que da el boletín de recorridos de código: una sola pasada sobre el array de estructuras.'),
      caso('Junio 2026: C9', 'jun9', 'Tres arrays cuya dirección acaba en 24 ceros. La solución publicada da otras cifras para L2: mira Avisos.'),
      caso('Junio 2026: C10, L1 directa', 'jun10', 'Los tres campos fusionados en un array, con una L1 de correspondencia directa.', { L1: { tam: 32768, vias: 1, linea: 64 } }),
      caso('E4_3 ej. 1', 'e431', 'Cuatro arrays de un millón de double, L1 de 4 vías. No tiene solución oficial.'),
      caso('E4_3 ej. 2', 'e432', 'Lo mismo con la L1 de 2 vías. Compara los dos resultados.')],
      c => { const k = c.k; ar.a.value = k.arrays; bu.a.value = k.bucles; const tam = x => x >= 1048576 && x % 1048576 === 0 ? x / 1048576 + 'M' : x % 1024 === 0 ? x / 1024 + 'K' : String(x); P.poner({ N: k.N, t1: tam(k.L1.tam), v1: String(k.L1.vias), l1: k.L1.linea, t2: tam(k.L2.tam), v2: String(k.L2.vias), l2: k.L2.linea, base: '0x10000000' }); nota.textContent = c.nota; calcula(0); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), visto = h('div'), final = h('div');
    let R = null, pat = null, espera = null, lento = false;
    const pasos = AE.pasos({ nombre: 'Paso', alCambiar: pinta });
    function pronto() { clearTimeout(espera); if (lento) espera = setTimeout(() => calcula(), 350); else calcula(); }
    function calcula(desde) {
      clearTimeout(espera);
      try {
        const primera = (ar.a.value.split('\n').find(s => s.replace(/(#|\/\/).*/, '').trim()) || '');
        activa(P, 'base', !primera.includes('@'), 'El primer array tiene su propia dirección con @.');
        const v = P.leer(), antes = Date.now();
        pat = m.patron(ar.a.value, bu.a.value);
        R = m.recorre(pat, { N: v.N, base: P.el.base.disabled ? 0x10000000 : m.direccion(v.base), L1: { tam: m.tamano(v.t1, 'L1'), vias: v.v1, linea: v.l1 }, L2: { tam: m.tamano(v.t2, 'L2'), vias: v.v2, linea: v.l2 }, muestra: 40 });
        lento = Date.now() - antes > 90;
        AE.vaciar(err); vista.classList.remove('oculto'); pasos.fijar(R.traza.length, desde === 0 ? 0 : R.traza.length);
      } catch (e) { R = null; error(err, e); vista.classList.add('oculto'); }
    }
    const nombre = x => `${R.arrays[x.a].nombre}[${x.i}]${x.campo ? '.' + x.campo : ''}`;
    function pinta(t) {
      if (!R) return;
      const T = R.traza.length, hecho = R.traza.slice(0, t), f1 = hecho.filter(x => !x.h1).length, f2 = hecho.filter(x => x.h2 === false).length;
      const res = x => x === null ? '—' : h('b.' + (x ? 'si-txt' : 'no-txt'), x ? 'acierto' : 'fallo');
      AE.vaciar(visto, h('p', t ? `En los ${t} accesos vistos: ${f1} fallos en L1 y ${f2} en L2.` : 'Avanza y predice cada acceso. Se muestran los 40 primeros de cada bucle, simulados con el estado real de las cachés.'),
        t ? h('div.junta', AE.tabla(['Acceso', 'L1', 'L2', 'Conj. L1', 'Dirección', 'Bucle'], hecho.slice(-8).map(x => [`${x.w ? 'W' : 'R'} ${nombre(x)}`, res(x.h1), res(x.h2), x.conj1, m.hex(x.dir), x.bucle + 1]), { num: [3, 5], activa: Math.min(t, 8) - 1 })) : null);
      if (t < T) { AE.vaciar(final, h('div.cifras', h('p.nota', 'Las tasas de la ejecución completa salen en el último paso. Con ⏭ vas directamente.'))); return; }
      const q = R.total;
      AE.vaciar(final, h('h3', { style: 'margin-top:20px' }, `Ejecución completa: ${f(q.acc)} accesos`),
        h('div.cifras', cifraTasa(q.f1, q.acc, 'fallos de L1', true), cifraTasa(q.f2, q.acc2, 'fallos locales de L2'), cifraTasa(q.f2, q.acc, 'fallos globales')),
        AE.tabla(['Bucle', 'Accesos', 'Fallos L1', 'Tasa L1', 'Accesos a L2', 'Fallos L2', 'Tasa L2'], R.bucles.map((b, i) => [i + 1, f(b.acc), f(b.f1), m.fraccion(b.f1, b.acc), f(b.acc2), f(b.f2), b.acc2 ? m.fraccion(b.f2, b.acc2) : '—']), { num: [1, 2, 3, 4, 5, 6] }),
        h('h3', { style: 'margin:20px 0 8px' }, 'Límites y fallos de cada array'),
        AE.tabla(['Array', 'Primer byte', 'Último byte', 'Tamaño', 'Conj. inicial L1', 'Conj. inicial L2', 'Accesos', 'Fallos L1', 'Fallos L2'], R.arrays.map(a => [h('b', a.nombre), m.hex(a.ini), m.hex(a.fin), m.tamTexto(a.bytes), a.conj1, a.conj2, f(a.acc), f(a.f1), f(a.f2)]), { num: [4, 5, 6, 7, 8] }),
        h('p.nota', `Líneas sucias expulsadas: ${f(q.wb1)} de L1 hacia L2 y ${f(q.wb2)} hacia memoria. No cuentan como accesos a L2. Al terminar puede quedar alguna sin escribir.`));
    }
    AE.poner(vista, pasos.caja, visto, final);
    enunciado(el, 'Bucles sobre L1 y L2', 'Describe los arrays y lo que hace cada vuelta. Las dos cachés se simulan acceso a acceso.');
    AE.poner(el, casos.caja, nota, h('p.nota', 'Para ver qué aporta juntar los campos, pon la L1 en 1 vía y en 8 vías en «Junio 2026: C9» y en «Junio 2026: C10».'), h('div.dos', ar.caja, bu.caja), P.caja,
      h('p.nota', 'Reglas: L1 y L2 son LRU, de post-escritura y traen la línea también al fallar una escritura. Los arrays van seguidos salvo que pongas @dirección. Un acceso a L2 es un fallo de L1. Las variables sueltas están en registros.'), err, vista);
    casos.elegir(0);
    return () => { clearTimeout(espera); pasos.limpiar(); };
  };

  /* ── 4. Tiempo medio, escrituras y CPI ── */
  S.tiempo = el => {
    /* a) varios niveles */
    const defsA = con('tma-', [{ id: 'niv', t: 'Niveles de caché', tipo: 'sel', v: '2', op: [['1', '1'], ['2', '2'], ['3', '3']] }, { id: 'u', t: 'Unidad de tiempo', tipo: 'sel', v: 'ciclos', op: [['ciclos', 'ciclos'], ['ns', 'ns']] },
      dec('t1', 'L1: tiempo de acierto', 1, 0, 1e6), dec('m1', 'L1: fallos (%)', 5, 0, 100), dec('t2', 'L2: tiempo de acierto', 10, 0, 1e6), dec('m2', 'L2: fallos locales (%)', 20, 0, 100), dec('t3', 'L3: tiempo de acierto', 39, 0, 1e6), dec('m3', 'L3: fallos locales (%)', 50, 0, 100), dec('mem', 'Tiempo de memoria', 100, 0, 1e9)]);
    const A = AE.campos(defsA, () => { casosA.soltar(); tma(); });
    const casosA = AE.casos([
      { t: 'Dos niveles', v: { niv: '2', u: 'ciclos', t1: 1, m1: 5, t2: 10, m2: 20, mem: 100 } },
      { t: 'E4_2: lecturas', v: { niv: '2', u: 'ns', t1: 1.5, m1: 15, t2: 6, m2: 8, mem: 80 } },
      { t: 'Un solo nivel', v: { niv: '1', u: 'ciclos', t1: 1, m1: 4, mem: 40 } },
      { t: 'Tres niveles (latencias del i7)', v: { niv: '3', u: 'ciclos', t1: 3, m1: 10, t2: 9, m2: 40, t3: 39, m3: 50, mem: 200 } }], k => { A.poner(k.v); tma(); });
    const resA = h('div');
    function tma() {
      const n = +A.el.niv.value;
      for (let i = 2; i <= 3; i++) { ve(A, 't' + i, i <= n); ve(A, 'm' + i, i <= n); }
      try {
        const v = lee(A, defsA), r = m.tma(Array.from({ length: n }, (_, i) => ({ t: v['t' + (i + 1)], m: v['m' + (i + 1)] / 100 })), v.mem), u = v.u;
        AE.vaciar(resA, h('div.cifras', AE.cifra(`${f(r.total, 3)} ${u}`, 'tiempo medio de acceso', true), AE.cifra(f(100 * r.globales[n - 1], 4) + ' %', 'de los accesos llega a memoria')),
          h('ol.cuentas', r.pasos.map(p => h('li', `Desde L${p.nivel}: ${f(p.t)} + ${f(p.m, 4)} · ${f(p.penalizacion, 3)} = ${f(p.valor, 3)} ${u}`))),
          h('p.nota', 'Se calcula de dentro afuera: el tiempo medio de un nivel es la penalización del anterior. Tasas globales: ' + r.globales.map((x, i) => `L${i + 1} ${f(100 * x, 4)} %`).join(' · ') + '.'));
      } catch (e) { error(resA, e); }
    }
    /* b) escrituras */
    const defsB = con('esc-', [{ id: 'politica', t: 'Política', tipo: 'sel', v: 'wt', op: [['wt', 'Write-through'], ['wb', 'Write-back']] }, { id: 'bufer', t: 'Con búfer de escritura', tipo: 'si', v: false },
      dec('t1', 'L1 (ns)', 1.5, 0, 1e6), dec('h1', 'L1: aciertos (%)', 85, 0, 100), dec('t2', 'L2 (ns)', 6, 0, 1e6), dec('h2', 'L2: aciertos (%)', 92, 0, 100), dec('mem', 'Memoria (ns)', 80, 0, 1e9),
      dec('esc', 'Accesos que son escrituras (%)', 100, 0, 100, true), dec('tBuf', 'Búfer (ns)', 1.5, 0, 1e6, true), dec('sucias', 'Fallos que expulsan una línea sucia (%)', 0, 0, 100, true)]);
    const B = AE.campos(defsB, () => { casosB.soltar(); esc(); });
    const e42 = { t1: 1.5, h1: 85, t2: 6, h2: 92, mem: 80, tBuf: 1.5, esc: 100, sucias: 0 };
    const casosB = AE.casos([['wt', false], ['wb', false], ['wt', true], ['wb', true]].map(([p, b]) => ({ t: `E4_2: ${p === 'wt' ? 'through' : 'back'} ${b ? 'con' : 'sin'} búfer`, v: { ...e42, politica: p, bufer: b } })), k => { B.poner(k.v); esc(); });
    const resB = h('div');
    function esc() {
      try {
        const conBufer = B.el.bufer.checked, inmediata = B.el.politica.value === 'wt';
        activa(B, 'tBuf', conBufer && inmediata, 'El tiempo del búfer solo cuenta con write-through y búfer.');
        activa(B, 'sucias', !inmediata, 'Con write-through no hay líneas sucias.');
        const v = lee(B, defsB), o = { t1: v.t1, h1: v.h1 / 100, t2: v.t2, h2: v.h2 / 100, mem: v.mem, tBuf: v.tBuf, sucias: v.sucias / 100 };
        const r = m.escritura({ ...o, politica: v.politica, bufer: v.bufer }), medio = v.esc / 100 * r.total + (1 - v.esc / 100) * r.lectura;
        const base = v.politica === 'wb' ? `acierto en L1: ${f(r.base)}` : v.bufer ? `L1 y búfer a la vez: ${f(r.base)}` : `escribir en L1, L2 y memoria: ${f(v.t1)} + ${f(v.t2)} + ${f(v.mem)} = ${f(r.base)}`;
        AE.vaciar(resB, h('div.cifras', AE.cifra(f(r.total, 3) + ' ns', 'tiempo medio de una escritura', true), AE.cifra(f(r.lectura, 3) + ' ns', 'de una lectura'), AE.cifra(f(medio, 3) + ' ns', `de la mezcla (${f(v.esc)} % escrituras)`)),
          h('ol.cuentas', h('li', base[0].toUpperCase() + base.slice(1) + ' ns.'), h('li', `Traer la línea cuando falla L1: ${f(1 - o.h1, 4)} · (${f(v.t2)} + ${f(1 - o.h2, 4)} · ${f(v.mem)}) = ${f(r.relleno, 3)} ns.`), v.politica === 'wb' && v.sucias > 0 && h('li', v.bufer ? 'Las víctimas sucias van al búfer: no añaden espera.' : `Guardar las víctimas sucias en L2: ${f(r.extra, 3)} ns.`)),
          AE.tabla(['Tiempo de escritura (ns)', 'Sin búfer', 'Con búfer'], ['wt', 'wb'].map(p => [p === 'wt' ? 'Write-through' : 'Write-back', ...[false, true].map(b => f(m.escritura({ ...o, politica: p, bufer: b }).total, 3))]), { num: [1, 2] }),
          h('p.nota', 'Modelo del boletín E4_2: los niveles se consultan uno detrás de otro, un fallo trae la línea y el búfer nunca se llena. Las víctimas sucias son una ampliación; con 0 % queda como en el boletín.'));
      } catch (e) { error(resB, e); }
    }
    /* c) CPI */
    const defsC = con('cpi-', [dec('cpi', 'CPI sin fallos', 1.5, .01, 1000), dec('cargas', 'Lecturas de datos por instrucción (%)', 30, 0, 100), dec('mL', 'Fallos de lectura (%)', 4, 0, 100), dec('penL', 'Penalización de lectura (ciclos)', 40, 0, 1e6),
      dec('alm', 'Escrituras por instrucción (%)', 0, 0, 100, true), dec('mE', 'Fallos de escritura (%)', 0, 0, 100, true), dec('penE', 'Penalización de escritura (ciclos)', 0, 0, 1e6, true), dec('mI', 'Fallos de instrucciones (%)', 0, 0, 100, true), dec('penI', 'Penalización de instrucciones (ciclos)', 40, 0, 1e6, true), dec('ic', 'Instrucciones (millones)', 1000, 0, 1e9, true), dec('ghz', 'Frecuencia (GHz)', 2, .001, 1000, true)]);
    const C = AE.campos(defsC, () => { casosC.soltar(); cpi(); });
    const cb = { cpi: 1.5, cargas: 30, mL: 4, penL: 40, alm: 0, mE: 0, penE: 0, mI: 0, penI: 40, ic: 1000, ghz: 2 };
    const casosC = AE.casos([{ t: 'E4_2 ej. 1', v: cb }, { t: 'Lecturas y escrituras aparte', v: { ...cb, cpi: 1, cargas: 20, mL: 5, penL: 100, alm: 10, mE: 10, penE: 20 } }, { t: 'Con fallos de instrucciones', v: { ...cb, mI: 2 } }], k => { C.poner(k.v); cpi(); });
    const resC = h('div');
    function cpi() {
      try {
        activa(C, 'mE', AE.num(C.el.alm.value) !== 0, 'No hay escrituras.'); activa(C, 'penE', AE.num(C.el.alm.value) !== 0, 'No hay escrituras.'); activa(C, 'penI', AE.num(C.el.mI.value) !== 0, 'No hay fallos de instrucciones.');
        const v = lee(C, defsC);
        if (v.cargas + v.alm > 100) throw new Error('Lecturas y escrituras no pueden pasar del 100 % de las instrucciones.');
        const r = m.cpiMemoria({ cpi: v.cpi, cargas: v.cargas / 100, almacenamientos: v.alm / 100, mL: v.mL / 100, mE: v.mE / 100, penL: v.penL, penE: v.penE, mI: v.mI / 100, penI: v.penI });
        AE.vaciar(resC, h('div.cifras', AE.cifra(f(r.total, 3), 'CPI real', true), AE.cifra(f(r.S, 3), 'aceleración sin fallos'), AE.cifra(f(r.det, 3), 'ciclos de detención por instrucción'), AE.cifra(f(v.ic * r.total / v.ghz / 1000, 4) + ' s', 'tiempo de CPU')),
          h('ol.cuentas', h('li', `Lecturas: ${f(v.cargas / 100, 4)} · ${f(v.mL / 100, 4)} · ${f(v.penL)} = ${f(r.dL, 4)}`), h('li', `Escrituras: ${f(v.alm / 100, 4)} · ${f(v.mE / 100, 4)} · ${f(v.penE)} = ${f(r.dE, 4)}`), r.dI > 0 && h('li', `Instrucciones: ${f(v.mI / 100, 4)} · ${f(v.penI)} = ${f(r.dI, 4)}`), h('li', `CPI real = ${f(v.cpi)} + ${f(r.det, 4)} = ${f(r.total, 4)}. S = ${f(r.total, 4)} / ${f(v.cpi)} = ${f(r.S, 3)}.`)));
      } catch (e) { error(resC, e); }
    }
    enunciado(el, 'Tiempo medio de acceso y CPI', 'Tres calculadoras que enseñan la cuenta: varios niveles, escrituras como en E4_2 y ciclos de detención.');
    AE.poner(el, h('h3', 'Tiempo medio de acceso con varios niveles'), casosA.caja, A.caja, resA,
      h('h3', { style: 'margin-top:36px' }, 'Escrituras: write-through, write-back y búfer'), casosB.caja, B.caja, resB,
      h('h3', { style: 'margin-top:36px' }, 'Ciclos de detención y CPI'), casosC.caja, C.caja, resC);
    casosA.elegir(0); casosB.elegir(0); casosC.elegir(0);
  };

  /* ── 5. Búfer de escritura, llegada de la línea y caché no bloqueante ── */
  S.bufer = el => {
    const defs = con('buf-', [num('entradas', 'Entradas del búfer', 4, 1, 16), num('palabras', 'Palabras por entrada con mezcla', 4, 1, 16), { id: 'palabra', t: 'Bytes por palabra', tipo: 'sel', v: '8', op: [['4', '4'], ['8', '8']] }, num('vaciado', 'Ciclos que tarda en salir una entrada', 10, 1, 1000), { id: 'mezcla', t: 'Mezclar escrituras', tipo: 'si', v: true }, num('origen', 'Una línea empieza en el byte', 0, 0, 1e9, true)]);
    const P = AE.campos(defs, () => { casos.soltar(); calcula(); });
    const ops = area('ops-buf', 'Operaciones, una por ciclo: W dirección o R dirección (en decimal)', 3, () => { casos.soltar(); calcula(); });
    const base = { entradas: 4, palabras: 4, palabra: '8', vaciado: 10, mezcla: true, origen: 0 };
    const casos = AE.casos([
      { t: 'L4_3: sin mezcla', a: 'W 100, W 108, W 116, W 124', v: { mezcla: false, origen: 100 }, n: 'L4_3, diapositiva 14: cuatro escrituras ocupan cuatro entradas.' },
      { t: 'L4_3: con mezcla', a: 'W 100, W 108, W 116, W 124', v: { origen: 100 }, n: 'L4_3, diapositiva 14: las cuatro son de la misma línea y caben en una entrada.' },
      { t: 'Búfer lleno', a: 'W 0, W 64, W 128, W 192, W 256', v: { entradas: 2 }, n: 'Cinco líneas distintas y solo dos entradas: la CPU tiene que parar.' },
      { t: 'Leer lo que aún no ha salido', a: 'W 200, R 200, R 208, W 208, R 208', v: {}, n: 'Antes de leer se miran las escrituras pendientes: es el riesgo RAW.' }],
      k => { ops.a.value = k.a; P.poner({ ...base, ...k.v }); nota.textContent = k.n; calcula(0); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), relato = h('div.panel.relato', { 'aria-live': 'polite' }), tabla = h('div'), res = h('div');
    let R = null, cfg = null, lista = null;
    const pasos = AE.pasos({ nombre: 'Paso', alCambiar: pinta });
    function calcula(desde) {
      try {
        activa(P, 'palabras', P.el.mezcla.checked, 'Sin mezcla cada entrada guarda una sola palabra.');
        const v = lee(P, defs); cfg = { ...v, palabra: +v.palabra };
        lista = m.leeAccesos(ops.a.value.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean).map(s => /^[rwle]/i.test(s) ? s : 'W ' + s).join('\n'), 60);
        R = m.bufer(lista, cfg);
        AE.vaciar(err); vista.classList.remove('oculto'); pasos.fijar(R.pasos.length, desde === 0 ? 0 : R.pasos.length);
      } catch (e) { R = null; error(err, e); vista.classList.add('oculto'); }
    }
    function pinta(t) {
      if (!R) return;
      const p = t ? R.pasos[t - 1] : null, nw = cfg.mezcla ? cfg.palabras : 1;
      const que = p && { nueva: 'abre una entrada nueva', mezcla: 'se mezcla con una entrada pendiente', reenvia: 'el dato está en el búfer: hay que tomarlo de ahí o esperar (riesgo RAW)', lee: 'no hay escritura pendiente de esa palabra: se lee por el camino normal' }[p.accion];
      AE.vaciar(relato, p ? [h('p', h('b', `Ciclo ${p.ciclo}: ${p.w ? 'escribe' : 'lee'} ${p.dir}`), `. ${que[0].toUpperCase() + que.slice(1)}.`), p.parada ? h('p', h('b.no-txt', `La CPU ha esperado ${p.parada} ciclos`), ' porque el búfer estaba lleno.') : null, h('p.nota', `Entradas que ya han salido hacia el nivel inferior: ${p.transacciones}.`)] : h('p', 'Avanza y di si cada escritura abre entrada, se mezcla o hace parar.'));
      AE.vaciar(tabla, h('div.rueda', h('table.lineas', h('thead', h('tr', h('th', 'Entrada'), h('th', 'Bytes que cubre'), Array.from({ length: nw }, (_, i) => h('th', `Palabra ${i}`)))),
        h('tbody', Array.from({ length: cfg.entradas }, (_, i) => { const e = p && p.cola[i]; return h('tr', h('th', i + 1), h('td', e ? `${e.base} a ${e.base + R.ancho - 1}` : h('span.nota', 'libre')), Array.from({ length: nw }, (_, j) => h('td' + (e && e.validas[j] ? '.acierto' : ''), e && e.validas[j] ? String(e.dirs[j]) : '—'))); })))));
      if (t < R.pasos.length) { AE.vaciar(res, h('div.cifras', h('p.nota', 'Los totales salen en la última operación.'))); return; }
      const otra = m.bufer(lista, { ...cfg, mezcla: !cfg.mezcla }), par = cfg.mezcla ? [R, otra] : [otra, R];
      AE.vaciar(res, h('div.cifras', AE.cifra(R.transacciones, R.transacciones === 1 ? 'transacción hacia abajo' : 'transacciones hacia abajo', true), AE.cifra(R.paradas, 'ciclos parada la CPU'), AE.cifra(R.maximo, 'entradas ocupadas como máximo'), AE.cifra(R.ciclos, 'ciclos hasta vaciarse')),
        AE.tabla(['Los mismos accesos', 'Transacciones', 'Ciclos parada', 'Entradas usadas'], [['Con mezcla', par[0].transacciones, par[0].paradas, par[0].maximo], ['Sin mezcla', par[1].transacciones, par[1].paradas, par[1].maximo]], { num: [1, 2, 3] }));
    }
    AE.poner(vista, pasos.caja, relato, tabla, res);

    const L = AE.campos(con('lle-', [num('palabras', 'Palabras por línea', 8, 2, 32), num('pedida', 'Palabra que pide la CPU', 3, 1, 32), num('latencia', 'Latencia inicial (ciclos)', 40, 0, 10000), num('porPalabra', 'Ciclos por palabra', 4, 1, 1000)]), llegada), resL = h('div');
    function llegada() {
      try {
        const v = L.leer(); if (v.pedida > v.palabras) throw new Error(`La línea solo tiene ${v.palabras} palabras.`);
        const r = m.llegada(v), tira = (t, orden) => h('div', h('b', t), h('div.tira', orden.map(x => h('span' + (x === v.pedida ? '.on' : ''), 'P' + x))));
        AE.vaciar(resL, h('div.cifras', AE.cifra(r.completo, 'ciclos esperando la línea entera'), AE.cifra(r.temprano, 'con reinicio temprano', true), AE.cifra(r.critica, 'con palabra crítica primero')), tira('Orden normal (línea entera y reinicio temprano)', r.orden), tira('Palabra crítica primero', r.ordenCritica));
      } catch (e) { error(resL, e); }
    }
    const N = AE.campos(con('nob-', [txt('seq', 'Accesos (A acierto, F fallo)', 'F A A'), num('penalizacion', 'Penalización de fallo (ciclos)', 8, 1, 200), { id: 'pendientes', t: 'Tipo de caché', tipo: 'sel', v: '1', op: [['0', 'Bloqueante'], ['1', 'Hit under miss'], ['2', 'Miss under miss (2 fallos)'], ['4', 'Miss under miss (4 fallos)']] }]), () => { casosN.soltar(); nobloq(); }), resN = h('div');
    const casosN = AE.casos([{ t: 'Fallo y dos aciertos', v: { seq: 'F A A', pendientes: '1' } }, { t: 'Dos fallos y un acierto', v: { seq: 'F F A', pendientes: '2' } }, { t: 'La misma, bloqueante', v: { seq: 'F F A', pendientes: '0' } }], k => { N.poner({ penalizacion: 8, ...k.v }); nobloq(); });
    function nobloq() {
      try {
        const v = N.leer(), s = v.seq.toUpperCase().replace(/[^A-Z]/g, '');
        if (!s || /[^AF]/.test(s) || s.length > 12) throw new Error('Escribe entre 1 y 12 accesos con las letras A (acierto) y F (fallo).');
        const seq = [...s].map(x => x === 'A'), r = m.noBloqueante(seq, { penalizacion: v.penalizacion, pendientes: +v.pendientes });
        const filas = r.accesos.map((a, i) => { const celdas = {}; for (let c = a.ini; c <= a.fin; c++) celdas[c] = a.acierto ? { e: 'ID', x: 'A' } : c === a.fin ? { e: 'WB', x: '✓' } : { e: 'M', x: c === a.ini ? 'F' : '·' }; return { texto: `${i + 1} · ${a.acierto ? 'acierto' : 'fallo'}`, celdas }; });
        AE.vaciar(resN, h('div.cifras', AE.cifra(r.total, 'ciclos hasta tener todos los datos', true)), r.total <= 90 ? AE.crono(filas, { n: r.total }) : h('p.nota', 'Demasiados ciclos para dibujarlos.'),
          AE.tabla(['Los mismos accesos', 'Ciclos'], [['Bloqueante', 0], ['Hit under miss', 1], ['Miss under miss (2)', 2], ['Miss under miss (4)', 4]].map(([t, k]) => [t, m.noBloqueante(seq, { penalizacion: v.penalizacion, pendientes: k }).total]), { num: [1] }),
          h('p.nota', 'Modelo: accesos independientes, se lanza uno por ciclo. Un fallo entrega el dato «penalización» ciclos después de lanzarse.'));
      } catch (e) { error(resN, e); }
    }
    enunciado(el, 'Búfer de escritura y espera en los fallos', 'Primero el búfer, operación a operación. Debajo, cuánto se espera según cómo llegue la línea y qué deja hacer una caché no bloqueante.');
    AE.poner(el, casos.caja, nota, ops.caja, P.caja, err, vista,
      h('h3', { style: 'margin-top:36px' }, 'Palabra crítica primero y reinicio temprano'), L.caja, resL,
      h('h3', { style: 'margin-top:36px' }, 'Caché no bloqueante'), casosN.caja, N.caja, resN);
    casos.elegir(0); llegada(); casosN.elegir(0);
    return () => pasos.limpiar();
  };

  /* ── 6. Optimizaciones del compilador ── */
  S.compilador = el => {
    const defs = con('opt-', [{ id: 'que', t: 'Transformación', tipo: 'sel', v: 'intercambio', op: [['fusion', 'Fusión de arrays'], ['intercambio', 'Intercambio de bucles'], ['bucles', 'Fusión de bucles'], ['bloques', 'Acceso por bloques']] },
      num('n', 'Elementos (N)', 256, 4, 100000), num('k', 'Arrays', 2, 2, 4), num('usados', 'Arrays que usa el bucle', 2, 1, 4), { id: 'disposicion', t: 'Arrays antes de fusionar', tipo: 'sel', v: 'alineados', op: [['alineados', 'Cada uno en el mismo conjunto'], ['seguidos', 'Seguidos en memoria']] },
      num('filas', 'Filas', 64, 1, 5000), num('cols', 'Columnas', 16, 1, 1000), num('lado', 'Lado de las matrices', 32, 2, 160), num('bloque', 'Lado del bloque', 8, 1, 160),
      txt('tam', 'Caché: capacidad', '1K'), num('linea', 'Caché: línea (bytes)', 64, 8, 4096), vias('vias', 'Caché: asociatividad', 2)]);
    const P = AE.campos(defs, () => { casos.soltar(); calcula(); });
    const CAMPOS = { fusion: ['n', 'k', 'usados', 'disposicion'], intercambio: ['filas', 'cols'], bucles: ['filas', 'cols'], bloques: ['lado', 'bloque'] };
    const c = (t, v, nota) => ({ t, v, nota });
    const casos = AE.casos([
      c('Intercambio de bucles', { que: 'intercambio', filas: 64, cols: 16, tam: '1K', linea: 64, vias: '2' }, 'Cada fila de 16 enteros llena una línea. Recorrer por columnas la tira antes de volver.'),
      c('Fusión de arrays, L1 directa', { que: 'fusion', n: 256, k: 2, usados: 2, disposicion: 'alineados', tam: '1K', linea: 64, vias: '1' }, 'Los dos arrays caen en las mismas líneas y se echan uno a otro.'),
      c('Fusión usando un solo campo', { que: 'fusion', n: 256, k: 2, usados: 1, disposicion: 'alineados', tam: '1K', linea: 64, vias: '2' }, 'Aquí la fusión empeora: cada línea trae también el campo que no se usa.'),
      c('Fusión de bucles', { que: 'bucles', filas: 32, cols: 32, tam: '1K', linea: 64, vias: '4' }, 'El segundo bucle vuelve a usar area y alto. Fusionados, se reutilizan antes de salir.'),
      c('Acceso por bloques', { que: 'bloques', lado: 32, bloque: 8, tam: '2K', linea: 64, vias: '4' }, 'El producto de matrices de clase, con otros nombres.')],
      k => { P.poner(k.v); nota.textContent = k.nota; calcula(0); }, () => nota);
    const nota = h('p.nota'), err = h('div'), vista = h('div'), codigos = h('div.dos'), mapas = h('div.dos'), res = h('div');
    let R = null;
    const pasos = AE.pasos({ nombre: 'Paso', alCambiar: pinta });
    function calcula(desde) {
      const que = P.el.que.value;
      for (const k in CAMPOS) for (const id of CAMPOS[k]) ve(P, id, CAMPOS[que].includes(id));
      try {
        const v = lee(P, defs), cache = { tam: m.tamano(v.tam, 'Caché'), linea: v.linea, vias: v.vias };
        const params = que === 'bloques' ? { n: v.lado, bloque: v.bloque } : que === 'fusion' ? { n: v.n, k: v.k, usados: v.usados, disposicion: v.disposicion } : { filas: v.filas, cols: v.cols };
        R = m.optimiza(que, params, cache, 128);
        AE.vaciar(err); vista.classList.remove('oculto');
        AE.vaciar(codigos, [['Antes', R.antes], ['Después', R.despues]].map(([t, x]) => h('div', h('h3', t), h('pre', x.codigo))));
        const T = Math.max(R.antes.traza.length, R.despues.traza.length); pasos.fijar(T, desde === 0 ? 0 : T);
      } catch (e) { R = null; error(err, e); vista.classList.add('oculto'); }
    }
    function mapa(titulo, x, t) {
      const hecho = x.traza.slice(0, t), cur = hecho[hecho.length - 1], f0 = cur ? Math.floor(cur.f / 8) * 8 : 0, c0 = cur ? Math.floor(cur.c / 16) * 16 : 0, ult = new Map();
      for (const p of hecho) { const k = `${p.a},${p.f},${p.c}`; ult.set(k, p.h && ult.get(k) !== false); }
      return h('div', h('b', titulo), h('p.nota', t ? `Fallos hasta aquí: ${cur.fallos} de ${hecho.length}. ${cur.w ? 'Escribe' : 'Lee'} ${x.arrays[cur.a].nombre}${x.arrays[cur.a].filas > 1 ? `[${cur.f}]` : ''}[${cur.c}]: ${cur.h ? 'acierto' : 'fallo'}.` : 'Sin accesos todavía.'),
        x.arrays.map((a, i) => {
          const nf = Math.min(8, a.filas - f0), nc = Math.min(16, a.cols - c0);
          return h('div.mapa-caja', h('code', a.nombre + (f0 || c0 ? ` desde ${a.filas > 1 ? `[${f0}]` : ''}[${c0}]` : '')), h('div.mapa', { style: `grid-template-columns:repeat(${nc},1fr);max-width:${nc * 20}px`, 'aria-hidden': 'true' },
            Array.from({ length: nf * nc }, (_, k) => { const fi = f0 + Math.floor(k / nc), co = c0 + k % nc, v = ult.get(`${i},${fi},${co}`); return h('i' + (v === undefined ? '' : v ? '.h' : '.x') + (cur && cur.a === i && cur.f === fi && cur.c === co ? '.cur' : '')); })));
        }));
    }
    function pinta(t) {
      if (!R) return;
      const T = pasos.max;
      AE.vaciar(mapas, mapa('Antes', R.antes, t), mapa('Después', R.despues, t));
      if (t < T) { AE.vaciar(res, h('div.cifras', h('p.nota', 'Los fallos de la ejecución completa salen en el último paso. Con ⏭ vas directamente.'))); return; }
      const a = R.antes, d = R.despues;
      const peor = d.fallos > a.fallos, razon = a.fallos && d.fallos ? (peor ? d.fallos / a.fallos : a.fallos / d.fallos) : null;
      const comparada = razon === null ? AE.cifra('—', 'sin comparación') : razon === 1 ? AE.cifra('=', 'los mismos fallos') : AE.cifra('×' + f(razon, 2), peor ? (razon === 2 ? 'el doble de fallos' : 'veces más fallos') : 'veces menos fallos');
      AE.vaciar(res, h('h3', 'Ejecución completa'), h('div.cifras', AE.cifra(f(a.fallos), `fallos antes · ${f(100 * a.tasa, 2)} % de ${f(a.acc)}`), AE.cifra(f(d.fallos), `fallos después · ${f(100 * d.tasa, 2)} % de ${f(d.acc)}`, true), comparada),
        h('div.dos', [['Antes', a], ['Después', d]].map(([n, x]) => AE.tabla([`${n}: array`, 'Accesos', 'Fallos'], x.porArray.map(p => [p.nombre, f(p.acc), f(p.fallos)]), { num: [1, 2] }))),
        h('p.nota', `Caché de ${m.tamTexto(R.geo.tam)}, ${R.geo.vias} ${R.geo.vias === 1 ? 'vía' : 'vías'}, líneas de ${R.geo.linea} B, LRU y post-escritura. Los índices y los acumuladores están en registros.`));
    }
    AE.poner(vista, codigos, h('p.nota', 'Rojo: algún acceso a esa casilla ha fallado. Verde: todos han acertado. El recuadro es el acceso actual. Se dibujan los 128 primeros accesos.'), mapas, pasos.caja, res);
    enunciado(el, 'Optimizaciones del compilador', 'Lee el código de antes y el de después. Los dos se ejecutan acceso a acceso sobre la caché que elijas. No entra escribirlos: entra reconocerlos y saber qué cambian.');
    AE.poner(el, casos.caja, nota, h('p.nota', 'En «Acceso por bloques», prueba otros lados de bloque y otras cachés.'), P.caja, err, vista);
    casos.elegir(0);
    return () => pasos.limpiar();
  };
})(globalThis);
