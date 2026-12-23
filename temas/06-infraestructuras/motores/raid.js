/* RAID 0, 1, 3, 4, 5, 6, 10 y 0+1: reparto, paridad, lecturas, escrituras, fallos y reconstrucción.
   Cada bloque es un byte (0 a 255) para que la paridad se pueda seguir bit a bit.
   RAID 6: la segunda paridad (Q) es un Reed-Solomon en GF(2^8), polinomio 0x11D y generador 2.
   Las diapositivas no detallan cómo se calcula. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; AE.m = AE.m || {};
  const R = AE.m.raid06 = {};

  /* ── Aritmética de GF(2^8) ── */
  const EXP = [], LOG = [];
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  R.por = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;
  R.entre = (a, b) => { if (!b) throw new Error('División por cero'); return a ? EXP[(LOG[a] - LOG[b] + 255) % 255] : 0; };
  R.potg = i => EXP[i % 255];
  const xor = v => v.reduce((s, x) => s ^ x, 0);
  R.bin = v => v == null ? '????' : (v >>> 4).toString(2).padStart(4, '0') + ' ' + (v & 15).toString(2).padStart(4, '0');

  R.NIVELES = {
    0: { t: 'RAID 0', min: 2, max: 8, d: n => n },
    1: { t: 'RAID 1', min: 2, max: 4, d: () => 1 },
    3: { t: 'RAID 3', min: 3, max: 8, d: n => n - 1 },
    4: { t: 'RAID 4', min: 3, max: 8, d: n => n - 1 },
    5: { t: 'RAID 5', min: 3, max: 8, d: n => n - 1 },
    6: { t: 'RAID 6', min: 4, max: 8, d: n => n - 2 },
    10: { t: 'RAID 10 (1+0)', min: 4, max: 8, par: true, d: n => n / 2 },
    '01': { t: 'RAID 0+1', min: 4, max: 8, par: true, d: n => n / 2 },
  };
  const espejo = k => k === '1' || k === '10' || k === '01';
  const paridad = k => k === '3' || k === '4' || k === '5' || k === '6';

  R.valida = function (cfg) {
    const k = String(cfg.nivel), L = R.NIVELES[k], n = cfg.n;
    if (!L) throw new Error('Nivel de RAID desconocido.');
    if (!Number.isInteger(n) || n < L.min || n > L.max) throw new Error(`${L.t} necesita entre ${L.min} y ${L.max} discos.`);
    if (L.par && n % 2) throw new Error(`${L.t} necesita un número par de discos.`);
    const B = cfg.bloques;
    if (!B || !B.length) throw new Error('Escribe al menos un bloque.');
    if (B.length > 40) throw new Error('Como mucho 40 bloques, para que se vea bien.');
    if (B.some(v => !Number.isInteger(v) || v < 0 || v > 255)) throw new Error('Cada bloque es un número entero de 0 a 255.');
    return k;
  };

  /** Lee «12 200, 0x3F 0b1010» como lista de bytes */
  R.leeValores = function (s) {
    return String(s).split(/[\s;,]+/).filter(Boolean).map(t => {
      const v = /^0x[0-9a-f]+$/i.test(t) ? parseInt(t.slice(2), 16) : /^0b[01]+$/i.test(t) ? parseInt(t.slice(2), 2) : /^\d+$/.test(t) ? Number(t) : NaN;
      if (!(v >= 0 && v <= 255)) throw new Error(`«${t}» no es un byte: usa un número de 0 a 255, 0x… o 0b….`);
      return v;
    });
  };

  /** Posición de cada cosa. mapa[disco][fila] = {t:'D'|'P'|'Q', b: bloque lógico, i: índice del dato en la franja} */
  R.reparto = function (cfg) {
    const k = R.valida(cfg), n = cfg.n, porFila = R.NIVELES[k].d(n), filas = Math.ceil(cfg.bloques.length / porFila);
    const mapa = Array.from({ length: n }, () => []), sitio = [];
    for (let r = 0; r < filas; r++) {
      const D = i => ({ t: 'D', i, b: r * porFila + i });
      if (k === '0') for (let d = 0; d < n; d++) mapa[d][r] = D(d);
      else if (k === '1') for (let d = 0; d < n; d++) mapa[d][r] = D(0);
      else if (k === '10') for (let i = 0; i < porFila; i++) { mapa[2 * i][r] = D(i); mapa[2 * i + 1][r] = D(i); }
      else if (k === '01') for (let i = 0; i < porFila; i++) { mapa[i][r] = D(i); mapa[i + porFila][r] = D(i); }
      else {
        let p = n - 1, q = -1;
        if (k === '5') p = n - 1 - (r % n);
        if (k === '6') { q = n - 1 - (r % n); p = (q - 1 + n) % n; }
        let i = 0;
        for (let d = 0; d < n; d++) mapa[d][r] = d === p ? { t: 'P' } : d === q ? { t: 'Q' } : D(i++);
      }
    }
    for (let d = 0; d < n; d++) for (let r = 0; r < filas; r++) { const c = mapa[d][r]; if (c.t === 'D') (sitio[c.b] = sitio[c.b] || []).push({ d, r }); }
    return { k, n, porFila, filas, mapa, sitio, mezcla: !!cfg.mezcla };
  };

  /** Contenido inicial de los discos: estado[disco][fila] */
  R.inicial = function (cfg, L) {
    L = L || R.reparto(cfg);
    const dato = b => cfg.bloques[b] || 0;
    const est = L.mapa.map(col => col.map(c => c.t === 'D' ? dato(c.b) : null));
    for (let r = 0; r < L.filas; r++) {
      const ds = [];
      for (let d = 0; d < L.n; d++) { const c = L.mapa[d][r]; if (c.t === 'D') ds[c.i] = dato(c.b); }
      for (let d = 0; d < L.n; d++) { const c = L.mapa[d][r]; if (c.t === 'P') est[d][r] = R.calculaP(ds); if (c.t === 'Q') est[d][r] = R.calculaQ(ds); }
    }
    return est;
  };
  R.calculaP = ds => xor(ds);
  R.calculaQ = ds => xor(ds.map((v, i) => R.por(R.potg(i), v)));

  const grupo = (L, d) => d < L.n / 2 ? 0 : 1;
  /** Disco utilizable: no está roto. En 0+1, sin mezcla, un fallo deja fuera todo su grupo. */
  R.disponible = (L, fallos, d) => !fallos.includes(d) && !(L.k === '01' && !L.mezcla && fallos.some(x => grupo(L, x) === grupo(L, d)));
  const discos = L => Array.from({ length: L.n }, (_, i) => i);

  /** ¿Se pueden obtener todos los datos con estos discos rotos? */
  R.sobrevive = function (L, fallos) {
    const ok = discos(L).map(d => R.disponible(L, fallos, d)), rotos = ok.filter(x => !x).length, k = L.k;
    if (k === '0') return rotos === 0;
    if (k === '1') return rotos < L.n;
    if (k === '10') return Array.from({ length: L.n / 2 }, (_, i) => i).every(i => ok[2 * i] || ok[2 * i + 1]);
    if (k === '01') return Array.from({ length: L.n / 2 }, (_, i) => i).every(i => ok[i] || ok[i + L.n / 2]);
    return rotos <= (k === '6' ? 2 : 1);
  };

  /** Recorre de verdad todas las combinaciones de discos rotos */
  R.combinaciones = function (L) {
    const sal = Array.from({ length: L.n + 1 }, (_, k) => ({ k, total: 0, ok: 0, lista: [] }));
    for (let m = 0; m < (1 << L.n); m++) {
      const f = discos(L).filter(d => m >> d & 1), x = sal[f.length], v = R.sobrevive(L, f);
      x.total++; if (v) x.ok++; x.lista.push({ discos: f, ok: v });
    }
    sal.forEach(x => x.lista.sort((a, b) => { for (let i = 0; i < a.discos.length; i++) if (a.discos[i] !== b.discos[i]) return a.discos[i] - b.discos[i]; return 0; }));
    return sal;
  };
  /** Máximo de fallos que se sobrevive sea cual sea la combinación */
  R.tolerancia = L => { const c = R.combinaciones(L); let k = 0; while (k < L.n && c[k + 1].ok === c[k + 1].total) k++; return k; };
  R.capacidad = L => ({ utiles: L.porFila, total: L.n, fraccion: L.porFila / L.n });

  const nom = d => 'disco ' + (d + 1);
  const celda = (L, d, r) => { const c = L.mapa[d][r]; return c.t === 'D' ? (L.k === '3' ? 'B' : 'b') + c.b : c.t + (r + 1); };
  R.nombreCelda = celda;

  /** Obtiene el valor de la celda (d, r) sin leerla de su disco: {v, leer:[discos], f:'cuenta'} o null */
  R.recuperar = function (L, est, fallos, d, r) {
    const vale = x => x !== d && R.disponible(L, fallos, x) && est[x][r] != null;
    const c = L.mapa[d][r], k = L.k;
    if (k === '0') return null;
    if (espejo(k)) {
      const o = discos(L).find(x => vale(x) && L.mapa[x][r].b === c.b);
      return o == null ? null : { v: est[o][r], leer: [o], f: `Se copia ${celda(L, o, r)} del ${nom(o)}, que es su espejo.` };
    }
    const otros = discos(L).filter(x => x !== d);
    if (k !== '6') {
      if (!otros.every(vale)) return null;
      const v = xor(otros.map(x => est[x][r]));
      return { v, leer: otros, f: `${celda(L, d, r)} = ${otros.map(x => celda(L, x, r)).join(' ⊕ ')} = ${otros.map(x => R.bin(est[x][r])).join(' ⊕ ')} = ${R.bin(v)} (${v})` };
    }
    /* RAID 6 */
    const datos = [], P = discos(L).find(x => L.mapa[x][r].t === 'P'), Q = discos(L).find(x => L.mapa[x][r].t === 'Q');
    discos(L).forEach(x => { if (L.mapa[x][r].t === 'D') datos[L.mapa[x][r].i] = x; });
    const faltan = datos.map((x, i) => vale(x) ? -1 : i).filter(i => i >= 0), hay = datos.map((x, i) => vale(x) ? i : -1).filter(i => i >= 0);
    const leer = new Set(hay.map(i => datos[i])), val = datos.map(x => vale(x) ? est[x][r] : null);
    let f = '';
    const nb = i => celda(L, datos[i], r);
    if (faltan.length === 1) {
      const x = faltan[0];
      if (vale(P)) { val[x] = est[P][r] ^ xor(hay.map(i => val[i])); leer.add(P); f = `${nb(x)} = ${[`P${r + 1}`, ...hay.map(nb)].join(' ⊕ ')} = ${R.bin(val[x])} (${val[x]})`; }
      else if (vale(Q)) { val[x] = R.entre(est[Q][r] ^ xor(hay.map(i => R.por(R.potg(i), val[i]))), R.potg(x)); leer.add(Q); f = `Falta P. Con Q: ${nb(x)} = (Q${r + 1} ⊕ ${hay.map(i => `g^${i}·${nb(i)}`).join(' ⊕ ')}) / g^${x} = ${R.bin(val[x])} (${val[x]})`; }
      else return null;
    } else if (faltan.length === 2) {
      if (!vale(P) || !vale(Q)) return null;
      const [x, y] = faltan, A = est[P][r] ^ xor(hay.map(i => val[i])), B = est[Q][r] ^ xor(hay.map(i => R.por(R.potg(i), val[i])));
      val[x] = R.entre(B ^ R.por(R.potg(y), A), R.potg(x) ^ R.potg(y)); val[y] = A ^ val[x]; leer.add(P).add(Q);
      f = `Dos incógnitas y dos ecuaciones. ${nb(x)} ⊕ ${nb(y)} = ${A} y g^${x}·${nb(x)} ⊕ g^${y}·${nb(y)} = ${B}. Sale ${nb(x)} = ${val[x]} y ${nb(y)} = ${val[y]}.`;
    } else if (faltan.length > 2) return null;
    let v;
    if (c.t === 'D') v = val[c.i];
    else if (c.t === 'P') { v = R.calculaP(val); f += `${f ? ' Después, ' : ''}P${r + 1} = ${val.map((_, i) => nb(i)).join(' ⊕ ')} = ${R.bin(v)} (${v})`; }
    else { v = R.calculaQ(val); f += `${f ? ' Después, ' : ''}Q${r + 1} = ${val.map((_, i) => `g^${i}·${nb(i)}`).join(' ⊕ ')} = ${R.bin(v)} (${v})`; }
    return { v, leer: [...leer].sort((a, b) => a - b), f };
  };

  /* ── Operaciones, paso a paso. Cada paso: {tipo:'leer'|'calc'|'escribir'|'aviso', d, r, v, txt} ── */
  function plan(est) {
    const P = { pasos: [], despues: est.map(c => c.slice()), R: 0, W: 0, ok: true };
    P.leer = (d, r, v, txt) => { P.R++; P.pasos.push({ tipo: 'leer', d, r, v, txt }); };
    P.escribir = (d, r, v, txt) => { P.W++; P.despues[d][r] = v; P.pasos.push({ tipo: 'escribir', d, r, v, txt }); };
    P.calc = txt => P.pasos.push({ tipo: 'calc', txt });
    P.aviso = txt => P.pasos.push({ tipo: 'aviso', txt });
    return P;
  }

  /** Celdas sin contenido en discos que no están rotos: quedaron así tras una reconstrucción imposible */
  R.perdidos = (est, fallos) => est.reduce((s, col, d) => s + (fallos.includes(d) ? 0 : col.filter(x => x == null).length), 0);

  /** Lee el bloque lógico b. En RAID 3, b es el número de bloque (una franja de n−1 bytes). */
  R.leerBloque = function (L, est, fallos, b) {
    const k = L.k, max = k === '3' ? L.filas : L.sitio.length;
    if (!Number.isInteger(b) || b < 0 || b >= max) throw new Error(`El bloque va de 0 a ${max - 1}.`);
    const P = plan(est), leidas = new Map(), vals = [];
    const toma = (d, r, txt) => { const key = d + ':' + r; if (!leidas.has(key)) { leidas.set(key, est[d][r]); P.leer(d, r, est[d][r], txt || `Lee ${celda(L, d, r)} del ${nom(d)}: ${R.bin(est[d][r])} (${est[d][r]}).`); } };
    const uno = (d, r) => {
      if (R.disponible(L, fallos, d) && est[d][r] != null) { toma(d, r); return est[d][r]; }
      if (R.disponible(L, fallos, d)) { P.ok = false; P.aviso(`${celda(L, d, r)} se perdió: la reconstrucción no pudo recuperarlo.`); return null; }
      const x = R.recuperar(L, est, fallos, d, r);
      if (!x) { P.ok = false; P.aviso(`El ${nom(d)} no responde y no hay forma de calcular ${celda(L, d, r)}. El dato se ha perdido.`); return null; }
      P.aviso(`El ${nom(d)} no responde. ${celda(L, d, r)} se calcula con los demás.`);
      x.leer.forEach(o => toma(o, r)); P.calc(x.f); return x.v;
    };
    if (k === '3') {
      for (let i = 0; i < L.porFila; i++) vals.push(uno(i, b));
    } else {
      const s = L.sitio[b], c = s.find(c => R.disponible(L, fallos, c.d) && est[c.d][c.r] != null);
      if (c && s.length > 1 && c !== s[0]) P.aviso(`El ${nom(s[0].d)} no responde. Se lee la copia.`);
      vals.push(c ? uno(c.d, c.r) : uno(s[0].d, s[0].r));
    }
    P.valores = vals;
    return P;
  };

  /** Escribe el bloque lógico b. valores: un byte (n−1 bytes en RAID 3). */
  R.escribirBloque = function (L, est, fallos, b, valores) {
    const k = L.k, max = k === '3' ? L.filas : L.sitio.length, cuantos = k === '3' ? L.porFila : 1;
    if (!Number.isInteger(b) || b < 0 || b >= max) throw new Error(`El bloque va de 0 a ${max - 1}.`);
    if (valores.length !== cuantos) throw new Error(k === '3' ? `En RAID 3 un bloque son ${cuantos} bytes, uno por disco de datos. Escribe ${cuantos} valores.` : 'Escribe un solo valor para el bloque.');
    if (R.perdidos(est, fallos)) { const Q = plan(est); Q.ok = false; Q.aviso('El conjunto ha perdido datos. Reinicia los discos antes de escribir.'); return Q; }
    const P = plan(est), disp = d => R.disponible(L, fallos, d), nv = valores[0];
    const esc = (d, r, v) => P.escribir(d, r, v, `Escribe ${celda(L, d, r)} en el ${nom(d)}: ${R.bin(v)} (${v}).`);
    if (k === '0' || espejo(k)) {
      const s = L.sitio[b], vivos = s.filter(c => disp(c.d));
      if (!vivos.length) { P.ok = false; P.aviso(`No queda ningún disco utilizable para b${b}. La escritura se pierde.`); return P; }
      if (vivos.length < s.length) P.aviso(`Solo se escribe en ${vivos.length === 1 ? 'la copia que queda' : 'las copias que quedan'}.`);
      vivos.forEach(c => esc(c.d, c.r, nv));
      return P;
    }
    if (k === '3') {
      const p = L.n - 1, pn = R.calculaP(valores);
      if (fallos.length > 1) { P.ok = false; P.aviso('Faltan dos discos o más: RAID 3 no puede guardar el bloque.'); return P; }
      if (disp(p)) P.calc(`P${b + 1} = ${valores.map(R.bin).join(' ⊕ ')} = ${R.bin(pn)}. No hace falta leer nada: se escribe la franja entera.`);
      valores.forEach((v, i) => { if (disp(i)) esc(i, b, v); });
      if (disp(p)) esc(p, b, pn);
      if (fallos.length) P.aviso(`El ${nom(fallos[0])} está roto y no se escribe.`);
      return P;
    }
    const { d, r } = L.sitio[b][0];
    const Pd = L.mapa.findIndex(col => col[r].t === 'P'), Qd = L.mapa.findIndex(col => col[r].t === 'Q');
    const par = Qd >= 0 ? [Pd, Qd] : [Pd], vivas = par.filter(disp), quien = x => x === Pd ? 'P' : 'Q';
    if (fallos.length > (k === '6' ? 2 : 1)) { P.ok = false; P.aviso('Hay más discos rotos de los que tolera este nivel. No se puede garantizar la escritura.'); return P; }
    if (!vivas.length) { P.aviso(`${par.length > 1 ? 'Los discos de paridad de esta franja están rotos' : 'El disco de paridad de esta franja está roto'}. Se escribe solo el dato.`); esc(d, r, nv); return P; }
    if (disp(d)) {
      const ba = est[d][r];
      P.leer(d, r, ba, `Lee el bloque antiguo BA = ${celda(L, d, r)} del ${nom(d)}: ${R.bin(ba)} (${ba}).`);
      vivas.forEach(x => P.leer(x, r, est[x][r], `Lee la paridad antigua ${quien(x)}A del ${nom(x)}: ${R.bin(est[x][r])} (${est[x][r]}).`));
      const nuevas = vivas.map(x => {
        if (x === Pd) { const v = (ba ^ nv) ^ est[x][r]; P.calc(`PN = (BA ⊕ BN) ⊕ PA = (${R.bin(ba)} ⊕ ${R.bin(nv)}) ⊕ ${R.bin(est[x][r])} = ${R.bin(v)} (${v})`); return [x, v]; }
        const i = L.mapa[d][r].i, v = est[x][r] ^ R.por(R.potg(i), ba ^ nv); P.calc(`QN = QA ⊕ g^${i}·(BA ⊕ BN) = ${est[x][r]} ⊕ g^${i}·${ba ^ nv} = ${v}, con la multiplicación de GF(2^8).`); return [x, v];
      });
      esc(d, r, nv); nuevas.forEach(([x, v]) => esc(x, r, v));
      return P;
    }
    /* El disco del dato está roto: hacen falta los demás datos de la franja */
    P.aviso(`El ${nom(d)} está roto. La paridad se calcula con el resto de datos de la franja.`);
    const datos = [], leidas = new Set();
    for (let x = 0; x < L.n; x++) {
      const c = L.mapa[x][r]; if (c.t !== 'D') continue;
      if (x === d) { datos[c.i] = nv; continue; }
      if (disp(x)) { if (!leidas.has(x)) { leidas.add(x); P.leer(x, r, est[x][r], `Lee ${celda(L, x, r)} del ${nom(x)}: ${R.bin(est[x][r])}.`); } datos[c.i] = est[x][r]; }
      else {
        const rec = R.recuperar(L, est, fallos, x, r);
        rec.leer.forEach(o => { if (!leidas.has(o)) { leidas.add(o); P.leer(o, r, est[o][r], `Lee ${celda(L, o, r)} del ${nom(o)}: ${R.bin(est[o][r])}.`); } });
        P.calc(rec.f); datos[c.i] = rec.v;
      }
    }
    vivas.forEach(x => {
      const v = x === Pd ? R.calculaP(datos) : R.calculaQ(datos);
      P.calc(x === Pd ? `PN = XOR de todos los datos, con ${celda(L, d, r)} = ${nv}: ${R.bin(v)} (${v})` : `QN = Σ g^i·dato_i, con ${celda(L, d, r)} = ${nv}: ${v}`);
      esc(x, r, v);
    });
    return P;
  };

  /** Sustituye los discos rotos y rellena los nuevos bloque a bloque */
  R.reconstruir = function (L, est, fallos) {
    const P = plan(est);
    if (!fallos.length) { P.aviso('No hay ningún disco roto.'); return P; }
    const destino = discos(L).filter(d => !R.disponible(L, fallos, d));
    if (L.k === '01' && !L.mezcla && destino.length > fallos.length) P.aviso('En 0+1 el grupo entero está fuera de servicio y sus discos pueden estar atrasados. Se copia todo el grupo.');
    const trabajo = est.map(c => c.slice()); destino.forEach(d => trabajo[d].fill(null));
    let perdidos = 0;
    for (let r = 0, leidos = new Set(), fila = -1; r < L.filas; r++) for (const d of destino) {
      if (fila !== r) { fila = r; leidos.clear(); } /* cada bloque superviviente se lee una vez por franja */
      const x = R.recuperar(L, trabajo, fallos, d, r);
      if (!x) { perdidos++; P.despues[d][r] = null; P.pasos.push({ tipo: 'aviso', d, r, txt: `${celda(L, d, r)} no se puede reconstruir: está perdido.` }); continue; }
      x.leer.forEach(o => { if (!leidos.has(o)) { leidos.add(o); P.R++; } });
      P.W++; P.despues[d][r] = x.v;
      P.pasos.push({ tipo: 'reconstruir', d, r, v: x.v, leer: x.leer, txt: `${x.f} Se escribe en el ${nom(d)} nuevo.` });
    }
    P.ok = perdidos === 0; P.perdidos = perdidos;
    return P;
  };

  /** Deja los discos rotos sin contenido */
  R.romper = (est, fallos) => est.map((c, d) => fallos.includes(d) ? c.map(() => null) : c.slice());
})(typeof globalThis !== 'undefined' ? globalThis : this);
