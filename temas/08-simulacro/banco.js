/* Las 48 cuestiones de los cuatro exámenes, resumidas con palabras propias.
   Lo que pedía escribir C/C++ se ha convertido en leer, elegir o completar, con la misma puntuación.
   Las cifras salen de los motores de las otras webs. Las soluciones y los avisos se toman de sus ejercicios
   cuando encajan tal cual, así una corrección allí llega también aquí.
   Las cuestiones de cálculo son funciones con parámetros: las usan el examen real y la mezcla. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, m = AE.m, f = AE.fmt;
  const B = AE.banco08 = {};
  const T = () => m.t02, mp = () => m.mp, E = () => m.ex08;

  B.WEBS = { '02': '02-rendimiento', '03': '03-cpu', '04': '04-cache', '05': '05-multiprocesadores', '06': '06-infraestructuras', '07': '07-laboratorios' };
  B.NOMBRE_WEB = { '02': 'Rendimiento y energía', '03': 'CPU', '04': 'Memoria caché', '05': 'Multiprocesadores', '06': 'Infraestructuras', '07': 'Laboratorios' };

  /* ── ejercicios de las otras webs ── */
  const memo = {};
  const fuentes = web => memo[web] || (memo[web] = AE['ejercicios' + web]());
  /** El ejercicio «id» de la web «web». Si desaparece, falla a la vista. */
  B.fuente = (web, id) => { const e = fuentes(web).find(x => x.id === id); if (!e) throw new Error(`Falta el ejercicio ${id} en la web ${web}.`); return e; };
  /** Copia de una casilla de otra web, buscada por su etiqueta */
  const casilla = (web, id, etiqueta, cambios) => {
    const c = (B.fuente(web, id).campos || []).find(x => x.t === etiqueta);
    if (!c) throw new Error(`Falta la casilla «${etiqueta}» en ${id} (web ${web}).`);
    return { ...c, ...cambios };
  };

  /* ── piezas ── */
  const pre = t => () => h('pre', t);
  const tab = (cab, filas, num) => () => AE.tabla(cab, filas, { num });
  /** Elegir: la primera opción es la correcta (luego se barajan) */
  const sel = (t, bien, malas, mas) => ({ t, r: bien, op: [bien, ...malas].map(x => [x, x]), ...mas });
  /** Elegir entre valores con orden propio (I, S, M…): no se baraja */
  const fijo = (t, ops, r, mas) => ({ t, r, op: ops.map(x => [x, x]), orden: true, ...mas });
  const num = (t, r, mas) => ({ t, r: Math.round(r * 1e9) / 1e9, ...mas });
  const tasa = (t, r, mas) => ({ t, r, tasa: true, ...mas });
  /** «Di N»: N desplegables con las mismas opciones; vale cualquiera de las buenas, sin repetir */
  const conjunto = (nombre, t, n, buenas, malas, mas) => Array.from({ length: n }, (_, i) => ({ t: `${t} ${i + 1}`, r: buenas, conj: nombre, op: [...buenas, ...malas].sort().map(x => [x, x]), ...mas }));
  const parte = (puntos, campos, t) => ({ puntos, campos, t });
  const delaFuente = (web, id) => ({ sol: () => B.fuente(web, id).sol, aviso: () => B.fuente(web, id).aviso, web, ej: id });
  const propia = (web, sol, mas) => ({ web, sol: () => sol, aviso: () => (mas && mas.aviso) || '', ej: mas && mas.ej, teoria: !(mas && mas.ej) });

  /* ═════════════ cuestiones de cálculo, con parámetros ═════════════ */

  /* Detenciones y profundidad */
  B.qDetenc = ({ k = 20, a = 40, b = 20 } = {}) => {
    const pen = a / 100 * 2 + b / 100, S = m.speedupProf(k, pen);
    return {
      titulo: 'Detenciones y aceleración', cat: 'calc', puntos: .5,
      enun: [`Un procesador segmentado tiene ${k} etapas. En un programa, el ${a} % de las instrucciones tiene 2 ciclos de detención y otro ${b} % tiene 1. El resto no tiene ninguna.`, 'No cuentes el sobrecoste de los registros. ¿Qué aceleración hay frente a la versión sin segmentar?'],
      partes: [parte(.5, [num('Detenciones por instrucción (media)', pen), num('Aceleración', S)])],
      ...propia('03', [`Detenciones: ${f(a / 100, 2)} · 2 + ${f(b / 100, 2)} · 1 = **${f(pen, 2)}** por instrucción.`, `S = etapas / (1 + detenciones) = ${k} / ${f(1 + pen, 2)} = **${f(S, 3)}**.`], { ej: 'ene25c3' }),
    };
  };

  /* Disponibilidad y ventas perdidas */
  B.qVentas = ({ fit = 240000, mttr = 24, ventas = 5e6 } = {}, orig) => {
    const mttf = T().mttfDeFit(fit), A = T().disponibilidad(mttf, mttr), coste = T().costeCaida(A, ventas);
    // las ventas admiten un 0,5 %: es lo que se mueve el resultado al redondear A. La disponibilidad, como una tasa: «99,427» vale
    const c3 = orig ? casilla('02', 'ene25p1', 'Ventas perdidas al año', { w: 2, tol: .005 }) : num('Ventas perdidas al año', coste, { u: '€', tol: .005, w: 2 });
    const horas = mttr === 24 ? 'un día' : mttr === 48 ? 'dos días' : `${mttr} horas`;
    return {
      titulo: 'Ventas perdidas por caídas del servidor', cat: 'numerico', puntos: 1,
      enun: [`El servidor de una tienda en línea falla con un FIT de ${f(fit, 0)}. Repararlo cuesta de media ${horas}.`, `Se venden ${f(ventas / 1e6, 2)} millones de euros al año, repartidos por igual en el tiempo. ¿Cuánto se deja de vender al año?`],
      partes: [parte(1, [orig ? casilla('02', 'ene25p1', 'MTTF') : num('MTTF', mttf, { u: 'horas', tol: .001 }), orig ? casilla('02', 'ene25p1', 'Disponibilidad (0,9… o en %)', { tasa: true }) : tasa('Disponibilidad (0,9… o en %)', A, { tol: .00005 }), c3])],
      ...(orig ? delaFuente('02', 'ene25p1') : propia('02', [`MTTF = 10⁹ / FIT = 10⁹ / ${f(fit, 0)} = **${f(mttf, 2)} h**.`, `A = MTTF / (MTTF + MTTR) = ${f(mttf, 2)} / ${f(mttf + mttr, 2)} = **${f(A, 6)}**.`, `Ventas perdidas = ${f(ventas, 0)} · (1 − A) = **${f(coste, 0)} €**. No redondees A antes de restar.`], { ej: 'ene25p1' })),
    };
  };

  /* Amdahl con varias partes */
  B.qAmdahl = ({ n0 = 4, n1 = 16, pp = 95, num: fn = 1, den: fd = 3, vel = .5 } = {}, orig) => {
    const fp = pp * fn / fd;
    const r = T().partes([{ t: 'sec', p: 100 - pp, par: false, vel: 1 }, { t: 'resto', p: pp - fp, par: true, vel: 1 }, { t: 'fp', p: fp, par: true, vel }], n0, n1);
    const k = n1 / n0, lento = vel < 1;
    const parteFr = fd === 3 && fn === 1 ? 'un tercio' : fd === 2 ? 'la mitad' : fd === 4 ? 'una cuarta parte' : 'una quinta parte';
    return {
      titulo: 'Más núcleos y otra coma flotante', cat: 'numerico', puntos: 1,
      enun: [`Una aplicación se ejecuta en ${n0} núcleos. Pasa el ${pp} % del tiempo en una parte paralela y el ${100 - pp} % en una secuencial.`, `Dentro de la parte paralela, ${parteFr} del tiempo son operaciones de coma flotante. La parte secuencial no tiene coma flotante.`, `Se quiere pasar a una máquina con ${n1} núcleos, donde las operaciones de coma flotante son ${f(lento ? 1 / vel : vel)} veces más ${lento ? 'lentas' : 'rápidas'}. ¿Qué aceleración se consigue?`],
      partes: [parte(1, [num('Aceleración de la parte paralela sin coma flotante', k), num('Aceleración de la coma flotante paralela', k * vel), num('Aceleración global', r.S, { tol: .005, w: 2 })])],
      ...(orig ? delaFuente('02', 'jun25p1') : propia('02', [`Fracciones del tiempo: ${f((100 - pp) / 100, 3)} secuencial, ${f((pp - fp) / 100, 3)} paralela sin coma flotante y ${f(fp / 100, 3)} de coma flotante.`, `La primera no cambia. La segunda va ${f(k)} veces más rápida y la tercera, ${f(k)} · ${f(vel, 3)} = **${f(k * vel, 3)}**.`, `S = 1 / (${f((100 - pp) / 100, 3)} + ${f((pp - fp) / 100, 3)}/${f(k)} + ${f(fp / 100, 3)}/${f(k * vel, 3)}) = **${f(r.S, 3)}**.`], { ej: 'jun25p1' })),
    };
  };

  /* CPI por clases y Amdahl */
  B.qCPI = ({ ic = 25e9, t = 30, ghz = 5, p1 = 20, c1 = 6, p2 = 5, c2 = 20, nuevo = 5 } = {}, orig) => {
    const cpi = T().cpiMedido(t, ghz * 1e9, ic), resto = T().cpiResto(cpi, [{ pct: p1, cpi: c1 }, { pct: p2, cpi: c2 }]);
    const r = T().acelerarClase([{ t: 's', pct: p1, cpi: c1 }, { t: 'a', pct: p2, cpi: c2 }, { t: 'r', pct: resto.pct, cpi: resto.cpi }], 1, c2 / nuevo, { ic, f: ghz * 1e9 });
    return {
      titulo: 'CPI por clases de instrucción', cat: 'numerico', puntos: 1,
      enun: [`Un programa ejecuta ${f(ic / 1e9, 0)} mil millones de instrucciones en ${f(t)} s, a ${f(ghz)} GHz.`, `El ${p1} % son operaciones de coma flotante simples (CPI ${f(c1)}) y el ${p2} %, avanzadas (CPI ${f(c2)}).`, `1. ¿Cuál es el CPI medio de las instrucciones que no son de coma flotante?\n2. Si las avanzadas bajan a CPI ${f(nuevo)}, ¿qué aceleración global se consigue?`],
      partes: [parte(.5, [num('CPI de las instrucciones que no son de coma flotante', resto.cpi)], '1.'), parte(.5, [num('Aceleración global', r.S, { tol: .005 })], '2.')],
      ...(orig ? delaFuente('02', 'ene26c7') : propia('02', [`CPI medio = tiempo · f / IC = ${f(t)} · ${f(ghz)}·10⁹ / ${f(ic / 1e9, 0)}·10⁹ = **${f(cpi, 3)}**.`, `${f(cpi, 3)} = ${f(p1 / 100)} · ${f(c1)} + ${f(p2 / 100)} · ${f(c2)} + ${f(resto.pct / 100)} · x, de donde x = **${f(resto.cpi, 3)}**.`, `CPI nuevo = ${f(r.nueva.cpi, 3)}. S = ${f(cpi, 3)} / ${f(r.nueva.cpi, 3)} = **${f(r.S, 3)}**.`, `Con Amdahl: las avanzadas son el ${f(100 * r.fracT, 1)} % del **tiempo** y mejoran ${f(c2 / nuevo, 2)} veces.`], { ej: 'ene26c7' })),
    };
  };

  /* Ahorro de tiempo al acelerar una clase */
  B.qAhorro = ({ ls = 20, fp = 15, ent = 40, cpi = 1.5, ghz = 2, ic = 2e6, k = 3 } = {}, orig) => {
    const salto = 100 - ls - fp - ent;
    const r = T().acelerarClase([['l', ls], ['f', fp], ['e', ent], ['s', salto]].map(([n, pct]) => ({ t: n, pct, cpi })), 2, k, { ic, f: ghz * 1e9 });
    const de = (t, v, et) => orig ? casilla('02', 'jun26c4', et, { t }) : num(t, v, { u: 'ms' });
    return {
      titulo: 'Acelerar la aritmética entera', cat: 'calc', puntos: .5,
      enun: [`Las cargas y almacenamientos son el ${ls} % de las instrucciones; la coma flotante, el ${fp} %; la aritmética entera, el ${ent} %; el resto son saltos.`, `El programa va a ${f(cpi)} CPI de media, a ${f(ghz)} GHz, y ejecuta ${f(ic / 1e6)} ${ic === 1e6 ? 'millón' : 'millones'} de instrucciones.`, `¿Cuánto tiempo se ahorra si la aritmética entera va ${k} veces más rápida?`],
      partes: [parte(.5, [de('Tiempo original', r.base.t * 1000, 'Tiempo original'), de('Tiempo nuevo', r.nueva.t * 1000, 'Tiempo nuevo'), { ...de('Tiempo ahorrado', r.ahorro * 1000, 'Tiempo ahorrado'), w: 2 }])],
      ...(orig ? delaFuente('02', 'jun26c4') : propia('02', [`t = ${f(ic / 1e6)}·10⁶ · ${f(cpi)} / ${f(ghz)}·10⁹ = **${f(r.base.t * 1000, 4)} ms**.`, `Solo se puede suponer el mismo CPI en todas las clases: la entera es el ${ent} % del tiempo.`, `S = 1 / (${f(1 - ent / 100)} + ${f(ent / 100)}/${k}) = ${f(r.S, 3)}. Tiempo nuevo **${f(r.nueva.t * 1000, 4)} ms**.`, `Ahorro: **${f(r.ahorro * 1000, 4)} ms**.`], { ej: 'jun26c4' })),
    };
  };

  /* Salida de lscpu */
  B.qLscpu = ({ socks = 2, cores = 28, l1 = 49152, l2 = 1310720, conj = 64, vias2 = 20, bits = 46 } = {}, orig) => {
    const n = socks * cores, v1 = l1 / 64 / conj, g2 = m.geometria({ tam: l2, linea: 64, vias: vias2 }), bt = m.partir(0, g2, bits).bt;
    return {
      titulo: 'Leer la salida de lscpu', cat: 'calc', puntos: .5,
      enun: ['Parte de lo que dice `lscpu` en un nodo de un clúster:', pre(`CPU(s):                    ${2 * n}\nHilo(s) por núcleo:        2\nNúcleo(s) por «socket»:    ${cores}\n«Socket(s)»:               ${socks}\nTamaños de dirección:      ${bits} bits físicos, 57 virtuales\nCaché L1d:                 ${n * l1} B (${n} instancias)\nCaché L2:                  ${n * l2} B (${n} instancias)`), `Las líneas son de 64 B. Cada caché L1d tiene ${conj} conjuntos. Cada L2 es asociativa de ${vias2} vías.`],
      partes: [parte(.5, [num('1. Núcleos físicos', n), num('2. Núcleos lógicos', 2 * n), num('3. Vías de cada L1d', v1), num('4. Bits de etiqueta de L2 (direcciones físicas)', bt)])],
      ...(orig ? delaFuente('04', 'ene26c1') : propia('04', [`Físicos: ${cores} · ${socks} = **${n}**. Lógicos: **${2 * n}**.`, `L1d: ${n * l1} / ${n} = ${l1} B = ${l1 / 64} líneas. Entre ${conj} conjuntos, **${v1} vías**.`, `L2: ${l2} B = ${l2 / 64} líneas. Entre ${vias2} vías, ${g2.conj} conjuntos: ${g2.bi} bits de índice.`, `Etiqueta: ${bits} − ${g2.bi} − 6 = **${bt} bits**.`], { ej: 'ene26c1' })),
    };
  };

  /* Bits de etiqueta */
  B.qTags = ({ t1 = 32, v1 = 8, t2 = 1024, v2 = 16, linea = 64, bits = 40 } = {}, orig) => {
    const g1 = m.geometria({ tam: t1 * 1024, linea, vias: v1 }), g2 = m.geometria({ tam: t2 * 1024, linea, vias: v2 });
    const b1 = m.partir(0, g1, bits).bt, b2 = m.partir(0, g2, bits).bt;
    const mb = t => t >= 1024 ? `${f(t / 1024)} MB` : `${t} KB`;
    return {
      titulo: 'Bits de etiqueta en L1 y L2', cat: 'calc', puntos: .5,
      enun: [`L1 de datos: ${mb(t1)}, asociativa de ${v1} vías, líneas de ${linea} B.\nL2: ${mb(t2)}, asociativa de ${v2} vías, líneas de ${linea} B.`, `Las direcciones de memoria principal son de ${bits} bits. ¿Cuántos bits de etiqueta usa cada caché?`],
      partes: [parte(.5, [num('Bits de etiqueta en L1D', b1), num('Bits de etiqueta en L2', b2)])],
      ...(orig ? delaFuente('04', 'jun26c8') : propia('04', [`Desplazamiento: ${g1.bd} bits en las dos.`, `L1: ${mb(t1)} / (${v1} · ${linea} B) = ${g1.conj} conjuntos, ${g1.bi} bits. Etiqueta ${bits} − ${g1.bi} − ${g1.bd} = **${b1}**.`, `L2: ${g2.conj} conjuntos, ${g2.bi} bits. Etiqueta ${bits} − ${g2.bi} − ${g2.bd} = **${b2}**.`], { ej: 'jun26c8' })),
    };
  };

  const porBucle = r => tab(['Bucle', 'Accesos', 'Fallos L1', 'Accesos a L2', 'Fallos L2'], r.bucles.map((x, i) => [i + 1, f(x.acc), f(x.f1), f(x.acc2), f(x.f2)]), [1, 2, 3, 4]);
  const fr = (a, b) => m.fraccion(a, b);

  /* Dos recorridos de un array de estructuras */
  const CAMPOS = ['px', 'py', 'pz', 'masa', 'vx', 'vy', 'vz', 'carga'];
  B.casoAoS = ({ N = 2048, campos = 4, kb = 32, leidos = 3, l2 = 64, primeros = 1, kb2 = 1024 } = {}) => {
    const nom = campos === 2 ? ['px', 'masa'] : CAMPOS.slice(0, campos), uno = ['masa', ...nom.filter(x => x !== 'masa').slice(0, primeros - 1)], otros = nom.filter(x => !uno.includes(x)).slice(0, leidos);
    const L1 = { tam: kb * 1024, vias: 8, linea: 64 }, L2 = { tam: kb2 * 1024, vias: 16, linea: l2 };
    const lee = xs => xs.map(x => 'R nube.' + x).join(', ');
    return { nom, uno, otros, r: m.recorre(m.patron('nube ' + nom.map(x => x + ':8').join(' '), `${lee(uno)}\n${lee(otros)}`), { N, L1, L2 }), L1, N };
  };
  B.qAoS = (p = {}, orig) => {
    const { N = 2048, campos = 4, kb = 32, l2 = 64, kb2 = 1024 } = p;
    const c = orig ? { nom: CAMPOS.slice(0, 4), uno: ['masa'], otros: ['px', 'py', 'pz'], r: m.caso('ene8') } : B.casoAoS(p), r = c.r;
    const cod = `constexpr int N = ${N};\nstruct Particula {\n  double ${c.nom.join(', ')};\n};\nstd::array<Particula, N> nube;\n\ndouble media() {\n  double total = 0.0;\n  for (int i = 0; i < N; i++)\n    total += ${c.uno.map(x => 'nube[i].' + x).join(' + ')};\n  for (int i = 0; i < N; i++)\n    total += ${c.otros.map(x => 'nube[i].' + x).join('\n           + ')};\n  return total / N;\n}`;
    const t1 = fr(r.total.f1, r.total.acc), t2 = fr(r.total.f2, r.total.acc2), tg = fr(r.total.f2, r.total.acc);
    return {
      titulo: 'Tasas de fallo al recorrer un array de estructuras', cat: 'cache', puntos: 1,
      enun: [`L1 de datos: ${kb} KB, 8 vías (${kb * 2} conjuntos), líneas de 64 B. L2: ${kb2 >= 1024 ? kb2 / 1024 + ' MB' : kb2 + ' KB'}, 16 vías (${kb2 * 1024 / (16 * l2)} conjuntos), líneas de ${l2} B. Reemplazo LRU.`, '`total` e `i` están en registros. El array empieza al principio de una línea y las cachés están vacías.', pre(cod), 'Calcula las tasas de fallo. La de L2 es la local (sobre los accesos que llegan a L2).'],
      partes: [parte(1, [tasa('Tasa de fallos de L1D', r.m1), tasa('Tasa de fallos de L2 (local)', r.m2), tasa('Tasa de fallos global', r.mg)])],
      ...(orig ? delaFuente('04', 'ene26c8') : propia('04', [`Cada elemento ocupa ${campos * 8} B y en una línea de 64 B hay ${64 / (campos * 8)}. El array mide ${N * campos * 8 / 1024} KB y la L1, ${kb} KB.`, porBucle(r), N * campos * 8 > kb * 1024 ? 'El array no cabe en L1: el segundo bucle vuelve a fallar en cada línea.' : 'El array cabe en L1: el segundo bucle acierta siempre.', l2 > 64 ? `La línea de L2 (${l2} B) trae dos líneas de L1: en una pasada, uno de cada dos accesos a L2 acierta.` : '', N * campos * 8 > kb2 * 1024 ? 'El array tampoco cabe en L2: el segundo bucle tampoco encuentra allí lo del primero.' : '', `L1 = ${r.total.f1} / ${r.total.acc} = **${t1}**.`, `L2 = ${r.total.f2} / ${r.total.acc2} = **${t2}**. Global = **${tg}**.`], { ej: 'ene26c8' })),
    };
  };

  /* v[i] = v[i]*w[i] + z[i] en dos niveles */
  B.casoTres = ({ N = 1024, fuentes: k = 3, elem = 8, l1 = 64, l2 = 64 } = {}) => {
    const nom = ['v', 'w', 'z', 'u'].slice(0, k);
    return { nom, r: m.recorre(m.patron(nom.map((x, i) => `${x} ${elem} @0x${i + 1}000000`).join('\n'), [...nom.map(x => 'R ' + x), 'W v'].join(', ')), { N, L1: { tam: 32768, vias: 8, linea: l1 }, L2: { tam: 1048576, vias: 16, linea: l2 } }) };
  };
  B.qTres = (p = {}, orig) => {
    const { N = 1024, fuentes: k = 3, elem = 8, l1 = 64, l2 = 64 } = p;
    const c = orig ? { nom: ['muestra', 'ganancia', 'ajuste'], r: m.caso('jun9') } : B.casoTres(p), r = c.r;
    const tipo = elem === 8 ? 'double' : 'float';
    const [v0, v1, v2, v3] = c.nom;
    const expr = k === 2 ? `${v0}[i] * ${v1}[i]` : k === 3 ? `${v0}[i] * ${v1}[i] + ${v2}[i]` : `${v0}[i] * ${v1}[i] + ${v2}[i] * ${v3}[i]`;
    const params = c.nom.map((x, i) => `std::array<${tipo}, N> ${i ? 'const ' : ''}& ${x}`).join(',\n       ');
    return {
      titulo: 'Tasas de fallo con varios arrays', cat: 'cache', puntos: 1,
      enun: [`L1 de datos: 32 KB, 8 vías, líneas de ${l1} B. L2: 1 MB, 16 vías, líneas de ${l2} B. Las dos son LRU y de post-escritura.`, pre(`constexpr int N = ${N};\n\nvoid f(${params}) {\n  for (int i = 0; i < N; ++i) { ${v0}[i] = ${expr}; }\n}`), `Solo cuentan los accesos a los arrays: en cada iteración se leen ${c.nom.map(x => x + '[i]').join(', ')} (por ese orden) y se escribe ${v0}[i]. Cada array empieza en una dirección con los 24 bits inferiores a 0 y las cachés están vacías.`, 'La tasa de L2 es la local.'],
      partes: [parte(1, orig
        ? [tasa('Tasa de fallos de L1D', r.m1), tasa('Tasa de fallos de L2 (local)', r.m2, { oficial: .25 }), tasa('Tasa de fallos global', r.mg, { oficial: 3 / 128 })]
        : [tasa('Tasa de fallos de L1D', r.m1), tasa('Tasa de fallos de L2 (local)', r.m2), tasa('Tasa de fallos global', r.mg)])],
      ...(orig ? delaFuente('04', 'jun26c9') : propia('04', [`Los arrays no se estorban: hay ${k} y las cachés tienen más vías. En L1 cada array falla una vez por línea (${l1 / elem} elementos).`, porBucle(r), `L1 = **${fr(r.total.f1, r.total.acc)}**.`, l2 > l1 ? `La línea de L2 (${l2} B) es el doble que la de L1: de cada dos fallos de L1, el segundo ya está en L2. L2 = **${fr(r.total.f2, r.total.acc2)}**.` : `A L2 solo llegan líneas que no habían pasado por ella: L2 = **${fr(r.total.f2, r.total.acc2)}**.`, `Global = **${fr(r.total.f2, r.total.acc)}**.`], { ej: 'jun26c9' })),
    };
  };

  /* ── cronogramas ── */
  /** De las filas del segmentado a la plantilla que se rellena. Una celda cancelada admite X o vacía. */
  function celdas(filas) {
    const sol = {}, opc = {}, esp = {};
    filas.forEach((fila, i) => {
      for (const c in fila.celdas) {
        const k = fila.celdas[c], clave = `${i},${c}`;
        if (k.x === 'Cancel') opc[clave] = ['X'];
        else { sol[clave] = k.x; if (k.x === '-') esp[clave] = k.e; if (fila.mala && k.x === '-') opc[clave] = ['X']; }
      }
    });
    return { sol, opc, esp };
  }

  /* Salto no tomado y tomado, con adelantamiento */
  B.prog26 = ({ rs = ['x10', 'x5', 'x6', 'x11', 'x12', 'x7', 'x13', 'x14'], alu = 'sub', usaCarga = true, br = 'beq', sig = 'or' } = {}) => {
    const [a, b, c, d, e, q, o, z] = rs;
    return [`add ${a}, ${b}, ${c}`, `ld ${d}, 0(${a})`, `${alu} ${e}, ${usaCarga ? d : b}, ${q}`, `${br} ${e}, x0, final`, `${sig} ${o}, ${a}, ${d}`, `final: addi ${z}, x0, 1`].join('\n');
  };
  B.qCrono26 = (p = {}, orig) => {
    const { memL = 2 } = p, texto = orig ? AE.sims03.prog.E26 : B.prog26(p), prog = m.programa(texto), N = 19;
    const rs = [false, true].map(toma => m.segmentado(prog, { memL, memE: memL, salto: toma ? 'si' : 'no' }));
    const nombres = prog.instr.map((x, i) => `I${i + 1}`);
    const plantilla = r => ({ filas: r.filas.map((x, i) => `${nombres[i]}  ${x.texto}`), n: N, dadas: [0], sol: [celdas(r.filas).sol], opc: celdas(r.filas).opc, esp: celdas(r.filas).esp, motor: r });
    return {
      titulo: 'Cronogramas con salto no tomado y tomado', cat: 'ilp', puntos: 1,
      enun: [pre(texto.split('\n').map((l, i) => `${(/^final:/.test(l) ? l : '       ' + l).padEnd(30)} # I${i + 1}`).join('\n')), `Pipeline de 5 etapas con adelantamiento. La caché de instrucciones responde en 1 ciclo y la de datos, en ${memL}.`, 'El destino y el sentido del salto se calculan en la etapa de decodificación. Todos los saltos se predicen como no tomados.', 'Escribe la etapa en cada ciclo (IF, ID, EX, M, WB). En las esperas, un guion (-) o la etapa repetida. Una instrucción anulada acaba en X.'],
      partes: [{ puntos: .5, t: 'a) El salto no se toma.', crono: plantilla(rs[0]) }, { puntos: .5, t: 'b) El salto se toma.', crono: plantilla(rs[1]) }],
      ...(orig ? delaFuente('03', 'ene26c10') : propia('03', ['No tomado:', () => AE.crono(rs[0].filas, { n: rs[0].n }), 'Tomado:', () => AE.crono(rs[1].filas, { n: rs[1].n }), `\`ld\` ocupa M durante ${memL} ciclo${memL > 1 ? 's' : ''}. El salto se decide en ID, así que necesita su registro antes que una operación normal.`], { ej: 'ene26c10' })),
    };
  };

  /* Un bucle completo, sin y con adelantamiento */
  B.prog25 = ({ a = 'add', b = 'mul' } = {}) => ['li x1, 0', 'loop: lw x2, 1000(x1)', 'lw x3, 2000(x1)', `${a} x3, x2, x3`, 'lw x4, 3000(x1)', `${b} x4, x3, x4`, 'sw x4, 4000(x1)', 'addi x1, x1, 4', 'bne x1, 800, loop'].join('\n');
  B.qCronoJ25 = (p = {}, orig) => {
    const { memL = 2, exSalto = 2 } = p, texto = orig ? AE.sims03.prog.J25 : B.prog25(p), N = 40;
    const base = { memL, memE: memL, exSalto, politica: 'si', vueltas: 2 };
    const lineas = texto.split('\n').map(l => l.replace(/^loop:\s*/, ''));
    const plantilla = adelanto => {
      const r = m.segmentado(m.programa(texto), { ...base, adelanto });
      const primera = r.filas.slice(0, 9), sig = r.filas[9], bne = primera[8];
      const c = celdas(primera), sol = c.sol, opc = c.opc, esp = c.esp;
      // I9: la instrucción que va detrás de bne se puede captar antes de saber el destino. No puntúa ni resta.
      const ciclos = Object.keys(bne.celdas).map(Number), ini = Math.min(...ciclos) + 1, finID = Math.min(...ciclos.filter(k => bne.celdas[k].x === 'EX')) - 1;
      for (let k = ini; k <= finID + 1; k++) opc[`9,${k}`] = k === ini ? ['IF', 'X'] : ['-', 'IF', 'X'];
      // segunda vuelta: el examen solo pide su captación; lo que se siga escribiendo no resta
      const cs = Object.keys(sig.celdas).map(Number).sort((x, y) => x - y), pIF = cs[0];
      sol[`10,${pIF}`] = 'IF';
      for (const k of cs.slice(1)) for (const d of [0, -1]) (opc[`10,${k + d}`] = opc[`10,${k + d}`] || []).push(sig.celdas[k].x, sig.celdas[k].e);
      const sols = [sol];
      if (orig && !adelanto) { // la tabla oficial capta la segunda vuelta un ciclo antes
        const of = { ...sol }; delete of[`10,${pIF}`]; of[`10,${pIF - 1}`] = 'IF'; sols.push(of);
      }
      return { filas: [...lineas.map((l, i) => `I${i}  ${l}`), 'I9  (la que sigue a bne)', `I1  ${lineas[1]} (2.ª vuelta)`], n: N, dadas: [0], libres: [9], sol: sols, opc, esp, motor: { filas: [...primera, { ...sig, texto: sig.texto + ' (2.ª vuelta)' }], n: Math.max(...primera.concat(sig).map(x => Math.max(...Object.keys(x.celdas).map(Number)))) }, fin: Math.max(...ciclos), segunda: pIF };
    };
    const A = plantilla(false), Bb = plantilla(true);
    return {
      titulo: 'Cronogramas de un bucle, sin y con adelantamiento', cat: 'crono2', puntos: 2,
      enun: [pre(texto.split('\n').map((l, i) => `${/^loop:/.test(l) ? 'loop: ' : '      '}${l.replace(/^loop:\s*/, '').padEnd(20)} # I${i}`).join('\n')), `Pipeline de 5 etapas (IF, ID, EX, M, WB). La memoria de datos necesita ${memL} ciclo${memL > 1 ? 's' : ''} y la captación, 1. Los saltos ${exSalto > 1 ? `necesitan ${exSalto} ciclos de EX` : 'necesitan 1 ciclo de EX'}; el resto de operaciones, 1.`, 'El destino y la condición del salto se conocen al final de ID. El salto se predice como tomado.', 'Rellena la primera vuelta del bucle y la captación de la segunda. En las esperas, un guion (-) o la etapa repetida. La fila I9 es la instrucción que va detrás de bne: no puntúa.'],
      partes: [{ puntos: 1, t: 'a) Sin envío adelantado.', crono: A }, { puntos: 1, t: 'b) Con envío adelantado.', crono: Bb }],
      ...(orig ? delaFuente('03', 'jun25p3') : propia('03', ['Sin adelantamiento:', () => AE.crono(A.motor.filas, { n: A.motor.n }), 'Con adelantamiento:', () => AE.crono(Bb.motor.filas, { n: Bb.motor.n }), `La segunda vuelta se capta en el ciclo ${A.segunda} sin adelantar y en el ${Bb.segunda} adelantando.`], { ej: 'jun25p3' })),
    };
  };

  /* ── bucles desenrollados ── */
  // El orden bueno solo depende de las latencias (no de los nombres ni del número de vueltas): se busca una vez.
  const ordenes = {};
  function planifica(clave, x, L) {
    if (ordenes[clave]) return m.costeOrden(x, ordenes[clave], L);
    const r = m.optimiza(x, L);
    ordenes[clave] = r.orden;
    return r;
  }
  B.bucle25 = ({ op1 = 'fadd.d', op2 = 'fmul.d', N = 100 } = {}) => `li x1, 0\nloop: fld f0, 1000(x1)\nfld f2, 2000(x1)\n${op1} f2, f0, f2\nfld f4, 3000(x1)\n${op2} f4, f2, f4\nfsd f4, 4000(x1)\naddi x1, x1, 8\nbne x1, ${8 * N}, loop`;
  const lista = r => () => h('pre', r.lineas.map(l => l.paradas ? `      <stall> x ${l.paradas}` : `${String(l.ciclo).padStart(3)}   ${l.texto}`).join('\n'));
  B.casoBucle25 = (p = {}) => {
    const { c = 4, o = 8, a = 6, N = 100 } = p, L = { cargaOp: c, cargaAlm: c, opOp: o, opAlm: a, ent: 0 };
    const texto = p.texto || B.bucle25(p), b = m.bucle(texto);
    const de = k => { const x = m.desenrolla(b, k, { dobles: true }); return k === 1 ? m.costeOrden(x, x.map(y => y.id), L) : planifica(`25/${k}/${c}/${o}/${a}`, x, L); };
    return { L, texto, N, uno: de(1), dos: de(2), cuatro: de(4), cinco: N % 5 === 0 ? de(5) : null };
  };
  B.qDesenrolla = (p = {}, orig) => {
    const { c = 4, o = 8, a = 6, N = 100 } = p;
    const x = B.casoBucle25(orig ? { texto: AE.sims03.prog.D25 } : p), ins = x.uno.lineas.filter(l => l.id != null);
    const tot = (r, k) => r.total * (N / k) + 1;
    const filasA = ins.map((l, i) => ({ t: l.texto, celdas: [num(`Ciclo de «${l.texto}»`, l.ciclo)] }));
    filasA.push({ t: 'Ciclos totales del código completo, con todas sus vueltas', celdas: [num('Ciclos totales', tot(x.uno, 1), { w: ins.length })] });
    const OFICIAL4 = 33, entre = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    return {
      titulo: 'Desenrollar con 16 registros dobles', cat: 'bucle2', puntos: 2.25,
      enun: [pre(x.texto.split('\n').map(l => /^loop:/.test(l) ? l : '      ' + l).join('\n')), `Hay 32 registros de simple precisión, que en doble forman 16 (f0, f2, …, f30). Todos se pueden usar en este trozo.`, `Entre una instrucción que produce un dato y la que lo usa tienen que quedar estos ciclos: de operación de coma flotante a operación de coma flotante, ${o}; de operación de coma flotante a almacenamiento, ${a}; de carga a operación de coma flotante, ${c}. Con enteros no hay esperas.`],
      partes: [
        { puntos: .5, t: 'a) Ciclos del código original. Escribe en qué ciclo de la vuelta se emite cada instrucción (la primera es el 1) y el total.', tabla: { cab: ['Instrucción', 'Ciclo'], filas: filasA } },
        parte(1, [num('Ciclos por vuelta del bucle desenrollado', x.dos.total), num('Ciclos totales', tot(x.dos, 2))], 'b) Desenrolla 2 iteraciones y planifica para obtener el menor número de ciclos.'),
        // En el examen real caben 5 copias y 100 es múltiplo de 5. La solución oficial se queda en 4 (potencia de 2).
        parte(.25, [orig ? num('Máximo factor de desenrollado', 5, { w: 2, oficial: 4 }) : num('Máximo factor de desenrollado', 4, { w: 2 }), num('Registros dobles que gasta cada copia', 3)],
          orig ? 'c) Justifica cuál es el máximo factor de desenrollado posible.' : 'c) Justifica el factor máximo posible. No se añade código para vueltas sobrantes: el factor tiene que dividir al número de vueltas.'),
        orig
          // d no pide el mínimo: con 4 copias vale cualquier planificación que no sea peor que la oficial (33)
          ? parte(.5, [num('Ciclos por vuelta con ese factor', x.cinco.total, { alt: entre(x.cuatro.total, OFICIAL4 - 1) }), num('Ciclos totales con ese factor', tot(x.cinco, 5), { oficial: tot({ total: OFICIAL4 }, 4), alt: entre(x.cuatro.total, OFICIAL4 - 1).map(t => tot({ total: t }, 4)) })], 'd) Desenrolla con el factor máximo y planifica.')
          : parte(.5, [num('Ciclos por vuelta con ese factor', x.cuatro.total), num('Ciclos totales con ese factor', tot(x.cuatro, 4))], 'd) Desenrolla con el factor máximo y planifica para obtener el menor número de ciclos.'),
      ],
      ...(orig ? { ...delaFuente('03', 'ene25p2'), sol: () => [...B.fuente('03', 'ene25p2').sol,
        `c) Hay dos lecturas. Sin más condiciones caben 5 copias y ${N} es múltiplo de 5: el máximo es **5**. Si solo valen potencias de 2, como hace la solución oficial, es **4**. Puntúan las dos.`,
        'Con 5 copias, planificadas:', lista(x.cinco),
        `d) Con 5 copias: ${x.cinco.total} · ${N / 5} + 1 = **${tot(x.cinco, 5)}**. Con 4 copias: ${x.cuatro.total} · ${N / 4} + 1 = **${tot(x.cuatro, 4)}**.`,
        `El enunciado no pide el mínimo. Por eso puntúan también las planificaciones de 4 copias de ${x.cuatro.total + 1}, ${x.cuatro.total + 2} y ${OFICIAL4} ciclos por vuelta (la oficial).`] } : propia('03', ['Sin tocar:', lista(x.uno), `${x.uno.total} · ${N} + 1 = **${f(tot(x.uno, 1), 0)}** ciclos (el 1 es \`li\`).`, 'Factor 2 planificado:', lista(x.dos), `${x.dos.total} · ${N / 2} + 1 = **${f(tot(x.dos, 2), 0)}**.`, `Cada copia gasta 3 registros dobles: en 16 caben 5 copias. ${N} no es múltiplo de 5, así que el máximo es **4**.`, 'Factor 4 planificado:', lista(x.cuatro), `${x.cuatro.total} · ${N / 4} + 1 = **${f(tot(x.cuatro, 4), 0)}**.`], { ej: 'ene25p2' })),
    };
  };

  /* Desenrollar un bucle con acumulador */
  B.casoBucle26 = ({ mul = 'mul', add = 'add', me = 5, ar = 4, ent = ar } = {}) => {
    const texto = ['loop: lw t2, 1000(t1)', 'lw t3, 2000(t1)', `${mul} t2, t3, t2`, `${add} t4, t2, t4`, 'sw t4, 3000(t1)', 'addi t1, t1, 4', 'bne t1, s0, loop'].join('\n');
    const L = { cargaOp: me, cargaAlm: me, opOp: ar, opAlm: ar, ent }, b = m.bucle(texto);
    const x1 = m.desenrolla(b, 1), x2 = m.desenrolla(b, 2);
    return { texto, L, x2, uno: m.costeOrden(x1, x1.map(y => y.id), L), dos: planifica(`26/${me}/${ar}/${ent}`, x2, L), llano: m.costeOrden(x2, x2.map(y => y.id), L) };
  };
  B.qUnroll = (p = {}, orig) => {
    const { mul = 'mul', add = 'add', me = 5, ar = 4, ent = ar, orden = [2, 0, 1, 3] } = p;
    const x = B.casoBucle26(orig ? {} : p), S = x.uno.total / (x.dos.total / 2);
    const bloque = ls => 'loop: ' + ls.join('\n      ');
    const buena = x.dos.lineas.filter(l => l.id != null).map(l => l.texto);
    const sinAjustar = x.dos.lineas.filter(l => l.id != null).map(l => l.corregido ? m.textoInstr(x.x2[l.id]) : l.texto);
    const r = x.x2.filter(y => y.clase === 'carga').map(y => y.dest); // t2, t3 y las copias
    const otro = ['s1', 's2', 's3', 's4'].find(n => !x.x2.some(y => y.dest === n || y.fuentes.includes(n)));
    const acum = ['lw t2, 1000(t1)', 'lw t3, 2000(t1)', `lw ${r[2]}, 1004(t1)`, `lw ${r[3]}, 2004(t1)`, 'addi t1, t1, 8', `${mul} t2, t3, t2`, `${mul} ${r[2]}, ${r[3]}, ${r[2]}`, `${add} t4, t2, t4`, `${add} ${otro}, ${r[2]}, ${otro}`, 'sw t4, 2992(t1)', `sw ${otro}, 2996(t1)`, 'bne t1, s0, loop'];
    const llano = x.llano.lineas.filter(l => l.id != null).map(l => l.texto);
    const VERS = [buena, acum, sinAjustar, llano], LETRAS = ['A', 'B', 'C', 'D'];
    const letraDe = i => LETRAS[orden.indexOf(i)];
    return {
      titulo: 'Desenrollar un bucle con acumulador', cat: 'ilp', puntos: 1,
      enun: [pre(x.texto.split('\n').map(l => /^loop:/.test(l) ? l : '      ' + l).join('\n')), `Entre una instrucción de acceso a memoria que produce un dato y la que lo usa tienen que quedar ${me} ciclos. Entre una aritmética que produce un dato y la que lo usa, ${ar}${ent === ar ? ' (también para el índice). ' : ent ? `. Entre \`addi\` y la instrucción que usa el índice, ${ent}. ` : '. El índice es aparte: tras \`addi\` no hay que esperar. '}El número de iteraciones es par.`, 'Se desenrolla con factor 2 y se planifica para el máximo rendimiento, **sin cambiar el resultado**. Elige la versión y calcula.',
        () => h('div.dos', orden.map((v, i) => h('div', h('b', 'Versión ' + LETRAS[i]), h('pre', bloque(VERS[v])))))],
      partes: [parte(1, [fijo('Versión correcta y más rápida', LETRAS, letraDe(0), { w: 2, ...(orig ? { oficial: letraDe(1) } : {}) }), num('Ciclos por iteración del bucle original', x.uno.total), num('Ciclos por vuelta del desenrollado (2 iteraciones)', x.dos.total, orig ? { oficial: 21 } : {}), num('Factor de aceleración', S, orig ? { oficial: 24 / 10.5 } : {})])],
      ...(orig ? delaFuente('03', 'jun26c11') : propia('03', [`Original: **${x.uno.total}** ciclos por iteración.`, `La versión ${letraDe(0)} conserva el acumulador t4 y ajusta los desplazamientos:`, lista(x.dos), `${x.dos.total} / 2 = ${f(x.dos.total / 2, 2)}. S = ${x.uno.total} / ${f(x.dos.total / 2, 2)} = **${f(S, 3)}**.`, `${letraDe(1)} usa dos acumuladores y guarda en memoria otros valores. ${letraDe(2)} no corrige los desplazamientos tras mover addi. ${letraDe(3)} no está planificada.`], { ej: 'jun26c11' })),
    };
  };

  /* ── coherencia por espionaje ── */
  const MSG = ['ninguno', 'Invalidación', 'Fallo de lectura', 'Fallo de escritura', 'Fallo de lectura y escribir bloque', 'Fallo de escritura y escribir bloque', 'Acierto de escritura'];
  B.mensaje = ms => !ms.length ? 'ninguno' : ms[0] + (ms.includes('Escribir bloque') ? ' y escribir bloque' : '');
  const reglasMSI = () => h('details', h('summary', 'Reglas del protocolo MSI'), h('div.diagramas', ...(() => { const d = mp().diagrama('MSI'); return [AE.sims05.diagrama('Peticiones de la CPU', d.estados, d.cpu).caja, AE.sims05.diagrama('Peticiones vistas en el bus', d.estados, d.bus).caja]; })()));
  B.corre = (vars, ops) => { const v = mp().variables(vars); return { v, r: mp().espionaje({ vars: v, ops: mp().accesos(ops, 2, v) }) }; };
  const nb = c => ({ ...c, neutra: true, libre: true });

  /* X y Z en la misma línea */
  B.qMSI = ({ vars, ops, ofic = {} }, orig) => {
    const { r } = B.corre(vars, ops), ns = r.pasos[0] ? Object.keys(r.pasos[0].mem) : [];
    const val = (t, p, c, n) => { const l = p.caches[c][0], cas = num(t, l.datos ? l.datos[n] : 0); return l.estado === 'I' ? nb(cas) : cas; };
    const filas = r.pasos.map((p, i) => {
      const t = p.o.texto, de = [];
      for (let c = 0; c < 2; c++) {
        de.push(fijo(`P${c + 1} estado, ${t}`, ['I', 'S', 'M'], p.caches[c][0].estado));
        for (const n of ns) de.push(val(`P${c + 1} ${n}, ${t}`, p, c, n));
      }
      for (const n of ns) de.push(num(`Memoria ${n}, ${t}`, p.mem[n]));
      // una escritura que acierta sin salir al bus: también vale llamarla por su nombre
      const mas = ofic[i] ? { oficial: ofic[i] } : !p.msgs.length && p.o.op === 'sw' ? { alt: 'Acierto de escritura' } : {};
      de.push(fijo(`Bus, ${t}`, MSG, B.mensaje(p.msgs), mas));
      if (i) return { t: `${i + 1}. ${t}`, celdas: de };
      return { t: `1. ${t}`, fija: de.map(c => c.neutra ? '—' : c.r), celdas: de.map(() => null) };
    });
    const ini = Object.fromEntries(mp().variables(vars).map(v => [v.n, v.ini]));
    return {
      titulo: 'Protocolo MSI con dos variables en una línea', cat: 'coherencia', puntos: 1,
      enun: ['Máquina de memoria compartida con dos procesadores y protocolo de espionaje MSI. Cada uno tiene una L1 de 32 KiB, líneas de 64 B, correspondencia directa y post-escritura.', `${ns.map((n, i) => `${n} está en ${'0x' + (0x40000000 + 8 * i).toString(16)} y vale ${ini[n]}`).join('. ')}. Las cachés empiezan vacías.`, 'Completa el estado y los valores después de cada instrucción. La primera fila ya está hecha. El valor de una copia inválida no puntúa.', reglasMSI],
      partes: [{ puntos: 1, tabla: { cab: ['Instrucción', 'P1', ...ns.map(n => 'P1 ' + n), 'P2', ...ns.map(n => 'P2 ' + n), ...ns.map(n => 'Mem. ' + n), 'Mensaje en el bus'], filas } }],
      ...(orig ? delaFuente('05', 'ene25p3') : propia('05', [tab(['Instrucción', 'P1', 'P1 datos', 'P2', 'P2 datos', 'Memoria', 'Bus'], r.pasos.map(p => [p.o.texto, p.caches[0][0].estado, datos(p.caches[0][0]), p.caches[1][0].estado, datos(p.caches[1][0]), ns.map(n => `${n}=${p.mem[n]}`).join(' '), B.mensaje(p.msgs)])), 'La memoria solo cambia cuando una caché con la línea en M la escribe.'], { ej: 'ene25p3' })),
    };
  };
  const datos = l => l.datos && l.estado !== 'I' ? Object.entries(l.datos).map(([n, x]) => `${n}=${x}`).join(' ') : '—';

  /* v[0] y v[1] contiguos. ops: [[núcleo, 'lee'|'escribe', índice, valor]] */
  B.qMSIv = ({ ops }, orig) => {
    const texto = ops.map(([c, o, i, v]) => o === 'lee' ? `P${c}: lw t${c}, v${i}` : `P${c}: sw ${v}, v${i}`).join('\n');
    const humano = ops.map(([c, o, i, v]) => o === 'lee' ? `C${c}: lee v[${i}]` : `C${c}: escribe ${v} en v[${i}]`);
    const { r } = B.corre('v0 0x4000 0\nv1 0x4004 0', texto);
    const par = d => `${d.v0}, ${d.v1}`;
    const dos = (t, v) => ({ t, r: v, lista: 'par' });
    const filas = r.pasos.map((p, i) => {
      const t = humano[i], de = [];
      for (let c = 0; c < 2; c++) {
        const l = p.caches[c][0], v = dos(`v en C${c + 1}, ${t}`, l.datos ? par(l.datos) : '0, 0');
        de.push(l.estado === 'I' ? nb(v) : v, fijo(`Estado C${c + 1}, ${t}`, ['I', 'S', 'M'], l.estado));
      }
      de.push(dos(`Memoria, ${t}`, par(p.mem)), fijo(`Bus, ${t}`, MSG.slice(0, 6), B.mensaje(p.msgs)));
      return { t, celdas: de };
    });
    return {
      titulo: 'Protocolo MSI con dos enteros contiguos', cat: 'coherencia', puntos: 1,
      enun: ['Dos núcleos (C1 y C2), cada uno con su L1 privada, y protocolo de espionaje MSI. Líneas de 64 B. Las cachés empiezan vacías. Un `int` ocupa 4 B.', pre('int v[2];   // en la dirección 0x4000, vale {0, 0}'), 'Completa la tabla del bloque que empieza en 0x4000. Escribe los valores como «v0, v1». El valor de una copia inválida no puntúa.', reglasMSI],
      partes: [{ puntos: 1, tabla: { cab: ['Operación', 'v en C1', 'Estado C1', 'v en C2', 'Estado C2', 'v en memoria', 'Acción del bus'], filas } }],
      ...(orig ? delaFuente('05', 'ene26c11') : propia('05', [tab(['Operación', 'v en C1', 'C1', 'v en C2', 'C2', 'Memoria', 'Bus'], r.pasos.map((p, i) => [humano[i], p.caches[0][0].estado === 'I' ? '—' : par(p.caches[0][0].datos), p.caches[0][0].estado, p.caches[1][0].estado === 'I' ? '—' : par(p.caches[1][0].datos), p.caches[1][0].estado, par(p.mem), B.mensaje(p.msgs)])), 'v[0] y v[1] están en el mismo bloque: escribir uno invalida también la copia del otro.'], { ej: 'ene26c11' })),
    };
  };

  /* ── directorio ── */
  const ACCIONES = ['ninguna', 'Data value reply', 'Invalidate y Data value reply', 'Fetch y Data value reply', 'Fetch/invalidate y Data value reply'];
  const TRAFICO = ['ninguno', 'Read miss', 'Write miss', 'Write back', 'Invalidate'];
  B.accion = as => !as.length ? 'ninguna' : as.join(' y ');
  const reglasDir = () => h('details', h('summary', 'Diagramas del protocolo de directorio'), h('div.diagramas', AE.sims05.diagrama('Caché de un nodo', mp().diagramaDir.nodo.estados, mp().diagramaDir.nodo.aristas).caja, AE.sims05.diagrama('Entrada del directorio', mp().diagramaDir.dir.estados, mp().diagramaDir.dir.aristas).caja));
  /** ops: [[nodo, 'lw'|'sw']] sobre la variable a */
  B.textoDir = ops => ops.map(([p, o]) => `P${p}: ${o} ${o === 'sw' ? 't2' : p === 3 ? 't2' : 't1'}, a`).join('\n');
  B.qDir = ({ ops = [[1, 'lw'], [3, 'lw'], [2, 'sw'], [4, 'lw']] } = {}, orig) => {
    const texto = B.textoDir(ops), r = mp().directorio({ texto });
    // Participa quien ejecuta la instrucción, quien envía algo o quien cambia de estado. El resto casi siempre
    // es «I»: pesa poco, para que rellenarlo todo con «I» no dé nota.
    const antes = i => i ? r.pasos[i - 1].nodos.map(n => n.estado) : Array(4).fill('I');
    const filasN = r.pasos.map((p, i) => ({ t: p.o.texto, celdas: p.nodos.flatMap((n, q) => {
      const tr = n.envia.length ? n.envia[0] : 'ninguno';
      const c = fijo(`Tráfico P${q + 1}, ${p.o.texto}`, TRAFICO, tr, { w: 1.5 });
      const participa = q === p.o.p || n.envia.length > 0 || n.estado !== antes(i)[q];
      return [fijo(`Estado P${q + 1}, ${p.o.texto}`, ['I', 'S', 'M'], n.estado, { w: participa ? 1 : .1 }), n.envia.length ? c : nb(c)];
    }) }));
    const filasD = r.pasos.map((p, i) => ({ t: p.o.texto, celdas: [
      fijo(`Estado del directorio, ${p.o.texto}`, ['U', 'S', 'E'], p.dir.estado),
      { t: `Lista, ${p.o.texto}`, r: p.dir.lista.map(q => 'P' + (q + 1)).join(', '), lista: 'conj' },
      fijo(`Acción, ${p.o.texto}`, ACCIONES, B.accion(p.dir.acciones), orig && i === 1 ? { oficial: 'ninguna' } : {}),
    ] }));
    return {
      titulo: 'Protocolo de directorio en cuatro nodos', cat: 'dir', puntos: 2,
      enun: ['Máquina de memoria compartida con cuatro nodos NUMA y un directorio centralizado. Nadie tiene al principio la variable `a`.', 'Estados en las cachés: M (modificado), S (compartido), I (inválido). Estados en el directorio: U (no cacheado), S (compartido), E (exclusivo).', 'En el tráfico, escribe lo que **envía** cada nodo; las casillas de quien no envía nada no puntúan. «P1: lw t1, a» se ejecuta en el nodo P1.', reglasDir],
      partes: [
        { puntos: 1, t: 'Estado y tráfico de cada nodo', tabla: { cab: ['Instrucción', 'P1', 'Tráfico P1', 'P2', 'Tráfico P2', 'P3', 'Tráfico P3', 'P4', 'Tráfico P4'], filas: filasN } },
        { puntos: 1, t: 'Directorio (la lista se escribe como «P1, P3»)', tabla: { cab: ['Instrucción', 'Estado', 'Lista de nodos', 'Acción del directorio'], filas: filasD } },
      ],
      ...(orig ? delaFuente('05', 'jun26c12') : propia('05', [tab(['Instrucción', 'P1', 'P2', 'P3', 'P4', 'Envían'], r.pasos.map(p => [p.o.texto, ...p.nodos.map(n => n.estado), p.nodos.map((n, q) => n.envia.length ? `P${q + 1}: ${n.envia.join(', ')}` : null).filter(Boolean).join(' · ') || 'nada'])), tab(['Instrucción', 'Directorio', 'Lista', 'Acción'], r.pasos.map(p => [p.o.texto, p.dir.estado, `{${p.dir.lista.map(q => 'P' + (q + 1)).join(', ')}}`, B.accion(p.dir.acciones)])), 'Con el bloque en Exclusivo, la memoria no está al día: el directorio tiene que pedírselo al dueño (Fetch).'], { ej: 'jun26c12' })),
    };
  };

  /* ═════════════ las cuestiones de razonar ═════════════ */
  const COD_CERROJO = 'class cerrojo {\n  std::atomic_flag f_;\npublic:\n  void entrar() {\n    while (f_.test_and_set(std::memory_order_seq_cst)) {}\n  }\n  void salir() {\n    f_.clear(std::memory_order_seq_cst);\n  }\n};';
  const F25 = '// rlx = std::memory_order_relaxed\nstd::atomic<int> x = 0, paso = 0;\nint dato = 0;\n\nf1:  dato = 1;\n     x.store(1, rlx);\n     paso.store(2, rlx);\nf2:  while (paso.load(rlx) != 2) {}\n     dato = 2;\n     while (x.load(rlx) != 1) {}\n     paso.store(3, rlx);\nf3:  while (paso.load(rlx) != 3) {}\n     std::cout << x << paso << dato;';
  const P4 = '// sc = std::memory_order_seq_cst\nstd::atomic<bool> dato = false, listo = false;\nstd::atomic<int> veces = 0;\n\nhilo 1:  dato.store(true, sc);\n         listo.store(true, sc);\nhilo 2:  while (!listo.load(sc)) {}\n         if (dato.load(sc)) { ++veces; }\nmain:    join de los dos; std::cout << veces;';
  const ORD = ['relaxed', 'acquire', 'release', 'acq_rel', 'seq_cst'];
  const orden = (t, r, mas) => fijo(t, ORD, r, mas);
  const SINO = ['Sí', 'No'];

  const R = {
    /* ── Enero 2025 ── */
    'ene25-c1': () => ({ titulo: 'Disponibilidad de un componente reparable', cat: 'rend-teoria', puntos: .5,
      enun: ['¿Qué métricas afectan a la disponibilidad de un componente que se puede reparar? ¿Cómo se calcula?'],
      partes: [parte(.5, [...conjunto('m', 'Métrica', 2, ['MTTF', 'MTTR'], ['TDP', 'IPC', 'CPI', 'Yield']), sel('Disponibilidad =', 'MTTF / (MTTF + MTTR)', ['MTTR / (MTTF + MTTR)', 'MTTF / (MTTF − MTTR)', '(MTTF − MTTR) / MTTF'], { w: 2 })])],
      ...propia('02', ['Cuentan el **MTTF** (tiempo medio hasta el fallo) y el **MTTR** (tiempo medio de reparación).', '**A = MTTF / (MTTF + MTTR)**: la parte del tiempo en que el componente funciona.', 'La solución oficial llama a MTTF «tiempo medio entre fallos». En rigor es hasta el fallo; la fórmula es la misma.'], { ej: 'ene25c1' }) }),
    'ene25-c2': () => ({ titulo: 'Energía y potencia con perf', cat: 'herr', grupo: 'perf', puntos: .5,
      enun: ['Con `perf`: ¿cómo se obtiene la energía que consume el programa `./prog` y en qué unidad sale? ¿Cómo se calcula la potencia media y en qué unidad?'],
      partes: [parte(.5, ['Mandato', 'Unidad de la energía', 'Potencia media', 'Unidad de la potencia'].map(t => casilla('07', 'ene25c2', t)))],
      ...propia('07', ['`perf stat -a -e power/energy-pkg/ ./prog` informa de los **julios** y del tiempo.', 'perf no calcula la potencia: P = energía / tiempo, en **vatios**.', 'La solución oficial escribe el mandato sin `-a`. Valen las dos formas.'], { ej: 'ene25c2' }) }),
    'ene25-c3': () => ({ ...B.qDetenc(), ...delaFuente('03', 'ene25c3') }),
    'ene25-c4': () => ({ titulo: 'master frente a single', cat: 'paral', puntos: .5,
      enun: ['En OpenMP, ¿qué diferencia hay entre marcar un bloque con `#pragma omp master` y con `#pragma omp single`?'],
      partes: [parte(.5, ['Quién ejecuta el bloque master', 'Quién ejecuta el bloque single', 'Barrera al final de master', 'Barrera al final de single'].map((t, i) => casilla('07', 'ene25c4', t, { w: i < 2 ? 2 : .5 })))],
      ...delaFuente('07', 'ene25c4') }),
    'ene25-c5': () => ({ titulo: 'Los dos conceptos de Roofline', cat: 'rend-teoria', puntos: .5,
      enun: ['En el modelo Roofline, explica qué es la intensidad aritmética y qué es el rendimiento máximo de coma flotante. Di sus unidades.'],
      partes: [parte(.5, [sel('La intensidad aritmética es…', 'operaciones en coma flotante por byte accedido', ['bytes de memoria accedidos por cada operación', 'operaciones en coma flotante por segundo y núcleo']), sel('Su unidad', 'FLOP/byte', ['GFLOP/s', 'GB/s', 'byte/FLOP']), sel('El rendimiento máximo de coma flotante es…', 'las operaciones en coma flotante por unidad de tiempo', ['los bytes que la memoria entrega por unidad de tiempo', 'las operaciones en coma flotante de todo el programa']), sel('Su unidad ', 'GFLOP/s', ['FLOP/byte', 'GB/s', 'GFLOP'])])],
      ...delaFuente('02', 'ene25c5') }),
    'ene25-c6': () => ({ titulo: 'Optimizar un spin-lock con atomic_flag', cat: 'mem-teoria', grupo: 'spin', puntos: .5,
      enun: ['Este cerrojo usa consistencia secuencial en todo:', pre(COD_CERROJO), 'Se optimiza eligiendo el mejor orden de memoria en cada operación y esperando con lecturas relajadas. Completa la versión optimizada:', pre('void entrar() {\n  while (f_.test_and_set(/* A */)) {\n    while (f_./* B */) {}\n  }\n}\nvoid salir() {\n  f_.clear(/* C */);\n}')],
      partes: [parte(.5, [fijo('A', ORD.map(o => 'memory_order_' + o), 'memory_order_acquire', { oficial: 'memory_order_acq_rel', alt: 'memory_order_release', notas: { memory_order_release: 'La solución oficial lo admite, aunque avisa de que no es del todo correcto: con release no hay sincronización al entrar.' } }), sel('B', 'test(std::memory_order_relaxed)', ['test_and_set(std::memory_order_relaxed)', 'clear(std::memory_order_relaxed)', 'test(std::memory_order_release)']), fijo('C', ORD.map(o => 'memory_order_' + o), 'memory_order_release')])],
      ...propia('05', ['**A: acquire.** Basta para ver lo que hizo quien soltó el cerrojo.', '**B: test(relaxed).** Se espera leyendo, sin escribir, y solo se repite test_and_set cuando el flag queda libre.', '**C: release.** Publica lo escrito en la sección crítica.'], { ej: 'ene26c12', aviso: 'La solución oficial pone **acq_rel** en test_and_set. Funciona, pero sobra la mitad: basta acquire. También admite release y lo llama «no totalmente correcto»: con release no hay sincronización al entrar. Aquí las dos puntúan.' }) }),
    'ene25-p1': () => B.qVentas({}, true),
    'ene25-p2': () => B.qDesenrolla({}, true),
    'ene25-p3': () => B.qMSI({ vars: casoMSI('ene25').vars, ops: casoMSI('ene25').ops, ofic: { 2: 'Acierto de escritura' } }, true),
    'ene25-p4': () => ({ titulo: 'Paralelizar la media de una imagen con OpenMP', cat: 'codigo', puntos: 1,
      enun: ['Hay que paralelizar esta función con OpenMP **sin usar** `critical` ni `atomic`:', pre('pixel imagen::media() const {\n  auto const n = std::ssize(pix_);\n  long r = 0, g = 0, b = 0;\n  /* directiva */  /* cláusula */\n  for (long i = 0; i < n; ++i) {\n    r += pix_[i].red();\n    g += pix_[i].green();\n    b += pix_[i].blue();\n  }\n  return pixel{ u8(r / n), u8(g / n), u8(b / n) };\n}')],
      partes: [parte(1, [sel('Directiva', '#pragma omp parallel for', ['#pragma omp parallel', '#pragma omp for', '#pragma omp parallel sections']), sel('Cláusula', 'reduction(+:r,g,b)', ['private(r,g,b)', 'shared(r,g,b)', 'firstprivate(r,g,b)'], { w: 2 }), sel('Con «parallel for» y sin cláusula, hay carrera sobre', 'r, g y b', ['i y n', 'el vector pix_', 'pix_[i] y n'])])],
      ...propia('07', ['`#pragma omp parallel for` crea los hilos y reparte las vueltas.', '`reduction(+:r,g,b)` da a cada hilo sus copias a cero y las suma al final. Sin ella, los tres acumuladores son compartidos: hay carrera.', 'Con `private` o `firstprivate` la suma no volvería a las variables originales.', 'Sin `for`, cada hilo recorrería toda la imagen. Sin `parallel`, no hay hilos nuevos.'], { ej: 'ene25p4' }) }),
    'ene25-p5': () => ({ titulo: 'Tres funciones con atómicos relajados', cat: 'atomicos175', puntos: 1.75,
      enun: ['Tres funciones se ejecutan en tres hilos concurrentes:', pre(F25)],
      partes: [
        parte(.5, [casilla('05', 'ene25p5', 'a) Salida', { t: 'Salida por la salida estándar' }), casilla('05', 'ene25p5', 'a) Motivo', { t: 'Motivo' })], 'a) ¿Qué se puede asegurar sobre lo que se imprime?'),
        parte(.5, [casilla('05', 'ene25p5', 'b) Salida', { t: 'Salida' })], 'b) ¿Y si todas las operaciones atómicas usan consistencia secuencial?'),
        parte(.75, [casilla('05', 'ene25p5', 'c) Orden de las escrituras atómicas', { t: 'Orden de todas las escrituras atómicas (store)' }), casilla('05', 'ene25p5', 'c) Orden de las lecturas de los while', { t: 'Orden de las lecturas de los while (load)' })], 'c) Elige órdenes de adquisición y liberación que den la misma salida que en b.'),
      ],
      ...propia('05', ['a) Sin sincroniza-con, las dos escrituras de `dato` no están ordenadas: carrera de datos y comportamiento indefinido.', () => grafoOA('ene25a'), 'b) Cada `while` sincroniza con el store que lee. dato = 1 ocurre antes que dato = 2, y este antes que la impresión: **1, 3, 2**.', () => grafoOA('ene25b'), 'c) **release** en los store y **acquire** en las lecturas dan las mismas cadenas.'], { ej: 'ene25p5' }) }),

    /* ── Junio 2025 ── */
    'jun25-c1': () => ({ titulo: 'La métrica de la curva de aprendizaje', cat: 'rend-teoria', puntos: .5,
      enun: ['¿Cuál es la mejor métrica para medir la curva de aprendizaje en el coste de fabricación de componentes? ¿Cómo se define?'],
      partes: [parte(.5, [sel('Nombre de la métrica', 'el rendimiento del proceso (yield)', ['el tiempo medio hasta el fallo (MTTF)', 'el coste de cada oblea procesada', 'el número de fallos por unidad de tiempo (FIT)']), sel('Se define como…', 'el porcentaje de dispositivos que superan las pruebas', ['el número de dispositivos que se fabrican cada año', 'el coste de una oblea dividido entre su área total', 'la frecuencia máxima que alcanzan los dispositivos'])])],
      ...delaFuente('02', 'jun25c1') }),
    'jun25-c2': () => ({ titulo: 'Lectura adelantada de instrucciones', cat: 'cache-teoria', puntos: .5,
      enun: ['¿Cuándo se hace la lectura adelantada (prefetch) de instrucciones? ¿Cuántos bloques se leen? ¿Dónde va cada uno?'],
      partes: [parte(.5, [sel('Cuándo se lanza', 'en un fallo de lectura de instrucción', ['en cada salto que resulta tomado', 'en cada acierto de la caché de instrucciones', 'cuando el búfer de escritura está vacío']), num('Bloques que se leen', 2), sel('El bloque que ha fallado va', 'a la caché de instrucciones', ['al búfer de instrucciones', 'a la caché de datos', 'al búfer de escritura']), sel('El bloque siguiente va', 'al búfer de instrucciones', ['a la caché de instrucciones', 'al banco de registros', 'a la caché víctima'])])],
      ...delaFuente('04', 'jun25c2') }),
    'jun25-c3': () => ({ titulo: 'Entradas del búfer de reordenación', cat: 'cpu-teoria', puntos: .5,
      enun: ['¿Qué datos se guardan en cada entrada del búfer de reordenación (ROB)? Elige los cuatro.'],
      partes: [parte(.5, conjunto('rob', 'Dato', 4, ['tipo de instrucción', 'destino (registro o dirección)', 'valor del resultado', 'si el resultado está listo'], ['operandos fuente Vj y Vk', 'ciclos de ejecución que faltan', 'etiqueta de la línea de caché', 'contador de 2 bits del predictor']))],
      ...propia('03', ['**Tipo** de instrucción: salto, almacenamiento u operación con registro.', '**Destino**: registro o dirección de memoria.', '**Valor** del resultado.', '**Listo**: si la instrucción ya ha terminado.', 'Los operandos Vj y Vk están en las estaciones de reserva, no en el ROB.'], { ej: 'cortas' }) }),
    'jun25-c4': () => ({ titulo: 'Coherencia frente a consistencia', cat: 'mem-teoria', puntos: .5,
      enun: ['Explica la diferencia entre coherencia de memoria y consistencia de memoria.'],
      partes: [parte(.5, [sel('La coherencia trata de…', 'las lecturas y escrituras de una misma posición', ['el orden entre los accesos a posiciones distintas', 'el reparto de los bloques entre las vías de la caché']), sel('La consistencia trata de…', 'el orden entre los accesos a posiciones distintas', ['las lecturas y escrituras de una misma posición', 'la detección de errores en los bits de la memoria'])])],
      ...propia('05', ['**Coherencia**: qué pasa con las lecturas y escrituras de una sola posición de memoria.', '**Consistencia**: cómo se ordenan los accesos a posiciones distintas.'], { ej: 'jun25c4' }) }),
    'jun25-c5': () => ({ titulo: 'Sincroniza-con con adquisición y liberación', cat: 'mem-teoria', grupo: 'sw', puntos: .5,
      enun: ['En C++, con un modelo de adquisición/liberación, ¿qué operaciones pueden participar en una relación sincroniza-con?'],
      partes: [parte(.5, [sel('La operación que escribe es', 'una escritura con release', ['una escritura con relaxed', 'una lectura con acquire', 'una escritura no atómica']), sel('Se sincroniza con', 'la lectura acquire que lee ese valor', ['cualquier lectura acquire que venga después', 'la lectura relaxed que lee ese valor', 'la siguiente escritura con release'])])],
      ...propia('05', ['Una escritura **release** sincroniza-con la lectura **acquire** que obtiene el valor escrito.', 'No basta con que la lectura sea posterior en el tiempo: tiene que leer ese valor.'], { ej: 'jun25c5' }) }),
    'jun25-c6': () => ({ titulo: 'SIMD frente a procesadores vectoriales', cat: 'paral', puntos: .5,
      enun: ['Indica dos razones por las que las extensiones SIMD son más populares que los procesadores vectoriales.'],
      partes: [parte(.5, conjunto('simd', 'Razón', 2, ['añadirlas cuesta poco: una unidad aritmética estándar', 'añaden poco estado: cambiar de contexto es sencillo', 'piden menos ancho de banda de memoria', 'su longitud corta y fija simplifica la memoria virtual'], ['admiten vectores más largos que un procesador vectorial', 'no necesitan que los datos sean independientes', 'evitan añadir instrucciones al repertorio del procesador', 'necesitan más ancho de banda y así usan mejor la memoria']))],
      ...propia('06', ['Valen dos cualesquiera de estas: cuestan poco de añadir, añaden poco estado al procesador, piden menos ancho de banda de memoria y su longitud fija y corta simplifica la memoria virtual.', 'Las demás dicen lo contrario de la realidad.'], { ej: 'jun25c6' }) }),
    'jun25-p1': () => B.qAmdahl({}, true),
    'jun25-p2': () => ({ titulo: 'Pasar a estructura de arrays', cat: 'codigo', puntos: 1,
      enun: ['Lee este código:', pre('struct Color { uint8_t r, g, b; };\nstruct Foto  { int32_t w, h; std::vector<Color> p; };\n\ndouble distmax(Foto const & a, Foto const & c) {\n  // (comprueba antes que los tamaños coinciden)\n  double peor = 0.0;\n  for (int32_t i = 0; i < a.w * a.h; ++i) {\n    double d = cuad(a.p[i].r - c.p[i].r)\n             + cuad(a.p[i].g - c.p[i].g)\n             + cuad(a.p[i].b - c.p[i].b);\n    peor = std::max(peor, d);\n  }\n  return peor;\n}'), 'Se quiere otra versión que use una estructura de arrays (SoA). Complétala.'],
      partes: [parte(1, [sel('Declaración de los puntos dentro de Foto', 'std::vector<uint8_t> r, g, b;', ['std::vector<Color> r, g, b;', 'std::array<Color, 3> p;', 'std::vector<Color *> p;'], { w: 2 }), sel('El rojo del punto i de la foto a', 'a.r[i]', ['a.p[i].r', 'a[i].r', 'a.r.p[i]']), num('Bytes entre el rojo del punto i y el del i + 1, en SoA', 1)])],
      ...propia('04', ['Un vector por canal: `std::vector<uint8_t> r, g, b;`.', 'Se indexa el vector, no la estructura: `a.r[i]`.', 'En SoA los rojos van seguidos (1 B entre uno y el siguiente). En AoS había 3 B, porque en medio iban g y b.'], { ej: 'jun25p2' }) }),
    'jun25-p3': () => B.qCronoJ25({}, true),
    'jun25-p4': () => ({ titulo: 'Relaciones y órdenes de memoria mínimos', cat: 'atomicos2', grupo: 'publicar', puntos: 2,
      enun: ['Lee este programa:', pre(P4)],
      partes: [
        parte(.5, ['dato.store respecto a listo.store', 'listo.store(true) respecto al load que lee true', 'dato.store respecto a dato.load del hilo 2'].map(t => casilla('05', 'e55e1', t)), 'a) Relaciones sincroniza-con y ocurre-antes-que de la ejecución.'),
        parte(1.5, ['dato.store', 'listo.store', 'listo.load', 'dato.load', 'El incremento de veces'].map(t => casilla('05', 'jun25p4b', t, { orden: true })), 'b) Elige órdenes tan relajados como sea posible sin cambiar el resultado.'),
      ],
      web: '05', ej: 'jun25p4b', sol: () => [...B.fuente('05', 'e55e1').sol, ...B.fuente('05', 'jun25p4b').sol], aviso: () => B.fuente('05', 'jun25p4b').aviso }),
    'jun25-p5': () => ({ titulo: 'Cerrojo con captación y suma', cat: 'cerrojos', grupo: 'captar-y-operar', puntos: 1,
      enun: ['Hay que implementar `lock()` y `unlock()` con una operación de captar y sumar.', pre('class mi_cerrojo {\n  std::atomic<int> k{0};\npublic:\n  void lock();\n  void unlock();\n};'), 'Elige el cuerpo de cada función.'],
      partes: [parte(1, [sel('lock()', 'while (k.fetch_add(1) != 0) {}', ['while (k.fetch_add(1) == 1) {}', 'while (k.fetch_add(0) != 0) {}', 'while (k.fetch_add(1) == 0) {}'], { oficial: 'while (k.fetch_add(1) == 1) {}', notas: { 'while (k.fetch_add(1) == 1) {}': 'Puntúa porque es la solución publicada, pero deja entrar a dos hilos. No la escribas así.' } }), sel('unlock()', 'k.store(0);', ['k.store(1);', 'k.fetch_add(1);', 'k.fetch_add(-1);'])])],
      ...propia('05', ['`fetch_add(1)` devuelve el valor de antes. Solo quien recibe **0** ha encontrado el cerrojo libre: se repite mientras sea distinto de 0.', 'Al soltar se vuelve a 0 con `store(0)`. Restar 1 no sirve: los intentos fallidos han dejado el contador más alto.'], { ej: 'jun25p5', aviso: 'La solución oficial repite mientras `fetch_add(1) == 1`. El segundo hilo recibe 1 y repite, pero en su siguiente intento recibe 2, sale del bucle y entra con el primero dentro. Aquí puntúa por ser la publicada.' }) }),

    /* ── Enero 2026 ── */
    'ene26-c1': () => B.qLscpu({}, true),
    'ene26-c2': () => ({ titulo: 'Excepciones imprecisas', cat: 'cpu-teoria', puntos: .5,
      enun: ['En planificación dinámica:', '1. ¿Qué es una excepción hardware imprecisa?\n2. ¿Cuáles son las dos causas que pueden dar lugar a una?'],
      partes: [parte(.5, [sel('1. Es imprecisa cuando…', 'el estado al producirse no es el de una ejecución en orden', ['se detecta varios ciclos después de la instrucción que la causa', 'el procesador no sabe de qué tipo de excepción se trata', 'su rutina de tratamiento puede ser interrumpida por otra'], { w: 2 }), ...conjunto('causa', '2. Causa', 2, ['ya han terminado instrucciones posteriores a la que falla', 'quedan sin terminar instrucciones anteriores a la que falla'], ['ha fallado la predicción de un salto de la vuelta anterior', 'dos instrucciones escriben a la vez en el mismo registro', 'la captación ha tenido un fallo en la caché de instrucciones', 'una instrucción posterior está detenida por un riesgo RAW'])])],
      ...propia('03', ['Es imprecisa si el estado del procesador al producirse no es el que habría dejado una ejecución estrictamente en orden.', 'Puede ser porque ya se han completado instrucciones **posteriores**, o porque aún no se han completado instrucciones **anteriores**.'], { ej: 'cortas' }) }),
    'ene26-c3': () => ({ titulo: 'Cerrojo basado en etiquetas', cat: 'mem-teoria', puntos: .5,
      enun: ['En un cerrojo basado en etiquetas con contadores, ¿cuántos contadores hacen falta? ¿Qué hacen `lock()` y `unlock()`?'],
      partes: [parte(.5, [casilla('05', 'ene26c3', 'Contadores necesarios'), sel('lock()', 'toma su etiqueta del contador de adquisición, lo incrementa y espera a que el de liberación la iguale', ['toma su etiqueta del contador de liberación, lo incrementa y espera a que el de adquisición la iguale', 'incrementa el contador de liberación y espera en un bucle hasta que el de adquisición vuelva a cero']), sel('unlock()', 'incrementa el contador de liberación', ['incrementa el contador de adquisición', 'decrementa el contador de adquisición', 'pone a cero los dos contadores'])])],
      ...delaFuente('05', 'ene26c3') }),
    'ene26-c4': () => ({ titulo: 'Simular cachés con cachegrind', cat: 'herr', grupo: 'valgrind', puntos: .5,
      enun: ['Una máquina tiene 3 niveles de caché y se analiza un programa con `valgrind --tool=cachegrind`.', '1. ¿Qué niveles se pueden simular?\n2. ¿En cuáles se separan instrucciones y datos?\n3. ¿Qué parámetros tiene cada caché y en qué unidades?\n4. La salida ya está en `cachegrind.out.txt`. ¿Qué mandato anota los archivos?'],
      partes: [parte(.5, ['Niveles que simula', 'Niveles con instrucciones y datos separados', 'Parámetros de cada caché', 'Anotar los fuentes'].map(t => casilla('07', 'ene26c4', t)))],
      ...delaFuente('07', 'ene26c4') }),
    'ene26-c5': () => ({ titulo: 'La sincronización como barrera en ordenamiento débil', cat: 'mem-teoria', puntos: .5,
      enun: ['En la implementación hardware del ordenamiento débil, ¿qué condiciones deben cumplir las operaciones de sincronización para actuar como barrera? ¿Cómo se implementa?'],
      partes: [parte(.5, [sel('Antes de ejecutar la sincronización, las operaciones de datos anteriores…', 'tienen que haberse completado', ['pueden seguir todavía en curso', 'se anulan y se vuelven a emitir']), sel('Las operaciones de datos posteriores…', 'esperan a que acabe la sincronización', ['pueden empezar antes que la sincronización', 'se ejecutan a la vez que la sincronización']), sel('Las sincronizaciones entre sí…', 'se hacen en orden de programa', ['pueden hacerse en cualquier orden', 'se juntan en una sola operación']), sel('En hardware, para saber que no queda nada pendiente', 'un contador: sube al emitir y baja al completar', ['un bit de sucio en cada línea de la caché de datos', 'un vaciado de la caché antes de cada nueva lectura'])])],
      ...propia('05', ['Las operaciones de datos anteriores terminan antes de la sincronización.', 'Las posteriores esperan a que la sincronización termine.', 'Las sincronizaciones van en orden de programa.', 'El procesador lleva un contador de operaciones pendientes: sube al emitir y baja al completar.'], { ej: 'jun25c4' }) }),
    'ene26-c6': () => ({ titulo: 'Distancia euclídea con oneTBB', cat: 'codigo', grupo: 'tbb-reduce', puntos: 1,
      enun: ['Una función en C++23 usa oneTBB, recibe dos `std::vector<double>` y devuelve su distancia euclídea: la raíz de la suma de los cuadrados de las diferencias. Ante un error lanza una excepción. Complétala.', pre('#include <oneapi/tbb.h>\n#include <cmath>\n#include <vector>\n\ndouble distancia(std::vector<double> const & v,\n                 std::vector<double> const & w) {\n  if (/* A */) throw std::invalid_argument("no se puede");\n  double s = tbb::parallel_reduce(\n    tbb::blocked_range<std::size_t>(0, v.size()),\n    /* B */,\n    [&](auto const & r, double acc) {\n      for (auto i = r.begin(); i != r.end(); ++i) {\n        double d = v[i] - w[i];\n        /* C */\n      }\n      return acc;\n    },\n    /* D */);\n  return /* E */;\n}')],
      partes: [parte(1, [sel('Hueco A', 'v.size() != w.size()', ['v.size() == w.size()', 'v.empty() || w.empty()', 'v.size() < w.size()']), sel('Hueco B', '0.0', ['1.0', 'v[0]', 'v.size()']), sel('Hueco C', 'acc += d * d;', ['acc = d * d;', 's += d * d;', 'acc += d + d;']), sel('Hueco D', 'std::plus<double>{}', ['std::multiplies<double>{}', 'std::minus<double>{}', 'std::max<double>']), sel('Hueco E', 'std::sqrt(s)', ['s', 'std::sqrt(s / v.size())', 's / v.size()'])])],
      ...propia('07', ['A: la excepción salta si los tamaños **no coinciden**, antes de la región paralela.', 'B: **0.0**, la identidad de la suma, que además fija el tipo `double`.', 'C: **acc += d * d**. Con `=` se pierde lo acumulado y con `s +=` habría carrera.', 'D: **std::plus** une los parciales. E: **std::sqrt(s)**.'], { ej: 'ene26c6', aviso: 'La solución oficial incluye `<oneapi/tbb.hpp>`, que no existe (es `<oneapi/tbb.h>`), y escribe `v y` como nombre de un parámetro. Son erratas; la lógica es correcta.' }) }),
    'ene26-c7': () => B.qCPI({}, true),
    'ene26-c8': () => B.qAoS({}, true),
    'ene26-c9': () => ({ titulo: 'Transformar para reducir los fallos de L1', cat: 'cache-teoria', puntos: .5,
      enun: ['L1 de datos: 32 KB, 8 vías. L2: 1 MB, 16 vías. Líneas de 64 B, LRU. `total` e `i` están en registros y las cachés empiezan vacías.', pre('constexpr int N = 2048;\nstruct Particula { double px, py, pz, masa; };\nstd::array<Particula, N> nube;\n\ndouble media() {\n  double total = 0.0;\n  for (int i = 0; i < N; i++) total += nube[i].masa;\n  for (int i = 0; i < N; i++)\n    total += nube[i].px + nube[i].py + nube[i].pz;\n  return total / N;\n}'), 'Elige una transformación que reduzca la tasa de fallos de L1 sin cambiar el resultado (salvo el redondeo). ¿Cuál será la nueva tasa de fallos global?', pre('// A\nstruct Nube { std::array<double, N> px, py, pz, masa; };\nNube nube;   // total += nube.masa[i]; … nube.px[i] + nube.py[i] + nube.pz[i]\n\n// B\nfor (i = 0; i < N; i++)\n  total += nube[i].masa + nube[i].px + nube[i].py + nube[i].pz;\n\n// C\nstruct Particula { double masa, px, py, pz; };   // mismos bucles\n\n// D\nstd::array<Particula *, N> nube;   // total += nube[i]->masa; …')],
      partes: [parte(.5, [fijo('Transformación', ['A', 'B', 'C', 'D'], 'A', { alt: 'B', notas: { B: 'La fusión de bucles también vale: lo dice la solución oficial.' } }), tasa('Nueva tasa de fallos global', m.caso('ene9').mg)])],
      ...propia('04', ['**A** (estructura de arrays) junta las `masa`: L1 baja a 1/8. **B** (fusión de bucles) usa cada línea entera en una pasada: también 1/8.', 'C solo cambia el orden de los campos. D añade un acceso al puntero.', `A L2 llegan 1024 líneas, todas nuevas: L2 = 1. Global = **${fr(m.caso('ene9').total.f2, m.caso('ene9').total.acc)}**.`, 'La global no cambia: se va a memoria las mismas veces que antes.'], { ej: 'ene26c9', aviso: 'La solución publicada dice que «la tasa de aciertos global» sigue en 1/8. Es la tasa de **fallos**: la de aciertos es 7/8.' }) }),
    'ene26-c10': () => B.qCrono26({}, true),
    'ene26-c11': () => B.qMSIv({ ops: [[1, 'lee', 0], [2, 'lee', 1], [1, 'escribe', 0, 1], [2, 'escribe', 1, 2]] }, true),
    'ene26-c12': () => ({ titulo: 'Órdenes de memoria de un spinlock', cat: 'cerrojos', grupo: 'spin', puntos: 1,
      enun: ['Este spinlock está incompleto:', pre('std::atomic_flag f;\n\nvoid entrar() {\n  while (f.test_and_set(\n           std::memory_order_XXXX))\n    f.wait(true,\n           std::memory_order_relaxed);\n}\nvoid salir() {\n  f.clear(std::memory_order_YYYY);\n  f.ZZZZ();\n}')],
      partes: [
        parte(.5, ['XXXX', 'YYYY', 'ZZZZ'].map(t => casilla('05', 'ene26c12', t, { oficial: undefined, orden: true })), '1. Valores que dan una implementación correcta y lo más eficiente posible.'),
        parte(.25, [casilla('05', 'ene26c12', 'Si clear fuera relaxed', { t: 'Con relaxed en clear()…' })], '2. ¿Por qué relaxed no basta en clear()?'),
        parte(.25, [casilla('05', 'ene26c12', 'Con todo en seq_cst', { t: 'La solución…' }), sel('Porque…', 'seq_cst da todo lo de acquire y release, y además un orden total', ['seq_cst hace que los hilos entren en orden de llegada', 'seq_cst hace innecesaria la llamada que despierta a los hilos', 'seq_cst convierte las variables normales en atómicas'])], '3. ¿Sigue siendo válida con todo en seq_cst?'),
      ],
      ...delaFuente('05', 'ene26c12'), aviso: () => '',
      sol: () => [...B.fuente('05', 'ene26c12').sol, '3. Con todo en **seq_cst** sigue siendo válida. seq_cst incluye lo que dan acquire y release, así que se mantienen las mismas relaciones sincroniza-con y ocurre-antes. Además impone un orden total. Solo puede ser algo más lenta.'] }),
    'ene26-c13': () => ({ titulo: 'Publicar con release y seguir escribiendo', cat: 'atomicos', grupo: 'publicar', puntos: 1,
      enun: ['Dos funciones se ejecutan en hilos distintos:', pre('// rel = memory_order_release, acq = memory_order_acquire\nint dato{0}, extra{0};\nstd::atomic<int> listo{0};\n\nf:  dato = 42;\n    listo.store(1, rel);\n    extra = 21;\ng:  while (listo.load(acq) < 1) {}\n    std::cout << extra << dato;')],
      partes: [
        parte(.5, [sel('¿Qué imprime?', 'no se puede asegurar nada', ['extra = 21 y dato = 42', 'extra = 0 y dato = 42', 'extra = 0 y dato = 0']), sel('Porque…', 'hay una carrera de datos sobre extra', ['hay una carrera de datos sobre dato', 'hay una carrera de datos sobre listo', 'el bucle while puede no terminar nunca'])], '1. Resultado del programa.'),
        parte(.5, [sel('Con todas las operaciones en seq_cst', 'sigue sin poderse asegurar nada', ['siempre sale extra = 21 y dato = 42', 'siempre sale extra = 0 y dato = 42']), sel('Porque…', 'nada ordena la escritura de extra con su lectura', ['seq_cst ordena todos los accesos a memoria', 'seq_cst convierte extra en una variable atómica'])], '2. ¿Cambia con memory_order_seq_cst?'),
      ],
      ...propia('05', [() => grafoOA('ene26'), 'dato se escribe antes del release: ocurre antes que su lectura. extra se escribe después: nada la ordena con su lectura.', 'Es una carrera de datos, y con ella el comportamiento es indefinido.', 'seq_cst solo cambia las operaciones atómicas. La escritura de extra sigue fuera: la carrera no desaparece.'], { ej: 'ene26c13' }) }),

    /* ── Junio 2026 ── */
    'jun26-c1': () => ({ titulo: 'Tiempo, energía y potencia con perf', cat: 'herr', grupo: 'perf', puntos: .5,
      enun: ['Hay un ejecutable `render` sin parámetros.', '1. ¿Qué mandato da su tiempo total de ejecución con perf?\n2. ¿Se puede medir su energía con perf? ¿Cómo?\n3. ¿Se puede medir su potencia? ¿Cómo?'],
      partes: [parte(.5, ['Tiempo total', 'Energía', 'Potencia'].map(t => casilla('07', 'jun26c1', t)))],
      ...propia('07', ['`perf stat ./render` da el tiempo transcurrido.', 'Sí, con un evento de energía: `perf stat -a -e power/energy-pkg/ ./render`.', 'La potencia no se mide directamente: energía / tiempo.', 'La solución oficial usa `power/energy-cores/` sin `-a`. Valen las dos formas.'], { ej: 'jun26c1' }) }),
    'jun26-c2': () => ({ titulo: 'Dónde van las opciones de Valgrind', cat: 'herr', grupo: 'valgrind', puntos: .5,
      enun: ['Para cada mandato, di si se ejecuta y qué caché L1 de datos se simula.', pre('A)  valgrind --tool=cachegrind --D1=16384,4,64 ./prog\nB)  valgrind --tool=cachegrind ./prog --D1=16384,4,64')],
      partes: [parte(.5, ['En A, la L1D simulada es', 'En B, la L1D simulada es', 'En B, «--D1=…» lo recibe'].map(t => casilla('07', 'jun26c2', t)))],
      ...propia('07', ['Los dos se ejecutan. Lo que va **antes** del ejecutable es para Valgrind; lo que va después, para el programa.', 'En A: 16 KB, 4 vías y líneas de 64 B.', 'En B: la caché por defecto, y `prog` recibe `--D1=…` como argumento.', 'Desde Valgrind 3.21 la simulación de caché hay que pedirla además con `--cache-sim=yes`. En el examen, responde como arriba.'], { ej: 'jun26c2' }) }),
    'jun26-c3': () => ({ titulo: 'Particionadores de oneTBB', cat: 'paral', puntos: .5,
      enun: ['En oneTBB, ¿cuál es el papel de un particionador? ¿En qué consiste cada estrategia?'],
      partes: [parte(.5, ['Su papel', 'Divide hasta llegar al tamaño de grano (1 por defecto)', 'Puede parar antes; es el usado por defecto', 'Reparte por igual, sin equilibrar; mínima sobrecarga', 'Reutiliza la asignación para aprovechar la caché'].map(t => casilla('07', 'jun26c3', t)))],
      ...delaFuente('07', 'jun26c3') }),
    'jun26-c4': () => B.qAhorro({}, true),
    'jun26-c5': () => ({ titulo: 'Latencia e intervalo de iniciación', cat: 'cpu-teoria', puntos: .5,
      enun: ['En las operaciones multiciclo, ¿en qué consisten la latencia y el intervalo de iniciación?'],
      partes: [parte(.5, [sel('Latencia: ciclos que deben pasar entre…', 'una instrucción que produce un resultado y la que lo usa', ['dos emisiones de operaciones del mismo tipo de unidad', 'la captación de una instrucción y su escritura final', 'un salto y la captación de su instrucción destino']), sel('Intervalo de iniciación: ciclos que deben pasar entre…', 'dos emisiones de operaciones del mismo tipo de unidad', ['una instrucción que produce un resultado y la que lo usa', 'el inicio y el final de una operación en su unidad', 'un fallo de caché y la llegada del primer dato'])])],
      ...propia('03', ['**Latencia**: ciclos entre la instrucción que produce un resultado y la que lo usa.', '**Intervalo de iniciación** (o de repetición): ciclos entre dos emisiones de operaciones del mismo tipo.'], { ej: 'cortas' }) }),
    'jun26-c6': () => ({ titulo: 'La relación sincroniza-con', cat: 'mem-teoria', grupo: 'sw', puntos: .5,
      enun: ['Explica en qué consiste una relación sincroniza-con en el modelo de memoria de C++.', 'Una escritura atómica A con release y una lectura con acquire de otro hilo sobre el mismo objeto. ¿Cuándo sincroniza A con la lectura?'],
      partes: [parte(.5, [sel('Es una relación entre operaciones sobre…', 'objetos atómicos', ['cualquier variable compartida', 'variables declaradas volatile', 'líneas de una misma caché']), fijo('Si la lectura obtiene el valor que escribió A', SINO, 'Sí'), fijo('Si A se hubiera escrito con relaxed en vez de release', SINO, 'No'), fijo('Si obtiene el final de una cadena de leer-modificar-escribir que arrancó leyendo A', SINO, 'Sí'), fijo('Si obtiene un valor anterior al que escribió A', SINO, 'No')])],
      ...delaFuente('05', 'jun25c5') }),
    'jun26-c7': () => ({ titulo: 'Promedio con oneTBB sin sincronizar', cat: 'codigo', grupo: 'tbb-reduce', puntos: 1,
      enun: ['Hay que calcular con oneTBB el promedio de un vector de enteros. Sin atómicos, cerrojos ni otra sincronización, y sin suponer cuántos hilos hay. Alguien propone esto:', pre('double promedio(std::vector<long> const & v) {\n  double s = 0.0;\n  tbb::parallel_for(std::size_t{0}, v.size(),\n    [&](std::size_t i) { s += v[i]; });\n  return s / v.size();\n}'), 'Di qué falla y completa la versión buena:', pre('double promedio(std::vector<long> const & v) {\n  double s = tbb::parallel_reduce(\n    tbb::blocked_range<std::size_t>(0, v.size()),\n    /* A */,\n    [&](auto const & r, double acc) {\n      for (auto i = r.begin(); i != r.end(); ++i) {\n        /* B */\n      }\n      return acc;\n    },\n    /* C */);\n  return /* D */;\n}')],
      partes: [parte(1, [sel('Fallo de la primera versión', 'carrera de datos sobre s', ['carrera de datos sobre v', 'i es compartida entre los hilos', 'parallel_for no admite lambdas']), sel('Hueco A', '0.0', ['1.0', 'v[0]', 'v.size()']), sel('Hueco B', 'acc += static_cast<double>(v[i]);', ['s += static_cast<double>(v[i]);', 'acc = static_cast<double>(v[i]);', 'acc += static_cast<double>(i);']), sel('Hueco C', 'std::plus<double>{}', ['std::multiplies<double>{}', 'std::minus<double>{}', 'std::divides<double>{}']), sel('Hueco D', 's / static_cast<double>(v.size())', ['s', 's / tbb::this_task_arena::max_concurrency()', 's / static_cast<double>(v.size() - 1)'])])],
      ...propia('07', ['`s` se captura por referencia y la escriben varios hilos: carrera de datos.', 'Con `parallel_reduce` cada tarea acumula en su propio parcial `acc`, que empieza en **0.0**.', 'B: `acc += static_cast<double>(v[i]);`. C: `std::plus` une los parciales.', 'D: se divide la suma entre el número de **elementos**, no de hilos.'], { ej: 'jun26c7' }) }),
    'jun26-c8': () => B.qTags({}, true),
    'jun26-c9': () => B.qTres({}, true),
    'jun26-c10': () => ({ titulo: 'Fusión de arrays', cat: 'cache-teoria', puntos: .5,
      enun: ['Se parte de este código:', pre('constexpr int N = 1024;\n\nvoid corrige(std::array<double, N> & muestra,\n             std::array<double, N> const & ganancia,\n             std::array<double, N> const & ajuste) {\n  for (int i = 0; i < N; ++i) {\n    muestra[i] = muestra[i] * ganancia[i] + ajuste[i];\n  }\n}'), 'Aplica fusión de arrays sin cambiar el resultado.', pre('struct Dato { /* A */ };\n\nvoid g(std::array<Dato, N> & e) {\n  for (int i = 0; i < N; ++i) { /* B */ }\n}')],
      partes: [parte(.5, [sel('Hueco A', 'double muestra, ganancia, ajuste;', ['std::array<double, N> muestra, ganancia, ajuste;', 'double * muestra, * ganancia, * ajuste;', 'std::array<double, 3> muestra;']), sel('Hueco B', 'e[i].muestra = e[i].muestra * e[i].ganancia + e[i].ajuste;', ['e.muestra[i] = e.muestra[i] * e.ganancia[i] + e.ajuste[i];', 'e[i].muestra = e[i].ganancia * e[i].ajuste + e[i].muestra;', 'e[i].ganancia = e[i].muestra * e[i].ganancia + e[i].ajuste;'])])],
      ...propia('04', ['Cada elemento de la estructura lleva los tres valores: `double muestra, ganancia, ajuste;`.', 'Se indexa el array y se elige el campo: `e[i].muestra = e[i].muestra * e[i].ganancia + e[i].ajuste;`.', 'Así cada línea de caché trae juntos los tres datos que se usan en la misma vuelta.'], { ej: 'jun26c10' }) }),
    'jun26-c11': () => B.qUnroll({}, true),
    'jun26-c12': () => B.qDir({}, true),
    'jun26-c13': () => ({ titulo: 'Spinlock con un entero y fetch_or', cat: 'cerrojos', grupo: ['spin', 'captar-y-operar'], puntos: 1,
      enun: ['Se sustituye el `atomic_flag` de este spinlock por un `std::atomic<int>`, usando captar y operar y un almacenamiento.', pre(COD_CERROJO), pre('class cerrojo {\n  std::atomic<int> m_{0};\npublic:\n  void entrar() { while (/* A */) {} }\n  void salir()  { /* B */ }\n};')],
      partes: [parte(1, [sel('A', 'm_.fetch_or(1)', ['m_.fetch_or(0)', 'm_.fetch_and(1)', '!m_.fetch_or(1)']), sel('B', 'm_.store(0);', ['m_.store(1);', 'm_.fetch_or(0);', 'm_.fetch_and(1);'])])],
      ...propia('05', ['`fetch_or(1)` devuelve el valor anterior y deja un 1. Solo quien recibe 0 sale del bucle.', '`salir` escribe 0. Sin orden explícito las dos operaciones son seq_cst.'], { ej: 'jun26c13' }) }),
  };

  function casoMSI(id) { return AE.sims05.casosMSI.find(x => x.id === id); }
  function grafoOA(id) { const S = AE.sims05, c = S.casosOA.find(x => x.id === id), res = mp().ocurre({ atomicas: c.atomicas, hilos: c.h, despues: c.despues }); return S.grafo(res, res.ub ? res.ejecCarrera : res.salidas[0].ejec); }

  /* Cuestiones casi iguales: en la mezcla no salen dos del mismo grupo (además del «grupo» de cada una) */
  const PAREJAS = { 'ene26-c1': 'etiqueta', 'jun26-c8': 'etiqueta', 'ene26-c7': 'amdahl-clases', 'jun26-c4': 'amdahl-clases', 'ene25-p3': 'msi', 'ene26-c11': 'msi', 'ene26-c8': 'tasas', 'jun26-c9': 'tasas', 'ene25-p2': 'desenrollar', 'jun26-c11': 'desenrollar', 'ene26-c10': 'cronograma', 'jun25-p3': 'cronograma' };
  B.grupos = q => [].concat(q.grupo || [], PAREJAS[q.id] || []);

  /* ═════════════ los cuatro modelos, en el orden del examen ═════════════ */
  const serie = (p, n) => Array.from({ length: n }, (_, i) => p + (i + 1));
  B.MODELOS = {
    ene25: { t: 'Enero 2025', min: 150, qs: [...serie('c', 6), ...serie('p', 5)] },
    jun25: { t: 'Junio 2025', min: 120, qs: [...serie('c', 6), ...serie('p', 5)] },
    ene26: { t: 'Enero 2026', min: 150, qs: serie('c', 13) },
    jun26: { t: 'Junio 2026', min: 150, qs: serie('c', 13) },
  };
  for (const k in B.MODELOS) B.MODELOS[k].qs = B.MODELOS[k].qs.map(q => `${k}-${q}`);
  B.IDS = Object.keys(R);
  B.etiqueta = id => { const [, t, n] = id.match(/-([cp])(\d+)$/) || []; return `${t === 'p' ? 'Problema' : 'Cuestión'} ${n}`; };
  B.origen = id => { const [k] = id.split('-'); return `${B.MODELOS[k].t} · ${id.split('-')[1].toUpperCase()}`; };

  const hechas = {};
  /** La cuestión del examen real, tal cual */
  B.cuestion = id => {
    if (!hechas[id]) hechas[id] = { id, etq: B.etiqueta(id), origen: B.origen(id), ...R[id]() };
    return hechas[id];
  };
  B.modelo = k => B.MODELOS[k].qs.map(B.cuestion);
})(typeof globalThis !== 'undefined' ? globalThis : this);
