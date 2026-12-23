/* Barreras simple y con inversión de sentido (L5_5 · 4 y 5), instrucción a instrucción. Sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {};
  AE.m = AE.m || {};
  const mp = AE.m.mp = AE.m.mp || {};

  /** mp.barrera({tipo:'simple'|'inversion', compara:'np-1'|'np', np, rondas, plan:'turnos'|'lento'|'azar'|'manual', lento, semilla, orden}) */
  mp.barrera = function ({ tipo = 'simple', compara = 'np-1', np = 3, rondas = 2, plan = 'turnos', lento = 2, semilla = 1, orden = [] }) {
    if (!(np >= 2 && np <= 4)) throw new Error('El número de hilos va de 2 a 4.');
    if (!(rondas >= 1 && rondas <= 3)) throw new Error('Las vueltas del bucle van de 1 a 3.');
    if (plan === 'lento' && !(lento >= 1 && lento <= np)) throw new Error(`El hilo lento tiene que estar entre 1 y ${np}.`);
    const inv = tipo === 'inversion', meta = compara === 'np' ? np : np - 1;
    const H = Array.from({ length: np }, () => ({ pc: 0, ronda: 1, local: null, flocal: 0, fin: false }));
    let contador = 0, flag = 0, duena = null, ultimo = -1, frenado = false, k = 0;
    const llegados = [], pasos = [], violaciones = [];
    const azar = (() => { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; })();
    const PC_LOCK = inv ? 1 : 0, PC_ESPERA = 7;
    const atascado = i => inv ? flag !== H[i].flocal : flag === 0;
    const puede = i => !H[i].fin && !(H[i].pc === PC_LOCK && duena !== null) && !(H[i].pc === PC_ESPERA && atascado(i));
    const sale = (i, h) => {
      if ((llegados[h.ronda] || 0) < np) violaciones.push({ hilo: i, ronda: h.ronda });
      h.ronda++; h.pc = 0; h.local = null; if (h.ronda > rondas) h.fin = true;
    };
    function ejecuta(i) {
      const h = H[i], r = h.ronda;
      let txt;
      if (inv && h.pc === 0) { h.flocal = h.flocal ? 0 : 1; txt = `flag_local = !flag_local → ${h.flocal}`; h.pc = 1; }
      else if (h.pc === PC_LOCK) { if (duena !== null) txt = 'lock(cerrojo): ocupado, espera'; else { duena = i; txt = 'lock(cerrojo)'; h.pc++; } }
      else if (!inv && h.pc === 1) { if (contador === 0) { flag = 0; txt = 'contador == 0 → flag = 0'; } else txt = `contador vale ${contador}: no toca flag`; h.pc = 2; }
      else if (h.pc === 2) { h.local = contador; contador++; llegados[r] = (llegados[r] || 0) + 1; txt = `contador_local = contador++ → local ${h.local}, contador ${contador}`; h.pc = 3; }
      else if (h.pc === 3) { duena = null; txt = 'unlock(cerrojo)'; h.pc = 4; }
      else if (h.pc === 4) { const si = h.local === meta; txt = `¿contador_local == ${compara === 'np' ? 'np' : 'np − 1'}? ${h.local} == ${meta}: ${si ? 'sí, es el último' : 'no, a esperar'}`; h.pc = si ? 5 : PC_ESPERA; }
      else if (h.pc === 5) { contador = 0; txt = 'contador = 0'; h.pc = 6; }
      else if (h.pc === 6) { flag = inv ? h.flocal : 1; txt = `flag = ${flag}: libera y sale de la barrera`; sale(i, h); }
      else {
        const sigue = atascado(i);
        txt = inv ? `while (flag != flag_local): flag ${flag}, flag_local ${h.flocal} → ${sigue ? 'sigue esperando' : 'sale de la barrera'}` : `while (flag == 0): flag ${flag} → ${sigue ? 'sigue esperando' : 'sale de la barrera'}`;
        if (!sigue) sale(i, h);
      }
      pasos.push({ hilo: i, ronda: r, txt, contador, flag, duena, hilos: H.map(x => ({ ...x })) });
    }
    let fin = 'fin';
    while (H.some(h => !h.fin)) {
      if (pasos.length >= 400) { fin = 'corte'; break; }
      if (!H.some((_, i) => puede(i))) { fin = 'bloqueo'; break; }
      let i;
      if (plan === 'manual') {
        if (k >= orden.length) { fin = 'pausa'; break; }
        i = orden[k++] - 1;
        if (!(i >= 0 && i < np)) throw new Error(`En el orden hay un hilo que no existe: ${i + 1}.`);
        if (H[i].fin) continue;
      } else if (plan === 'azar') { const c = H.map((_, j) => j).filter(puede); i = c[Math.floor(azar() * c.length)]; }
      else if (plan === 'lento') {
        const s = lento - 1;
        if (H[s].pc === PC_ESPERA || H[s].ronda > 1) frenado = true;
        if (!frenado && puede(s)) i = s;
        else { const c = H.map((_, j) => j).filter(j => j !== s && puede(j)); i = c.length ? c[0] : s; }
      } else { for (let j = 1; j <= np; j++) { const c = (ultimo + j) % np; if (puede(c)) { i = c; break; } } }
      ultimo = i;
      ejecuta(i);
    }
    return { pasos, fin, violaciones, meta, rondasHechas: H.map(h => h.ronda - 1), hilos: H };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
