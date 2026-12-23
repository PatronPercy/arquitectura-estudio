/* Modelos de OpenMP: planificación de bucles, ámbito de variables, condición de carrera y región paralela.
   Funciones puras, sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; const m = AE.m = AE.m || {};
  const suma = a => a.reduce((s, x) => s + x, 0);
  const red = x => Math.round(x * 1e9) / 1e9;
  const entero = (x, min, max, t) => { if (!Number.isInteger(x) || x < min || x > max) throw new Error(`«${t}» tiene que ser un entero entre ${min} y ${max}.`); return x; };

  /** Lee «3 5 2,5» → [3, 5, 2.5] */
  m.ompLista = function (s, max = 200) {
    const t = String(s).trim().split(/[\s;]+/).filter(Boolean);
    const v = t.map(x => Number(x.replace(',', '.')));
    if (!v.length || v.some(x => !Number.isFinite(x) || x < 0)) throw new Error('Escribe números positivos separados por espacios, por ejemplo: 4 1 1 2,5');
    if (v.length > max) throw new Error(`Como máximo ${max} números.`);
    return v;
  };

  /** Coste de cada iteración: 'uniforme' | 'creciente' | 'decreciente' | 'densa' | 'mano' */
  m.ompCostes = function ({ n, perfil = 'uniforme', base = 1, ini = 0, largo = 0, factor = 1, lista = '' }) {
    if (perfil === 'mano') return m.ompLista(lista);
    entero(n, 1, 200, 'Iteraciones');
    return Array.from({ length: n }, (_, i) => perfil === 'creciente' ? base * (i + 1) : perfil === 'decreciente' ? base * (n - i) : perfil === 'densa' && i >= ini && i < ini + largo ? base * factor : base);
  };

  /** Reparto static sin chunk, como libgomp: bloques contiguos; los primeros n % p hilos reciben una iteración más */
  m.ompContiguos = function (n, p) {
    const q = Math.floor(n / p), r = n % p; let ini = 0;
    return Array.from({ length: p }, (_, h) => { const t = q + (h < r ? 1 : 0), b = { hilo: h, desde: ini, hasta: ini + t }; ini += t; return b; });
  };

  /** Planificación de un bucle. tipo: 'static' | 'dynamic' | 'guided'; chunk 0 = sin indicar.
   *  guided (la de GCC): cada petición se lleva max(chunk, ⌈restantes / hilos⌉) iteraciones, sin pasarse de las que quedan.
   *  dynamic y guided pagan «sobrecarga» en cada petición; static no pide nada en ejecución. */
  m.ompPlan = function ({ costes, p, tipo = 'static', chunk = 0, sobrecarga = 0 }) {
    const n = costes.length; entero(p, 1, 16, 'Hilos'); entero(chunk, 0, 200, 'Chunk');
    if (!(sobrecarga >= 0)) throw new Error('La sobrecarga no puede ser negativa.');
    const trozo = (a, b) => suma(costes.slice(a, b)), libre = Array(p).fill(0), bloques = [];
    const da = (hilo, desde, hasta, sobre) => { const ini = libre[hilo], fin = red(ini + sobre + trozo(desde, hasta)); libre[hilo] = fin; bloques.push({ hilo, desde, hasta, ini, sobre, fin }); };
    if (tipo === 'static') {
      if (!chunk) { for (const b of m.ompContiguos(n, p)) if (b.hasta > b.desde) da(b.hilo, b.desde, b.hasta, 0); }
      else for (let a = 0, k = 0; a < n; a += chunk, k++) da(k % p, a, Math.min(n, a + chunk), 0);
    } else if (tipo === 'dynamic' || tipo === 'guided') {
      let a = 0;
      while (a < n) {
        let h = 0; for (let i = 1; i < p; i++) if (libre[i] < libre[h]) h = i;     // pide el que antes queda libre; empate: el de menor número
        const t = tipo === 'dynamic' ? (chunk || 1) : Math.max(chunk || 1, Math.ceil((n - a) / p));
        const b = Math.min(n, a + t); da(h, a, b, sobrecarga); a = b;
      }
    } else throw new Error('Planificación desconocida.');
    bloques.sort((x, y) => x.ini - y.ini || x.hilo - y.hilo || x.desde - y.desde);
    const hilos = Array.from({ length: p }, (_, h) => { const bs = bloques.filter(b => b.hilo === h); return { iter: suma(bs.map(b => b.hasta - b.desde)), trabajo: red(suma(bs.map(b => trozo(b.desde, b.hasta)))), sobre: red(suma(bs.map(b => b.sobre))), fin: libre[h] }; });
    const total = Math.max(...libre), serie = red(suma(costes)), media = suma(libre) / p;
    const porIter = Array(n); for (const b of bloques) for (let i = b.desde; i < b.hasta; i++) porIter[i] = b.hilo;
    return { bloques, hilos, total, serie, speedup: total ? serie / total : p, eficiencia: total ? serie / total / p : 1, desequilibrio: media ? total / media - 1 : 0, espera: red(suma(libre.map(x => total - x))), peticiones: tipo === 'static' ? 0 : bloques.length, porIter };
  };

  /* ── Ámbito de las variables ── */
  const OPS = { suma: { f: (x, i) => x + i, neutro: 0, comb: (a, b) => a + b, op: '+', c: 'x = x + i;' }, max: { f: (x, i) => Math.max(x, i), neutro: -Infinity, comb: (a, b) => Math.max(a, b), op: 'max', c: 'if (i > x) x = i;' }, asigna: { f: (x, i) => 10 * i, neutro: 0, comb: (a, b) => a + b, op: '+', c: 'x = 10 * i;' } };
  m.ompCuerpos = OPS;
  /** Bucle «for (i = desde; i <= hasta; i++) cuerpo(x)» repartido en static. null significa «indeterminado».
   *  clausula: shared | private | firstprivate | lastprivate | ambas (firstprivate + lastprivate) | reduction */
  m.ompAmbito = function ({ clausula, cuerpo = 'suma', inicial = 0, desde = 1, hasta = 4, p = 4 }) {
    const o = OPS[cuerpo]; if (!o) throw new Error('Cuerpo desconocido.');
    if (!['shared', 'private', 'firstprivate', 'lastprivate', 'ambas', 'reduction'].includes(clausula)) throw new Error('Cláusula desconocida.');
    entero(p, 1, 8, 'Hilos'); entero(desde, -1000, 100000, 'Primera i'); entero(hasta, -1000, 100000, 'Última i');
    const n = hasta - desde + 1; if (n < 1) throw new Error('La última i no puede ser menor que la primera.');
    if (n > 1000) throw new Error('Como máximo 1000 iteraciones.');
    const hilos = m.ompContiguos(n, p).map(b => ({ i: Array.from({ length: b.hasta - b.desde }, (_, k) => desde + b.desde + k) }));
    const arranque = clausula === 'firstprivate' || clausula === 'ambas' ? inicial : clausula === 'reduction' ? o.neutro : null;
    const calc = (v, i) => v === null && cuerpo !== 'asigna' ? null : o.f(v, i);
    for (const t of hilos) { t.copia = clausula === 'shared' ? undefined : arranque; let v = t.copia; t.valores = t.i.map(i => clausula === 'shared' ? undefined : (v = calc(v, i))); t.final = clausula === 'shared' ? undefined : t.valores.length ? t.valores[t.valores.length - 1] : arranque; }
    let fuera = inicial, posibles = null, carrera = false, secuencial = inicial;
    for (let i = desde; i <= hasta; i++) secuencial = o.f(secuencial, i);
    const activos = hilos.filter(t => t.i.length);
    if (clausula === 'shared') {
      carrera = activos.length > 1;
      if (!carrera) fuera = secuencial;
      else if (cuerpo === 'asigna') { posibles = activos.map(t => 10 * t.i[t.i.length - 1]).sort((a, b) => a - b); fuera = null; }
      else fuera = null;
    } else if (clausula === 'lastprivate' || clausula === 'ambas') fuera = activos[activos.length - 1].final;
    else if (clausula === 'reduction') fuera = activos.reduce((a, t) => o.comb(a, t.final), inicial);
    return { hilos, fuera, posibles, carrera, secuencial, arranque, rondas: Math.max(...hilos.map(t => t.i.length)), op: o.op, sentencia: o.c };
  };

  /* ── Condición de carrera: x += suma, repetido «veces» por cada hilo ── */
  function programaHilo(protege, veces) {
    const rep = a => Array.from({ length: veces }, () => a).flat();
    return protege === 'nada' ? rep(['lee', 'suma', 'escribe']) : protege === 'atomic' ? rep(['atomico']) : protege === 'critical' ? rep(['entra', 'lee', 'suma', 'escribe', 'sale']) : protege === 'reduction' ? [...rep(['local']), 'combina'] : null;
  }
  function inicio({ hilos = 2, veces = 1, inicial = 0, suma: k = 1, protege = 'nada' }) {
    entero(hilos, 2, 4, 'Hilos'); entero(veces, 1, 3, 'Sumas por hilo');
    if (hilos * veces > 8) throw new Error('Con tantos hilos y sumas hay demasiados intercalados. Deja hilos × sumas en 8 como mucho.');
    if (!Number.isFinite(inicial) || !Number.isFinite(k)) throw new Error('El valor inicial y la cantidad tienen que ser números.');
    const prog = programaHilo(protege, veces); if (!prog) throw new Error('Protección desconocida.');
    return { prog, k, e: { mem: inicial, pc: Array(hilos).fill(0), reg: Array(hilos).fill(null), loc: Array(hilos).fill(0), dueno: -1 } };
  }
  const puede = (prog, e, t) => e.pc[t] < prog.length && !(prog[e.pc[t]] === 'entra' && e.dueno >= 0);
  function paso(prog, k, e, t) {
    const s = { mem: e.mem, pc: e.pc.slice(), reg: e.reg.slice(), loc: e.loc.slice(), dueno: e.dueno }, op = prog[e.pc[t]];
    if (op === 'lee') s.reg[t] = s.mem; else if (op === 'suma') s.reg[t] += k; else if (op === 'escribe') { s.mem = s.reg[t]; s.reg[t] = null; }
    else if (op === 'atomico') s.mem += k; else if (op === 'entra') s.dueno = t; else if (op === 'sale') s.dueno = -1;
    else if (op === 'local') s.loc[t] += k; else if (op === 'combina') s.mem += s.loc[t];
    s.pc[t]++; return s;
  }
  m.ompPrograma = (protege, veces) => programaHilo(protege, veces);
  /** Recorre todos los intercalados → {resultados:[{valor, casos, orden}], total} */
  m.ompCarrera = function (cfg) {
    const { prog, k, e } = inicio(cfg), memo = new Map();
    function rec(s) {
      const clave = `${s.mem}|${s.pc}|${s.reg}|${s.loc}|${s.dueno}`;
      let r = memo.get(clave); if (r) return r;
      r = new Map(); let algo = false;
      for (let t = 0; t < s.pc.length; t++) if (puede(prog, s, t)) {
        algo = true;
        for (const [v, q] of rec(paso(prog, k, s, t))) { const x = r.get(v); if (x) x.casos += q.casos; else r.set(v, { casos: q.casos, orden: [t, q.orden] }); }
      }
      if (!algo) r.set(s.mem, { casos: 1, orden: null });
      memo.set(clave, r); return r;
    }
    const llano = l => { const o = []; while (l) { o.push(l[0]); l = l[1]; } return o; };
    const resultados = [...rec(e)].map(([valor, q]) => ({ valor, casos: q.casos, orden: llano(q.orden) })).sort((a, b) => a.valor - b.valor);
    return { resultados, total: resultados.reduce((s, x) => s + x.casos, 0), correcto: cfg.inicial + cfg.hilos * cfg.veces * cfg.suma, pasos: prog.length * cfg.hilos };
  };
  /** Ejecuta un orden concreto de hilos. Lo que falte se completa por turnos. → {orden, estados} */
  m.ompIntercalado = function (cfg, orden) {
    const { prog, k, e } = inicio(cfg), estados = [e], hecho = [];
    let s = e;
    const da = t => { s = paso(prog, k, s, t); estados.push(s); hecho.push(t); };
    orden.forEach((t, i) => {
      if (!Number.isInteger(t) || t < 0 || t >= cfg.hilos) throw new Error(`Paso ${i + 1}: no existe el hilo ${t}. Van de 0 a ${cfg.hilos - 1}.`);
      if (s.pc[t] >= prog.length) throw new Error(`Paso ${i + 1}: el hilo ${t} ya ha terminado.`);
      if (!puede(prog, s, t)) throw new Error(`Paso ${i + 1}: el hilo ${t} no puede avanzar, la sección crítica la tiene el hilo ${s.dueno}.`);
      da(t);
    });
    for (let t = 0; s.pc.some(x => x < prog.length); t = (t + 1) % cfg.hilos) if (puede(prog, s, t)) da(t);
    return { orden: hecho, estados, prog, final: s.mem };
  };

  /* ── Región paralela: single, master, critical, barrier, for y sections ── */
  /** Una línea por construcción: «todos 3 5 2 4», «single 4 nowait», «master 2», «critical 1», «barrier», «for 2 2 2 2», «sections 5 3» */
  m.ompLeeRegion = function (texto) {
    const out = [];
    String(texto).split('\n').forEach((lin, k) => {
      const s = lin.replace(/\/\/.*$/, '').trim().toLowerCase(); if (!s) return;
      const mal = t => { throw new Error(`Línea ${k + 1}: ${t}`); };
      const a = s.split(/\s+/), tipo = a.shift(), nowait = a[a.length - 1] === 'nowait'; if (nowait) a.pop();
      if (!['todos', 'single', 'master', 'critical', 'barrier', 'for', 'sections'].includes(tipo)) mal(`no conozco «${tipo}». Usa todos, single, master, critical, barrier, for o sections.`);
      if (nowait && !['single', 'for', 'sections'].includes(tipo)) mal(`«${tipo}» no admite nowait.`);
      const d = a.map(x => Number(x.replace(',', '.')));
      if (d.some(x => !Number.isFinite(x) || x < 0 || x > 1000)) mal('las duraciones son números entre 0 y 1000.');
      if (tipo === 'barrier' && d.length) mal('barrier no lleva duración.');
      if (tipo !== 'barrier' && !d.length) mal(`a «${tipo}» le falta la duración.`);
      if (['single', 'master', 'critical'].includes(tipo) && d.length > 1) mal(`«${tipo}» lleva una sola duración.`);
      if (d.length > 24) mal('como máximo 24 números por línea.');
      out.push({ tipo, d, nowait, texto: s, linea: k + 1 });
    });
    if (!out.length) throw new Error('Escribe al menos una línea dentro de la región.');
    if (out.length > 16) throw new Error('Como máximo 16 líneas.');
    return out;
  };
  /** Simula por orden de llegada: siempre avanza el hilo que antes queda libre (empate: el de menor número).
   *  single lo ejecuta el primero en llegar; sections se cogen en orden de llegada; for es static sin chunk;
   *  las secciones críticas comparten un único cerrojo, que se da en orden de llegada. */
  m.ompRegion = function (bloques, p) {
    entero(p, 1, 8, 'Hilos');
    for (const b of bloques) if (b.tipo === 'todos' && b.d.length > 1 && b.d.length !== p) throw new Error(`Línea ${b.linea}: hay ${p} hilos. Pon una duración o ${p}.`);
    const FIN = bloques.length, t = Array(p).fill(0), va = Array(p).fill(0), parado = Array(p).fill(false), seg = [];
    const quien = bloques.map(() => []);      // quién se llevó single o cada sección
    let cerrojo = 0;
    const trabajo = (h, d, tipo, txt, k) => { if (d > 0) seg.push({ hilo: h, ini: t[h], fin: red(t[h] + d), tipo, txt, k }); t[h] = red(t[h] + d); };
    const hasta = (h, T, k, txt) => { if (T > t[h]) seg.push({ hilo: h, ini: t[h], fin: T, tipo: 'espera', txt, k }); t[h] = T; };
    /** el hilo h llega a una barrera; cuando están todos, salen a la vez */
    const barrera = (h, k, txt) => {
      parado[h] = true;
      if (!parado.every(Boolean)) return;
      const T = Math.max(...t);
      for (let i = 0; i < p; i++) { hasta(i, T, k, txt); parado[i] = false; va[i]++; }
    };
    const sigue = (h, b, k, txt) => { if (b.nowait) va[h]++; else barrera(h, k, txt); };
    for (;;) {
      let h = -1;
      for (let i = 0; i < p; i++) if (!parado[i] && va[i] <= FIN && (h < 0 || t[i] < t[h])) h = i;
      if (h < 0) break;
      const k = va[h], b = bloques[k];
      if (k === FIN) { barrera(h, k, 'barrera implícita del final de la región'); continue; }
      if (b.tipo === 'todos') { trabajo(h, b.d.length > 1 ? b.d[h] : b.d[0], 'todos', 'código de todos', k); va[h]++; }
      else if (b.tipo === 'single') { if (!quien[k].length) { quien[k].push(h); trabajo(h, b.d[0], 'single', 'single', k); } sigue(h, b, k, 'barrera implícita de single'); }
      else if (b.tipo === 'master') { if (h === 0) trabajo(0, b.d[0], 'master', 'master', k); va[h]++; }
      else if (b.tipo === 'critical') { hasta(h, Math.max(t[h], cerrojo), k, 'esperando la sección crítica'); trabajo(h, b.d[0], 'critical', 'critical', k); cerrojo = t[h]; va[h]++; }
      else if (b.tipo === 'barrier') barrera(h, k, 'barrera explícita');
      else if (b.tipo === 'for') { const c = m.ompContiguos(b.d.length, p)[h]; trabajo(h, red(suma(b.d.slice(c.desde, c.hasta))), 'for', c.hasta > c.desde ? `i = ${c.desde}…${c.hasta - 1}` : 'for', k); sigue(h, b, k, 'barrera implícita del for'); }
      else if (quien[k].length < b.d.length) { const j = quien[k].length; quien[k].push(h); trabajo(h, b.d[j], 'sections', `sección ${j + 1}`, k); }
      else sigue(h, b, k, 'barrera implícita de sections');
    }
    const notas = bloques.map((b, k) => b.tipo === 'todos' ? 'Lo ejecutan todos los hilos. Nadie espera al acabar.'
      : b.tipo === 'single' ? `Lo ejecuta solo el hilo ${quien[k][0]}, el primero en llegar. ${b.nowait ? 'Con nowait los demás siguen sin esperar.' : 'Los demás esperan en la barrera implícita.'}`
        : b.tipo === 'master' ? 'Lo ejecuta solo el hilo 0. No hay barrera: los demás siguen.'
          : b.tipo === 'critical' ? 'Todos lo ejecutan, pero de uno en uno.'
            : b.tipo === 'barrier' ? 'Nadie pasa hasta que llega el último.'
              : b.tipo === 'for' ? `Las iteraciones se reparten entre los hilos. ${b.nowait ? 'Con nowait no hay barrera al final.' : 'Al final hay una barrera implícita.'}`
                : `Cada sección se ejecuta una vez: ${quien[k].map((h, j) => `la ${j + 1} el hilo ${h}`).join(', ')}. ${b.nowait ? 'Sin barrera al final.' : 'Al final hay barrera.'}`);
    notas.push('Fin de la región: barrera implícita y sigue solo el hilo inicial.');
    seg.sort((a, b) => a.ini - b.ini || a.hilo - b.hilo);
    return { seg, total: Math.max(...t), notas, espera: red(seg.filter(s => s.tipo === 'espera').reduce((a, s) => a + s.fin - s.ini, 0)) };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
