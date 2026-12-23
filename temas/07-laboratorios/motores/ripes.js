/* Programas del laboratorio de Ripes sobre el motor segmentado de la web 03 (temas/03-cpu/motores, sin modificarlo).
   Salto resuelto en EX y predicho no tomado, como indica Lab 2 · p. 6. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; const m = AE.m = AE.m || {};

  /** «la rd, val» es una pseudoinstrucción: se convierte en dos instrucciones reales */
  m.lab2Expande = t => String(t).replace(/^([ \t]*(?:[A-Za-z_]\w*:[ \t]*)?)la[ \t]+([a-z]\d{1,2})[ \t]*,[ \t]*val[ \t]*$/gim, (q, ini, r) => `${ini}lui ${r}, 0x10000\naddi ${r}, ${r}, 0`);

  /** → {prog, N, regs, mono, sin, con} con ciclos, CPI e IPC de las tres máquinas */
  m.lab2Corre = function (texto, { val = 25 } = {}) {
    const prog = m.programa(m.lab2Expande(texto));
    const regs = {};     // en Ripes los registros empiezan a cero
    for (const s of prog.instr) for (const r of [s.dest, s.dato, ...s.fuentes]) if (r && r !== 'x0') regs[r] = 0;
    // En Ripes la memoria empieza a cero. El motor de la 03 devolvería la dirección, así que se rellenan las que se leen.
    const valores = { regs, mem: { 65536: val } };
    let e = m.ejecutar(prog, { valores, vueltas: 80 });
    for (let vez = 0; vez < 100; vez++) {
      const nuevas = e.traza.filter(s => s.clase === 'carga' && !(s.dir in valores.mem));
      if (!nuevas.length) break;
      for (const s of nuevas) valores.mem[s.dir] = 0;
      e = m.ejecutar(prog, { valores, vueltas: 80 });
    }
    if (e.recortada) throw new Error('El programa ejecuta más de 80 instrucciones. Reduce las vueltas del bucle.');
    if (e.traza.some(s => s.corte)) throw new Error('El bucle da demasiadas vueltas. Como máximo, 80 instrucciones ejecutadas.');
    const N = e.traza.length, med = ciclos => ({ ciclos, cpi: ciclos / N, ipc: N / ciclos });
    const corre = adelanto => { const r = m.segmentado(prog, { valores, adelanto, resuelve: 'EX', politica: 'no', salto: 'calcular', vueltas: 80 }); const anuladas = r.filas.filter(f => f.mala).length; const porSaltos = 2 * e.traza.filter(s => s.clase === 'salto' && s.tomado).length; return { ...r, ...med(r.n), anuladas, porSaltos }; };
    const sin = corre(false), con = corre(true);
    for (const r of [sin, con]) r.detenciones = r.n - (N + 4) - r.porSaltos;
    const usados = [...new Set(prog.instr.map(s => s.dest).filter(Boolean))];
    return { prog, N, traza: e.traza, regs: usados.map(r => [r, e.regs[r] === undefined ? 0 : e.regs[r]]), mono: med(N), sin, con };
  };

  /** Los tres programas de las actividades, reescritos con otros registros y constantes, y dos alternativas */
  m.lab2Programas = {
    c1: ['li t0, 6', 'li t1, 15', 'add t2, t0, t1', 'sub t3, t1, t0', 'mul t4, t2, t3'].join('\n'),
    c2: ['li t0, 2', 'li t1, 5', 'vuelta: addi t0, t0, 1', 'bne t0, t1, vuelta', 'add t2, t0, t0', 'add t3, t0, t0'].join('\n'),
    c2b: ['li t0, 2', 'li t1, 5', 'addi t0, t0, 1', 'addi t0, t0, 1', 'addi t0, t0, 1', 'add t2, t0, t0', 'add t3, t0, t0'].join('\n'),
    c3: ['la a0, val', 'lw t0, 0(a0)', 'add t1, t0, t2', 'addi t3, t4, 7', 'addi t5, t6, 9'].join('\n'),
    c3b: ['lui a0, 0x10000', 'addi t3, t4, 7', 'addi a0, a0, 0', 'lw t0, 0(a0)', 'addi t5, t6, 9', 'add t1, t0, t2'].join('\n'),
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
