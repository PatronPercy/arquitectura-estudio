/* Montaje de la web del tema 04 */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, m = AE.m, f = AE.fmt;
  const FORMULAS = [
    ['Líneas y conjuntos', 'líneas = capacidad / línea · conjuntos = líneas / vías', 'E4_1 · ej. 1 y 2'],
    ['Campos', 'desplaz. = log₂ línea · índice = log₂ conjuntos · etiqueta = el resto', 'L4_1 · 8'],
    ['Tiempo medio', 't acierto + tasa de fallos · penalización', 'L4_1 · 14'],
    ['Dos niveles', 't₁ + m₁ · (t₂ + m₂ · penalización de L2)', 'L4_2 · 8'],
    ['Tasa global de L2', 'm₁ · m₂ (locales)', 'L4_2 · 8'],
    ['Ciclos de detención', 'IC · accesos por instrucción · tasa de fallos · penalización', 'L4_1 · 15'],
    ['Tiempo de CPU', '(ciclos de CPU + ciclos de detención) · periodo', 'L4_1 · 15'],
  ];
  /* Demostración de la portada: una caché de 4 líneas y 2 vías que se avanza acceso a acceso */
  function demo(caja) {
    const sec = m.leeAccesos('R 0x00, R 0x04, R 0x40, R 0x00, R 0x80, R 0x40, R 0x10, R 0x00'), R = m.traza(sec, { tam: 64, linea: 16, vias: 2 }, { bits: 8 });
    let t = 3;
    const pinta = () => {
      const fotos = {}; for (let i = 0; i < t; i++) fotos[R.pasos[i].indice] = R.pasos[i].foto;
      const p = R.pasos[t - 1];
      AE.vaciar(caja, h('div.tira', R.pasos.map((x, i) => h('span' + (i >= t ? '' : x.acierto ? '.h' : '.x') + (i === t - 1 ? '.on' : ''), m.hex(x.dir, 2)))),
        h('div.rueda', h('table.lineas', h('thead', h('tr', h('th', 'Conjunto'), h('th', 'Vía 0'), h('th', 'Vía 1'))), h('tbody', [0, 1].map(c => h('tr', h('th', c), [0, 1].map(v => { const l = fotos[c] && fotos[c][v]; return h('td' + (p && p.indice === c && p.via === v ? (p.acierto ? '.acierto' : '.fallo') : ''), l ? `bytes ${m.hex(l.bloque * 16, 2)} a ${m.hex(l.bloque * 16 + 15, 2)}` : h('span.nota', 'vacía')); })))))),
        h('p', p ? [h('b.' + (p.acierto ? 'si-txt' : 'no-txt'), p.acierto ? 'Acierto' : `Fallo ${p.clase === 'obligatorio' ? 'obligatorio' : 'de ' + p.clase}`), p.victima ? `. Sale el bloque que empieza en ${m.hex(p.victima.bloque * 16, 2)}.` : '.'] : 'Caché vacía.'),
        h('div.fila', h('button', { type: 'button', disabled: t <= 0, onclick: () => { t--; pinta(); } }, '◀ Acceso anterior'), h('button.pri', { type: 'button', disabled: t >= R.pasos.length, onclick: () => { t++; pinta(); } }, 'Acceso siguiente ▶'), h('span.nota', `${t} de ${R.pasos.length}. ¿Acertará el siguiente?`)));
    };
    pinta();
  }
  function inicio(el) {
    const p = AE.progreso.ver(), nT = AE.teoria04.length, te = Object.keys(p).filter(k => /^teoria-/.test(k)).length, nE = Object.keys(p).filter(k => /^ej-/.test(k)).length;
    const caja = h('div.panel'); demo(caja);
    AE.poner(el, h('h1', 'Memoria caché'), h('p', { style: 'font-size:19px;margin:14px 0 22px' }, 'Direcciones, fallos, escrituras, tiempos y optimizaciones. En enero y en junio de 2026, las cuestiones sobre cachés sumaron 2,5 puntos de 10.'),
      caja,
      h('div.fila', { style: 'margin:22px 0 40px' }, h('a.boton.pri', { href: '#teoria-1' }, te ? `Seguir con la teoría (${te} de ${nT} repasadas)` : 'Empezar por la teoría'), h('a.boton', { href: '#sim-campos' }, 'Ir a los simuladores'), h('a.boton', { href: '#ejercicios' }, nE ? `Ejercicios (${nE} resueltos)` : 'Hacer ejercicios'), h('a.boton', { href: '#test' }, p.test != null ? `Test (mejor marca: ${Math.round(p.test * 15)} de 15)` : 'Hacer el test')),
      h('h2', 'Las fórmulas que hay que saber'), AE.tabla(['Para qué', 'Fórmula', 'Fuente'], FORMULAS.map(r => [h('b', r[0]), r[1], AE.fuente(r[2])])),
      h('h2', { style: 'margin-top:44px' }, 'Simuladores'), h('div.unidades', AE.sims04.lista.map(([id, n, d]) => h('a', { href: '#sim-' + id }, n, h('span', d)))));
  }
  function sim(el, sub) {
    const L = AE.sims04.lista, id = L.some(x => x[0] === sub) ? sub : L[0][0];
    AE.poner(el, h('nav.unidades', { 'aria-label': 'Simuladores', style: 'margin-top:0' }, L.map(([k, n, d]) => h('a', { href: '#sim-' + k, 'aria-current': k === id ? 'true' : null }, n, h('span', d)))));
    const c = h('div'); el.append(c); AE.centrar(el); return AE.sims04[id](c);
  }
  const AVISOS = [
    ['Junio 2026 · C9', 'Da L2 = 1/4 y global = 3/128. Las tres líneas que fallan en L1 tampoco están en L2: L2 = 1 y global = 3/32. La propia solución cuenta «3 fallos y un acierto de escritura»: con ese recuento la tasa de fallos sería 3/4, y 1/4 es la de aciertos.', 'Alta', 'jun26c9'],
    ['Junio 2026 · C8', 'Dice que en L2 hay «6 de vía». Son 10 bits de índice. El resultado, 24 bits de etiqueta, es correcto.', 'Alta', 'jun26c8'],
    ['Enero 2026 · C8 y boletín de recorridos de código · ej. 1', 'En el segundo bucle escribe «Total de fallos L2 = 1024», pero esos fallos son de L1. En L2 son todo aciertos, como dice la propia solución después.', 'Alta', 'ene26c8'],
    ['Enero 2026 · C9', 'Dice que la «tasa de aciertos global» sigue en 1/8. Es la tasa de fallos.', 'Alta', 'ene26c9'],
    ['Boletín de recorridos de código · ej. 2', 'El código «transformado» es el mismo que el del enunciado. Falta el cambio a estructura de arrays.', 'Alta', 'e44b'],
    ['L4_2 · 10', 'Una casilla de la figura rotula la etiqueta de L1 con 43 bits. Con 41 bits físicos, 7 de índice y 6 de desplazamiento son 28, que es lo que pone la casilla de la etiqueta de L1 en el recuadro de la TLB.', 'Alta', null],
  ];
  const ACLARACIONES = [
    ['E4_2 · ej. 2.3', 'Los 2,40 ns son correctos para «dicho subsistema», L1 y L2. El tiempo medio de acceso completo, con la memoria, es 3,36 ns. Deja escrito cuál calculas.', 'e42b'],
    ['L4_4 · 5', 'El código linealizado es un fragmento: no se ve cómo el camino de SALTO vuelve a la suma y el producto. En un programa completo hace falta ese salto de vuelta.', null],
    ['L4_4 · 7', '«Recorrer columnas primero» quiere decir que el bucle interno recorre las columnas, como en el código de la diapositiva.', null],
    ['Junio 2026 · C2', 'La respuesta es correcta. Desde Valgrind 3.21 hace falta además --cache-sim=yes para simular las cachés, porque ha cambiado la herramienta. Comprobado con la versión 3.22.', 'jun26c2'],
  ];
  const donde = (t, id) => h('div', h('b', t), id && h('div', h('a', { href: '#ejercicios-' + id }, 'Ver ejercicio')));
  function avisos(el) {
    AE.poner(el, h('h2', 'Soluciones oficiales que conviene revisar'), h('p', 'Al recalcular el material han aparecido estas diferencias. Pregúntalas en clase antes de darlas por erratas: puede haber una suposición que no esté escrita.'),
      AE.tabla(['Dónde', 'Qué pasa', 'Seguridad'], AVISOS.map(a => [donde(a[0], a[3]), a[1], a[2]])),
      h('h2', { style: 'margin-top:44px' }, 'Aclaraciones: no son errores'), h('p', 'Cosas que conviene tener presentes para no perder puntos.'),
      AE.tabla(['Dónde', 'Qué hay que saber'], ACLARACIONES.map(a => [donde(a[0], a[2]), a[1]])),
      h('h2', { style: 'margin-top:44px' }, 'Suposiciones de los simuladores'),
      h('ul', [
        'Las cachés empiezan vacías. Las variables sueltas (índices, totales y tamaños) están en registros.',
        'Clase de fallo: obligatorio si el bloque nunca había estado en la caché; de conflicto si una totalmente asociativa LRU del mismo tamaño habría acertado; si no, de capacidad.',
        'En L1 y L2, un acceso a L2 es un fallo de L1. Las víctimas sucias se cuentan aparte y no cambian qué guarda L2.',
        'L1 y L2 son independientes: que L2 expulse una línea no la quita de L1.',
        'En las escrituras se sigue el modelo secuencial del boletín E4_2: cada nivel se consulta después del anterior.',
        'En el búfer, la CPU lanza una operación por ciclo y la entrada que está saliendo todavía admite mezcla.',
        'La fusión, el intercambio y el blocking se cuentan sobre una sola caché LRU de post-escritura.',
      ].map(x => h('li', { style: 'margin:7px 0;max-width:80ch' }, x))));
  }
  AE.montar({ id: '04', titulo: '04 · Caché', color: 'light-dark(#93b4ff,#93b4ff)', secciones: [
    { id: 'inicio', t: 'Inicio', render: inicio },
    { id: 'teoria', t: 'Teoría', render: (el, s) => AE.teoria(el, AE.teoria04, s) },
    { id: 'sim', t: 'Simuladores', render: sim },
    { id: 'ejercicios', t: 'Ejercicios', render: (el, s) => AE.ejercicios(el, AE.ejercicios04(), s) },
    { id: 'test', t: 'Test', render: el => AE.test(el, AE.preguntas04) },
    { id: 'avisos', t: 'Avisos', render: avisos }] });
})(globalThis);
