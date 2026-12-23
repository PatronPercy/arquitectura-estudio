/* Montaje de la web del tema 05 */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, mp = AE.m.mp;

  const REGLAS = [
    ['I', 'La CPU lee', 'Fallo de lectura en el bus', 'S', 'L5_2 · 4'],
    ['I', 'La CPU escribe', 'Fallo de escritura en el bus', 'M', 'L5_2 · 4'],
    ['S', 'La CPU escribe', 'Invalidación en el bus', 'M', 'L5_2 · 4'],
    ['S', 'Ve un fallo de escritura o una invalidación', 'Nada', 'I', 'L5_2 · 4'],
    ['M', 'Ve un fallo de lectura', 'Escribe el bloque y aborta la memoria', 'S', 'L5_2 · 4'],
    ['M', 'Ve un fallo de escritura', 'Escribe el bloque y aborta la memoria', 'I', 'L5_2 · 4'],
    ['M', 'La CPU lee o escribe', 'Nada', 'M', 'L5_2 · 5'],
  ];
  function inicio(el) {
    const p = AE.progreso.ver(), nT = AE.teoria05.length, te = Object.keys(p).filter(k => /^teoria-/.test(k)).length, nE = Object.keys(p).filter(k => /^ej-/.test(k)).length;
    // muestra: la secuencia de E5_2 sobre el diagrama
    const c = AE.sims05.casosMSI.find(x => x.id === 'e52'), v = mp.variables(c.vars), R = mp.espionaje({ vars: v, ops: mp.accesos(c.ops, 2, v) }), d = mp.diagrama('MSI');
    const dCPU = AE.sims05.diagrama('Por su CPU', d.estados, d.cpu), dBus = AE.sims05.diagrama('Por el bus', d.estados, d.bus), texto = h('div.panel', { 'aria-live': 'polite' });
    let t = 3;
    const pinta = () => {
      const x = R.pasos[t - 1];
      dCPU.marca(x.trans.filter(y => y.lado === 'cpu')); dBus.marca(x.trans.filter(y => y.lado === 'bus'));
      AE.vaciar(texto, h('p', h('b', x.o.texto), ` · P1 en ${x.caches[0][0].estado}, P2 en ${x.caches[1][0].estado} · bus: ${x.msgs.join(', ') || 'nada'}`),
        h('div.fila', h('button', { type: 'button', disabled: t <= 1, onclick: () => { t--; pinta(); } }, '◀ Acceso anterior'), h('button.pri', { type: 'button', disabled: t >= R.pasos.length, onclick: () => { t++; pinta(); } }, 'Acceso siguiente ▶'), h('span.nota', `${t} de ${R.pasos.length}. ¿En qué estado quedará cada caché?`)));
    };
    pinta();
    AE.poner(el, h('h1', 'Multiprocesadores'), h('p', { style: 'font-size:19px;margin:14px 0 22px' }, 'Coherencia, consistencia, cerrojos y atómicos. En los cuatro exámenes anteriores cayeron cerrojos y atómicos, y en tres, una tabla de coherencia de 1 a 2 puntos.'),
      texto, h('div.diagramas', dCPU.caja, dBus.caja),
      h('div.fila', { style: 'margin:22px 0 40px' }, h('a.boton.pri', { href: '#teoria-1' }, te ? `Seguir con la teoría (${te} de ${nT} repasadas)` : 'Empezar por la teoría'), h('a.boton', { href: '#sim-msi' }, 'Ir a los simuladores'), h('a.boton', { href: '#ejercicios' }, nE ? `Ejercicios (${nE} resueltos)` : 'Hacer ejercicios'), h('a.boton', { href: '#test' }, p.test != null ? `Test (mejor marca: ${Math.round(p.test * 15)} de 15)` : 'Hacer el test')),
      h('h2', 'MSI en siete líneas'), AE.tabla(['Estado', 'Qué pasa', 'Qué hace', 'Queda en', 'Fuente'], REGLAS.map(r => [h('b', r[0]), r[1], r[2], h('b', r[3]), AE.fuente(r[4])])),
      h('h2', { style: 'margin-top:44px' }, 'Simuladores'), h('div.unidades', AE.sims05.lista.map(([id, n, desc]) => h('a', { href: '#sim-' + id }, n, h('span', desc)))));
  }
  function sim(el, sub) {
    const L = AE.sims05.lista, id = L.some(x => x[0] === sub) ? sub : L[0][0];
    AE.poner(el, h('nav.unidades', { 'aria-label': 'Simuladores', style: 'margin-top:0' }, L.map(([k, n, d]) => h('a', { href: '#sim-' + k, 'aria-current': k === id ? 'true' : null }, n, h('span', d)))));
    const c = h('div'); el.append(c); AE.centrar(el); return AE.sims05[id](c);
  }

  // [dónde, qué pasa, qué contestar, seguridad, ejercicio]
  const AVISOS = [
    ['L5_5 · 4 y 5', 'La barrera compara con np el valor que devuelve `contador++`. Va de 0 a np − 1: nadie es el último y todos esperan.', 'Compara con np − 1. Si te piden analizar el código tal cual: nadie sale.', 'Alta: comprobado ejecutándola', 'barrera'],
    ['Junio 2025 · P5', 'El cerrojo que repite mientras `fetch_add(1)` devuelva 1 deja entrar a dos hilos: el segundo intento recibe un 2.', 'Como en L5_4 · 7: repite mientras `fetch_add(1) != 0` y libera con `store(0)`.', 'Alta: comprobado ejecutándolo', 'jun25p5'],
    ['Junio 2025 · P4 b', 'El incremento del contador se queda en seq_cst. Es correcto, pero no es lo más relajado: join ya sincroniza.', '`val2` con release y acquire. `val1` y el incremento de `count`, relaxed.', 'Alta', 'jun25p4b'],
    ['Enero 2025 · P3', 'En el tercer acceso pone «Acierto escritura» como mensaje. Según su diagrama el bus lleva una invalidación.', 'En el acceso 3 escribe «Invalidación».', 'Alta', 'ene25p3'],
    ['Enero 2025 · C6', 'Propone acq_rel para test_and_set. No es un error, pero sobra la mitad.', 'test_and_set con acquire, clear con release y test con relaxed, como en enero de 2026.', 'Alta', 'ene26c12'],
    ['Junio 2026 · C12 y E5_2 (diciembre 2022)', 'La lectura de P3 no tiene acción del directorio. Además, el diagrama de nodos de junio cambia «Solo lect» y «Lect/Escr».', 'Escribe «Respuesta dato» en la lectura de P3. Modificado es lectura y escritura; Compartido, solo lectura.', 'Alta en E5_2 y en las etiquetas. Media en la acción del examen, cuyo diagrama no la dibuja', 'jun26c12'],
    ['E5_3 · ej. 1', 'Dice que `while (n < 1)` no lee de forma atómica. En C11 leer un `atomic_int` por su nombre es atómico. La carrera sobre z sí existe.', 'Escribe la lectura con `atomic_load` y mueve la escritura de z antes del `atomic_store`.', 'Alta', 'e53e1'],
    ['E5_3 · ej. 2', 'Los SYNC no pueden garantizar r2 = r4 = 1, solo impiden (0, 0). Para (0, 0) adelanta una lectura sobre otra, y processor consistency solo relaja W→R. El código carga `z` donde va `x`.', 'Pon un SYNC entre la lectura propia y la ajena, y di que nada fuerza (1, 1). Explica el (0, 0) con el búfer de escritura.', 'Alta en los SYNC. Media en la justificación del (0, 0)', 'e53e2'],
    ['E5_3 · ej. 3', 'Responde que no se puede asegurar nada. Vale para accesos normales en su máquina weak. Según C11 las llamadas sin orden son seq_cst y sale 1, 3, 2.', 'Si dice weak o relajado: no se puede asegurar nada, y escribe la suposición. Si no menciona la máquina o pide secuencial: 1, 3, 2.', 'Media: depende de la lectura', 'ene25p5'],
    ['L5_3 · 18 y 20', 'Llaman r1 a lo que leen los hilos, que es r2. La 20 titula «secuencial» una explicación de processor consistency.', 'Da los resultados con r2 y r4.', 'Alta en r2. Media en el título', null],
  ];
  const SUPOSICIONES = [
    'MSI: cachés de correspondencia directa y post-escritura. Los estados siguen L5_2 · 4. El nombre «Escribir bloque» y «Abortar acceso a memoria» es el de los exámenes.',
    'MESI y MOESI no tienen diagrama en las diapositivas. Se sigue la versión habitual: en MOESI la dueña pasa el bloque a la otra caché sin escribir en memoria.',
    'Directorio: un acierto de escritura sobre una copia compartida manda Invalidate. El diagrama del directorio no dibuja esa llegada; aquí invalida las demás copias y pasa a Exclusivo.',
    'Directorio: una copia compartida desalojada se tira sin avisar y el directorio la sigue apuntando.',
    'Consistencia: las escrituras se ven a la vez en todos los demás hilos y cada hilo puede leer antes las suyas. No se modela el caso NUMA sin atomicidad de L5_3 · 10.',
    'Consistencia: processor es un búfer de escritura en orden. En weak, ACQUIRE y RELEASE cuentan como SYNC, también sobre su propia dirección. En release se siguen las frases de L5_3 · 23 y 24, no el dibujo simplificado de la 25.',
    'Consistencia: después de un bucle de espera no se adelanta ninguna escritura, pero sí pueden adelantarse lecturas en weak y release.',
    'Cerrojos: los costes son los de E5_4. Con invalidación, un fallo de escritura paga petición, bloque e invalidación. Un sc que falla no genera tráfico.',
    'Ocurre-antes: reglas de C11 con secuencias de liberación como en L5_5 · 10, orden total para seq_cst. Con relaxed, una escritura se adelanta a una lectura anterior si no depende de ella; con acquire en la lectura o release en la escritura, no. No hay fences ni compare_exchange.',
  ];
  function avisos(el) {
    AE.poner(el, h('h2', 'Cosas del material que conviene revisar'), h('p', 'Han aparecido al recalcular. Pregúntalas en clase antes de darlas por erratas: puede haber una suposición que no esté escrita.'),
      h('div.avisos', AE.tabla(['Dónde', 'Qué pasa', 'Qué contestar en el examen', 'Seguridad', ''], AVISOS.map(a => [h('b', a[0]), h('span', { html: AE.md(a[1]) }), h('span', { html: AE.md(a[2]) }), a[3], a[4] ? h('a', { href: '#ejercicios-' + a[4] }, 'Ver ejercicio') : '']))),
      h('h2', { style: 'margin-top:44px' }, 'Suposiciones de los simuladores'), h('ul', SUPOSICIONES.map(x => h('li', { style: 'margin:7px 0;max-width:80ch' }, x))));
  }
  AE.montar({ id: '05', titulo: '05 · Multiprocesadores', color: '#c3a0ff', secciones: [
    { id: 'inicio', t: 'Inicio', render: inicio },
    { id: 'teoria', t: 'Teoría', render: (el, s) => AE.teoria(el, AE.teoria05, s) },
    { id: 'sim', t: 'Simuladores', render: sim },
    { id: 'ejercicios', t: 'Ejercicios', render: (el, s) => AE.ejercicios(el, AE.ejercicios05(), s) },
    { id: 'test', t: 'Test', render: el => AE.test(el, AE.preguntas05) },
    { id: 'avisos', t: 'Avisos', render: avisos }] });
})(globalThis);
