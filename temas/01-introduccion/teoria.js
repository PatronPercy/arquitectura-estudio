/* Teoría del tema 01. [[hueco|variante]] es lo que se oculta en el modo Repaso. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const verSim = (id, t) => () => h('a.boton', { href: '#sim-' + id }, t + ' ▶');
  // Las tablas van plegadas para que no se vean las respuestas en el modo Repaso
  const tabla = (cab, filas, fte) => () => h('details', h('summary', 'Ver la tabla'), AE.tabla(cab, filas), h('p.nota', AE.fuente(fte)));

  AE.teoria01 = [
    { t: 'Qué es la arquitectura', pdf: 'L1_1', idea: 'La arquitectura une lo que pide el software con lo que puede dar el hardware. Diseñar es equilibrar.', bloques: [
      { t: 'La definición', f: [
        ['Es el puente entre lo que pide el [[software]] y lo que el hardware puede ofrecer.', 'L1_1 · 2'],
        ['Lo que un programa llega a ver de la máquina lo decide la [[arquitectura]].', 'L1_1 · 2'],
        ['Dentro caben la [[ISA|arquitectura del repertorio de instrucciones|repertorio de instrucciones|juego de instrucciones|conjunto de instrucciones|instruction set architecture]], la [[microarquitectura|micro-arquitectura|micro arquitectura]] y la forma de fabricarlo.', 'L1_1 · 2']],
        ojo: ['Diseñar una arquitectura no es solo buscar velocidad: también hay que mirar el [[coste|costo|precio]].', 'L1_1 · 2'] },
      { t: 'La mejora del cómputo', f: [
        ['Con los años, los computadores son más pequeños, más baratos y de menor [[consumo|consumo de energía|consumo energético|energía]].', 'L1_1 · 3'],
        ['Un móvil actual llega a niveles de antiguos [[supercomputadores|supercomputador|superordenadores|superordenador]].', 'L1_1 · 3'],
        ['Se avanza integrando y especializando, mejorando memoria y fabricación, y con más [[paralelismo]].', 'L1_1 · 3']] },
      { t: 'Qué se equilibra', f: [
        ['Al diseñar se miran a la vez los usos, la organización, la tecnología con que se fabrica, el [[rendimiento]] y el precio.', 'L1_1 · 2'],
        ['Al diseñar ya no pesan solo el área, la potencia y el coste: también la [[programabilidad]].', 'L1_1 · 14']] },
      { t: 'La curva de crecimiento', f: [
        ['La gráfica mide el rendimiento en veces el de un VAX-11/[[780]].', 'L1_1 · 5'],
        ['La escala vertical es [[logarítmica|log]]: una recta significa crecer un porcentaje fijo cada año.', 'L1_1 · 5'],
        ['El tramo de crecimiento más rápido fue del [[52]] % anual, hasta principios de los 2000.', 'L1_1 · 5'],
        ['El último tramo de la gráfica crece solo un [[3,5|3.5]] % al año.', 'L1_1 · 5']],
        extra: tabla(['Tramo aproximado', 'Crecimiento anual', 'Qué pasa'], [['1978 a 1986', '25 %', 'microprocesador'], ['1986 a 2003', '52 %', 'ILP'], ['2003 a 2011', '23 %', 'varios núcleos'], ['2011 a 2015', '12 %', 'varios núcleos'], ['2015 a 2018', '3,5 %', 'varios núcleos']], 'L1_1 · 5') },
      { t: 'Para seguir', f: [
        ['La lectura recomendada son las secciones 1.1 a 1.3 del libro de Hennessy y [[Patterson]].', 'L1_1 · 21']] }] },

    { t: 'Primera revolución: el microprocesador', pdf: 'L1_1', idea: 'Meter la CPU entera en un chip abarató el computador y lo llevó a todas partes.', bloques: [
      { t: 'La idea', f: [
        ['Integrar la [[CPU|unidad central de proceso|unidad central de procesamiento|procesador]] en un solo chip permitió fabricar computadores a gran escala.', 'L1_1 · 4'],
        ['Menos conexiones y componentes dieron más [[velocidad|rapidez]] y menos coste.', 'L1_1 · 4'],
        ['Con miles de transistores llegaron procesadores completos de [[16]] bits.', 'L1_1 · 4'],
        ['El microprocesador llegó a consolas, audiovisuales y control, y transformó también los [[mainframes|mainframe]] y supercomputadores.', 'L1_1 · 4']] },
      { t: 'Intel 4004', f: [
        ['Es de [[1971]]: por primera vez se vendió una CPU entera en una sola pastilla de silicio.', 'L1_1 · 7'],
        ['Se fabricó en unos 10.000 nm, con cerca de [[2300|2.300|dos mil trescientos]] transistores.', 'L1_1 · 7'],
        ['Funcionaba a unos [[108]] kHz, alimentado a 12 V.', 'L1_1 · 7'],
        ['Trabajaba con datos de [[4]] bits.', 'L1_1 · 7'],
        ['Probó que había mercado masivo para chips que se pueden [[programar|programables|programable]].', 'L1_1 · 7']],
        ojo: ['El 4004 es de 4 bits. Lo de 16 bits es de la frase general sobre miles de [[transistores|transistor]].', 'L1_1 · 4'] },
      { t: 'Efectos sobre el dinero y el software', f: [
        ['Al fabricar en grandes series, cada chip salió más barato: bajó el coste [[unitario|por unidad]] y hubo más compradores.', 'L1_1 · 6'],
        ['Gracias a los lenguajes, los [[compiladores|compilador]] y los sistemas operativos, casi nadie tuvo que seguir escribiendo ensamblador.', 'L1_1 · 6'],
        ['Con UNIX y Linux el hardware podía cambiar y las [[interfaces|interfaz]] seguían siendo las mismas.', 'L1_1 · 6']],
        extra: verSim('curva', 'Ver la curva año a año') }] },

    { t: 'Segunda revolución: el ILP', pdf: 'L1_1', idea: 'El hardware solapa instrucciones de un programa sin cambiar su resultado. El programador no toca nada.', bloques: [
      { t: 'Cómo funciona', f: [
        ['Con ILP ([[paralelismo a nivel de instrucción|paralelismo a nivel de instrucciones|paralelismo de instrucciones|paralelismo de instrucción|instruction-level parallelism|instruction level parallelism]]) hay varias instrucciones en marcha a la vez y cada ciclo cunde más.', 'L1_1 · 8'],
        ['Las [[cachés|caché|memoria caché|memorias caché]] acortan lo que se tarda, de media, en llegar a datos e instrucciones.', 'L1_1 · 8'],
        ['El hardware predice saltos, usa [[especulación|ejecución especulativa|especulativa]], emite varias instrucciones y las reordena sobre la marcha.', 'L1_1 · 8'],
        ['Y el programa sigue dando el mismo [[resultado]].', 'L1_1 · 8'],
        ['Un mismo programa corría en un procesador nuevo, sin [[cambios|modificaciones]], y más rápido.', 'L1_1 · 8']],
        extra: () => h('a.boton', { href: '../03-cpu/index.html' }, 'Ver cómo se hace en 03 · CPU ▶') },
      { t: 'Pentium 4', f: [
        ['Se fabricó en 90 nm, con unos [[50]] millones de transistores.', 'L1_1 · 10'],
        ['Culmina una estrategia: frecuencia alta ([[3,4|3.4]] GHz), pipeline profundo e ILP agresivo.', 'L1_1 · 10'],
        ['Su pipeline tenía [[22]] etapas.', 'L1_1 · 10'],
        ['Podía lanzar [[cuatro|4]] instrucciones en un mismo ciclo y ejecutarlas sin seguir el orden del programa.', 'L1_1 · 10'],
        ['Usaba cachés multinivel, [[SIMD]] y multihilo para aprovechar mejor los recursos.', 'L1_1 · 10']],
        ojo: ['El Pentium 4 es de la [[segunda|2|2ª|2.ª]] revolución, aunque ya tenía SIMD y multihilo.', 'L1_1 · 10'] },
      { t: 'El límite', f: [
        ['A partir del año [[2000]], sacar más ILP sale carísimo en diseño y en consumo.', 'L1_1 · 14'],
        ['Por eso el rendimiento empezó a crecer más [[despacio|lento|lentamente]].', 'L1_1 · 14']] }] },

    { t: 'Tercera revolución: paralelismo explícito', pdf: 'L1_1', idea: 'El hardware ya no acelera solo cualquier programa. El software tiene que repartir el trabajo.', bloques: [
      { t: 'Qué cambia', f: [
        ['Cuando el [[ILP|paralelismo a nivel de instrucción|paralelismo a nivel de instrucciones|paralelismo de instrucciones|instruction-level parallelism|instruction level parallelism]] dejó de rendir tanto, se acabaron las mejoras que llegaban sin tocar el programa.', 'L1_1 · 11'],
        ['Ahora el propio programa debe usar vectores, hilos y [[tareas|tarea]] que no dependan entre sí.', 'L1_1 · 11'],
        ['Las extensiones [[SIMD]] (SSE, AVX) aplican una operación a muchos datos.', 'L1_1 · 11'],
        ['Aprovechar el paralelismo es ya cosa del hardware, del software y del [[programador|programadora|desarrollador]].', 'L1_1 · 11'],
        ['La gráfica marca aquí la aparición de los procesadores [[multinúcleo|multi-núcleo|multi núcleo|multicore|multi-core|multi core]].', 'L1_1 · 14'],
        ['Para ir más rápido hay que programar en paralelo, con pocas dependencias y poca [[comunicación|comunicaciones]] entre partes.', 'L1_1 · 14']] },
      { t: 'Intel Core i7', f: [
        ['Se fabricó en 45 nm, con unos [[774]] millones de transistores.', 'L1_1 · 13'],
        ['Tenía [[cuatro|4]] núcleos y tres niveles de caché, además de multihilo y emisión superescalar.', 'L1_1 · 13'],
        ['Se gana velocidad añadiendo núcleos, no solo subiendo la [[frecuencia|frecuencia de reloj|reloj]].', 'L1_1 · 13'],
        ['Los transistores de más se gastaron en ejecución y caché, con el reloj a velocidades [[similares|similar|parecidas|parecida|semejantes]].', 'L1_1 · 13'],
        ['Cuánto se gana depende de cómo se divide el trabajo y de lo que cuesta la [[coordinación|coordinar]].', 'L1_1 · 13']],
        extra: tabla(['Chip', 'Tecnología', 'Transistores', 'Frecuencia', 'Otros datos'], [
          ['Intel 4004 (L1_1 · 7)', '10.000 nm', '2.300', '108 kHz', '4 bits, 12 V'],
          ['Pentium 4 (L1_1 · 10)', '90 nm', '50 millones', '3,4 GHz', '22 etapas, hasta 4 instrucciones por ciclo'],
          ['Core i7 (L1_1 · 13)', '45 nm', '774 millones', 'no la da', '4 núcleos, multihilo, superescalar, 3 niveles de caché']], 'L1_1 · 7, 10 y 13'),
        ojo: ['Más núcleos no aceleran solos un programa [[secuencial|en serie|serie]].', 'L1_1 · 14'] },
      { t: 'Problemas nuevos', f: [
        ['Con varios núcleos hay que resolver la [[coherencia]] de las cachés.', 'L1_1 · 13'],
        ['También la [[consistencia]] de memoria.', 'L1_1 · 13'],
        ['Y la planificación de hilos y el equilibrio [[térmico]].', 'L1_1 · 13']],
        extra: () => h('p.nota', 'Coherencia y consistencia se estudian en la web de Multiprocesadores. La caché, en la de Memoria caché.') }] },

    { t: 'Clases de computador', pdf: 'L1_1', idea: 'No hay un diseño mejor para todo. Cada clase tiene sus precios y sus factores clave.', bloques: [
      { t: 'Cinco clases', f: [
        ['**Móviles (PMD)**: tienen que responder a la persona, estar conectados, aguantar con [[autonomía|batería]], rendir y gastar poco.', 'L1_1 · 16'],
        ['**Escritorio**: agilidad y uso para casi todo. Pueden gastar más energía y admiten [[ampliación|expansión|capacidad de ampliación]].', 'L1_1 · 16'],
        ['**Servidores**: productividad, [[disponibilidad]], virtualización, memoria, seguridad y coste operativo.', 'L1_1 · 16'],
        ['**Clústeres y gran escala**: miles de [[nodos|nodo]] tratados como una sola máquina distribuida.', 'L1_1 · 16'],
        ['**IoT y empotrados**: viven dentro de otros objetos. Importan precio, gasto, [[tiempo real]], no fallar y durar muchos años.', 'L1_1 · 16']] },
      { t: 'Precios de la tabla', f: [
        ['El sistema más barato de la tabla es de [[IoT|internet de las cosas|empotrado|empotrados|embebido|embebidos|sistemas empotrados|sistema empotrado]]: desde 10 dólares.', 'L1_1 · 16'],
        ['El clúster llega hasta [[200]] millones de dólares el sistema.', 'L1_1 · 16'],
        ['El microprocesador más caro es el de un [[servidor|servidores]]: hasta 2.000 dólares.', 'L1_1 · 16'],
        ['El del clúster cuesta menos: de 50 a [[250]] dólares.', 'L1_1 · 16']],
        extra: tabla(['Clase', 'Precio del sistema', 'Precio del microprocesador', 'Factores clave'], [
          ['Móvil', '100 a 1.000 $', '10 a 100 $', 'coste, energía, multimedia, respuesta'],
          ['Escritorio', '300 a 2.500 $', '50 a 500 $', 'precio-rendimiento, energía, gráficos'],
          ['Servidor', '5.000 a 10.000.000 $', '200 a 2.000 $', 'throughput, disponibilidad, escalabilidad, energía'],
          ['Clúster', '100.000 a 200.000.000 $', '50 a 250 $', 'precio-rendimiento, throughput, proporcionalidad energética'],
          ['IoT', '10 a 100.000 $', '0,01 a 100 $', 'precio, energía, rendimiento de la aplicación']], 'L1_1 · 16') },
      { t: 'Cómo elegir', f: [
        ['Cada clase existe para unos fines, con sus propios límites y [[cargas|carga|cargas de trabajo|carga de trabajo]] típicas.', 'L1_1 · 15'],
        ['Al clasificar se ve qué medida manda en cada diseño: coste, gasto de energía, disponibilidad, [[latencia]] o rendimiento.', 'L1_1 · 15']],
        ojo: ['Los intervalos de precio se [[solapan|superponen]]: el precio solo no decide la clase.', 'L1_1 · 16'],
        extra: verSim('clases', 'Practicar con casos') }] },

    { t: 'Paralelismo y Flynn', pdf: 'L1_1', idea: 'Hay varias formas de hacer cosas a la vez. Flynn las ordena mirando cuántas instrucciones y cuántos datos.', bloques: [
      { t: 'Computación paralela', f: [
        ['El paralelismo ejecuta a la vez partes [[independientes]] de un cálculo.', 'L1_1 · 17'],
        ['Sirve para más instrucciones por ciclo, menos tiempo de ejecución o menor [[latencia]] en peticiones.', 'L1_1 · 17'],
        ['Hay que reconocer las [[dependencias]] de datos y elegir la granularidad adecuada.', 'L1_1 · 17'],
        ['**Aclaración** (la diapositiva solo la nombra): la [[granularidad|grano]] es el tamaño de los trozos en que se parte el trabajo.', 'L1_1 · 17']],
        ojo: ['Coordinar mal puede [[anular|eliminar|cancelar]] el beneficio del paralelismo.', 'L1_1 · 17'] },
      { t: 'Tres tipos', f: [
        ['**De instrucciones**: el hardware y el [[compilador]] solapan operaciones.', 'L1_1 · 18'],
        ['**De datos**: la [[misma|mismo]] operación sobre elementos independientes.', 'L1_1 · 18'],
        ['De [[tareas]]: actividades o etapas diferentes.', 'L1_1 · 18'],
        ['Datos y tareas se pueden [[combinar|mezclar]] en núcleos distintos.', 'L1_1 · 18']],
        extra: verSim('tareas', 'Repartir tareas entre núcleos') },
      { t: 'Taxonomía de Flynn', f: [
        ['**SISD**: un flujo de órdenes que trata un dato cada vez. Es la ejecución [[secuencial|en serie|serie]] de siempre.', 'L1_1 · 19'],
        ['**SIMD**: la misma orden actúa sobre [[múltiples|muchos|varios]] datos. Es lo propio de los vectores y las GPU.', 'L1_1 · 19'],
        ['**MIMD**: múltiples instrucciones y datos. Es la base de los procesadores [[actuales|actual]].', 'L1_1 · 19'],
        ['MIMD ofrece más [[generalidad|flexibilidad]] que SIMD: cada procesador lleva su propio control.', 'L1_1 · 19'],
        ['Flynn no clasifica la memoria, ni la interconexión, ni el modelo de [[programación]].', 'L1_1 · 19']],
        ojo: ['Flynn solo mira los flujos de [[instrucciones|instrucción]] y de datos.', 'L1_1 · 19'],
        extra: verSim('flynn', 'Ver SISD, SIMD y MIMD en marcha') },
      { t: 'Dos niveles dentro de MIMD', f: [
        ['**TLP**: varios [[hilos|hilo|threads|thread]] a la vez, repartidos entre los núcleos.', 'L1_1 · 19'],
        ['**RLP**: [[peticiones|petición|solicitudes|solicitud]] independientes repartidas entre nodos.', 'L1_1 · 19']] },
      { t: 'Top500', f: [
        ['Es una lista de supercomputadores ordenada por rendimiento de [[cálculo|cómputo]].', 'L1_1 · 20'],
        ['La tabla de ejemplo da núcleos, Rmax, Rpeak y [[potencia|consumo]] en kW.', 'L1_1 · 20'],
        ['En esa tabla, el primero supera los [[2000|2.000]] PFlop/s de Rmax.', 'L1_1 · 20']],
        extra: tabla(['Puesto', 'Sistema', 'Núcleos', 'Rmax (PFlop/s)', 'Rpeak (PFlop/s)', 'Potencia (kW)'], [
          ['1', 'LineShine', '13.789.440', '2.198,40', '2.735,82', '42.220'], ['2', 'El Capitan', '11.340.000', '1.809,00', '2.821,10', '29.685'],
          ['3', 'Frontier', '9.066.176', '1.353,00', '2.055,72', '24.607'], ['4', 'Aurora', '9.264.128', '1.012,00', '1.980,01', '38.698'],
          ['5', 'JUPITER Booster', '4.801.344', '1.000,00', '1.226,28', '15.794']], 'L1_1 · 20') }] },
  ];
})(globalThis);
