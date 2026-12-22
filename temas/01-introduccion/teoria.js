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
        ['La arquitectura conecta las necesidades del [[software]] con las posibilidades del hardware.', 'L1_1 · 2'],
        ['Fija qué propiedades de la máquina son [[visibles]] para los programas.', 'L1_1 · 2'],
        ['Integra la [[ISA|arquitectura del repertorio de instrucciones|repertorio de instrucciones|juego de instrucciones]], la [[microarquitectura|micro-arquitectura]] y la tecnología de implementación.', 'L1_1 · 2']],
        ojo: ['Arquitecturar no es solo buscar velocidad: también se equilibra el [[coste|precio]].', 'L1_1 · 2'] },
      { t: 'La mejora del cómputo', f: [
        ['La tecnología ha ido reduciendo el tamaño, el [[consumo|consumo de energía]] y el coste.', 'L1_1 · 3'],
        ['Un móvil actual llega a niveles de antiguos [[supercomputadores|supercomputador|superordenadores|superordenador]].', 'L1_1 · 3'],
        ['La mejora combina integración, especialización, memoria, [[paralelismo]] y fabricación.', 'L1_1 · 3']] },
      { t: 'Qué se equilibra', f: [
        ['El arquitecto equilibra aplicaciones, organización, tecnología, [[rendimiento]] y coste.', 'L1_1 · 2'],
        ['Hoy la [[programabilidad]] es una restricción clave, junto con área, potencia y coste.', 'L1_1 · 14']] },
      { t: 'La curva de crecimiento', f: [
        ['La gráfica mide el rendimiento en veces el de un VAX-11/[[780]].', 'L1_1 · 5'],
        ['La escala vertical es [[logarítmica]]: una recta significa crecer un porcentaje fijo cada año.', 'L1_1 · 5'],
        ['El tramo de crecimiento más rápido fue del [[52]] % anual, hasta principios de los 2000.', 'L1_1 · 5'],
        ['El último tramo de la gráfica crece solo un [[3,5|3.5]] % al año.', 'L1_1 · 5']],
        extra: tabla(['Tramo aproximado', 'Crecimiento anual', 'Qué pasa'], [['1978 a 1986', '25 %', 'microprocesador'], ['1986 a 2003', '52 %', 'ILP'], ['2003 a 2011', '23 %', 'varios núcleos'], ['2011 a 2015', '12 %', 'varios núcleos'], ['2015 a 2018', '3,5 %', 'varios núcleos']], 'L1_1 · 5') },
      { t: 'Para seguir', f: [
        ['La lectura recomendada son las secciones 1.1 a 1.3 del libro de Hennessy y [[Patterson]].', 'L1_1 · 21']] }] },

    { t: 'Primera revolución: el microprocesador', pdf: 'L1_1', idea: 'Meter la CPU entera en un chip abarató el computador y lo llevó a todas partes.', bloques: [
      { t: 'La idea', f: [
        ['Integrar la [[CPU|unidad central de proceso]] en un solo chip permitió fabricar computadores a gran escala.', 'L1_1 · 4'],
        ['Menos conexiones y componentes dieron más [[velocidad]] y menos coste.', 'L1_1 · 4'],
        ['Con miles de transistores llegaron procesadores completos de [[16]] bits.', 'L1_1 · 4'],
        ['El microprocesador llegó a consolas, audiovisuales y control, y transformó también los [[mainframes]] y supercomputadores.', 'L1_1 · 4']] },
      { t: 'Intel 4004', f: [
        ['Se presentó en [[1971]]. Integró una CPU comercial en un chip.', 'L1_1 · 7'],
        ['Se fabricó en unos 10.000 nm, con cerca de [[2300|2.300|dos mil trescientos]] transistores.', 'L1_1 · 7'],
        ['Funcionaba a unos [[108]] kHz, alimentado a 12 V.', 'L1_1 · 7'],
        ['Trabajaba con datos de [[4]] bits.', 'L1_1 · 7'],
        ['Demostró que la computación [[programable]] podía venderse a gran escala.', 'L1_1 · 7']],
        ojo: ['El 4004 es de 4 bits. Lo de 16 bits es de la frase general sobre miles de [[transistores|transistor]].', 'L1_1 · 4'] },
      { t: 'Efectos sobre el dinero y el software', f: [
        ['La producción masiva bajó el coste [[unitario]] y amplió el mercado.', 'L1_1 · 6'],
        ['Lenguajes, [[compiladores|compilador]] y sistemas operativos redujeron la necesidad de programar en ensamblador.', 'L1_1 · 6'],
        ['UNIX y Linux mantuvieron [[interfaces|interfaz]] estables entre generaciones de hardware.', 'L1_1 · 6']],
        extra: verSim('curva', 'Ver la curva año a año') }] },

    { t: 'Segunda revolución: el ILP', pdf: 'L1_1', idea: 'El hardware solapa instrucciones de un programa sin cambiar su resultado. El programador no toca nada.', bloques: [
      { t: 'Cómo funciona', f: [
        ['El ILP ([[paralelismo a nivel de instrucción]]) solapa instrucciones para ejecutar más por ciclo.', 'L1_1 · 8'],
        ['Las [[cachés|caches|memorias caché]] reducen la latencia media de datos e instrucciones.', 'L1_1 · 8'],
        ['Predicción de saltos, [[especulación]], emisión múltiple y planificación dinámica optimizan la ejecución.', 'L1_1 · 8'],
        ['Todo ello sin alterar el [[resultado]] que ve la arquitectura.', 'L1_1 · 8'],
        ['Un mismo programa corría en un procesador nuevo, sin [[cambios|modificaciones]], y más rápido.', 'L1_1 · 8']],
        extra: () => h('a.boton', { href: '../03-cpu/index.html' }, 'Ver cómo se hace en 03 · CPU ▶') },
      { t: 'Pentium 4', f: [
        ['Se fabricó en 90 nm, con unos [[50]] millones de transistores.', 'L1_1 · 10'],
        ['Culmina una estrategia: frecuencia alta ([[3,4|3.4]] GHz), pipeline profundo e ILP agresivo.', 'L1_1 · 10'],
        ['Su pipeline tenía [[22]] etapas.', 'L1_1 · 10'],
        ['Emitía hasta [[cuatro|4]] instrucciones por ciclo y ejecutaba fuera de orden.', 'L1_1 · 10'],
        ['Usaba cachés multinivel, [[SIMD]] y multihilo para aprovechar mejor los recursos.', 'L1_1 · 10']],
        ojo: ['El Pentium 4 es de la [[segunda|2]] revolución, aunque ya tenía SIMD y multihilo.', 'L1_1 · 10'] },
      { t: 'El límite', f: [
        ['Desde [[2000]], subir el ILP exige mucha más complejidad y energía.', 'L1_1 · 14'],
        ['El crecimiento del rendimiento se [[ralentiza|frena]].', 'L1_1 · 14']] }] },

    { t: 'Tercera revolución: paralelismo explícito', pdf: 'L1_1', idea: 'El hardware ya no acelera solo cualquier programa. El software tiene que repartir el trabajo.', bloques: [
      { t: 'Qué cambia', f: [
        ['El menor beneficio del [[ILP]] frenó las mejoras transparentes para el programador.', 'L1_1 · 11'],
        ['El software tiene que aprovechar vectores, hilos y [[tareas]] independientes.', 'L1_1 · 11'],
        ['Las extensiones [[SIMD]] (SSE, AVX) aplican una operación a muchos datos.', 'L1_1 · 11'],
        ['El paralelismo pasa a ser responsabilidad de hardware, software y [[programador]].', 'L1_1 · 11'],
        ['La gráfica marca aquí la aparición de los procesadores [[multinúcleo|multi-núcleo|multicore]].', 'L1_1 · 14'],
        ['Las aplicaciones deben ejecutarse en paralelo y minimizar dependencias y [[comunicaciones|comunicación]].', 'L1_1 · 14']] },
      { t: 'Intel Core i7', f: [
        ['Se fabricó en 45 nm, con unos [[774]] millones de transistores.', 'L1_1 · 13'],
        ['Combinó [[cuatro|4]] núcleos, multihilo, ejecución superescalar y tres niveles de caché.', 'L1_1 · 13'],
        ['Los núcleos suben el rendimiento sin subir solo la [[frecuencia]].', 'L1_1 · 13'],
        ['Más transistores dieron más ejecución y memoria cercana, con frecuencias [[similares|parecidas|parecida|similar]].', 'L1_1 · 13'],
        ['El beneficio depende del reparto de la carga y del coste de [[coordinación]].', 'L1_1 · 13']],
        ojo: ['Más núcleos no aceleran solos un programa [[secuencial]].', 'L1_1 · 14'] },
      { t: 'Problemas nuevos', f: [
        ['Con varios núcleos hay que resolver la [[coherencia]] de las cachés.', 'L1_1 · 13'],
        ['También la [[consistencia]] de memoria.', 'L1_1 · 13'],
        ['Y la planificación de hilos y el equilibrio [[térmico]].', 'L1_1 · 13']],
        extra: () => h('p.nota', 'Coherencia y consistencia se estudian en la web de Multiprocesadores. La caché, en la de Memoria caché.') }] },

    { t: 'Clases de computador', pdf: 'L1_1', idea: 'No hay un diseño mejor para todo. Cada clase tiene sus precios y sus factores clave.', bloques: [
      { t: 'Cinco clases', f: [
        ['**Móviles (PMD)**: equilibran interacción, conectividad, [[autonomía]], rendimiento y consumo.', 'L1_1 · 16'],
        ['**Escritorio**: buen rendimiento interactivo y versatilidad, con más margen de consumo y de [[ampliación|expansión]].', 'L1_1 · 16'],
        ['**Servidores**: productividad, [[disponibilidad]], virtualización, memoria, seguridad y coste operativo.', 'L1_1 · 16'],
        ['**Clústeres y gran escala**: miles de [[nodos]] tratados como una sola máquina distribuida.', 'L1_1 · 16'],
        ['**IoT y empotrados**: van dentro de objetos y priorizan coste, consumo, [[tiempo real]], fiabilidad y larga vida.', 'L1_1 · 16']] },
      { t: 'Precios de la tabla', f: [
        ['El sistema más barato de la tabla es de [[IoT|internet de las cosas|empotrado]]: desde 10 dólares.', 'L1_1 · 16'],
        ['El clúster llega hasta [[200]] millones de dólares el sistema.', 'L1_1 · 16'],
        ['El microprocesador más caro es el de un [[servidor]]: hasta 2.000 dólares.', 'L1_1 · 16'],
        ['El del clúster cuesta menos: de 50 a [[250]] dólares.', 'L1_1 · 16']],
        extra: tabla(['Clase', 'Precio del sistema', 'Precio del microprocesador', 'Factores clave'], [
          ['Móvil', '100 a 1.000 $', '10 a 100 $', 'coste, energía, multimedia, respuesta'],
          ['Escritorio', '300 a 2.500 $', '50 a 500 $', 'precio-rendimiento, energía, gráficos'],
          ['Servidor', '5.000 a 10.000.000 $', '200 a 2.000 $', 'throughput, disponibilidad, escalabilidad, energía'],
          ['Clúster', '100.000 a 200.000.000 $', '50 a 250 $', 'precio-rendimiento, throughput, proporcionalidad energética'],
          ['IoT', '10 a 100.000 $', '0,01 a 100 $', 'precio, energía, rendimiento de la aplicación']], 'L1_1 · 16') },
      { t: 'Cómo elegir', f: [
        ['Cada clase responde a objetivos, restricciones y [[cargas|cargas de trabajo]] concretas.', 'L1_1 · 15'],
        ['Clasificar ayuda a unir decisiones de diseño con métricas como coste, energía, disponibilidad, [[latencia]] y rendimiento.', 'L1_1 · 15']],
        ojo: ['Los intervalos de precio se [[solapan]]: el precio solo no decide la clase.', 'L1_1 · 16'],
        extra: verSim('clases', 'Practicar con casos') }] },

    { t: 'Paralelismo y Flynn', pdf: 'L1_1', idea: 'Hay varias formas de hacer cosas a la vez. Flynn las ordena mirando cuántas instrucciones y cuántos datos.', bloques: [
      { t: 'Computación paralela', f: [
        ['El paralelismo ejecuta a la vez partes [[independientes]] de un cálculo.', 'L1_1 · 17'],
        ['Sirve para más instrucciones por ciclo, menos tiempo de ejecución o menor [[latencia]] en peticiones.', 'L1_1 · 17'],
        ['Hay que reconocer las [[dependencias]] de datos y elegir la granularidad adecuada.', 'L1_1 · 17'],
        ['La [[granularidad]] es el tamaño de los trozos en que se parte el trabajo.', 'L1_1 · 17']],
        ojo: ['Coordinar mal puede [[anular]] el beneficio del paralelismo.', 'L1_1 · 17'] },
      { t: 'Tres tipos', f: [
        ['**De instrucciones**: el hardware y el [[compilador]] solapan operaciones.', 'L1_1 · 18'],
        ['**De datos**: la [[misma]] operación sobre elementos independientes.', 'L1_1 · 18'],
        ['De [[tareas]]: actividades o etapas diferentes.', 'L1_1 · 18'],
        ['Datos y tareas se pueden [[combinar|mezclar]] en núcleos distintos.', 'L1_1 · 18']],
        extra: verSim('tareas', 'Repartir tareas entre núcleos') },
      { t: 'Taxonomía de Flynn', f: [
        ['**SISD**: una instrucción y un dato. Es el modelo [[secuencial]] clásico.', 'L1_1 · 19'],
        ['**SIMD**: una instrucción sobre [[múltiples|muchos|varios]] datos. Se usa en vectores y GPU.', 'L1_1 · 19'],
        ['**MIMD**: múltiples instrucciones y datos. Es la base de los procesadores [[actuales|actual]].', 'L1_1 · 19'],
        ['MIMD ofrece más [[generalidad]] que SIMD: cada procesador lleva su propio control.', 'L1_1 · 19'],
        ['Flynn no clasifica la memoria, ni la interconexión, ni el modelo de [[programación]].', 'L1_1 · 19']],
        ojo: ['Flynn solo mira los flujos de [[instrucciones|instrucción]] y de datos.', 'L1_1 · 19'],
        extra: verSim('flynn', 'Ver SISD, SIMD y MIMD en marcha') },
      { t: 'Dos niveles dentro de MIMD', f: [
        ['**TLP**: paralelismo entre [[hilos]] en arquitecturas multinúcleo.', 'L1_1 · 19'],
        ['**RLP**: [[peticiones|petición|solicitudes|solicitud]] independientes repartidas entre nodos.', 'L1_1 · 19']] },
      { t: 'Top500', f: [
        ['Es una lista de supercomputadores ordenada por rendimiento de [[cálculo]].', 'L1_1 · 20'],
        ['La tabla de ejemplo da núcleos, Rmax, Rpeak y [[potencia]] en kW.', 'L1_1 · 20'],
        ['En esa tabla, el primero supera los [[2000|2.000]] PFlop/s de Rmax.', 'L1_1 · 20']],
        extra: tabla(['Puesto', 'Sistema', 'Núcleos', 'Rmax (PFlop/s)', 'Rpeak (PFlop/s)', 'Potencia (kW)'], [
          ['1', 'LineShine', '13.789.440', '2.198,40', '2.735,82', '42.220'], ['2', 'El Capitan', '11.340.000', '1.809,00', '2.821,10', '29.685'],
          ['3', 'Frontier', '9.066.176', '1.353,00', '2.055,72', '24.607'], ['4', 'Aurora', '9.264.128', '1.012,00', '1.980,01', '38.698'],
          ['5', 'JUPITER Booster', '4.801.344', '1.000,00', '1.226,28', '15.794']], 'L1_1 · 20') }] },
  ];
})(globalThis);
