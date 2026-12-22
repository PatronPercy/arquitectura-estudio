/* Lee ensamblador (RISC-V y el estilo MIPS de las diapositivas) y lo ejecuta para obtener valores, direcciones y saltos. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; const m = AE.m = AE.m || {};
  const REG = /^\$?((x|r|f|t|s|a)\d{1,2}|zero|ra|sp|gp|tp)$/i;
  const CARGA = /^(lw|ld|lb|lh|lbu|lhu|fld|flw|l\.d|l\.s)$/, ALM = /^(sw|sd|sb|sh|fsd|fsw|s\.d|s\.s)$/;
  const FN = [
    [/^(f?add(\.[sd])?|addi|addr|addd|addu|addiu|daddi?u?)$/, 'sum', (a, b) => a + b], [/^(f?sub(\.[sd])?|subi|subr|subd|subu)$/, 'res', (a, b) => a - b],
    [/^(f?mul(\.[sd])?|mult|multd|muld)$/, 'mul', (a, b) => a * b], [/^(f?div(\.[sd])?|divd)$/, 'div', (a, b, f) => b === 0 ? NaN : f ? a / b : Math.trunc(a / b)],
    [/^andi?$/, 'sum', (a, b) => a & b], [/^ori?$/, 'sum', (a, b) => a | b], [/^xori?$/, 'sum', (a, b) => a ^ b], [/^slti?$/, 'sum', (a, b) => +(a < b)],
    [/^slli?$/, 'sum', (a, b) => a << b], [/^srli?$/, 'sum', (a, b) => a >>> b]];
  const S2 = { beq: (a, b) => a === b, bne: (a, b) => a !== b, bneq: (a, b) => a !== b, blt: (a, b) => a < b, bge: (a, b) => a >= b, ble: (a, b) => a <= b, bgt: (a, b) => a > b };
  const S1 = { beqz: a => a === 0, bnez: a => a !== 0, bneqz: a => a !== 0, bnz: a => a !== 0 };
  const canon = r => { r = r.toLowerCase().replace('$', ''); return r === 'zero' || r === 'r0' ? 'x0' : r; };
  const esReg = s => REG.test(s);

  /** programa(texto) → {instr, etiquetas}. Lanza Error con el número de línea si algo no se entiende. */
  m.programa = function (texto) {
    const instr = [], etiquetas = {};
    String(texto).split('\n').forEach((lin, k) => {
      let s = lin.replace(/\/\/.*$/, '').replace(/#(?!-?\d).*$/, '').replace(/;.*$/, '').trim();
      const mal = t => { throw new Error(`Línea ${k + 1}: ${t}`); };
      let e;
      while ((e = s.match(/^([A-Za-z_][\w.]*)\s*:\s*/))) { etiquetas[e[1].toLowerCase()] = instr.length; s = s.slice(e[0].length); }
      if (!s) return;
      const op = s.split(/\s/)[0].toLowerCase(), resto = s.slice(op.length).trim();
      const ins = { i: instr.length, op, texto: s.replace(/\s+/g, ' '), dest: null, fuentes: [], linea: k + 1 };
      const reg = t => { if (t == null || !esReg(t)) mal(`esperaba un registro y encuentro «${t || 'nada'}»`); return canon(t); };
      const oper = t => { if (t == null) mal(`a «${op}» le falta un operando`); if (esReg(t)) return { r: canon(t) }; const v = Number(t.replace('#', '')); if (Number.isNaN(v)) mal(`no entiendo el operando «${t}»`); return { v }; };
      if (CARGA.test(op) || ALM.test(op)) {
        ins.clase = CARGA.test(op) ? 'carga' : 'alm';
        const q = resto.match(/^(\S+?)[\s,]+(.*)$/); if (!q) mal(`a «${op}» le falta la dirección`);
        const r = reg(q[1]), d = q[2].replace(/\s/g, '');
        let mm = d.match(/^(-?\d*)\((\$?\w+)\)$/);
        if (!mm) { const z = d.match(/^\((-?\d+)\)(\$?\w+)$/); if (z) mm = [z[0], z[1], z[2]]; }
        if (mm) { ins.base = reg(mm[2]); ins.desp = Number(mm[1] || 0); } else if (/^[A-Za-z_]\w*$/.test(d) && !esReg(d)) ins.simbolo = d; else if (/^-?\d+$/.test(d)) { ins.desp = Number(d); } else mal(`no entiendo la dirección «${q[2]}»`);
        if (ins.clase === 'carga') ins.dest = r; else { ins.dato = r; ins.fuentes.push(r); }
        if (ins.base) ins.fuentes.push(ins.base);
      } else {
        const a = resto.split(/[\s,]+/).filter(Boolean);
        const f = FN.find(x => x[0].test(op));
        if (f) { ins.clase = f[1]; ins.dest = reg(a[0]); ins.o1 = oper(a[1]); ins.o2 = oper(a[2]); ins.fn = f[2]; if (a.length > 3) mal('sobran operandos'); }
        else if (/^(li|la|mv|move|fmv\.d|lui)$/.test(op)) { ins.clase = 'sum'; ins.dest = reg(a[0]); if (a[1] == null) mal(`a «${op}» le falta un operando`); ins.o1 = esReg(a[1]) || !Number.isNaN(Number(a[1].replace('#', ''))) ? oper(a[1]) : { v: 1000 }; ins.o2 = { v: 0 }; ins.fn = x => x; }
        else if (op in S2) { ins.clase = 'salto'; ins.o1 = oper(a[0]); ins.o2 = oper(a[1]); ins.cond = S2[op]; ins.destino = a[2]; if (!a[2]) mal('al salto le falta la etiqueta'); }
        else if (op in S1) { ins.clase = 'salto'; ins.o1 = oper(a[0]); ins.o2 = { v: 0 }; ins.cond = S1[op]; ins.destino = a[1]; if (!a[1]) mal('al salto le falta la etiqueta'); }
        else if (/^(j|b)$/.test(op)) { ins.clase = 'salto'; ins.o1 = { v: 0 }; ins.o2 = { v: 0 }; ins.cond = () => true; ins.destino = a[0]; ins.siempre = true; if (!a[0]) mal('al salto le falta la etiqueta'); }
        else if (op === 'nop') ins.clase = 'nop';
        else mal(`no conozco la instrucción «${op}»`);
        for (const o of [ins.o1, ins.o2]) if (o && o.r) ins.fuentes.push(o.r);
      }
      ins.fp = /^f\d/.test(ins.dest || ins.dato || ins.fuentes[0] || '');
      ins.fuentes = [...new Set(ins.fuentes)].filter(r => r !== 'x0');
      if (ins.dest === 'x0') ins.dest = null;
      instr.push(ins);
    });
    if (!instr.length) throw new Error('Escribe al menos una instrucción.');
    if (instr.length > 40) throw new Error('Como máximo 40 instrucciones.');
    return { instr, etiquetas };
  };

  /** Lee «x5=3, f2=1,5; M[36]=7» */
  m.valores = function (s) {
    const regs = {}, mem = {};
    for (const p of String(s || '').split(/[;\n]|,(?=\s*[A-Za-z$])/)) {
      if (!p.trim()) continue;
      const q = p.trim().match(/^(M\[(-?\d+)\]|\$?\w+)\s*=\s*(-?[\d.,]+)$/i), v = q && Number(q[3].replace(',', '.'));
      if (!q || Number.isNaN(v) || (!q[2] && !esReg(q[1]))) throw new Error(`Valores iniciales: no entiendo «${p.trim()}». Ejemplo: x5=3; M[36]=7`);
      if (q[2]) mem[q[2]] = v; else regs[canon(q[1])] = v;
    }
    return { regs, mem };
  };

  /** Ejecuta y devuelve la traza real. salto: 'calcular' | 'si' | 'no'. Si no se indica valor, rN y fN empiezan valiendo N y M[d] vale d. */
  m.ejecutar = function (prog, op = {}) {
    const { regs = {}, mem = {} } = op.valores || {}, R = { ...regs }, M = { ...mem }, max = op.max || 80, vueltas = op.vueltas || 1, ran = op.ranuras || 0;
    const lee = r => r === 'x0' ? 0 : r in R ? R[r] : Number((r.match(/\d+$/) || [0])[0]);
    const val = o => o.r ? lee(o.r) : o.v;
    const simb = {}; const traza = []; const veces = {};
    let pc = 0, pend = null;
    while (pc < prog.instr.length && traza.length < max) {
      const s = prog.instr[pc], d = { ...s, n: traza.length, pc }; let sig = pc + 1;
      if (s.clase === 'carga' || s.clase === 'alm') {
        d.dir = s.simbolo ? (simb[s.simbolo] = simb[s.simbolo] || 1000 + 8 * Object.keys(simb).length) : (s.base ? lee(s.base) : 0) + (s.desp || 0);
        if (s.clase === 'carga') { d.valor = d.dir in M ? M[d.dir] : d.dir; } else { d.valor = lee(s.dato); M[d.dir] = d.valor; }
      } else if (s.fn) { d.v1 = val(s.o1); d.v2 = val(s.o2); d.valor = s.fn(d.v1, d.v2, s.fp); }
      else if (s.clase === 'salto') {
        const real = s.cond(val(s.o1), val(s.o2)), dest = prog.etiquetas[String(s.destino).toLowerCase()];
        d.fuera = dest == null; d.pcDestino = dest == null ? prog.instr.length : dest;
        veces[pc] = (veces[pc] || 0) + 1;
        const atras = !d.fuera && dest <= pc;
        d.tomado = s.siempre ? true : op.salto === 'si' ? true : op.salto === 'no' ? false : real;
        if (atras && op.salto !== 'no' && veces[pc] >= vueltas) { d.tomado = false; d.corte = true; }
        if (pend) throw new Error(`«${s.texto}» está en la ranura de retraso de otro salto. Pon ahí una instrucción normal o un nop.`);
        if (d.tomado) { if (ran && pc + ran >= prog.instr.length) throw new Error(`Detrás de «${s.texto}» hacen falta ${ran} ${ran === 1 ? 'instrucción' : 'instrucciones'} para la ranura de retraso. Rellena con nop.`); if (ran) pend = { faltan: ran, pc: d.pcDestino }; else sig = d.pcDestino; }
      }
      if (s.dest) R[s.dest] = d.valor;
      traza.push(d);
      if (pend && s.clase !== 'salto') { if (--pend.faltan === 0) { sig = pend.pc; pend = null; } }
      pc = sig;
    }
    return { traza, recortada: pc < prog.instr.length, regs: R };
  };

  /** Operandos tal como se escriben, sin quitar repetidos ni x0: ['r5','r5'], ['x0','x2'], ['r3','#4'] */
  m.operandos = s => s.clase === 'carga' ? [s.base].filter(Boolean) : s.clase === 'alm' ? [s.dato, s.base].filter(Boolean) : /^(li|la|mv|move)$/.test(s.op) ? [s.o1.r || '#' + s.o1.v] : [s.o1, s.o2].filter(Boolean).map(o => o.r || '#' + o.v);
  /** Etiquetas a las que se salta y que no existen en el programa */
  m.sinEtiqueta = p => [...new Set(p.instr.filter(x => x.clase === 'salto' && !(String(x.destino).toLowerCase() in p.etiquetas)).map(x => x.destino))];

  /** Dependencias entre instrucciones cercanas: RAW, WAR y WAW, cada una con la instrucción más próxima */
  m.dependencias = function (ins) {
    const out = [];
    ins.forEach((b, j) => {
      for (const r of b.fuentes) for (let i = j - 1; i >= 0; i--) if (ins[i].dest === r) { out.push({ tipo: 'RAW', de: i, a: j, reg: r }); break; }
      if (b.dest) {
        for (let i = j - 1; i >= 0; i--) { if (ins[i].fuentes.includes(b.dest)) out.push({ tipo: 'WAR', de: i, a: j, reg: b.dest }); if (ins[i].dest === b.dest) { out.push({ tipo: 'WAW', de: i, a: j, reg: b.dest }); break; } }
      }
    });
    return out;
  };
  m.canon = canon;
})(typeof globalThis !== 'undefined' ? globalThis : this);
