/* Montaje de la web del tema 07 */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, m = AE.m;
  const REGLAS = [
    ['parallel', 'Todos los hilos', 'Sí, al final', 'P1_1 · 5'],
    ['for', 'Se reparten las iteraciones', 'Sí, salvo nowait', 'P1_1 · 17'],
    ['sections', 'Cada sección, un hilo', 'Sí, salvo nowait', 'P1_1 · 9'],
    ['single', 'Un hilo cualquiera', 'Sí, salvo nowait', 'P1_1 · 7'],
    ['master', 'El hilo 0', 'No', 'P1_1 · 8'],
    ['critical', 'Todos, de uno en uno', 'No', 'P1_1 · 29'],
    ['barrier', 'Nadie ejecuta nada', 'Es la barrera', 'P1_1 · 29'],
  ];
  const DATOS = [
    ['shared', 'Una para todos', 'El que tenía', 'Lo que hayan hecho los hilos', 'P1_1 · 12'],
    ['private', 'Una por hilo', 'Indeterminado', 'La original no cambia', 'P1_1 · 16'],
    ['firstprivate', 'Una por hilo', 'El previo', 'La original no cambia', 'P1_1 · 13'],
    ['lastprivate', 'Una por hilo', 'Indeterminado', 'La de la última iteración', 'P1_1 · 14'],
    ['reduction', 'Una por hilo', 'El neutro del operador', 'Todas combinadas con la original', 'P1_1 · 24'],
  ];
  function inicio(el) {
    const p = AE.progreso.ver(), nT = AE.teoria07.length, te = Object.keys(p).filter(k => /^teoria-/.test(k)).length, nE = Object.keys(p).filter(k => /^ej-/.test(k)).length;
    const costes = m.ompCostes({ n: 16, perfil: 'densa', ini: 4, largo: 4, factor: 6 }), demo = h('div');
    let tipo = 'static';
    const pinta = () => {
      const R = m.ompPlan({ costes, p: 4, tipo, chunk: tipo === 'static' ? 0 : 1 }), maximo = m.ompPlan({ costes, p: 4, tipo: 'static' }).total;
      AE.vaciar(demo, h('p', h('b', 'Un bucle de 16 vueltas y 4 hilos. '), 'Las vueltas 4 a 7 cuestan seis veces más.'),
        h('div.fila', { role: 'group', 'aria-label': 'Planificación' }, ['static', 'dynamic'].map(k => h('button.mini', { type: 'button', 'aria-pressed': String(k === tipo), onclick: () => { tipo = k; pinta(); } }, k === 'static' ? 'static' : 'dynamic,1'))),
        h('div.rueda', h('div.gantt', Array.from({ length: 4 }, (_, k) => h('div.gfila', h('b', `Hilo ${k}`), h('div.gpista', R.bloques.filter(b => b.hilo === k).map(b => h('i', { style: `left:${b.ini / maximo * 100}%;width:${(b.fin - b.ini) / maximo * 100}%;--c:var(--h${k})`, title: `iteraciones ${b.desde} a ${b.hasta - 1}` }, b.hasta - b.desde > 1 ? `${b.desde}–${b.hasta - 1}` : String(b.desde)))))))),
        h('p.nota', `Tiempo ${R.total}. Speedup ${AE.fmt(R.speedup, 2)} con 4 hilos.`));
    };
    pinta();
    AE.poner(el, h('h1', 'Laboratorios, OpenMP y la práctica'), h('p', { style: 'font-size:19px;margin:14px 0 22px' }, 'Leer código paralelo, medirlo y repartirlo bien. Aquí no se escribe C: se lee, se elige y se calcula.'),
      h('div.panel', demo),
      h('div.fila', { style: 'margin:22px 0 40px' }, h('a.boton.pri', { href: '#teoria-1' }, te ? `Seguir con la teoría (${te} de ${nT} repasadas)` : 'Empezar por la teoría'), h('a.boton', { href: '#sim-perf' }, 'Ir a los simuladores'), h('a.boton', { href: '#ejercicios' }, nE ? `Ejercicios (${nE} resueltos)` : 'Hacer ejercicios'), h('a.boton', { href: '#test' }, p.test != null ? `Test (mejor marca: ${Math.round(p.test * 15)} de 15)` : 'Hacer el test')),
      h('h2', 'Quién ejecuta y quién espera'), AE.tabla(['Construcción', 'Quién ejecuta', '¿Barrera al final?', 'Fuente'], REGLAS.map(r => [h('code', r[0]), r[1], r[2], AE.fuente(r[3])])),
      h('h2', { style: 'margin-top:44px' }, 'Las cláusulas de datos'), AE.tabla(['Cláusula', 'Variables', 'Valor al empezar', 'Al salir', 'Fuente'], DATOS.map(r => [h('code', r[0]), r[1], r[2], r[3], AE.fuente(r[4])])),
      h('h2', { style: 'margin-top:44px' }, 'Simuladores'), h('div.unidades', AE.sims07.lista.map(([id, n, d]) => h('a', { href: '#sim-' + id }, n, h('span', d)))));
  }
  function sim(el, sub) {
    const L = AE.sims07.lista, id = L.some(x => x[0] === sub) ? sub : L[0][0];
    AE.poner(el, h('nav.unidades', { 'aria-label': 'Simuladores', style: 'margin-top:0' }, L.map(([k, n, d]) => h('a', { href: '#sim-' + k, 'aria-current': k === id ? 'true' : null }, n, h('span', d)))));
    const c = h('div'); el.append(c); AE.centrar(el); return AE.sims07[id](c);
  }
  /* [dónde, qué pasa, seguridad, qué responder, ejercicio] */
  const AFECTAN = [
    ['Ejemplos OpenMP · ej. 4', 'Un comentario dice que tras `single` no hay barrera. La hay, salvo con `nowait`. El mensaje del `single` puede salir antes que algún «antes» de otro hilo, pero nunca después de un «después».', 'Alta', '`single` tiene barrera implícita al final, salvo con `nowait`.', 'quien'],
    ['Ejemplos OpenMP · ej. 6 (mal)', 'Un comentario dice que `b` tampoco es predecible. Las copias privadas no lo son, pero el `printf` de fuera imprime la original, que sigue en 44 (P1_1 · 16).', 'Alta, con un compilador actual', 'las copias de `private` empiezan indeterminadas y la original no cambia.', 'clausulas'],
    ['Ejemplos OpenMP · ej. 5', 'Se afirma que con 2 secciones y 4 hilos ejecutan una sección dos hilos distintos. No está garantizado: en una prueba propia con GCC, muchas veces el mismo hilo hizo las dos. Además, las sumas sobre `comun` sin proteger son una carrera.', 'Alta', 'cada sección se ejecuta una vez, sin garantizar qué hilo. Escribir la misma variable sin proteger es una carrera.', 'quien'],
    ['Lab 1 · p. 3', 'Dice que stan tiene 128 núcleos físicos. La Práctica habla de 128 núcleos, sin decir de qué tipo. El `lscpu` del examen da 56 físicos y 112 lógicos.', 'Alta', 'con el `lscpu` del enunciado: físicos = núcleos por socket × sockets.', 'ene26c1'],
    ['Enero 2026 · C6', 'La solución incluye `<oneapi/tbb.hpp>`, que no existe en oneTBB, y escribe `v y` como nombre del primer parámetro. La lógica es correcta.', 'Alta: erratas', 'la cabecera es `<oneapi/tbb.h>` y el parámetro se llama `v`.', 'ene26c6'],
    ['Junio 2026 · C2', 'Desde Valgrind 3.21, cachegrind no simula la caché si no se pide `--cache-sim=yes`. Comprobado con la 3.22.', 'Media: depende de la versión', 'como la solución oficial. La opción `--cache-sim=yes` es un añadido que puedes mencionar.', 'jun26c2'],
    ['Enero 2025 · C2 y Junio 2026 · C1', 'Las soluciones miden la energía sin `-a`. No es un error. El laboratorio pone `-a` porque los contadores son de todo el procesador.', 'Matiz', 'valen las dos formas; `-a` es la prudente.', 'jun26c1'],
  ];
  const CURIOSIDADES = [
    ['Ejemplos OpenMP · ej. 2 y 3', '`printf` sí es seguro entre hilos en C11 y POSIX; en el ejemplo 2 el `critical` hace falta por el `x++`.'],
    ['P1_1 · 29 y 30', '`atomic` no se limita a lo que tenga la ISA: si falta la instrucción, el compilador usa un bucle de comparar e intercambiar o un cerrojo.'],
  ];
  const SUPUESTOS = [
    'Planificaciones: static sin chunk da una iteración más a los primeros hilos. guided da max(chunk, ⌈restantes / hilos⌉), como GCC. Si dos hilos piden a la vez, va antes el de menor número. La sobrecarga se paga por bloque pedido y no por la última petición vacía.',
    'Ámbito: el reparto es static sin chunk. «?» significa indeterminado según el lenguaje, aunque en una ejecución concreta veas un número.',
    'Carreras: cada hilo ejecuta sus pasos en orden y todos ven la memoria al momento (consistencia secuencial). En una máquina real, además, el compilador puede guardar x en un registro.',
    'Región paralela: single lo coge el primer hilo en llegar; las secciones, por orden de llegada; todas las secciones críticas comparten cerrojo.',
    'CSC: el tiempo es proporcional a los no nulos. No se modelan la caché, los atómicos ni la suma de los vectores privados.',
    'Lab 2: motor de la web 03 con salto en EX y predicho no tomado. La pseudoinstrucción la se cuenta como lui + addi. Los registros empiezan a cero. No se ha comparado con Ripes real; sí se ha mirado el código de su unidad de riesgos sin forwarding, que permite leer en ID en el mismo ciclo que WB.',
  ];
  function avisos(el) {
    const titulo = t => h('h3', { style: 'margin-top:28px' }, t);
    AE.poner(el, h('h2', 'Cosas del material que conviene revisar'), h('p', 'Diferencias que han aparecido al comprobar el material. Pregúntalas en clase antes de darlas por erratas: puede haber una suposición que no esté escrita.'),
      titulo('Afecta al examen'),
      h('ul.avisos', AFECTAN.map(a => h('li', h('b', a[0]), h('p', { html: AE.md(a[1]) }), h('p', h('b', 'En el examen, responde: '), h('span', { html: AE.md(a[3]) })), h('p.nota', `Seguridad: ${a[2]}. `, h('a', { href: '#ejercicios-' + a[4] }, 'Ver ejercicio'))))),
      titulo('Curiosidades'),
      h('ul.avisos', CURIOSIDADES.map(a => h('li', h('p', h('b', a[0] + '. '), h('span', { html: AE.md(a[1]) }))))),
      h('h2', { style: 'margin-top:44px' }, 'Suposiciones de los simuladores'), h('ul', SUPUESTOS.map(x => h('li', { style: 'margin:7px 0;max-width:80ch' }, x))));
  }
  AE.montar({ id: '07', titulo: '07 · Laboratorios y práctica', color: '#6fd6d6', secciones: [
    { id: 'inicio', t: 'Inicio', render: inicio },
    { id: 'teoria', t: 'Teoría', render: (el, s) => AE.teoria(el, AE.teoria07, s) },
    { id: 'sim', t: 'Simuladores', render: sim },
    { id: 'ejercicios', t: 'Ejercicios', render: (el, s) => AE.ejercicios(el, AE.ejercicios07(), s) },
    { id: 'test', t: 'Test', render: el => AE.test(el, AE.preguntas07) },
    { id: 'avisos', t: 'Avisos', render: avisos }] });
})(globalThis);
