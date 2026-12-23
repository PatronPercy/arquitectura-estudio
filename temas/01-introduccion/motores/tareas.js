/* Reparto de tareas con dependencias entre núcleos. Planificación voraz por lista. Sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; AE.m = AE.m || {};

  /** Una tarea por línea: «nombre duración [de quién depende…]» */
  AE.m.tareasLee = function (txt) {
    const ts = [], por = new Map();
    String(txt).split('\n').forEach((l, k) => {
      const limpia = l.replace(/#.*/, '').trim();
      // «A 1,5» no es una tarea de 1 tick que depende de «5»
      if (/^[^\s,;:]+[\s,;:]+\d+[.,]\d+(\s|$)/.test(limpia)) throw new Error(`Línea ${k + 1}: la duración tiene que ser entera, de 1 a 60.`);
      const p = limpia.split(/[\s,;:]+/).filter(Boolean);
      if (!p.length) return;
      const [id, d, ...deps] = p, dur = Number(d);
      if (!/^[\p{L}\p{N}_-]{1,10}$/u.test(id)) throw new Error(`Línea ${k + 1}: «${id}» no vale como nombre. Usa hasta 10 letras o números.`);
      if (!Number.isInteger(dur) || dur < 1 || dur > 60) throw new Error(`Línea ${k + 1}: la duración tiene que ser entera, de 1 a 60. Revisa la de «${id}».`);
      if (por.has(id)) throw new Error(`Línea ${k + 1}: la tarea «${id}» está repetida.`);
      const t = { id, dur, deps: [...new Set(deps)] };
      por.set(id, t); ts.push(t);
    });
    if (!ts.length) throw new Error('No hay tareas. Escribe al menos una línea, por ejemplo «A 3».');
    if (ts.length > 24) throw new Error('Usa como mucho 24 tareas.');
    for (const t of ts) for (const d of t.deps) if (!por.has(d)) throw new Error(`«${t.id}» depende de «${d}», que no existe.`);
    return ts;
  };

  /** Orden topológico; lanza un error si hay un ciclo */
  function orden(ts) {
    const por = new Map(ts.map(t => [t.id, t])), estado = new Map(), sal = [];
    const ve = t => {
      if (estado.get(t.id) === 2) return;
      if (estado.get(t.id) === 1) throw new Error(`Hay un ciclo de dependencias que pasa por «${t.id}»: ninguna de esas tareas podría empezar.`);
      estado.set(t.id, 1); t.deps.forEach(d => ve(por.get(d))); estado.set(t.id, 2); sal.push(t);
    };
    ts.forEach(ve);
    return sal;
  }

  /** cfg: {nucleos, coste (ticks de coordinación por tarea), prioridad: 'critica'|'lista'} */
  AE.m.tareasPlan = function (ts, cfg = {}) {
    const p = cfg.nucleos || 1, coste = cfg.coste || 0, por = new Map(ts.map(t => [t.id, t]));
    const topo = orden(ts), peso = t => t.dur + coste;
    // cola: camino más largo desde cada tarea hasta el final
    const hijos = new Map(ts.map(t => [t.id, []]));
    ts.forEach(t => t.deps.forEach(d => hijos.get(d).push(t)));
    const cola = new Map(), sig = new Map();
    for (let i = topo.length - 1; i >= 0; i--) {
      const t = topo[i];
      let m = 0, q = null;
      for (const h of hijos.get(t.id)) if (cola.get(h.id) > m) { m = cola.get(h.id); q = h.id; }
      cola.set(t.id, peso(t) + m); sig.set(t.id, q);
    }
    let cab = null;
    for (const t of ts) if (cab == null || cola.get(t.id) > cola.get(cab)) cab = t.id;
    const camino = [];
    for (let x = cab; x; x = sig.get(x)) camino.push(x);
    const critico = cola.get(cab);

    const fin = new Map(), hechas = [], libre = Array(p).fill(0), pendientes = ts.slice();
    let ahora = 0;
    while (pendientes.length) {
      const listas = pendientes.filter(t => t.deps.every(d => fin.has(d) && fin.get(d) <= ahora));
      if (cfg.prioridad !== 'lista') listas.sort((a, b) => cola.get(b.id) - cola.get(a.id));
      for (const t of listas) {
        const u = libre.findIndex(x => x <= ahora);
        if (u < 0) break;
        libre[u] = ahora + peso(t); fin.set(t.id, libre[u]);
        hechas.push({ id: t.id, nucleo: u, ini: ahora + 1, fin: libre[u], coste });
        pendientes.splice(pendientes.indexOf(t), 1);
      }
      if (pendientes.length) ahora = Math.min(...libre.filter(x => x > ahora));
    }
    const total = Math.max(...hechas.map(x => x.fin));
    const serie = ts.reduce((s, t) => s + t.dur, 0), trabajo = serie + coste * ts.length;
    return {
      nucleos: p, coste, plan: hechas, total, serie, trabajo, critico, camino,
      cota: Math.max(critico, Math.ceil(trabajo / p)),
      aceleracion: serie / total, maxima: serie / critico, ocupacion: trabajo / (p * total),
    };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
