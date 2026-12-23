/* Teoría de la web 06. [[hueco|variante]] es lo que se oculta en el modo Repaso.
   Las cifras y los modelos comerciales van en tablas de consulta plegadas, sin huecos. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const verSim = (id, t) => h('p', h('a.boton', { href: '#sim-' + id }, t + ' ▶'));
  /* filas: [dato…, fuente]. La última columna es siempre la fuente */
  const tabla = (cab, filas) => AE.tabla([...cab, 'Fuente'], filas.map(f => [...f.slice(0, -1), AE.fuente(f[f.length - 1])]));
  const consulta = (titulo, cab, filas, nota) => h('details.consulta', h('summary', 'Consulta: ' + titulo), tabla(cab, filas), nota && h('p.nota', nota));

  AE.teoria06 = [
    { t: 'CPU, chiplets, CISC y RISC', pdf: 'L6_1', idea: 'La CPU hace de todo y lo coordina todo. Cuando el trabajo es una operación regular y repetida, otro circuito la hace gastando menos.', bloques: [
      { t: 'SIMD frente a vectoriales', f: [
        ['SIMD es más popular porque añadirlo cuesta poco: es ensanchar una unidad [[aritmética]] estándar.', 'Junio 2025 · C6'],
        ['SIMD añade poco [[estado]] al procesador, así que cambiar de contexto es más sencillo.', 'Junio 2025 · C6'],
        ['SIMD pide menos ancho de banda de [[memoria]] que un procesador vectorial.', 'Junio 2025 · C6'],
        ['Sus vectores son cortos y de longitud [[fija]], y eso simplifica el trato con la memoria virtual.', 'Junio 2025 · C6']],
        extra: () => h('p.marca-examen', h('b', 'Cae en examen. '), 'Es lo único de este tema que ha salido (junio 2025). No está en las diapositivas: visto solo en examen.') },
      { t: 'Qué es una CPU', f: [
        ['La CPU es un procesador de propósito general.', 'L6_1 · 4'],
        ['**ILP**: varias [[instrucciones]] independientes avanzan a la vez dentro de un núcleo.', 'L6_1 · 4'],
        ['**SIMD**: una sola instrucción opera sobre varios [[datos|elementos]].', 'L6_1 · 4'],
        ['**TLP**: varios [[hilos|threads]] se ejecutan en núcleos distintos.', 'L6_1 · 4'],
        ['Las cachés de varios niveles reducen la [[latencia]] media.', 'L6_1 · 4'],
        ['La [[coherencia]] mantiene una vista consistente de la memoria entre núcleos.', 'L6_1 · 4']],
        extra: () => verSim('simd', 'Comparar escalar, SIMD y MIMD') },
      { t: 'Chiplets', f: [
        ['Un chiplet es un trozo de chip. Separa núcleos, entrada/salida y controladores de [[memoria]].', 'L6_1 · 5'],
        ['Con más núcleos, pesan más la latencia de la [[interconexión]] y la topología NUMA.', 'L6_1 · 5']] },
      { t: 'CISC y RISC', f: [
        ['x86-64 es [[CISC]]: instrucciones de longitud variable.', 'L6_1 · 7'],
        ['Por dentro, una instrucción CISC se traduce a [[microoperaciones|micro-operaciones|uops]].', 'L6_1 · 7'],
        ['ARM64 y RISC-V son [[RISC]]: instrucciones de tamaño fijo, de 32 bits según la diapositiva.', 'L6_1 · 7'],
        ['RISC es una arquitectura de [[carga]] y almacenamiento (load/store).', 'L6_1 · 7']] },
      { t: 'Ventajas y límite', f: [
        ['Sus ventajas: ecosistema, software maduro y [[flexibilidad]] ante cargas que cambian.', 'L6_1 · 9'],
        ['Su límite: es menos eficiente que un [[ASIC]] cuando domina una operación regular y repetida.', 'L6_1 · 9']],
        extra: () => consulta('modelos y cifras de CPU', ['Qué', 'Dato'], [
          ['AMD EPYC (Zen 4 y 5)', 'varios chips; hasta 192 núcleos por zócalo', 'L6_1 · 8'],
          ['Intel Xeon (Emerald Rapids)', 'aceleradores AMX integrados', 'L6_1 · 8'],
          ['Apple serie M', 'memoria unificada', 'L6_1 · 8'],
          ['Snapdragon X Elite', 'núcleos Oryon', 'L6_1 · 8'],
          ['Chiplets de AMD', 'en Ryzen y EPYC', 'L6_1 · 5'],
          ['Intel AMX', 'registros 2D («tiles») y unidad TMUL para matrices; BF16 e INT8', 'L6_1 · 6'],
          ['Arm SME y SME2', 'almacenamiento ZA y producto exterior', 'L6_1 · 6']]) }] },

    { t: 'GPU y TPU', pdf: 'L6_1', idea: 'Muchísimos cálculos a la vez. La GPU junta miles de hilos sencillos. La TPU es un circuito hecho para multiplicar matrices.', bloques: [
      { t: 'De la CPU a los aceleradores', f: [
        ['La CPU está optimizada para [[latencia]]: sistema operativo, hilos y lógica secuencial.', 'L6_1 · 10'],
        ['La GPU está optimizada para [[throughput|productividad|rendimiento]]: miles de datos iguales en paralelo.', 'L6_1 · 10'],
        ['TPU y DSP son específicos de dominio: máxima eficiencia por vatio en tareas concretas.', 'L6_1 · 10']] },
      { t: 'Cómo ejecuta una GPU', f: [
        ['La GPU maneja miles de hilos ligeros organizados en [[warps|wavefronts|warp|wavefront]].', 'L6_1 · 12'],
        ['**SIMT**: una instrucción, muchos [[hilos|threads]]. Comparten código y usan datos distintos.', 'L6_1 · 12'],
        ['Tiene un banco de registros grande, memoria compartida y memoria de alto [[ancho de banda]].', 'L6_1 · 12'],
        ['Un warp son [[32|treinta y dos]] hilos que se ejecutan de forma síncrona.', 'L6_1 · 14'],
        ['Los warps se reparten entre los [[SM|SMs|Streaming Multiprocessors]].', 'L6_1 · 14']], ojo: ['SIMT no es SIMD: en SIMT se programan [[hilos|threads]] y el hardware los agrupa.', 'L6_1 · 12'] },
      { t: 'Por dentro de un SM', f: [
        ['Los núcleos de un SM comparten la [[caché|cache|memoria caché|memoria cache]] y el banco de registros.', 'L6_1 · 13'],
        ['Los distintos SM comparten la memoria [[principal]].', 'L6_1 · 13'],
        ['Los **warp schedulers** planifican por [[hardware]] los bloques de hilos.', 'L6_1 · 15'],
        ['Los **Tensor Cores** hacen operaciones de [[matrices]] D = A·B + C, en un ciclo según la diapositiva.', 'L6_1 · 15'],
        ['Los **RT Cores** aceleran el [[ray tracing|trazado de rayos]].', 'L6_1 · 15']] },
      { t: 'Ventaja y riesgos de la GPU', f: [
        ['Su ventaja: bibliotecas maduras y software muy flexible.', 'L6_1 · 16'],
        ['Sus riesgos: consumo, coste, [[transferencias]] de datos y dependencia del ecosistema.', 'L6_1 · 16']],
        extra: () => consulta('modelos y cifras de GPU', ['Qué', 'Dato'], [
          ['NVIDIA GB300', '160 SM, 20.480 núcleos y 640 Tensor Cores', 'L6_1 · 15'],
          ['Dibujo de un SM', '32 núcleos, 64 KB compartidos y 32.768 registros de 32 bits', 'L6_1 · 13'],
          ['Precisiones de los Tensor Cores', 'FP16, BF16, FP8 e INT4', 'L6_1 · 15'],
          ['NVIDIA Blackwell B200, GB200 y GB300', 'dos chips unidos a 10 TB/s, vistos como una GPU', 'L6_1 · 17'],
          ['AMD Instinct', 'MI455X y MI430X', 'L6_1 · 17'],
          ['Usos', 'entrenamiento, inferencia, HPC, simulación, renderizado, CAD', 'L6_1 · 16']]) },
      { t: 'TPU: la idea', f: [
        ['Una TPU es un [[ASIC]] de Google para aprendizaje automático, sobre todo operaciones con matrices.', 'L6_1 · 19'],
        ['Quita hardware de [[control]] general y dedica esa área a calcular y mover datos.', 'L6_1 · 19'],
        ['Memorias locales alimentan las unidades matriciales y vectoriales.', 'L6_1 · 19'],
        ['Busca quitar el cuello de botella de memoria de [[Von Neumann]].', 'L6_1 · 20']] },
      { t: 'El array sistólico', f: [
        ['La **MXU** (Matrix Multiply Unit) es un array de multiplicar y [[acumular|sumar]].', 'L6_1 · 20'],
        ['En la MXU los datos fluyen de [[celda]] en celda sin acceder a la memoria principal.', 'L6_1 · 20'],
        ['El **SparseCore** acelera operaciones irregulares con datos [[dispersos|sparse]].', 'L6_1 · 20']],
        extra: () => h('div', verSim('matriz', 'Ver el array ciclo a ciclo'), consulta('modelos y cifras de TPU', ['Qué', 'Dato'], [
          ['Ironwood (TPU7x)', 'séptima generación; entrenamiento e inferencia a gran escala', 'L6_1 · 22'],
          ['Cada chip TPU7x', 'dos TensorCores y cuatro SparseCores', 'L6_1 · 22'],
          ['Cómo se consume', 'como servicio en la nube de Google', 'L6_1 · 22'],
          ['Energía del bus de memoria', 'la diapositiva dice que baja más del 80 %', 'L6_1 · 20'],
          ['Figura', 'HBM, unidad matricial, unidad SIMD y activaciones: Y = XW + B', 'L6_1 · 21']])) }] },

    { t: 'DSP, NPU y LPU', pdf: 'L6_1', idea: 'El DSP trata señales que no paran de llegar. La NPU ejecuta redes neuronales gastando muy poco. La LPU genera texto deprisa y con tiempos fijos.', bloques: [
      { t: 'DSP', f: [
        ['**Qué hace**: procesa señales analógicas digitalizadas en tiempo real.', 'L6_1 · 24'],
        ['**En qué destaca**: rendimiento sostenido con poco [[consumo|energía]].', 'L6_1 · 24'],
        ['Suele usar arquitectura [[Harvard]]: instrucciones y datos por caminos separados.', 'L6_1 · 24'],
        ['Usa [[VLIW]], que elimina la lógica que detecta dependencias en marcha.', 'L6_1 · 24'],
        ['**Límite**: la diapositiva sitúa su eficiencia alta en su dominio numérico.', 'L6_1 · 55']], ojo: ['En VLIW quien decide qué va junto es el [[compilador]], no el hardware.', 'L6_1 · 24'] },
      { t: 'NPU', f: [
        ['**Qué hace**: [[inferencia]] de redes neuronales, casi siempre dentro del propio procesador.', 'L6_1 · 28 y 29'],
        ['**En qué destaca**: baja precisión (INT8, INT4) para meter más unidades [[MAC|MACs]] y gastar poco.', 'L6_1 · 28'],
        ['Al inferir en local da [[privacidad]] y funciona sin conexión.', 'L6_1 · 31'],
        ['**Límite**: está pensada para inferir con modelos [[compactos|pequeños]].', 'L6_1 · 28']] },
      { t: 'LPU', f: [
        ['**Qué hace**: inferencia muy rápida de modelos de [[lenguaje]].', 'L6_1 · 33'],
        ['Su ejecución es [[determinista]]: el compilador fija la secuencia por adelantado.', 'L6_1 · 33'],
        ['**En qué destaca**: baja [[latencia]], con memoria SRAM dentro del chip.', 'L6_1 · 33'],
        ['**Límite**: solo está orientada a [[inferencia]] y obliga a partir el modelo entre muchos chips.', 'L6_1 · 37']] },
      { t: 'NPU frente a LPU', f: [
        ['La NPU busca eficiencia energética. La LPU busca [[velocidad|rapidez]].', 'L6_1 · 35'],
        ['La NPU gasta del orden de [[1|un]] W. La LPU, del orden de 100 W.', 'L6_1 · 35']],
        extra: () => h('div',
          consulta('modelos y cifras de DSP, NPU y LPU', ['Qué', 'Dato'], [
            ['TI C7000 y C71x', '13 unidades funcionales y hasta 64 operaciones por instrucción', 'L6_1 · 26'],
            ['Qualcomm Hexagon', 'módem, audio, multimedia y sensores', 'L6_1 · 26'],
            ['SoC TI TDA4x y Jacinto', 'C7x, aceleradores de visión y CPU Arm', 'L6_1 · 26'],
            ['Intel Core Ultra 200V (NPU)', 'hasta 48 TOPS', 'L6_1 · 29'],
            ['AMD Ryzen AI 300/Max (NPU)', 'hasta 50 TOPS', 'L6_1 · 29'],
            ['Snapdragon X Elite (NPU)', '45 TOPS', 'L6_1 · 29'],
            ['Apple M4', 'Neural Engine de 16 núcleos', 'L6_1 · 29'],
            ['NPU en tarjeta', 'Hailo-8, Hailo-10 y Google Coral', 'L6_1 · 29'],
            ['Chip AMD Zen 5', 'CPU, GPU y NPU juntas', 'L6_1 · 30'],
            ['Groq', 'GroqCard, GroqNode, GroqRack y API GroqCloud', 'L6_1 · 36'],
            ['NVIDIA Groq 3 LPX', 'inferencia interactiva junto a Vera Rubin', 'L6_1 · 36']], 'La diapositiva 28 da a la NPU 10 veces más eficiencia que una GPU. Con los intervalos de la 55 sale de 2 a 10 veces.'),
          consulta('usos de DSP, NPU y LPU', ['Procesador', 'Usos'], [
            ['DSP', '5G/6G, cancelación de ruido (menos de 10 µs), radar de coches, imagen médica', 'L6_1 · 25'],
            ['NPU', 'transcripción, ruido, visión, asistentes locales, Copilot+', 'L6_1 · 31'],
            ['LPU', 'chatbots, voz, agentes y generación de tokens', 'L6_1 · 37']])) }] },

    { t: 'DPU/IPU, VPU, FPGA y QPU', pdf: 'L6_1', idea: 'La DPU cuida la infraestructura. La VPU mira junto al sensor. La FPGA es hardware que se vuelve a configurar. La QPU es cuántica y experimental.', bloques: [
      { t: 'DPU / IPU', f: [
        ['**Qué hace**: red, almacenamiento, seguridad y virtualización, para liberar a la [[CPU]].', 'L6_1 · 39'],
        ['Tiene núcleos de propósito general ([[ARM]]) con su propio sistema operativo.', 'L6_1 · 39'],
        ['**En qué destaca**: está aislada, así que un servidor comprometido no [[propaga|contagia|extiende]] el ataque a la infraestructura.', 'L6_1 · 41'],
        ['**Límite**: su trabajo es la infraestructura, no el cálculo de la aplicación.', 'L6_1 · 39']] },
      { t: 'VPU', f: [
        ['**Qué hace**: captura, procesado de imagen e inferencia neuronal. Está especializada en [[visión]].', 'L6_1 · 43'],
        ['**En qué destaca**: trabaja junto al [[sensor]], con poco consumo y poca latencia.', 'L6_1 · 43'],
        ['Procesar en local reduce el tráfico de red.', 'L6_1 · 45'],
        ['**Límite**: solo cubre tareas de visión.', 'L6_1 · 55']] },
      { t: 'FPGA', f: [
        ['**Qué hace**: es una matriz de lógica [[reconfigurable]].', 'L6_1 · 47'],
        ['**En qué destaca**: hardware a medida, paralelo y de baja [[latencia]].', 'L6_1 · 47'],
        ['Se puede cambiar el hardware después de la [[fabricación]].', 'L6_1 · 47'],
        ['**Límite**: cuestan las herramientas de desarrollo y de [[verificación]].', 'L6_1 · 49']] },
      { t: 'QPU', f: [
        ['**Qué hace**: manipula [[qubits|cúbits|qubit]] con puertas y mediciones.', 'L6_1 · 51'],
        ['El cómputo es [[probabilístico]]: usa superposición y entrelazamiento.', 'L6_1 · 51'],
        ['**En qué destaca**: algoritmos cuánticos, a menudo [[híbridos]] con una parte clásica.', 'L6_1 · 53'],
        ['**Límite**: hoy su valor es [[experimental]] y no sustituye a la CPU ni a la GPU.', 'L6_1 · 53']],
        extra: () => h('div',
          consulta('modelos y cifras de DPU, VPU, FPGA y QPU', ['Qué', 'Dato'], [
            ['NVIDIA BlueField-3 y 4', 'hasta 400 y 800 Gb/s', 'L6_1 · 40'],
            ['AMD Pensando Elba y Giglio', 'hasta 200 Gb/s', 'L6_1 · 40'],
            ['Intel IPU E2000', 'nube y servicios de infraestructura', 'L6_1 · 40'],
            ['Intel Movidius Myriad X', '16 núcleos SHAVE y más de 4 TOPS', 'L6_1 · 44'],
            ['Luxonis OAK-D', 'cámara estéreo con Myriad X', 'L6_1 · 44'],
            ['Otras de la lista de VPU', 'Hailo-8 y Ambarella CVflow', 'L6_1 · 44'],
            ['FPGA', 'AMD Versal, Altera Agilex 5/7/9 y Lattice Nexus 2', 'L6_1 · 48'],
            ['IBM Heron r2/r3', '156 qubits', 'L6_1 · 52'],
            ['IBM Nighthawk r2', '120 qubits', 'L6_1 · 52'],
            ['Google Willow', '105 qubits', 'L6_1 · 52'],
            ['Quantinuum H2', '56 qubits de iones atrapados', 'L6_1 · 52']]),
          consulta('usos y tecnologías', ['Procesador', 'Dato'], [
            ['DPU / IPU', 'nube, clústeres de IA, almacenamiento y cortafuegos', 'L6_1 · 41'],
            ['VPU', 'drones, cámaras, seguridad, robótica, realidad aumentada, calidad', 'L6_1 · 45'],
            ['FPGA', '5G/6G, ciencia, aeroespacial, trading y prototipos de chips', 'L6_1 · 49'],
            ['QPU: tecnologías', 'superconductores, iones atrapados, átomos neutros y fotónica', 'L6_1 · 51'],
            ['QPU: usos', 'química, materiales, optimización y finanzas, por la nube', 'L6_1 · 53']])) }] },

    { t: 'Comparación y casos', pdf: 'L6_1', idea: 'Cuanto más especializado, más eficiente en lo suyo y menos flexible. Un sistema real junta varios.', bloques: [
      { t: 'De general a especializado', f: [
        ['Del lado general: CPU (control), GPU (paralelismo programable), FPGA (hardware adaptable) y DSP (señal).', 'L6_1 · 55'],
        ['Del lado especializado: TPU, NPU y LPU (álgebra [[neuronal]]), VPU, DPU/IPU y QPU.', 'L6_1 · 55'],
        ['La CPU es SISD o [[MIMD]] y de baja latencia.', 'L6_1 · 55'],
        ['La GPU es SIMT o SIMD y de alto [[throughput|rendimiento|productividad]].', 'L6_1 · 55'],
        ['TPU y NPU se basan en un array [[sistólico]] de matrices.', 'L6_1 · 55'],
        ['El DSP es [[VLIW]] y Harvard, para tiempo real.', 'L6_1 · 55']],
        extra: () => tabla(['Familia', 'TOPS/W'], [['CPU', '≈ 0,1 a 0,5 (baja)', 'L6_1 · 55'], ['GPU', '≈ 2 a 5 (media-alta)', 'L6_1 · 55'], ['TPU / NPU', '≈ 10 a 20 (muy alta)', 'L6_1 · 55'], ['DSP', 'alta en su dominio numérico', 'L6_1 · 55']]) },
      { t: 'Modelos y consumo', f: [
        ['En la tabla de clase, la que más consume es la [[GPU]] B200: 1.000 W.', 'L6_1 · 56'],
        ['CPU, GPU y TPU tienen del orden de [[10^11|10¹¹|1e11|100.000 millones|100000 millones|100000000000|100.000.000.000]] transistores.', 'L6_1 · 56'],
        ['Los que menos gastan son la VPU Myriad X y la NPU Hailo-8, con [[2,5]] W.', 'L6_1 · 56']],
        extra: () => tabla(['Tipo', 'Modelo', 'Transistores', 'Vatios'], [['CPU', 'AMD EPYC 9654', '10^11', '360', 'L6_1 · 56'], ['GPU', 'NVIDIA B200', '10^11', '1.000', 'L6_1 · 56'], ['TPU', 'TPU v6e', '10^11', '350', 'L6_1 · 56'], ['DSP', 'TMS320C6678', '10^9', '10', 'L6_1 · 56'], ['VPU', 'Myriad X', '10^9', '2,5', 'L6_1 · 56'], ['NPU', 'Hailo-8', '10^10', '2,5', 'L6_1 · 56'], ['LPU', 'GroqChip 1', '10^10', '215', 'L6_1 · 56'], ['DPU', 'BlueField-3', '10^10', '150', 'L6_1 · 56']]) },
      { t: 'Tres casos', f: [
        ['En un PC, la CPU lleva el sistema, la GPU los gráficos, la NPU la inferencia, el DSP audio y sensores y la VPU las [[cámaras]].', 'L6_1 · 57'],
        ['En un centro de datos de IA, la CPU alimenta los aceleradores y GPU o TPU [[entrenan]] e infieren.', 'L6_1 · 58'],
        ['Allí la DPU/IPU gestiona red, seguridad y almacenamiento, y aísla la infraestructura.', 'L6_1 · 58'],
        ['En la industria, DSP y FPGA filtran y controlan; VPU y NPU perciben cerca del [[sensor]].', 'L6_1 · 59']],
        extra: () => verSim('elegir', 'Practicar con casos') }] },

    { t: 'Buses, discos y SSD', pdf: 'L6_2', idea: 'Un bus es un cable compartido donde habla uno solo. Un disco mueve un brazo y espera a que gire el plato. Un SSD no tiene piezas móviles.', bloques: [
      { t: 'Bus', f: [
        ['Un bus es [[compartido]] y normalmente difunde: todos ven lo que pasa (broadcast).', 'L6_2 · 2'],
        ['Debe asegurar que solo [[transmite|emite|envía]] un dispositivo en cada instante.', 'L6_2 · 2'],
        ['Un bus de datos de 32 bits son [[32]] canales de 1 bit.', 'L6_2 · 2']] },
      { t: 'Triestado', f: [
        ['El [[triestado|buffer triestado]] se pone entre cada elemento y el bus.', 'L6_2 · 4'],
        ['Cuando se activa, deja [[mandar|enviar|escribir|transmitir]] datos al bus.', 'L6_2 · 4'],
        ['No se pueden activar [[dos|2]] o más triestados del mismo bus a la vez.', 'L6_2 · 4'],
        ['En la figura de un procesador, la unidad de control decide qué triestado se abre en el bus interno.', 'L6_2 · 3']], ojo: ['Muchos pueden [[leer|escuchar]] el bus a la vez. Solo uno puede escribir.', 'L6_2 · 2'], extra: () => verSim('bus', 'Probar los triestados') },
      { t: 'Paralelo, serie y acceso', f: [
        ['Un bus paralelo tiene líneas separadas de datos, [[direcciones]] y control.', 'L6_2 · 5'],
        ['En un bus serie, todo va [[secuencialmente|en serie|secuencial]] por una sola línea.', 'L6_2 · 5'],
        ['**Enviar**: conseguir el bus, transferir los datos y, si se quiere, [[asentimiento|ACK|acuse de recibo]].', 'L6_2 · 6'],
        ['**Recibir**: conseguir el bus y mandar primero la [[dirección]] de lo que se pide.', 'L6_2 · 6'],
        ['Después se [[espera]] a que el otro módulo envíe los datos.', 'L6_2 · 6']] },
      { t: 'Partes de un disco', f: [
        ['Una **pista** es un [[anillo]] del plato.', 'L6_2 · 10'],
        ['Un **sector** es una división hecha al formatear, típicamente de [[512]] bytes.', 'L6_2 · 10'],
        ['El sistema de ficheros escribe en bloques, que son grupos de sectores.', 'L6_2 · 10'],
        ['Un **cilindro** es lo que alcanzan todas las [[cabezas|cabezales]] sin moverse, en una vuelta.', 'L6_2 · 9']] },
      { t: 'Tiempo de acceso', f: [
        ['Tacceso = n · T[[búsqueda]] + Tlatencia + Ttransferencia.', 'L6_2 · 11'],
        ['**n** es el número de [[pistas]] que hay que desplazar la cabeza.', 'L6_2 · 11'],
        ['**Tlatencia** es el tiempo medio de recorrer [[media|1/2|0,5]] pista, es decir, media vuelta.', 'L6_2 · 11'],
        ['**Ttransferencia** es lo que tarda en pasar un [[sector]] y transferir sus datos.', 'L6_2 · 11']], ojo: ['La búsqueda se multiplica por n. La latencia es media [[vuelta|revolución]], se muevan las pistas que se muevan.', 'L6_2 · 11'], extra: () => verSim('disco', 'Calcular un acceso') },
      { t: 'Densidad y evolución', f: [
        ['Densidad por área = BPI (bits a lo largo de la pista) × [[TPI]] (pistas por superficie).', 'L6_2 · 12'],
        ['Leer todo un disco al azar tarda muchísimo más que en secuencia.', 'L6_2 · 13'],
        ['Frente a la DRAM, el disco es mucho más barato por GB y mucho más lento.', 'L6_2 · 14']],
        extra: () => h('div',
          consulta('densidad por año', ['Año', 'Densidad (sin unidades en la diapositiva)'], [['1973', '2', 'L6_2 · 12'], ['1979', '8', 'L6_2 · 12'], ['1989', '63', 'L6_2 · 12'], ['1997', '3.090', 'L6_2 · 12'], ['2000', '17.100', 'L6_2 · 12'], ['2006', '130.000', 'L6_2 · 12']]),
          consulta('tiempo de leer todo el disco', ['Año', 'Secuencial', 'Sector a sector al azar'], [['1990', '4 minutos', '6 horas', 'L6_2 · 13'], ['2000', '12 minutos', '1 semana', 'L6_2 · 13'], ['2006 (SCSI)', '56 minutos', '3 semanas', 'L6_2 · 13'], ['2006 (SATA)', '171 minutos', '7 semanas', 'L6_2 · 13']], 'Al año: la capacidad crece un 60 %, el ancho de banda un 40 % y la rotación solo un 8 %.')) },
      { t: 'SSD', f: [
        ['Un SSD guarda la información en circuitos integrados, normalmente flash [[NAND]].', 'L6_2 · 15'],
        ['No tiene piezas móviles y su latencia es mínima.', 'L6_2 · 15'],
        ['El protocolo [[NVMe]] aprovecha el paralelismo interno de la flash.', 'L6_2 · 15'],
        ['Se desgasta con los ciclos de [[escritura]].', 'L6_2 · 16'],
        ['Rinde peor cuando le queda poca capacidad [[libre]].', 'L6_2 · 16'],
        ['Sin energía puede perder [[carga]] y, con ella, información. Además cuesta más por GB.', 'L6_2 · 16']],
        extra: () => tabla(['Métrica', 'HDD', 'SSD SATA', 'SSD NVMe'], [['Interfaz', 'SATA 3.0', 'SATA 3.0', 'PCIe 4.0 x4', 'L6_2 · 17'], ['Lectura secuencial', '150 MB/s', '550 MB/s', '7.000 MB/s', 'L6_2 · 17'], ['IOPS al azar, 4 K', '≈ 200', '95.000', '1.000.000', 'L6_2 · 17'], ['Latencia', '5–10 ms', '100–300 µs', '15–20 µs', 'L6_2 · 17'], ['Colas', '1 (32)', '1 (32)', '65.535', 'L6_2 · 17']]) },
      { t: 'Fallos', f: [
        ['Puede fallar el disco, su controladora, un bloque o haber un fallo transitorio.', 'L6_2 · 18'],
        ['Para aguantar fallos se usa almacenamiento [[redundante]]: RAID.', 'L6_2 · 19'],
        ['RAID es Redundant Array of Independent (o Inexpensive) Disks.', 'L6_2 · 19']] }] },

    { t: 'RAID: los niveles', pdf: 'L6_2', idea: 'Repartir da velocidad. Copiar o guardar paridad da tolerancia a fallos. Cada nivel mezcla las dos cosas a su manera.', bloques: [
      { t: 'RAID 0 y RAID 1', f: [
        ['RAID 0 reparte bloques ([[striping|stripping]]) sin tolerancia a fallos.', 'L6_2 · 21'],
        ['RAID 0 da más ancho de banda al leer y al [[escribir]].', 'L6_2 · 21'],
        ['Su capacidad es la [[suma]] de la de todos los discos.', 'L6_2 · 21'],
        ['RAID 1 guarda discos [[espejo|mirroring]].', 'L6_2 · 22'],
        ['Con dos discos tolera [[1|un|uno]] fallo y aprovecha el 50 % de la capacidad.', 'L6_2 · 22'],
        ['RAID 1 mejora el ancho de banda de [[lectura]].', 'L6_2 · 22']] },
      { t: 'RAID 2 y RAID 3', f: [
        ['RAID 2 reparte a nivel de [[bit]] y usa código Hamming.', 'L6_2 · 23'],
        ['Es muy caro de implementar y no se suele usar.', 'L6_2 · 23'],
        ['RAID 3 reparte a nivel de [[byte]], con un disco de paridad.', 'L6_2 · 24'],
        ['RAID 3 tolera [[1|un|uno]] fallo.', 'L6_2 · 24'],
        ['Mejora el ancho de banda accediendo en [[paralelo]] a un bloque.', 'L6_2 · 24'],
        ['El cuello de botella de RAID 3 es el disco de [[paridad]].', 'L6_2 · 24']] },
      { t: 'RAID 4', f: [
        ['RAID 4 reparte a nivel de [[bloque]] y guarda la paridad en un disco fijo.', 'L6_2 · 25'],
        ['Tolera [[1|un|uno]] fallo.', 'L6_2 · 25'],
        ['Las [[escrituras]] salen caras, porque hay que actualizar la paridad.', 'L6_2 · 25'],
        ['En RAID 4 el cuello de botella también es el disco de [[paridad]].', 'L6_2 · 25'],
        ['Con n discos aprovecha 100·(n − [[1]]) / n por ciento.', 'L6_2 · 25'],
        ['En RAID 3 cada byte de un bloque va a un disco. En RAID 4 cada bloque entero va a [[un|uno|1]] disco.', 'L6_2 · 26']] },
      { t: 'RAID 5 y RAID 6', f: [
        ['RAID 5 reparte también la [[paridad]] entre todos los discos.', 'L6_2 · 27'],
        ['La paridad de una franja no está en un disco que tenga sus [[datos|bloques]].', 'L6_2 · 27'],
        ['RAID 5 tolera [[1|un|uno]] fallo y su paridad no forma cuello de botella.', 'L6_2 · 27'],
        ['RAID 5 aprovecha 100·(n − 1) / [[n]] por ciento de la capacidad.', 'L6_2 · 27'],
        ['RAID 6 guarda una paridad [[doble]] y distribuida.', 'L6_2 · 28'],
        ['RAID 6 tolera [[2|dos]] fallos.', 'L6_2 · 28']], ojo: ['La doble redundancia de RAID 6 no es la misma paridad copiada: dos cuentas iguales dan una sola ecuación.', 'L6_2 · 28'], extra: () => verSim('raid', 'Romper discos en el simulador') }] },

    { t: 'Paridad, escrituras y RAID combinado', pdf: 'L6_2', idea: 'La paridad es un XOR. Sirve para recuperar lo que falta y obliga a tocar dos discos en cada escritura.', bloques: [
      { t: 'Leer en RAID 4 y 5', f: [
        ['Si el disco funciona, se lee solo de él.', 'L6_2 · 29'],
        ['Si no funciona, se leen los demás bloques y la [[paridad]], y se calcula.', 'L6_2 · 29'],
        ['El cálculo es el [[XOR|o exclusivo]] de todo lo que queda.', 'L6_2 · 29']],
        extra: () => h('pre', 'P01 = b0 ⊕ b1\nb0  = P01 ⊕ b1     (porque x ⊕ x = 0)') },
      { t: 'Escribir en RAID 4 y 5', f: [
        ['Primero se [[leen|lee]] el bloque antiguo BA y la paridad antigua PA.', 'L6_2 · 29'],
        ['La paridad nueva es PN = (BA ⊕ [[BN]]) ⊕ PA.', 'L6_2 · 29'],
        ['Después se escriben BN y [[PN]].', 'L6_2 · 29'],
        ['Son [[4|cuatro]] operaciones de disco: dos lecturas y dos escrituras.', 'L6_2 · 29'],
        ['Si el disco no funciona, se actualiza el bloque o la paridad en el disco que [[funcione|funciona]].', 'L6_2 · 29'],
        ['Un disco que falla se sustituye y se [[reconstruye]] su contenido.', 'L6_2 · 29']],
        extra: () => h('p.nota', 'La diapositiva no detalla un paso: si el disco del dato está roto, para sacar la paridad nueva hay que leer los demás datos de la franja y hacer XOR con BN.') },
      { t: 'RAID combinado', f: [
        ['RAID 10 combina [[striping|stripping]] y espejo, es decir, RAID 0 y 1.', 'L6_2 · 20'],
        ['RAID 51 combina RAID [[5]] y RAID 1.', 'L6_2 · 20'],
        ['**0+1**: primero se reparte en un grupo y ese grupo entero se [[copia|replica]] en otro.', 'L6_2 · 30'],
        ['**1+0**: primero se copian los discos por [[parejas]] y luego se reparte entre ellas.', 'L6_2 · 30']], ojo: ['1+0 y 0+1 tienen la misma capacidad. Montados como es habitual, no sobreviven las [[mismas]] combinaciones de fallos.', 'L6_2 · 30'],
        extra: () => h('p.nota', 'La diapositiva no compara su tolerancia. Lo deducimos: en 0+1, un fallo deja fuera todo su grupo, así que un segundo fallo en el otro grupo pierde datos. En 1+0 solo se pierden si caen los dos discos de una pareja.') }] },

    { t: 'HPC, nube e infraestructuras de IA', pdf: 'L6_3', idea: 'Tres formas de juntar muchas máquinas: un superordenador que se pide por turnos, una nube que crece sola y un clúster de aceleradores.', bloques: [
      { t: 'HPC', f: [
        ['Usa redes de baja latencia y mucho ancho de banda, como [[InfiniBand]] u Omni-Path.', 'L6_3 · 2'],
        ['Combina nodos de memoria compartida y memoria [[distribuida]].', 'L6_3 · 2'],
        ['Usa sistemas de ficheros paralelos, por ejemplo [[Lustre]], GPFS o BeeGFS.', 'L6_3 · 2'],
        ['Los trabajos se encolan con planificadores por lotes, por ejemplo [[Slurm]] o PBS.', 'L6_3 · 2'],
        ['Los nodos pueden ser homogéneos o [[heterogéneos]], con CPU y GPU.', 'L6_3 · 3']],
        extra: () => consulta('superordenadores', ['Qué', 'Dato'], [
          ['Aplicaciones de HPC', 'clima, física, genómica, aerodinámica y finanzas', 'L6_3 · 3'],
          ['Ejemplos', 'LineShine (homogéneo) y El Capitán (heterogéneo)', 'L6_3 · 3'],
          ['Reparto de la lista', 'investigación es el sector mayor y Estados Unidos el país', 'L6_3 · 4 y 5'],
          ['El Capitán: máquina', 'HPE Cray EX255a; 1,809 exaflop/s en HPL', 'L6_3 · 6'],
          ['El Capitán: nodos', '11.424 nodos, cada uno con 4 AMD MI300A y 96 núcleos', 'L6_3 · 6'],
          ['El Capitán: memoria y red', '5.760 TiB; Cray Slingshot 11', 'L6_3 · 6'],
          ['El Capitán: piezas', 'regulador SIVOC, tarjeta Slingshot y refrigeración líquida', 'L6_3 · 10']]) },
      { t: 'Nube', f: [
        ['Se basa en [[hipervisores]] y en orquestación, como Kubernetes.', 'L6_3 · 11'],
        ['El [[autoescalado]] añade o quita recursos según la carga.', 'L6_3 · 11'],
        ['Es un entorno [[virtualizado]] que esconde el hardware.', 'L6_3 · 11'],
        ['Ahorra inversión inicial y se paga solo lo que se [[usa|utiliza]].', 'L6_3 · 12'],
        ['Con uso intensivo puede salir más [[caro]] que tener máquinas propias.', 'L6_3 · 12']],
        extra: () => consulta('usos de la nube y el ejemplo de Google', ['Qué', 'Dato'], [
          ['Almacenamiento', 'objetos no estructurados, como Amazon S3, por API', 'L6_3 · 11'],
          ['Usos', 'copias, big data, IA, webs con tráfico variable, SaaS y escritorios virtuales', 'L6_3 · 13'],
          ['Centro de datos de Google', 'CPU de gama media (Xeon, EPYC, Axion), TPU y Debian Linux', 'L6_3 · 14']]) },
      { t: 'Infraestructuras para IA', f: [
        ['Se basan en GPU con Tensor Cores o en [[TPU|TPUs]].', 'L6_3 · 15'],
        ['La memoria [[HBM]], apilada en 3D junto al procesador, combate el muro de memoria.', 'L6_3 · 15'],
        ['Enlaces propios como [[NVLink]] o Google ICI unen las GPU o TPU de un rack.', 'L6_3 · 15'],
        ['El software reparte el [[modelo]] o reparte los datos entre miles de aceleradores.', 'L6_3 · 15'],
        ['Sus inconvenientes: coste, [[consumo]] de energía y programación compleja.', 'L6_3 · 16']],
        extra: () => consulta('usos y el clúster de Meta', ['Qué', 'Dato'], [
          ['Ventajas', 'rendimiento masivo, memoria rápida y acceso por la nube', 'L6_3 · 16'],
          ['Usos', 'LLM, visión, vehículos, fármacos, recomendación, IA generativa y fraude', 'L6_3 · 17'],
          ['RSC de Meta', '16.000 GPU A100, red InfiniBand y 5 exaflops', 'L6_3 · 18']], 'La diapositiva no dice con qué precisión son los exaflops del RSC. No los compares sin más con el HPL de El Capitán.') }] },
  ];
})(globalThis);
