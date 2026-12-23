/* Ejercicios tipo examen del tema 05. Enunciados resumidos; las tablas y cifras salen de los motores. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, mp = AE.m.mp, f = AE.fmt;

  AE.ejercicios05 = function () {
    const S = AE.sims05;
    const pre = t => () => h('pre', t);
    const sim = (id, t) => () => h('p', h('a', { href: '#sim-' + id }, t || 'Repetirlo en el simulador'));
    const op = xs => xs.map((t, i) => [String(i + 1), t]); // opciones con valor numérico, para reconocer la respuesta oficial
    const sel = (t, opciones, r, oficial) => ({ t, op: op(opciones), r: String(r), ...(oficial ? { oficial } : {}) });
    const num = (t, r, u, extra) => ({ t, r, u, tol: 0.001, ...extra });
    const EST = xs => xs.map(x => [x, x]);
    const est = (t, r, xs = ['I', 'S', 'M']) => ({ t, op: EST(xs), r });
    const msgs = ['ninguno', 'Invalidación', 'Fallo de lectura', 'Fallo de escritura', 'Fallo de lectura y escribir bloque', 'Fallo de escritura y escribir bloque'];

    const reglas = () => h('details', h('summary', 'Reglas del protocolo MSI'), h('div.diagramas', ...(() => { const d = mp.diagrama('MSI'); return [S.diagrama('Peticiones de la CPU', d.estados, d.cpu).caja, S.diagrama('Peticiones vistas en el bus', d.estados, d.bus).caja]; })()));
    function tablaMSI(varsT, opsT) {
      const v = mp.variables(varsT), r = mp.espionaje({ vars: v, ops: mp.accesos(opsT, 2, v) });
      const val = l => l.datos ? Object.entries(l.datos).map(([n, x]) => `${n}=${x}`).join(' ') : '--';
      return () => AE.tabla(['Instrucción', 'P1', 'Valor P1', 'P2', 'Valor P2', 'Memoria', 'Bus'], r.pasos.map(p => [p.o.texto, p.caches[0][0].estado, val(p.caches[0][0]), p.caches[1][0].estado, val(p.caches[1][0]), Object.entries(p.mem).map(([n, x]) => `${n}=${x}`).join(' '), p.msgs.join(', ') || 'ninguno']));
    }
    const msiCaso = id => { const c = S.casosMSI.find(x => x.id === id); return tablaMSI(c.vars, c.ops); };
    const reglasDir = () => h('details', h('summary', 'Reglas del protocolo de directorio'), h('div.diagramas', S.diagrama('Caché de un nodo', mp.diagramaDir.nodo.estados, mp.diagramaDir.nodo.aristas).caja, S.diagrama('Entrada del directorio', mp.diagramaDir.dir.estados, mp.diagramaDir.dir.aristas).caja));
    function tablaDir(texto) {
      const r = mp.directorio({ texto });
      return [() => AE.tabla(['Instrucción', 'P1', 'P2', 'P3', 'P4', 'Envían'], r.pasos.map(p => [p.o.texto, ...p.nodos.map(n => n.estado), p.nodos.map((n, q) => n.envia.length ? `P${q + 1}: ${n.envia.join(', ')}` : null).filter(Boolean).join(' · ')])),
        () => AE.tabla(['Instrucción', 'Directorio', 'Lista', 'Acción'], r.pasos.map(p => [p.o.texto, p.dir.estado, `{${p.dir.lista.map(q => 'P' + (q + 1)).join(', ')}}`, p.dir.acciones.join(' · ')]))];
    }
    const dir4 = x => `P1: lw t1, ${x}\nP3: lw t2, ${x}\nP2: sw t2, ${x}\nP4: lw t1, ${x}`;
    const enunDir = x => ['Cuatro nodos NUMA con directorio centralizado. Los nodos usan los estados M, S, I. El directorio usa U (no cacheado), S (compartido) y E (exclusivo). Al principio nadie tiene la variable.',
      pre(`P1: lw $t1, ${x}\nP3: lw $t2, ${x}\nP2: sw $t2, ${x}\nP4: lw $t1, ${x}`), reglasDir];

    const cerr = o => mp.cerrojos(o);
    const t1 = cerr({ tipo: 'ts', hilos: 2 }), t1a = cerr({ tipo: 'ts', hilos: 2, protocolo: 'actu' }), t13 = cerr({ tipo: 'ts', hilos: 3 });
    const trA = mp.trafico({ patron: 'PCPCPCPCPC' }), trB = mp.trafico({ patron: 'PPPPPCCCCC' });
    const cons = (hilos, modelo) => mp.consistencia({ hilos, modelo });
    const E53 = ['x = 1\nr1 = x\nr2 = y', 'y = 1\nr3 = y\nr4 = x'];
    const pares = m => [...new Set(cons(E53, m).resultados.map(r => `(${r.valores[1]}, ${r.valores[3]})`))].sort();
    const oa = id => { const c = S.casosOA.find(x => x.id === id); return mp.ocurre({ atomicas: c.atomicas, hilos: c.h, despues: c.despues }); };
    const grafo = id => () => { const R = oa(id); return S.grafo(R, R.ub ? R.ejecCarrera : R.salidas[0].ejec); };
    const relaciones = id => () => { const R = oa(id), r = S.relaciones(R, R.ub ? R.ejecCarrera : R.salidas[0].ejec); return h('ul', r.sw.map(s => h('li', s)), r.pares.map(p => h('li', p.txt))); };

    const F25 = '// rlx = std::memory_order_relaxed\nstd::atomic<int> x = 0, paso = 0; // a y b\nint dato = 0;                     // c\n\nhilo 1:  dato = 1;\n         x.store(1, rlx);\n         paso.store(2, rlx);\nhilo 2:  while (paso.load(rlx) != 2) {}\n         dato = 2;\n         while (x.load(rlx) != 1) {}\n         paso.store(3, rlx);\nhilo 3:  while (paso.load(rlx) != 3) {}\n         std::cout << x << paso << dato;';
    const P4 = '// sc = std::memory_order_seq_cst\nstd::atomic<bool> dato = false,\n                  listo = false; // val1, val2\nstd::atomic<int> veces = 0;      // count\n\nhilo 1:  dato.store(true, sc);\n         listo.store(true, sc);\nhilo 2:  while (!listo.load(sc)) {}\n         if (dato.load(sc)) { ++veces; }\nmain:    join; std::cout << veces;';

    return [
      /* ── Coherencia ── */
      { id: 'coh1', tipo: 'Coherencia', t: 'Invalidar o actualizar: dos patrones', fte: 'Coherencia 1 · ej. 1',
        enun: ['Un productor escribe y un consumidor lee la misma dirección. Cachés write-through. Los dos empiezan con una copia válida.', 'Actualización: 4 B cada una. Invalidación: 1 B la señal y 4 B cada fallo de caché.', pre('Patrón 1: P C P C P C P C P C\nPatrón 2: P P P P P C C C C C')],
        campos: [num('Patrón 1 con actualización', trA.actualizacion, 'B'), num('Patrón 1 con invalidación', trA.invalidacion, 'B'), num('Patrón 2 con actualización', trB.actualizacion, 'B'), num('Patrón 2 con invalidación', trB.invalidacion, 'B'),
          sel('Mejor en el patrón 1', ['Actualización', 'Invalidación'], 1), sel('Mejor en el patrón 2', ['Actualización', 'Invalidación'], 2)],
        pistas: ['Con actualización solo cuestan las escrituras.', 'Con invalidación, la segunda escritura seguida ya no tiene nada que invalidar.'],
        sol: [`Actualización: 5 escrituras × 4 B = ${trA.actualizacion} B en los dos patrones.`, `Patrón 1 invalidando: 5 invalidaciones × 1 B + 5 fallos × 4 B = ${trA.invalidacion} B.`, `Patrón 2 invalidando: 1 invalidación + 1 fallo = ${trB.invalidacion} B.`, 'Muy alternados gana actualizar. Con ráfagas de escrituras gana invalidar. El enunciado no cuenta el tráfico de la escritura en memoria del write-through con invalidación.', sim('trafico')] },

      { id: 'e52msi', tipo: 'Coherencia', t: 'Espionaje MSI: tres variables en una línea', fte: 'Enero 2024 · E5_2 ej. 1',
        enun: ['Dos procesadores con protocolo MSI por espionaje, L1 de 32 KiB, líneas de 64 bytes, correspondencia directa y post-escritura.', 'A, B y C están en 0x10000000, 0x10000008 y 0x10000010, con valores 10, 20 y 30. Las cachés empiezan vacías.', pre('P1: lw t1, A\nP2: lw t2, B\nP1: sw t1, B\nP2: sw t2, C\nP1: lw t1, B'), reglas],
        campos: [est('P1 tras el 3.er acceso', 'M'), est('P2 tras el 3.er acceso', 'I'), sel('Mensaje del 3.er acceso', msgs, 2), num('Valor de C en P2 tras el 4.º', 20), sel('Mensaje del 4.º acceso', msgs, 6), est('P1 tras el 5.º', 'S'), num('t1 tras el 5.º', 10)],
        pistas: ['Las tres variables caen en la misma línea.', 'El registro t2 guarda lo que P2 leyó de B.'],
        sol: [msiCaso('e52'), 'En el 4.º, P2 escribe t2 = 20 en C. P1 tenía la línea modificada: la escribe y P2 la recibe con B = 10.', sim('msi')] },

      { id: 'ene25p3', tipo: 'Coherencia', t: 'Espionaje MSI: nueve accesos', fte: 'Enero 2025 · P3', puntos: 1,
        enun: ['Dos procesadores, MSI por espionaje, L1 de 32 KiB, líneas de 64 bytes, correspondencia directa y post-escritura. X está en 0x40000000 y vale 1. Z está en 0x40000008 y vale 10.',
          pre('1. P1: lw t1, X     4. P2: sw t2, X     7. P1: lw t1, Z\n2. P2: lw t2, X     5. P1: sw t1, Z     8. P2: lw t2, X\n3. P1: sw t1, X     6. P2: sw t2, Z     9. P2: sw t2, Z'), reglas],
        campos: [sel('Mensaje en el acceso 3', ['Invalidación', 'Fallo de escritura', 'Acierto de escritura', 'ninguno'], 1, 3), est('P1 tras el acceso 4', 'I'), num('Z en memoria tras el acceso 5', 10), num('Z en memoria tras el acceso 6', 1),
          sel('Mensaje en el acceso 7', msgs, 5), sel('Mensaje en el acceso 8', msgs, 1), est('P2 tras el acceso 9', 'M'), sel('Mensaje en el acceso 9', msgs, 2)],
        pistas: ['X y Z comparten línea.', 'La memoria solo cambia cuando una caché con la línea en M la escribe.'],
        sol: [msiCaso('ene25'), 'En el acceso 3, P1 acierta sobre una línea compartida: tiene que invalidar la copia de P2.', 'En el 5, P2 escribe en memoria su bloque, que todavía tiene Z = 10. El 1 de Z queda solo en la caché de P1.', sim('msi')],
        aviso: 'En el acceso 3 la tabla oficial pone «Acierto escritura» como mensaje del bus. Según el propio diagrama del examen, el bus lleva una **Invalidación**, igual que en el acceso 9.' },

      { id: 'ene26c11', tipo: 'Coherencia', t: 'Espionaje MSI: dos enteros contiguos', fte: 'Enero 2026 · C11', puntos: 1,
        enun: ['Dos núcleos con L1 privada, MSI, líneas de 64 bytes, cachés vacías. int v[2] empieza en 0x4000 y vale {0, 0}.', pre('C1: lee v[0]\nC2: lee v[1]\nC1: escribe 1 en v[0]\nC2: escribe 2 en v[1]'), reglas],
        campos: [est('C2 tras escribir C1', 'I'), est('C1 al final', 'I'), num('v[0] en la caché de C2 al final', 1), num('v[1] en la caché de C2 al final', 2), num('v[0] en memoria al final', 1), num('v[1] en memoria al final', 0), sel('Mensaje del último acceso', msgs, 6)],
        pistas: ['v[0] y v[1] están en el mismo bloque.', 'Antes de dar el bloque a C2, C1 tiene que escribirlo.'],
        sol: [msiCaso('ene26'), 'El último fallo es de compartición falsa: C1 no tocó v[1].', sim('msi')] },

      { id: 'dirpropio', tipo: 'Coherencia', t: 'Directorio: cambio de dueño y post-escritura', fte: 'Propio · L5_2 · 14 y 16',
        enun: ['Ejercicio propio. Cuatro nodos con directorio; al principio nadie tiene x. En el paso 3, P3 necesita esa línea de caché para otro bloque y reemplaza el de x.',
          pre('1. P1: sw $t1, x\n2. P3: sw $t3, x\n3. P3 reemplaza el bloque de x\n4. P2: lw $t2, x'), reglasDir],
        campos: [sel('Acción del directorio en el paso 2', ['Invalidate y Data value reply', 'Fetch/invalidate y Data value reply', 'Fetch y Data value reply'], 2), est('P1 tras el paso 2', 'I'),
          sel('Qué envía P1 en el paso 2', ['Read miss', 'Write miss', 'Write back'], 3), sel('Qué envía P3 en el paso 3', ['nada', 'Invalidate', 'Write back'], 3),
          sel('Directorio tras el paso 3', ['U', 'S', 'E'], 1), num('Nodos en la lista tras el paso 3', 0), sel('Acción del directorio en el paso 4', ['Fetch y Data value reply', 'Data value reply', 'Invalidate y Data value reply'], 2), sel('Directorio tras el paso 4', ['U', 'S', 'E'], 2)],
        pistas: ['En el paso 2 la única copia buena es la de P1.', 'Tras una post-escritura la memoria vuelve a estar al día.'],
        sol: [...tablaDir('P1: sw t1, x\nP3: sw t3, x\nP3: reemplazar x\nP2: lw t2, x'), 'En el 2, P1 entrega el bloque y se invalida: Fetch/invalidate.', 'En el 3, el dueño devuelve el bloque modificado. El directorio queda en U con la lista vacía.', 'En el 4 ya no hay dueño a quien pedir nada: responde con la memoria.', sim('directorio')] },

      { id: 'jun26c12', tipo: 'Coherencia', t: 'Directorio en cuatro nodos', fte: 'Junio 2026 · C12 y E5_2 ej. 1 (diciembre 2022)', puntos: 2,
        enun: enunDir('a'),
        campos: [sel('P1 tras escribir P2', ['M', 'S', 'I'], 3), num('Invalidate que manda el directorio al escribir P2', 2), sel('P2 tras leer P4', ['M', 'S', 'I'], 2), sel('Tráfico de P2 al leer P4', ['Read miss', 'Write back', 'Invalidate'], 2),
          sel('Acción ante la lectura de P4', ['Data value reply', 'Invalidate y Data value reply', 'Fetch y Data value reply'], 3), sel('Acción ante la lectura de P3', ['Data value reply', 'ninguna', 'Fetch'], 1, 2), sel('Estado final del directorio', ['U', 'S', 'E'], 2)],
        pistas: ['Con el bloque en Exclusivo, la memoria no está al día.'],
        sol: [...tablaDir(dir4('a')), 'Cuando P2 escribe, el directorio invalida las copias de P1 y P3.', sim('directorio')],
        aviso: 'La tabla oficial deja en blanco la acción de la lectura de P3. El diagrama de este examen solo dibuja «Nodos + {P}», pero el dato tiene que llegar: L5_2 · 14 pone **Data value reply**. En el examen escribe «Respuesta dato». E5_2 (diciembre 2022) pide la misma secuencia con x y también la deja en blanco. Además, el diagrama de nodos tiene cambiados «Solo lect» y «Lect/Escr».' },

      /* ── Consistencia ── */
      { id: 'jun25c4', tipo: 'Consistencia', t: 'Coherencia frente a consistencia, y la barrera del orden débil', fte: 'Junio 2025 · C4 y Enero 2026 · C5', puntos: 1,
        enun: ['Junio 2025 pide explicar la diferencia entre coherencia y consistencia. Enero 2026 pide las condiciones para que una sincronización haga de barrera en orden débil.'],
        campos: [sel('La coherencia trata', ['accesos a una misma dirección', 'accesos a direcciones distintas', 'solo las escrituras atómicas'], 1), sel('La consistencia trata', ['solo las copias de un bloque', 'el orden entre accesos a direcciones distintas', 'el tamaño de línea'], 2),
          sel('Las operaciones de datos anteriores a la sincronización', ['pueden terminar después', 'deben completarse antes de ejecutarla', 'se anulan'], 2), sel('Las operaciones de datos posteriores', ['esperan a que se complete la sincronización', 'pueden empezar antes', 'se ejecutan en paralelo con ella'], 1),
          sel('Las sincronizaciones entre sí', ['van en cualquier orden', 'van en orden de programa', 'se agrupan en una'], 2), sel('Cómo saber en hardware que ya terminó todo', ['un contador que sube al emitir y baja al completar', 'un bit por línea de caché', 'vaciar la caché'], 1)],
        sol: ['Coherencia: qué pasa con las lecturas y escrituras de una sola posición. Consistencia: cómo se ordenan los accesos a posiciones distintas.', 'En orden débil: lo anterior termina antes de sincronizar, lo posterior espera y las sincronizaciones van en orden.', 'El procesador lleva la cuenta de las operaciones de datos pendientes. La sincronización espera a que la cuenta sea cero.'] },

      { id: 'e53e2', tipo: 'Consistencia', t: '¿Pueden los dos leer el valor inicial?', fte: 'E5_3 · ej. 2',
        enun: ['x e y son atómicas y valen 0. Dos hilos ejecutan:', pre('hilo 1          hilo 2\nx = 1           y = 1\nr1 = x          r3 = y\nr2 = y          r4 = x'), 'Trata cada apartado como la máquina de ese modelo, con accesos normales. El boletín escribe z en la última lectura: es x.'],
        campos: [sel('Con consistencia secuencial, ¿r2 = r4 = 0?', ['No es posible', 'Es posible'], 1), num('Parejas (r2, r4) distintas en secuencial', pares('sc').length), sel('Con processor consistency, ¿r2 = r4 = 0?', ['No es posible', 'Es posible'], 2), num('Parejas (r2, r4) distintas en processor', pares('pc').length),
          sel('En weak, ¿dónde va el SYNC para impedir (0, 0)?', ['Antes de cada escritura', 'En cada hilo, justo antes de leer la otra variable', 'Solo en el hilo 1'], 2), sel('¿Se puede garantizar r2 = r4 = 1 solo con SYNC?', ['No', 'Sí'], 1, 2)],
        pistas: ['Un SYNC ordena los accesos de su hilo. No espera al otro hilo.', 'El hilo 1 puede ejecutarse entero antes de que empiece el 2.'],
        sol: [`Secuencial: ${pares('sc').join(', ')}. Alguna de las dos escrituras va siempre antes de la lectura del otro.`, `Processor: ${pares('pc').join(', ')}. Cada hilo lee su propia escritura en el búfer y lee la otra variable antes de que se vea la ajena.`, 'Un SYNC entre la lectura de la propia variable y la de la otra devuelve las tres salidas de la consistencia secuencial.', 'Si el hilo 1 termina antes de que arranque el 2, r2 vale 0 con cualquier SYNC. Para forzar el 1 hace falta esperar al otro hilo.', sim('consistencia')],
        aviso: 'El apartado 3 pide SYNC para que r2 y r4 valgan 1. Ningún SYNC lo garantiza: solo impiden (0, 0). Además, para (0, 0) la solución adelanta r2 sobre r1, dos lecturas, cuando processor consistency solo relaja W→R. El resultado sí sale, por el búfer de escritura.' },

      /* ── Cerrojos ── */
      { id: 'e54e1', tipo: 'Cerrojos y barreras', t: 'Tráfico de un cerrojo con test-and-set', fte: 'E5_4 · ej. 1',
        enun: ['Dos hilos hacen a la vez lock(); sleep(1 s); unlock(). El cerrojo es un t&s en bucle y unlock escribe un 0. Se emiten 10⁶ operaciones de lock por segundo.', 'Fallo de caché: 2 B más el bloque de 64 B. Invalidación: 4 B. Actualización: 64 B. Con MSI, un fallo de escritura paga fallo, bloque e invalidación.', 'Cuenta el hilo 2 como: un intento al llegar, 10⁶ mientras espera y el que acierta.'],
        campos: [num('MSI: coste del primer t&s', t1.eventos[0].coste, 'B'), num('MSI: tráfico total', t1.total, 'B'), num('Actualización: coste del primer t&s', t1a.eventos[0].coste, 'B'), num('Actualización: tráfico total', t1a.total, 'B'),
          num('MSI con tres hilos: bytes mientras el primero está dentro', 140e6, 'B'), sel('Con retardo exponencial el tráfico de espera', ['baja muchísimo', 'no cambia', 'sube'], 1)],
        pistas: ['Con MSI, repetir t&s sobre una línea en M no cuesta nada.', 'Con actualización, cada t&s escribe y por tanto manda 64 B.'],
        sol: ['MSI: un fallo de escritura paga fallo, bloque e invalidación: 2 + 64 + 4 = 70 B. Pagan el primer t&s de cada hilo, el unlock del hilo 1 y el t&s que acierta: 4 × 70 = 280 B. El último unlock es un acierto.', `Actualización: cada hilo paga 66 + 64 = 130 B al llegar. Luego 10⁶ × 64 B y tres escrituras más de 64 B. Total ${f(t1a.total, 0)} B.`, `Con tres hilos, los dos que esperan se quitan la línea: 2 × 70 B × 10⁶ = 140 MB. El total simulado es ${f(t13.total, 0)} B.`, 'Con retardo exponencial y un retardo inicial de un intento, en el segundo caben unos veinte intentos, no un millón.', sim('cerrojos')],
        aviso: 'La figura del apartado 2 pone «70B» junto al primer t&s del hilo 2. Es un resto del apartado 1: son 66 + 64 = 130 B.' },

      { id: 'e54e2', tipo: 'Cerrojos y barreras', t: 'Test-and-test-and-set con tres hilos', fte: 'E5_4 · ej. 2',
        enun: ['Tres hilos usan este cerrojo con MSI. Fallo: 2 B más bloque de 64 B. Invalidación: 4 B.', pre('entrar:  do { while (leer(m) == 1) {} }\n         while (test_and_set(m) != 0);\nsalir:   escribir(m, 0);')],
        campos: [num('Carga con fallo de caché', 66, 'B'), num('t&s con la línea compartida (acierta en S)', 4, 'B'), num('Cada carga de quien ya tiene la línea en S', 0, 'B'), num('unlock del hilo 1 si su copia está invalidada', 70, 'B'), num('t&s con la línea invalidada por el t&s de otro', 70, 'B'),
          sel('Mientras hay un hilo dentro, los otros dos', ['leen su copia sin tráfico', 'se invalidan en cada vuelta', 'quedan suspendidos'], 1)],
        pistas: ['Las lecturas pueden compartir la línea; los t&s no.'],
        sol: ['Carga con fallo: 2 + 64 = 66 B. t&s con la línea en S: solo la invalidación, 4 B. Con la línea invalidada es un fallo de escritura: 70 B.', 'Mientras el hilo 1 está dentro, los demás leen en S. No hay tráfico: desaparece el problema del t&s.', 'Al salir, los que esperan fallan, leen 0 y compiten otra vez.', sim('cerrojos')],
        aviso: 'El boletín avisa de que simplifica: cobra 4 B a todos los t&s. Con MSI, el segundo t&s de una tanda encuentra su copia invalidada por el primero y cuesta 70 B. El enunciado también pregunta qué pasa con «tres hilos en vez de dos», pero ya son tres y no hay respuesta.' },

      { id: 'ene26c3', tipo: 'Cerrojos y barreras', t: 'Cerrojo con etiquetas', fte: 'Enero 2026 · C3', puntos: 0.5,
        enun: ['Un cerrojo se basa en etiquetas con contadores.'],
        campos: [num('Contadores necesarios', 2), sel('lock() hace', ['coger una etiqueta incrementando el contador de adquisición y esperar a que liberación la iguale', 'incrementar el contador de liberación y esperar a que sea cero', 'poner un 1 y esperar a que vuelva a ser 0'], 1),
          sel('unlock() hace', ['poner el contador de adquisición a 0', 'incrementar el contador de liberación', 'incrementar el contador de adquisición'], 2), num('Etiqueta del tercer hilo en llegar, con los contadores a 0', 2), sel('Orden en que entran', ['el de llegada', 'aleatorio', 'el inverso al de llegada'], 1)],
        sol: ['Dos contadores: adquisición reparte turnos y liberación dice a quién le toca.', pre('lock:   mia = adq.fetch_add(1);\n        while (lib.load() != mia) {}\nunlock: lib.fetch_add(1);'), 'Los tres primeros reciben 0, 1 y 2. Entran en orden FIFO.', sim('cerrojos')] },

      { id: 'jun25p5', tipo: 'Cerrojos y barreras', t: 'Encuentra el error: cerrojo con fetch_add', fte: 'Junio 2025 · P5', puntos: 1,
        enun: ['El examen pide escribir un cerrojo con captar-y-sumar. Analiza este, que repite la condición de la solución oficial. c empieza en 0.', pre('void entrar() { while (c.fetch_add(1) == 1) {} }\nvoid salir()  { c.store(0); }'), 'H1 llama a entrar() y se queda dentro. Después lo llama H2.'],
        campos: [num('Valor que recibe H2 en su primer intento', 1), num('Valor que recibe H2 en su segundo intento', 2), num('Hilos dentro de la sección crítica tras ese intento', cerr({ tipo: 'famal', hilos: 2 }).maxDentro),
          sel('Condición correcta del while', ['c.fetch_add(1) == 0', 'c.fetch_add(1) != 0', 'c.fetch_add(1) > 1'], 2), sel('salir() correcto', ['c.fetch_add(1)', 'c.store(0)', 'c.store(1)'], 2)],
        pistas: ['El bucle repite mientras la condición sea cierta.'],
        sol: ['H1 recibe 0: 0 ≠ 1, entra. c pasa a 1.', 'H2 recibe 1 y repite. c pasa a 2. En el segundo intento recibe 2: 2 ≠ 1, así que sale del bucle y entra con H1 dentro.', 'Con `!= 0` repite mientras alguien haya pasado antes. salir con store(0) es correcto.', sim('cerrojos', 'Verlo paso a paso')],
        aviso: 'La solución oficial compara con `== 1` y deja entrar a dos hilos.' },

      { id: 'barrera', tipo: 'Cerrojos y barreras', t: 'Lee la barrera: ¿quién la abre?', fte: 'L5_5 · 4 y 5',
        enun: ['Tres hilos (np = 3) llaman una vez a esta barrera. llegados y bandera empiezan a 0.',
          pre('void barrera() {\n  cerrar(m);\n  if (llegados == 0) bandera = 0;\n  puesto = llegados++;      // puesto es propio de cada hilo\n  abrir(m);\n  if (puesto == np) { llegados = 0; bandera = 1; }\n  else while (bandera == 0) {}\n}')],
        campos: [num('puesto del último hilo en llegar', 2), num('Hilos que entran en el if', 0), sel('Qué pasa', ['pasan los tres', 'pasa solo el último', 'ninguno sale del while'], 3),
          sel('Condición correcta', ['puesto == np - 1', 'puesto == 0', 'llegados == np - 1'], 1), sel('Ya corregida y usada dentro de un bucle, puede pasar que', ['un hilo rápido borre la bandera antes de que uno lento la vea', 'dos hilos reciban el mismo puesto', 'el último se quede esperando'], 1),
          sel('Con inversión de sentido, cada hilo espera a que la bandera', ['valga 0', 'sea igual a su sentido de esta vuelta', 'cambie dos veces'], 2)],
        pistas: ['llegados++ devuelve el valor de antes de incrementar.'],
        sol: ['Los puestos son 0, 1 y 2. Nunca sale 3, así que nadie pone la bandera a 1.', 'Hay que comparar con np − 1.', 'En un bucle, el primero de la vuelta siguiente vuelve a poner la bandera a 0. Un hilo que aún no la había visto a 1 se queda atrapado.', 'Con inversión de sentido nadie borra la bandera: cada vuelta se espera el valor contrario.', sim('barreras', 'Verlo instrucción a instrucción')] },

      { id: 'jun26c13', tipo: 'Cerrojos y barreras', t: 'El mismo spinlock con un entero y fetch_or', fte: 'Junio 2026 · C13', puntos: 1,
        enun: ['Se quiere hacer un spinlock con std::atomic<int> m{0} en vez de atomic_flag. Complétalo.', pre('void entrar() { while (/* A */) {} }\nvoid salir()  { /* B */ }')],
        campos: [sel('A', ['m.fetch_or(0)', 'm.fetch_or(1)', 'm.fetch_and(1)', '!m.fetch_or(1)'], 2), sel('B', ['m.store(0)', 'm.fetch_or(0)', 'm.store(1)'], 1),
          num('Qué devuelve A si el cerrojo está cogido', 1), num('m tras tres intentos fallidos', 1), sel('Orden de memoria si no se escribe ninguno', ['relaxed', 'acquire', 'seq_cst'], 3)],
        sol: ['fetch_or(1) devuelve el valor anterior y deja un 1. Devuelve 0 solo a quien lo encuentra libre.', 'OR con 1 no hace crecer el valor: a diferencia de fetch_add, siempre queda en 1.', 'salir escribe 0. Sin orden explícito las dos son seq_cst. Bastaría acquire al entrar y release al salir.'] },

      { id: 'ene26c12', tipo: 'Cerrojos y barreras', t: 'Órdenes de memoria de un spinlock', fte: 'Enero 2025 · C6 y Enero 2026 · C12', puntos: 1,
        enun: ['Completa el cerrojo para que sea correcto y lo más barato posible.', pre('std::atomic_flag f;\n\nvoid entrar() {\n  while (f.test_and_set(std::memory_order_XXXX))\n    f.wait(true, std::memory_order_relaxed);\n}\nvoid salir() {\n  f.clear(std::memory_order_YYYY);\n  f.ZZZZ();\n}')],
        campos: [sel('XXXX', ['acquire', 'release', 'acq_rel', 'relaxed', 'seq_cst'], 1, 3), sel('YYYY', ['acquire', 'release', 'acq_rel', 'relaxed', 'seq_cst'], 2), sel('ZZZZ', ['wait', 'notify_one', 'test'], 2),
          sel('Si clear fuera relaxed', ['no habría sincroniza-con con el siguiente lock', 'wait no despertaría nunca', 'no compilaría'], 1), sel('Con todo en seq_cst', ['deja de ser correcto', 'sigue siendo correcto', 'solo vale con dos hilos'], 2),
          sel('Enero 2025: en vez de wait, se espera con', ['test(relaxed)', 'clear(relaxed)', 'test_and_set(relaxed)'], 1)],
        sol: ['acquire al coger y release al soltar: así lo de la sección crítica anterior ocurre antes que lo de la siguiente.', 'notify_one despierta a uno de los que duermen en wait.', 'La variante de enero de 2025 gira leyendo con test relajado, como T&T&S, y solo repite test_and_set cuando ve el flag libre.'],
        aviso: 'Enero 2025 da como mejor orden acq_rel para test_and_set. Vale, pero sobra la mitad: acquire basta, como dice enero de 2026. También admite release, y lo llama «no totalmente correcto»: con release no hay sincronización al entrar.' },

      /* ── Atómicos y orden ── */
      { id: 'jun25c5', tipo: 'Atómicos y orden', t: 'Qué es sincroniza-con', fte: 'Junio 2025 · C5 y Junio 2026 · C6', puntos: 0.5,
        enun: ['Dos cuestiones piden definir la relación sincroniza-con de C++.'],
        campos: [sel('Se da entre', ['operaciones sobre tipos atómicos de hilos distintos', 'cualquier par de accesos a memoria', 'dos lecturas de la misma variable'], 1), sel('Con acquire/release', ['un release se sincroniza con el acquire que lee su valor', 'un acquire se sincroniza con el release posterior', 'todo release se sincroniza con todo acquire'], 1),
          sel('¿Vale si lee lo que el mismo hilo escribió después en esa variable (regla de L5_5)?', ['Sí', 'No'], 1), sel('¿Y si lee el final de una cadena de operaciones read-modify-write?', ['Sí', 'No'], 1), sel('Una operación relaxed', ['no crea sincroniza-con por sí sola', 'crea sincroniza-con igual que release', 'no es atómica'], 1)],
        sol: ['Una escritura atómica sincroniza-con la lectura de otro hilo que obtiene su valor, con release y acquire o más fuertes.', 'También cuenta leer una escritura posterior del mismo hilo o el final de una cadena de leer-modificar-escribir.', 'La regla de la escritura posterior del mismo hilo es de C11. C++20 la quitó y dejó solo las cadenas de leer-modificar-escribir.'] },

      { id: 'e55e1', tipo: 'Atómicos y orden', t: 'Diagrama de relaciones: val1, val2 y count', fte: 'Junio 2025 · P4 a y E5_5 ej. 1', puntos: 0.5,
        enun: ['Analiza este programa.', pre(P4)],
        campos: [sel('dato.store respecto a listo.store', ['ocurre antes', 'sincroniza-con', 'no hay relación'], 1), sel('listo.store(true) respecto al load que lee true', ['ordenado antes en el mismo hilo', 'sincroniza-con', 'no hay relación'], 2),
          sel('dato.store respecto a dato.load del hilo 2', ['ocurre antes', 'no están ordenadas', 'ocurre después'], 1), num('Qué imprime', 1)],
        pistas: ['Encadena: orden en el hilo, sincroniza-con, orden en el otro hilo.'],
        sol: [grafo('e55'), 'dato.store ocurre antes que listo.store, que sincroniza-con la lectura de listo, que ocurre antes que la de dato. Por tanto dato se lee true y veces vale 1.', sim('ocurre')] },

      { id: 'jun25p4b', tipo: 'Atómicos y orden', t: 'Relajar todo lo posible sin cambiar el resultado', fte: 'Junio 2025 · P4 b', puntos: 1.5,
        enun: ['El examen pide reescribir el programa. Aquí eliges el orden de cada operación. Tiene que seguir imprimiendo 1.', pre(P4)],
        campos: [sel('dato.store', ['relaxed', 'release', 'acquire', 'seq_cst'], 1), sel('listo.store', ['relaxed', 'release', 'acquire', 'seq_cst'], 2), sel('listo.load', ['relaxed', 'release', 'acquire', 'seq_cst'], 3),
          sel('dato.load', ['relaxed', 'release', 'acquire', 'seq_cst'], 1), sel('El incremento de veces', ['relaxed', 'release', 'acquire', 'seq_cst'], 1, 4)],
        pistas: ['Solo una pareja necesita sincronizar.', 'join ya ordena todo lo del hilo antes de lo que hace main.'],
        sol: ['listo lleva release al escribir y acquire al leer. dato puede ser relaxed: viaja detrás de listo.', 'veces solo lo lee main después de join, y join sincroniza. fetch_add puede ser relaxed.', grafo('jun25b'), sim('ocurre')],
        aviso: 'La solución oficial deja el incremento del contador con `++`, que es seq_cst. Es correcto, pero no es lo más relajado posible: `veces.fetch_add(1, std::memory_order_relaxed)` da el mismo resultado.' },

      { id: 'e55e2', tipo: 'Atómicos y orden', t: 'Tres hilos encadenados', fte: 'E5_5 · ej. 2',
        enun: ['x y paso son atómicos y valen 0 (a y b en el boletín). Tres hilos:', pre('hilo 1:  x.store(1);  paso.store(2);\nhilo 2:  while (paso.load() != 2) {}\n         while (x.load() != 1) {}\n         paso.store(3);\nhilo 3:  while (paso.load() != 3) {}\n         imprimir(x.load(), paso.load());')],
        campos: [sel('Salida (x, paso)', ['1, 3', '1, 2', '0, 3', 'no se puede asegurar'], 1), sel('El bucle del hilo 3 se sincroniza con', ['paso.store(2) del hilo 1', 'paso.store(3) del hilo 2', 'x.store(1) del hilo 1'], 2), sel('x.store(1) respecto a la lectura de x en el hilo 3', ['ocurre antes', 'no están ordenadas'], 1)],
        sol: [grafo('e55b'), 'paso = 3 solo se escribe después de ver x = 1. Quien lee paso = 3 ve también x = 1. La salida es 1, 3.', sim('ocurre')],
        aviso: 'Una versión antigua del boletín dice (1, 2). Para salir del bucle, el hilo 3 tiene que leer paso = 3, y nadie vuelve a escribir 2.' },

      { id: 'e53e1', tipo: 'Atómicos y orden', t: '¿Qué imprime? Publicar antes de terminar', fte: 'E5_3 · ej. 1',
        enun: ['Dos hilos comparten un dato, un extra y una señal atómica (x, z y n en el boletín).', pre('int dato = 0, extra = 0;\natomic_int listo = 0;\n\nescritor:  dato = 5;  atomic_store(&listo, 1);  extra = 8;\nlector:    while (listo < 1) { sleep(1); }\n           imprimir(extra, dato);')],
        campos: [sel('Leer listo con while (listo < 1) en C11', ['es una lectura atómica seq_cst', 'no es atómica y el valor queda indefinido'], 1, 2), sel('Variable con carrera de datos', ['dato', 'extra', 'listo'], 2), sel('Qué se puede asegurar de la salida', ['extra = 8, dato = 5', 'extra = 0, dato = 5', 'nada'], 3),
          sel('Arreglo que vale', ['declarar extra volatile', 'escribir extra antes del atomic_store', 'añadir un sleep antes de imprimir'], 2), num('extra que se imprime con el arreglo', 8)],
        pistas: ['En C11, leer un atomic_int por su nombre ya es una operación atómica.'],
        sol: ['extra se escribe después de publicar listo. El lector puede leerla a la vez: carrera de datos y comportamiento indefinido.', 'dato se escribe antes de publicar, así que no tiene carrera.', 'Con extra = 8 antes del store, la salida es extra = 8, dato = 5.', relaciones('e531')],
        aviso: 'La solución dice que hay dos errores y que el primero es leer la señal sin atomic_load. En C11 leer un atomic_int por su nombre es atómico y seq_cst. El único error es la carrera sobre extra (z en el boletín).' },

      { id: 'ene26c13', tipo: 'Atómicos y orden', t: 'Lo mismo en C++, con órdenes explícitos', fte: 'Enero 2026 · C13', puntos: 1,
        enun: ['Dos hilos (en el examen las variables son x, z y n).', pre('// rel = memory_order_release\n// acq = memory_order_acquire\nint dato{0}, extra{0};\nstd::atomic<int> listo{0};\n\nescritor:  dato = 5;\n           listo.store(1, rel);\n           extra = 8;\nlector:    while (listo.load(acq) < 1) {}\n           std::cout << extra << dato;')],
        campos: [sel('¿Qué imprime?', ['extra = 8, dato = 5', 'extra = 0, dato = 5', 'no se puede asegurar nada'], 3), sel('¿Y con todo en seq_cst?', ['extra = 8, dato = 5', 'sigue sin poderse asegurar nada', 'extra = 0, dato = 5'], 2), sel('¿El acceso a dato tiene carrera?', ['Sí', 'No'], 2)],
        sol: [grafo('ene26'), 'dato = 5 va antes del release: ocurre antes que su lectura. extra = 8 va después y no tiene relación con la lectura de extra.', 'Cambiar el orden no mueve la escritura de extra. La carrera sigue.', sim('ocurre')] },

      { id: 'ene25p5', tipo: 'Atómicos y orden', t: 'Las mismas tres funciones, con cuatro lecturas', fte: 'Enero 2025 · P5 y E5_3 ej. 3', puntos: 1.75,
        enun: ['Tres hilos.', pre(F25), 'a) Con todo relajado. b) Con todo en consistencia secuencial. c) Elige órdenes de adquisición/liberación que den la salida de b.',
          'd) E5_3 usa las mismas funciones con atomic_store y atomic_load, sin indicar ningún orden. Su enunciado supone una máquina con weak consistency y no pone ningún SYNC.'],
        campos: [sel('a) Salida', ['1, 3, 2', '1, 3, 1', 'no se puede asegurar nada'], 3), sel('a) Motivo', ['carrera de datos sobre dato', 'carrera de datos sobre x', 'un bucle no termina'], 1), sel('b) Salida', ['1, 3, 2', '1, 3, 1', 'no se puede asegurar nada'], 1),
          sel('c) Orden de las escrituras atómicas', ['relaxed', 'release', 'acquire'], 2), sel('c) Orden de las lecturas de los while', ['relaxed', 'release', 'acquire'], 3),
          sel('d) En C11, el orden cuando no se escribe ninguno', ['relaxed', 'release', 'seq_cst'], 3), sel('d) Si el enunciado dice weak o relajado, contestas', ['1, 3, 2', 'no se puede asegurar nada', '1, 3, 1'], 2), sel('d) Si no menciona la máquina o pide secuencial, contestas', ['1, 3, 2', 'no se puede asegurar nada', '1, 3, 1'], 1)],
        pistas: ['dato es una variable normal y la escriben dos hilos.', 'En d) hay dos lecturas: la de la máquina y la del lenguaje.'],
        sol: ['a) Sin sincroniza-con, dato = 1 y dato = 2 no están ordenadas: carrera y comportamiento indefinido.', grafo('ene25a'), 'b) Cada while sincroniza con el store que lee. dato = 1 ocurre antes que dato = 2, y este antes que la impresión: 1, 3, 2.', grafo('ene25b'), 'c) release en los store y acquire en las lecturas da las mismas cadenas.',
          'd) Como accesos normales de una máquina weak, sin SYNC, hay seis salidas posibles. No se puede asegurar nada: escribe que supones accesos sin sincronización.', 'd) Como código C11, sin orden explícito es seq_cst: vuelve a ser el apartado b y sale 1, 3, 2.', sim('ocurre')],
        aviso: 'E5_3 ej. 3 responde que no se puede asegurar nada. Con accesos normales en la máquina weak de su enunciado es correcto. Según C11 las llamadas son seq_cst y sale 1, 3, 2. No es una errata: son dos lecturas. Si el enunciado dice weak o relajado, contesta que no se puede asegurar nada y escribe la suposición.' },
    ];
  };
})(globalThis);
