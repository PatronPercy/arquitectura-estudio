/* Marco de cada web: cabecera, pestañas y rutas del tipo #teoria-3 */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;

  /** AE.montar({id, titulo, color, secciones:[{id, t, render(el, sub)}]})
   *  La ruta es «#seccion» o «#seccion-sub». render puede devolver una función de limpieza. */
  AE.montar = function (cfg) {
    AE.temaId = cfg.id;
    if (cfg.color) document.documentElement.style.setProperty('--color-tema', cfg.color);
    const pest = h('nav.pest', { 'aria-label': 'Secciones' }, cfg.secciones.map(s => h('a', { href: '#' + s.id, 'data-s': s.id }, s.t)));
    const zona = h('main.zona', { id: 'zona', tabindex: '-1' });
    const cab = h('header.cab', h('div',
      h('a.marca', { href: cfg.portada || AE.portada || '../../index.html', title: 'Volver a la portada' }, h('i', { 'aria-hidden': 'true' }, ['IF', 'ID', 'EX', 'M', 'ID', 'EX', 'M', 'WB'].map(e => h('b', { style: `background:var(--e-${e})` }))), cfg.titulo), pest));
    document.body.prepend(cab, zona);
    zona.after(h('footer.pie', cfg.pie || 'Apuntes de estudio no oficiales, hechos a partir del material de la asignatura. El progreso se guarda solo en este navegador.'));
    let limpiar = null;
    const ir = () => {
      const r = decodeURIComponent(location.hash.slice(1)) || cfg.secciones[0].id;
      const i = r.indexOf('-');
      const id = i < 0 ? r : r.slice(0, i), sub = i < 0 ? '' : r.slice(i + 1);
      const s = cfg.secciones.find(x => x.id === id) || cfg.secciones[0];
      if (limpiar) { try { limpiar(); } catch (e) { console.error(e); } limpiar = null; }
      pest.querySelectorAll('a').forEach(a => { const on = a.dataset.s === s.id; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on && a.scrollIntoView) a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
      AE.vaciar(zona);
      const fin = s.render(zona, sub);
      if (typeof fin === 'function') limpiar = fin;
      scrollTo(0, 0);
      document.title = `${s.t} · ${cfg.titulo}`;
    };
    addEventListener('hashchange', ir);
    ir();
  };

  /** En móvil el menú de unidades es una tira: deja a la vista la elegida */
  AE.centrar = el => { const a = el.querySelector('.unidades [aria-current]'); if (a) a.parentNode.scrollLeft = a.offsetLeft - a.parentNode.offsetLeft - 16; };

  /** Progreso de un tema: AE.progreso.marcar('teoria-3') */
  AE.progreso = {
    ver: id => AE.leer('prog.' + (id || AE.temaId), {}),
    marcar(clave, valor = 1) { const p = this.ver(); p[clave] = Math.max(p[clave] || 0, valor); AE.guardar('prog.' + AE.temaId, p); },
  };
})(globalThis);
