/* Montaje de la web del tema 03 */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const REGLAS = [
    ['Segmentado sin adelantar', 'RAW', 'ID del consumidor en el mismo ciclo que WB del productor', 'E3_2 · p. 3'],
    ['Segmentado con adelantamiento', 'RAW tras ALU', 'EX del consumidor justo después de EX del productor', 'Resumen · p. 1'],
    ['Segmentado con adelantamiento', 'RAW tras carga', 'EX del consumidor justo después del último ciclo de M', 'Resumen · p. 1'],
    ['Segmentado', 'Salto tomado', 'IF correcto en el ciclo siguiente a ID del salto', 'Resumen · p. 1'],
    ['Marcador', 'RAW', 'RO del consumidor en el mismo ciclo que WB', 'Resumen · p. 1'],
    ['Marcador', 'WAR', 'WB después de que la anterior termine RO', 'Resumen · p. 1'],
    ['Marcador', 'WAW', 'RO en el ciclo siguiente al WB de la anterior', 'Resumen · p. 1'],
    ['Tomasulo', 'RAW', 'EX del consumidor en el mismo ciclo que WB', 'Resumen · p. 2'],
    ['Tomasulo', 'Salto tomado', 'IF correcto en el ciclo siguiente a EX del salto', 'Resumen · p. 2'],
    ['Con ROB', 'Salto mal predicho', 'IF correcto en el ciclo siguiente a C del salto', 'Resumen · p. 2'],
  ];
  function inicio(el) {
    const p = AE.progreso.ver(), nT = AE.teoria03.length, te = Object.keys(p).filter(k => /^teoria-/.test(k)).length, nE = Object.keys(p).filter(k => /^ej-/.test(k)).length;
    const ejem = AE.m.tomasulo(AE.m.programa(AE.sims03.prog.L36), {}), cro = h('div'); let t = 7;
    const pinta = () => AE.vaciar(cro, AE.crono(ejem.filas, { n: ejem.n, hasta: t, hoy: t }), h('div.fila', { style: 'margin-top:12px' }, h('button', { type: 'button', disabled: t <= 1, onclick: () => { t--; pinta(); } }, '◀ Ciclo anterior'), h('button.pri', { type: 'button', disabled: t >= ejem.n, onclick: () => { t++; pinta(); } }, 'Ciclo siguiente ▶'), h('span.nota', `Ciclo ${t} de ${ejem.n}. ¿Qué instrucción empieza EX en el siguiente?`)));
    pinta();
    AE.poner(el, h('h1', 'CPU y paralelismo a nivel de instrucción'), h('p', { style: 'font-size:19px;margin:14px 0 22px' }, 'De la segmentación al búfer de reordenación. En los cuatro exámenes anteriores cayó un cronograma o la planificación de un bucle, por entre 1 y 2,25 puntos.'),
      h('div.panel', cro),
      h('div.fila', { style: 'margin:22px 0 40px' }, h('a.boton.pri', { href: '#teoria-1' }, te ? `Seguir con la teoría (${te} de ${nT} repasadas)` : 'Empezar por la teoría'), h('a.boton', { href: '#sim-segmentado' }, 'Ir a los simuladores'), h('a.boton', { href: '#ejercicios' }, nE ? `Ejercicios (${nE} resueltos)` : 'Hacer ejercicios'), h('a.boton', { href: '#test' }, p.test != null ? `Test (mejor marca: ${Math.round(p.test * 15)} de 15)` : 'Hacer el test')),
      h('h2', 'Las reglas que deciden un cronograma'), h('p', 'Los simuladores las siguen al pie de la letra. Si un enunciado dice otra cosa, manda el enunciado.'),
      AE.tabla(['Máquina', 'Situación', 'Qué se hace', 'Fuente'], REGLAS.map(r => [h('b', r[0]), r[1], r[2], AE.fuente(r[3])])),
      h('h2', { style: 'margin-top:44px' }, 'Simuladores'), h('div.unidades', AE.sims03.lista.map(([id, n, d]) => h('a', { href: '#sim-' + id }, n, h('span', d)))));
  }
  function sim(el, sub) {
    const L = AE.sims03.lista, id = L.some(x => x[0] === sub) ? sub : L[0][0];
    AE.poner(el, h('nav.unidades', { 'aria-label': 'Simuladores', style: 'margin-top:0' }, L.map(([k, n, d]) => h('a', { href: '#sim-' + k, 'aria-current': k === id ? 'true' : null }, n, h('span', d)))));
    const c = h('div'); el.append(c); AE.centrar(el); return AE.sims03[id](c);
  }
  const AVISOS = [
    ['Junio 2026 · C11', 'El desenrollado oficial separa el acumulador t4 en dos y cambia lo que se guarda en memoria. Conservando el resultado salen 24 ciclos cada dos iteraciones y una aceleración de 2, no de 2,28.', 'Alta', 'jun26c11'],
    ['Junio 2025 · P3 a', 'La segunda vuelta aparece en el ciclo 24. Con la regla que usa el apartado b tendría que ser el 25.', 'Alta', 'jun25p3'],
    ['L3_8 · 13 y 15', 'El salto empieza EX en el ciclo 5, pero R6 no se difunde hasta el 6. Todo lo posterior se retrasa un ciclo.', 'Alta', 'l38'],
    ['E3_2 · ej. 1', 'R3 entre `sw` y `mult` es WAR, no WAW. Falta el WAW de R2.', 'Alta', 'e32'],
    ['E3_4 · ej. 1.4', 'La bifurcación retrasada termina en el ciclo 14, como en su tabla, no en el 13 del texto.', 'Alta', 'e34'],
    ['Enero 2025 · P2 d', '33 ciclos por vuelta es válido pero mejorable a 30. Hay erratas en los desplazamientos.', 'Alta: no es un error, salvo las erratas', 'ene25p2'],
    ['Enero 2025 · P2 c', 'El factor máximo con 16 registros es 5, salvo que se exijan potencias de 2.', 'Media: depende de lo que se pida', 'ene25p2'],
    ['E3_3', 'El enunciado habla de porcentaje de tiempo y la solución lo usa como porcentaje de instrucciones.', 'Media: es ambiguo', 'e33'],
    ['L3_5 · 13', 'Un (0,2) no usa historia y un (1,2) usa un salto. El texto dice uno más en cada caso. Los tamaños son correctos.', 'Alta', null],
    ['L3_5 · 22', 'Los 9 ciclos son correctos, pero no son el mínimo: usando la ranura del salto se baja a 7.', 'No es un error', null],
    ['L3_4 · 18', 'Habla de 3 etapas para el destino y 1 para la condición. La tabla de la diapositiva 19 usa 2 y 3 ciclos, que es lo que sigue la web.', 'Media', null],
    ['L3_1 · 15', 'Dice que se solapan IF y WB. Son ID y WB.', 'Alta', null],
  ];
  function avisos(el) {
    AE.poner(el, h('h2', 'Soluciones oficiales que conviene revisar'), h('p', 'Al recalcular los ejercicios han aparecido estas diferencias. Pregúntalas en clase antes de darlas por erratas: puede haber una suposición que no esté escrita.'),
      AE.tabla(['Dónde', 'Qué pasa', 'Seguridad', ''], AVISOS.map(a => [h('b', a[0]), h('span', { html: AE.md(a[1]) }), a[2], a[3] ? h('a', { href: '#ejercicios-' + a[3] }, 'Ver ejercicio') : ''])),
      h('h2', { style: 'margin-top:44px' }, 'Suposiciones de los simuladores'),
      h('ul', ['En el Marcador, una unidad ocupada se libera con el WB, igual que en un riesgo WAW. El material no trae ningún ejemplo de este caso.', 'En Tomasulo, una estación queda disponible en el ciclo siguiente al WB de quien la usaba.', 'Los accesos a memoria seguidos no se estorban en Marcador ni en Tomasulo, como en los ejemplos de clase.', 'Un almacenamiento espera a tener dirección y dato antes de empezar EX, como en E3_6.', 'Las instrucciones lógicas usan el sumador y `nop` no usa ninguna unidad.'.replace(/`/g, ''), 'Con ROB, un almacenamiento muestra M antes de C, como en el resumen de cronogramas, pero la memoria no cambia hasta C.', 'Tras un salto sin resolver, las instrucciones siguientes avanzan, como dice el resumen de cronogramas.'].map(x => h('li', { style: 'margin:7px 0;max-width:80ch' }, x))));
  }
  AE.montar({ id: '03', titulo: '03 · CPU', color: 'light-dark(#ff9a5c,#ff9a5c)', secciones: [
    { id: 'inicio', t: 'Inicio', render: inicio },
    { id: 'teoria', t: 'Teoría', render: (el, s) => AE.teoria(el, AE.teoria03, s) },
    { id: 'sim', t: 'Simuladores', render: sim },
    { id: 'ejercicios', t: 'Ejercicios', render: (el, s) => AE.ejercicios(el, AE.ejercicios03(), s) },
    { id: 'test', t: 'Test', render: el => AE.test(el, AE.preguntas03) },
    { id: 'avisos', t: 'Avisos', render: avisos }] });
})(globalThis);
