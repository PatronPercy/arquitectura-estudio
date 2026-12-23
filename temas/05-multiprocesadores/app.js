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

  const AVISOS = [
    ['L5_5 · 4 y 5', 'La barrera compara con np el valor que devuelve `contador++`. Ese valor va de 0 a np − 1: nadie es el último y todos esperan para siempre. Tiene que ser np − 1.', 'Alta: comprobado ejecutándola', null],
    ['Junio 2025 · P5', 'El cerrojo que repite mientras `fetch_add(1)` devuelva 1 deja entrar a dos hilos: el segundo intento recibe un 2. Tiene que repetir mientras sea `!= 0`.', 'Alta: comprobado ejecutándolo', 'jun25p5'],
    ['E5_3 · ej. 3', 'Trata `atomic_store` y `atomic_load` como relajadas. Sin orden explícito son seq_cst: no hay carrera y se imprime 1, 3, 2.', 'Alta', 'e53e3'],
    ['E5_3 · ej. 2', 'Los SYNC no pueden garantizar r2 = r4 = 1, solo impiden (0, 0). El código carga `z` donde va `x`.', 'Alta: comprobado enumerando todos los órdenes', 'e53e2'],
    ['E5_3 · ej. 2', 'Para (0, 0) con processor consistency adelanta una lectura sobre otra, y ese modelo solo relaja W→R. La conclusión es correcta por el búfer de escritura.', 'Media', 'e53e2'],
    ['E5_3 · ej. 1', 'Dice que `while (n < 1)` no lee de forma atómica. En C11 leer un `atomic_int` por su nombre es atómico. La carrera sobre z sí existe.', 'Alta', 'e53e1'],
    ['Otra versión del boletín de consistencia', 'En el ej. 2 dice que x e y empiezan en 100, pero el código las inicia a 0.', 'Alta', 'e53e2'],
    ['Boletín antiguo de barreras · ej. 2', 'Dice que se imprime (1, 2). Es (1, 3), como pone E5_5.', 'Alta', 'e55e2'],
    ['Enero 2025 · P3', 'En el tercer acceso pone «Acierto escritura» como mensaje. Según su diagrama el bus lleva una invalidación.', 'Alta', 'ene25p3'],
    ['Junio 2026 · C12 y E5_2 (diciembre 2022)', 'La lectura de P3 no tiene acción del directorio. Falta Data value reply.', 'Alta en E5_2, por su propio diagrama. Media en el examen, cuyo diagrama no la dibuja', 'e52dir'],
    ['Junio 2026 · C12', 'El diagrama de nodos rotula Modificado como «Solo lect» y Compartido como «Lect/Escr». Están cambiados.', 'Alta', 'jun26c12'],
    ['Junio 2025 · P4 b', 'El incremento de count se queda en seq_cst. Puede ser relaxed, porque join ya sincroniza.', 'Alta: es correcto, pero no es lo más relajado', 'jun25p4b'],
    ['Enero 2025 · C6', 'Propone acq_rel para test_and_set. Basta acquire, como en enero de 2026.', 'Alta: acq_rel no es un error, solo sobra', 'ene26c12'],
    ['E5_4 · ej. 2', 'Cobra 4 B a todos los t&s. Con MSI, los que llegan después del primero tienen la copia invalidada y pagan 70 B. El boletín dice que simplifica.', 'Media: es una simplificación declarada', 'e54e2'],
    ['E5_4 · ej. 1', 'En el apartado 2 aparece «70B» junto al primer t&s del hilo 2. Son 130 B.', 'Alta: es una errata', 'e54e1'],
    ['L5_4 · 4', 'Dice que el prefijo LOCK de x86 vale para todo lo que toque memoria. El manual de Intel solo lo admite en instrucciones que leen, modifican y escriben.', 'Alta', null],
    ['L5_4 · 17', 'En el código con LL/SC, `beqz lock` no dice qué registro mira: el del resultado de `sc`.', 'Media: es una simplificación', null],
    ['L5_3 · 18 y 20', 'Los resultados se llaman r1. Son r2: r1 es el valor que se escribe.', 'Alta', null],
    ['L5_3 · 20', 'El título es «Consistencia secuencial», pero la explicación habla de las lecturas que no pueden adelantar, que es de processor consistency. El resultado vale en los dos.', 'Media', null],
    ['L5_1 · 12 y 13', 'Escriben «Non-Uniform Memory Access (UMA)». Es NUMA.', 'Alta', null],
  ];
  const SUPOSICIONES = [
    'MSI: cachés de correspondencia directa y post-escritura. Los estados siguen L5_2 · 4. El nombre «Escribir bloque» y «Abortar acceso a memoria» es el de los exámenes.',
    'MESI y MOESI no tienen diagrama en las diapositivas. Se sigue la versión habitual: en MOESI la dueña pasa el bloque a la otra caché sin escribir en memoria.',
    'Directorio: un acierto de escritura sobre una copia compartida manda Invalidate. El diagrama del directorio no dibuja esa llegada; aquí invalida las demás copias y pasa a Exclusivo.',
    'Directorio: una copia compartida desalojada se tira sin avisar y el directorio la sigue apuntando.',
    'Consistencia: las escrituras se ven a la vez en todos los demás hilos y cada hilo puede leer antes las suyas. No se modela el caso NUMA sin atomicidad de L5_3 · 10.',
    'Consistencia: processor es un búfer de escritura en orden. En weak, ACQUIRE y RELEASE cuentan como SYNC. En release se siguen las frases de L5_3 · 23 y 24, no el dibujo simplificado de la 25.',
    'Consistencia: después de un bucle de espera no se adelanta ninguna escritura, pero sí pueden adelantarse lecturas en weak y release.',
    'Cerrojos: los costes son los de E5_4. Con invalidación, un fallo de escritura paga petición, bloque e invalidación. Un sc que falla no genera tráfico.',
    'Ocurre-antes: reglas de C11 con secuencias de liberación como en L5_5 · 10, orden total para seq_cst y ningún valor que salga de la nada. No hay fences ni compare_exchange.',
  ];
  function avisos(el) {
    AE.poner(el, h('h2', 'Cosas del material que conviene revisar'), h('p', 'Han aparecido al recalcular. Pregúntalas en clase antes de darlas por erratas: puede haber una suposición que no esté escrita.'),
      h('div.avisos', AE.tabla(['Dónde', 'Qué pasa', 'Seguridad', ''], AVISOS.map(a => [h('b', a[0]), h('span', { html: AE.md(a[1]) }), a[2], a[3] ? h('a', { href: '#ejercicios-' + a[3] }, 'Ver ejercicio') : '']))),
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
