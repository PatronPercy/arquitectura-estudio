/* Bucles sobre dos niveles de caché (L1 y L2), acceso a acceso.
   Reglas declaradas: L1 y L2 son LRU, con post-escritura y asignación en escritura.
   Un acceso a L2 es un fallo de L1. Las víctimas sucias de L1 se cuentan aparte: si la línea sigue en L2
   queda marcada como sucia y, si no, va a memoria. No cambian qué líneas guarda L2 ni su orden LRU. */
(function (g) {
  'use strict';
  const m = g.AE.m;
  const NOMBRE = /^[A-Za-z_]\w*$/;

  /** arrays, uno por línea: «a 8», «v x:8 y:8 z:8 r:8», «w 8 @0x2000000» (sin @ va detrás del anterior)
   *  bucles, uno por línea: «R a, R b, R c, W c» o «R v.r» */
  m.patron = function (textoArrays, textoBucles) {
    const arrays = [], lineas = t => String(t).split('\n').map(s => s.replace(/(#|\/\/).*/, '').trim()).filter(Boolean);
    for (const l of lineas(textoArrays)) {
      const [nombre, ...resto] = l.split(/\s+/);
      if (!NOMBRE.test(nombre)) throw new Error(`«${nombre}» no vale como nombre de array.`);
      if (arrays.some(a => a.nombre === nombre)) throw new Error(`El array «${nombre}» está repetido.`);
      const a = { nombre, paso: 0, campos: null, en: null };
      for (const r of resto) {
        let q;
        if (r.startsWith('@')) a.en = m.direccion(r.slice(1));
        else if ((q = r.match(/^([A-Za-z_]\w*):(\d+)$/)) && +q[2] > 0 && !(a.paso && !a.campos)) { a.campos = a.campos || {}; if (a.campos[q[1]]) throw new Error(`«${nombre}» repite el campo «${q[1]}».`); a.campos[q[1]] = { pos: a.paso, tam: +q[2] }; a.paso += +q[2]; }
        else if (/^\d+$/.test(r) && +r > 0 && !a.paso) a.paso = +r;
        else throw new Error(`Array «${nombre}»: no entiendo «${r}». Pon el tamaño del elemento (8) o sus campos (x:8 y:8).`);
      }
      if (!a.paso || a.paso > 4096) throw new Error(`Array «${nombre}»: indica el tamaño del elemento, entre 1 y 4096 bytes.`);
      arrays.push(a);
    }
    if (!arrays.length) throw new Error('Declara al menos un array, por ejemplo «a 8».');
    if (arrays.length > 12) throw new Error('Como máximo 12 arrays.');
    const bucles = lineas(textoBucles).map((l, j) => l.split(/[,;]/).map(s => s.trim()).filter(Boolean).map(s => {
      const q = s.match(/^([RWLE])\s+([A-Za-z_]\w*)(?:\.([A-Za-z_]\w*))?$/i);
      if (!q) throw new Error(`Bucle ${j + 1}: no entiendo «${s}». Escribe R o W y el array, como «R a» o «W v.x».`);
      const k = arrays.findIndex(a => a.nombre === q[2]);
      if (k < 0) throw new Error(`Bucle ${j + 1}: el array «${q[2]}» no está declarado.`);
      const a = arrays[k];
      if (a.campos && !q[3]) throw new Error(`Bucle ${j + 1}: «${a.nombre}» es una estructura. Di el campo, como «${a.nombre}.${Object.keys(a.campos)[0]}».`);
      if (q[3] && !(a.campos && a.campos[q[3]])) throw new Error(`Bucle ${j + 1}: «${a.nombre}» no tiene el campo «${q[3]}».`);
      return { a: k, pos: q[3] ? a.campos[q[3]].pos : 0, w: /[WE]/i.test(q[1]), campo: q[3] || '' };
    })).filter(b => b.length);
    if (!bucles.length) throw new Error('Escribe al menos un bucle, por ejemplo «R a, W a».');
    if (bucles.length > 8 || bucles.some(b => b.length > 16)) throw new Error('Como máximo 8 bucles de 16 accesos.');
    return { arrays, bucles };
  };

  /** recorre(patron, {N, base, L1:{tam,linea,vias}, L2:{…}, muestra}) */
  m.recorre = function (pat, { N, base = 0x10000000, L1, L2, muestra = 0 }) {
    if (!Number.isInteger(N) || N < 1) throw new Error('El número de iteraciones tiene que ser un entero positivo.');
    const porIter = pat.bucles.reduce((s, b) => s + b.length, 0);
    if (porIter * N > 25e6) throw new Error(`Serían ${(porIter * N).toLocaleString('es-ES')} accesos. El límite son 25 millones: baja N.`);
    const c1 = new m.Cache(L1, 'L1'), c2 = new m.Cache(L2, 'L2');
    if (c1.geo.vias > 64 || c2.geo.vias > 64) throw new Error('En este simulador, como máximo 64 vías.');
    if (c2.geo.linea < c1.geo.linea) throw new Error('La línea de L2 no puede ser menor que la de L1.');
    let cursor = base;
    const arrays = pat.arrays.map(a => {
      const ini = a.en == null ? cursor : a.en, bytes = N * a.paso; cursor = ini + bytes;
      return { ...a, ini, fin: ini + bytes - 1, bytes, conj1: Math.floor(ini / c1.geo.linea) % c1.geo.conj, conj2: Math.floor(ini / c2.geo.linea) % c2.geo.conj, acc: 0, f1: 0, f2: 0 };
    });
    for (let i = 0; i < arrays.length; i++) for (let j = 0; j < i; j++) if (arrays[i].ini <= arrays[j].fin && arrays[j].ini <= arrays[i].fin) throw new Error(`Los arrays «${arrays[j].nombre}» y «${arrays[i].nombre}» se solapan en memoria. Cambia la dirección con @.`);
    const traza = [], bucles = pat.bucles.map((b, nb) => {
      const r = { acc: 0, f1: 0, acc2: 0, f2: 0, wb1: 0, wb2: 0 };
      let vistos = 0;
      for (let i = 0; i < N; i++) for (let k = 0; k < b.length; k++) {
        const x = b[k], a = arrays[x.a], dir = a.ini + i * a.paso + x.pos;
        r.acc++; a.acc++;
        const h1 = c1.acceso(dir, x.w);
        let h2 = null;
        if (!h1) {
          r.f1++; a.f1++; r.acc2++;
          h2 = c2.acceso(dir, false);
          if (!h2) { r.f2++; a.f2++; if (c2.victimaSucia) r.wb2++; }
          if (c1.victimaSucia) {
            r.wb1++;
            const p = c2.buscar(Math.floor(c1.victima * c1.geo.linea / c2.geo.linea));
            if (p >= 0) c2.sucia[p] = 1; else r.wb2++;
          }
        }
        if (vistos < muestra) { vistos++; traza.push({ bucle: nb, i, k, a: x.a, campo: x.campo, w: x.w, dir, conj1: c1.conj, h1, h2 }); }
      }
      return r;
    });
    const total = bucles.reduce((s, r) => { for (const k in r) s[k] = (s[k] || 0) + r[k]; return s; }, {});
    return { arrays, bucles, total, traza, geo1: c1.geo, geo2: c2.geo, m1: total.f1 / total.acc, m2: total.acc2 ? total.f2 / total.acc2 : 0, mg: total.f2 / total.acc };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
