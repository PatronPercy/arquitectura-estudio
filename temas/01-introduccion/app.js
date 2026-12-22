/* Montaje de la web del tema 01 */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;

  function inicio(el) {
    const p = AE.progreso.ver(), nT = AE.teoria01.length, te = Object.keys(p).filter(k => /^teoria-/.test(k)).length, nE = Object.keys(p).filter(k => /^ej-/.test(k)).length;
    AE.poner(el, h('h1', 'Introducción a la arquitectura'), h('p', { style: 'font-size:19px;margin:14px 0 22px' }, 'Qué es la arquitectura, tres revoluciones, cinco clases de computador y las formas de hacer cosas a la vez. Es el tema más corto: no tiene boletín ni una cuestión propia en los cuatro exámenes. Sus ideas vuelven en todos los demás.'),
      h('div.revs', [['1.ª', 'Microprocesador', 'La CPU en un chip', 'Intel 4004, 1971', 2], ['2.ª', 'ILP', 'Más instrucciones por ciclo', 'Pentium 4', 3], ['3.ª', 'Paralelismo explícito', 'El software reparte el trabajo', 'Core i7, 4 núcleos', 4]].map(([n, t, d, c, u]) => h('a', { href: '#teoria-' + u }, h('b', n), h('strong', t), h('span', d), h('span.mono', c)))),
      h('div.fila', { style: 'margin:22px 0 40px' }, h('a.boton.pri', { href: '#teoria-1' }, te ? `Seguir con la teoría (${te} de ${nT} repasadas)` : 'Empezar por la teoría'), h('a.boton', { href: '#sim-flynn' }, 'Ir a los simuladores'), h('a.boton', { href: '#ejercicios' }, nE ? `Ejercicios (${nE} resueltos)` : 'Hacer ejercicios'), h('a.boton', { href: '#test' }, p.test != null ? `Test (mejor marca: ${Math.round(p.test * 15)} de 15)` : 'Hacer el test')),
      h('h2', 'Lo que vas a reutilizar'), AE.tabla(['Idea', 'Dónde vuelve', 'Fuente'], [
        ['ILP: solapar instrucciones', h('a', { href: '../03-cpu/index.html' }, '03 · CPU'), AE.fuente('L1_1 · 8')],
        ['Cachés para bajar la latencia media', 'Memoria caché', AE.fuente('L1_1 · 8')],
        ['Coherencia, consistencia e hilos', 'Multiprocesadores', AE.fuente('L1_1 · 13')],
        ['Rendimiento, energía y coste', 'Rendimiento y energía', AE.fuente('L1_1 · 14')],
        ['Servidores y gran escala', 'Infraestructuras', AE.fuente('L1_1 · 16')],
        ['Datos, tareas y peticiones', 'Multiprocesadores y OpenMP', AE.fuente('L1_1 · 18')]]),
      h('h2', { style: 'margin-top:44px' }, 'Simuladores'), h('div.unidades', AE.sims01.lista.map(([id, n, d]) => h('a', { href: '#sim-' + id }, n, h('span', d)))));
  }
  function sim(el, sub) {
    const L = AE.sims01.lista, id = L.some(x => x[0] === sub) ? sub : L[0][0];
    AE.poner(el, h('nav.unidades', { 'aria-label': 'Simuladores', style: 'margin-top:0' }, L.map(([k, n, d]) => h('a', { href: '#sim-' + k, 'aria-current': k === id ? 'true' : null }, n, h('span', d)))));
    const c = h('div'); el.append(c); AE.centrar(el); return AE.sims01[id](c);
  }
  const AVISOS = [
    ['L1_1 · 5 (también 3, 9, 12 y 14)', 'En la gráfica, dos puntos llevan las etiquetas 49.419 y 49.967. Por su altura valen unos 37.000 y 40.000, y quedan claramente por debajo del punto de 49.875. No te aprendas esas dos cifras.', 'Alta: se ve en la propia figura'],
    ['L1_1 · 10', 'Da 90 nm, 50 millones de transistores y 22 etapas para el Pentium 4. Según fuentes externas, el Pentium 4 de 90 nm tenía unos 125 millones y 31 etapas; los 50 millones se parecen al anterior, de 130 nm (unos 55). Para el examen, usa las cifras de la diapositiva.', 'Media: dato de fuera del material'],
    ['L1_1 · 7', 'Da 108 kHz y 12 V para el Intel 4004. Las fuentes externas consultadas, que citan las hojas del fabricante, hablan de hasta 740 kHz y 15 V. La cifra de 108 kHz circula en material divulgativo, incluido alguno de Intel. Para el examen, usa las de la diapositiva.', 'Media: dato de fuera del material'],
  ];
  function avisos(el) {
    AE.poner(el, h('h2', 'Cosas que conviene saber del material'), h('p', 'No hay soluciones oficiales en este tema. Estas son las cifras que no cuadran.'),
      AE.tabla(['Dónde', 'Qué pasa', 'Seguridad'], AVISOS.map(a => [h('b', a[0]), a[1], a[2]])),
      h('h2', { style: 'margin-top:44px' }, 'Dos detalles de la diapositiva 19'),
      h('ul', ['A la frase sobre lo que clasifica Flynn le falta una palabra. Se entiende: clasifica los flujos visibles de instrucciones y de datos.', 'La presentación cita SISD, SIMD y MIMD. La cuarta combinación, MISD (varias instrucciones sobre un dato), no aparece en ella.'].map(x => h('li', { style: 'margin:7px 0;max-width:80ch' }, x))),
      h('h2', { style: 'margin-top:44px' }, 'Suposiciones de los simuladores'),
      h('ul', ['Flynn en marcha: suma y resta tardan un ciclo. SIMD solo junta en una instrucción operaciones iguales, y puede juntarlas aunque no sean vecinas. No se cuentan las lecturas de memoria.',
        'En MIMD, cada procesador coge el siguiente elemento cuando queda libre. La coordinación se paga una vez, al principio.',
        'Con la cadena activada, cada operación parte del resultado de la anterior y no se reordena.',
        'Datos frente a tareas: un núcleo libre coge una tarea lista y no la suelta. El coste de coordinar se suma a cada tarea. El reparto es por prioridad y no siempre es el óptimo.',
        'Las tres revoluciones: rendimiento = frecuencia × IPC × factor de núcleos, con la ley de Amdahl. No sale de las diapositivas. Ignora memoria, cachés y repertorio de instrucciones.',
        'La curva: los límites de los tramos (1986, 2003, 2011, 2015) se han leído de la figura y son aproximados.',
        '¿Qué clase es?: primero se descarta por los intervalos de precio y después se cuentan los factores. Es una ayuda para razonar, no una regla del curso.'].map(x => h('li', { style: 'margin:7px 0;max-width:80ch' }, x))));
  }
  AE.montar({ id: '01', titulo: '01 · Introducción', color: '#f2c14e', secciones: [
    { id: 'inicio', t: 'Inicio', render: inicio },
    { id: 'teoria', t: 'Teoría', render: (el, s) => AE.teoria(el, AE.teoria01, s) },
    { id: 'sim', t: 'Simuladores', render: sim },
    { id: 'ejercicios', t: 'Ejercicios', render: (el, s) => AE.ejercicios(el, AE.ejercicios01(), s) },
    { id: 'test', t: 'Test', render: el => AE.test(el, AE.preguntas01) },
    { id: 'avisos', t: 'Avisos', render: avisos }] });
})(globalThis);
