/* Teoría de la web 06. [[hueco|variante]] es lo que se oculta en el modo Repaso. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const verSim = (id, t) => () => h('a.boton', { href: '#sim-' + id }, t + ' ▶');
  const tabla = (cab, filas, num) => () => AE.tabla(cab, filas, { num });

  AE.teoria06 = [
    { t: 'CPU, chiplets, CISC y RISC', pdf: 'L6_1', idea: 'La CPU hace de todo y lo coordina todo. Cuando el trabajo es una operación regular y repetida, otro circuito la hace gastando menos.', bloques: [
      { t: 'Qué es una CPU', f: [
        ['La CPU es un procesador de propósito [[general]].', 'L6_1 · 4'],
        ['Usa ejecución [[especulativa|especulación]], predicción de saltos, renombrado de registros y emisión fuera de orden.', 'L6_1 · 4'],
        ['**ILP**: varias [[instrucciones]] independientes avanzan a la vez dentro de un núcleo.', 'L6_1 · 4'],
        ['**SIMD**: una sola instrucción opera sobre varios [[datos|elementos]].', 'L6_1 · 4'],
        ['**TLP**: varios [[hilos|threads]] se ejecutan en núcleos distintos.', 'L6_1 · 4'],
        ['Las cachés de varios niveles reducen la [[latencia]] media.', 'L6_1 · 4'],
        ['La [[coherencia]] mantiene una vista consistente de la memoria entre núcleos.', 'L6_1 · 4']], extra: verSim('simd', 'Comparar escalar, SIMD y MIMD') },
      { t: 'Chiplets', f: [
        ['Un chiplet es un trozo de chip. Separa núcleos, entrada/salida y controladores de [[memoria]].', 'L6_1 · 5'],
        ['Permite reutilizar bloques y mezclar [[procesos|tecnologías|proceso]] de fabricación.', 'L6_1 · 5'],
        ['Varios chiplets van dentro del mismo [[encapsulado]].', 'L6_1 · 5'],
        ['Con más núcleos, pesan más la latencia de la [[interconexión]] y la topología NUMA.', 'L6_1 · 5'],
        ['AMD usa chiplets en sus procesadores [[Ryzen]] y EPYC.', 'L6_1 · 5']] },
      { t: 'Matrices dentro de la CPU', f: [
        ['Intel AMX añade registros de dos dimensiones llamados [[tiles|tile]].', 'L6_1 · 6'],
        ['La unidad TMUL multiplica y [[acumula|suma]] matrices.', 'L6_1 · 6'],
        ['Con BF16 e INT8 se gasta menos memoria y menos [[ancho de banda]].', 'L6_1 · 6'],
        ['Arm SME y SME2 añaden el almacenamiento ZA y operaciones de producto [[exterior]].', 'L6_1 · 6']] },
      { t: 'CISC y RISC', f: [
        ['x86-64 es [[CISC]]: instrucciones de longitud variable.', 'L6_1 · 7'],
        ['Una instrucción CISC puede operar de memoria a memoria. Por dentro se traduce a [[microoperaciones|micro-operaciones|uops]].', 'L6_1 · 7'],
        ['ARM64 y RISC-V son [[RISC]]: instrucciones de tamaño fijo, de 32 bits según la diapositiva.', 'L6_1 · 7'],
        ['RISC es una arquitectura de [[carga]] y almacenamiento (load/store).', 'L6_1 · 7'],
        ['La diapositiva sitúa CISC en servidores y PC, y RISC en [[móviles|móvil]], Apple Silicon y RISC-V.', 'L6_1 · 7']] },
      { t: 'Mercado, ventajas y límites', f: [
        ['AMD EPYC llega a [[192]] núcleos por zócalo con varios chips.', 'L6_1 · 8'],
        ['Intel Xeon integra aceleradores [[AMX]]. Apple usa memoria unificada. Snapdragon X Elite usa núcleos Oryon.', 'L6_1 · 8'],
        ['Domina en ordenadores de casa y en servidores: nube, bases de datos, [[virtualización]], web y lógica de negocio.', 'L6_1 · 9'],
        ['Sus ventajas: ecosistema, software maduro y [[flexibilidad]] ante cargas que cambian.', 'L6_1 · 9'],
        ['Su límite: es menos eficiente que un [[ASIC]] cuando domina una operación regular y repetida.', 'L6_1 · 9']], ojo: ['Propósito general no significa malo: significa que no está ajustado a ningún problema [[concreto|particular|específico]].', 'L6_1 · 9'] },
      { t: 'SIMD frente a vectoriales (visto solo en examen)', f: [
        ['Añadir SIMD cuesta poco: es ensanchar una unidad [[aritmética]] estándar.', 'Junio 2025 · C6'],
        ['SIMD añade poco [[estado]] al procesador, así que cambiar de contexto es más sencillo.', 'Junio 2025 · C6'],
        ['SIMD pide menos ancho de banda de [[memoria]] que un procesador vectorial.', 'Junio 2025 · C6'],
        ['Sus vectores son cortos y de longitud [[fija]], y eso simplifica el trato con la memoria virtual.', 'Junio 2025 · C6']] }] },

    { t: 'GPU', pdf: 'L6_1', idea: 'Muchísimas unidades sencillas que hacen lo mismo sobre datos distintos. No busca que un hilo acabe antes, sino que acaben muchos.', bloques: [
      { t: 'La transición', f: [
        ['La CPU está optimizada para [[latencia]]: sistema operativo, hilos y lógica secuencial.', 'L6_1 · 10'],
        ['La GPU está optimizada para [[throughput|productividad|rendimiento]]: miles de datos iguales en paralelo.', 'L6_1 · 10'],
        ['TPU y DSP son específicos de dominio: máxima eficiencia por [[vatio|W|watt]] en tareas concretas.', 'L6_1 · 10']] },
      { t: 'Modelo de ejecución', f: [
        ['La GPU maneja miles de hilos ligeros organizados en [[warps|wavefronts|warp|wavefront]].', 'L6_1 · 12'],
        ['**SIMT**: una instrucción, muchos [[hilos|threads]]. Comparten código y usan datos distintos.', 'L6_1 · 12'],
        ['Tiene un banco de registros grande, memoria compartida y memoria de alto [[ancho de banda]].', 'L6_1 · 12'],
        ['Un warp son [[32|treinta y dos]] hilos que se ejecutan de forma síncrona.', 'L6_1 · 14'],
        ['Los warps se reparten entre los [[SM|SMs|Streaming Multiprocessors]].', 'L6_1 · 14']], ojo: ['SIMT no es SIMD: en SIMT se programan [[hilos|threads]] y el hardware los agrupa.', 'L6_1 · 12'] },
      { t: 'Por dentro de un SM', f: [
        ['Cada SM tiene varios núcleos que comparten la [[caché|cache]] y el banco de registros.', 'L6_1 · 13'],
        ['Los distintos SM comparten la memoria [[principal]].', 'L6_1 · 13'],
        ['Contiene muchas [[ALU|ALUs]] sencillas de FP32, INT32 y FP64.', 'L6_1 · 15'],
        ['Los **warp schedulers** planifican por [[hardware]] los bloques de hilos.', 'L6_1 · 15'],
        ['Los **Tensor Cores** hacen operaciones de [[matrices]] D = A·B + C, en un ciclo según la diapositiva.', 'L6_1 · 15'],
        ['Admiten precisión mixta: FP16, BF16, FP8 o [[INT4]].', 'L6_1 · 15'],
        ['Los **RT Cores** aceleran el [[ray tracing|trazado de rayos]].', 'L6_1 · 15']],
        extra: () => h('p.nota', 'En la figura de L6_1 · 13 cada SM dibuja 32 núcleos, 64 KB de memoria compartida o caché L1 y un banco de 32.768 registros de 32 bits.') },
      { t: 'Modelos, usos y riesgos', f: [
        ['El ejemplo de clase, GB300, tiene 160 SM, 20.480 núcleos y [[640]] Tensor Cores.', 'L6_1 · 15'],
        ['Blackwell une dos chips con un enlace de [[10]] TB/s y los presenta como una sola GPU.', 'L6_1 · 17'],
        ['Como competencia, AMD tiene las [[Instinct]] MI455X y MI430X.', 'L6_1 · 17'],
        ['Se usa en entrenamiento e inferencia, HPC, simulación, [[rendering|renderizado]], CAD y analítica.', 'L6_1 · 16'],
        ['Su ventaja: bibliotecas maduras y software muy [[flexible]].', 'L6_1 · 16'],
        ['Sus riesgos: consumo, coste, [[transferencias]] de datos y dependencia del ecosistema.', 'L6_1 · 16']] }] },

    { t: 'TPU y array sistólico', pdf: 'L6_1', idea: 'Un circuito hecho para multiplicar matrices. Los datos pasan de celda en celda en lugar de ir y volver a memoria.', bloques: [
      { t: 'Idea', f: [
        ['Una TPU es un [[ASIC]] de Google para aprendizaje automático.', 'L6_1 · 19'],
        ['Acelera sobre todo operaciones con [[matrices]].', 'L6_1 · 19'],
        ['Quita hardware de [[control]] general y dedica esa área a calcular y mover datos.', 'L6_1 · 19'],
        ['Memorias [[locales]] alimentan las unidades matriciales y vectoriales.', 'L6_1 · 19'],
        ['Para usarla hay que compilar, [[particionar|partir|dividir]] y planificar los datos.', 'L6_1 · 19'],
        ['Busca quitar el cuello de botella de memoria de [[Von Neumann]].', 'L6_1 · 20']] },
      { t: 'Componentes', f: [
        ['Los **Tensor Cores** contienen unidades escalares, vectoriales y [[matriciales]].', 'L6_1 · 20'],
        ['La **MXU** (Matrix Multiply Unit) es un array de multiplicar y [[acumular|sumar]].', 'L6_1 · 20'],
        ['En la MXU los datos fluyen de [[celda]] en celda sin acceder a la memoria principal.', 'L6_1 · 20'],
        ['El **SparseCore** acelera operaciones irregulares con datos [[dispersos|sparse]].', 'L6_1 · 20'],
        ['La diapositiva dice que reduce la energía del bus de memoria en más del [[80]] %.', 'L6_1 · 20']],
        extra: () => h('div', h('p.nota', 'La figura de L6_1 · 21 dibuja memoria HBM, la unidad matricial como una rejilla de celdas, una unidad vectorial SIMD y una de activaciones. Resume el cálculo como Y = XW + B.'), h('a.boton', { href: '#sim-matriz' }, 'Ver el array ciclo a ciclo ▶')) },
      { t: 'Modelos', f: [
        ['Ironwood (TPU7x) es la [[séptima|7|7.ª]] generación, para entrenar e inferir a gran escala.', 'L6_1 · 22'],
        ['Cada chip TPU7x lleva dos TensorCores y [[cuatro|4]] SparseCores.', 'L6_1 · 22'],
        ['Se usa como servicio en la [[nube|cloud]] de Google.', 'L6_1 · 22']] }] },

    { t: 'DSP y NPU', pdf: 'L6_1', idea: 'Dos procesadores de poco consumo. El DSP trata señales que no paran de llegar. La NPU ejecuta redes neuronales ya entrenadas.', bloques: [
      { t: 'DSP', f: [
        ['Un DSP procesa señales analógicas [[digitalizadas|digitales]] en tiempo real.', 'L6_1 · 24'],
        ['Está optimizado para flujos [[continuos|continuo]] de datos.', 'L6_1 · 24'],
        ['Suele usar arquitectura [[Harvard]]: instrucciones y datos por caminos separados.', 'L6_1 · 24'],
        ['Combina [[VLIW]], SIMD vectorial y aceleradores de matrices.', 'L6_1 · 24'],
        ['VLIW elimina la lógica que detecta [[dependencias]] en marcha.', 'L6_1 · 24'],
        ['Su ventaja: rendimiento sostenido con poco [[consumo|energía]].', 'L6_1 · 24']], ojo: ['En VLIW quien decide qué va junto es el [[compilador]], no el hardware.', 'L6_1 · 24'] },
      { t: 'Usos y modelos de DSP', f: [
        ['Telecomunicaciones [[5G|5G/6G|6G]], cancelación activa de ruido, radar de coches e imagen médica.', 'L6_1 · 25'],
        ['En audífonos la latencia tiene que bajar de [[10]] microsegundos.', 'L6_1 · 25'],
        ['El C7x de Texas Instruments tiene 13 unidades funcionales y hasta [[64]] operaciones por instrucción.', 'L6_1 · 26'],
        ['Qualcomm [[Hexagon]] se ocupa de módem, audio, multimedia y sensores.', 'L6_1 · 26'],
        ['Los SoC TDA4x y Jacinto juntan C7x, aceleradores de visión y CPU [[Arm]].', 'L6_1 · 26']] },
      { t: 'NPU', f: [
        ['Una NPU acelera la [[inferencia]] de redes neuronales con poco consumo.', 'L6_1 · 28'],
        ['Integra arrays [[MAC|MACs]] y memorias dentro del chip.', 'L6_1 · 28'],
        ['Trabaja en baja precisión (INT8, INT4) para meter más unidades [[MAC|MACs]].', 'L6_1 · 28'],
        ['La diapositiva le da [[10|diez]] veces más eficiencia energética que una GPU.', 'L6_1 · 28'],
        ['Suele ir integrada en el procesador: Intel, AMD, Snapdragon o el [[Neural Engine]] de Apple.', 'L6_1 · 29'],
        ['También hay NPU en tarjetas aparte, como [[Hailo|Hailo-8|Coral]] o Google Coral.', 'L6_1 · 29'],
        ['Sirve para transcribir, quitar ruido, visión y asistentes [[locales]].', 'L6_1 · 31'],
        ['Al inferir en local da [[privacidad]] y funciona sin conexión.', 'L6_1 · 31']],
        extra: () => h('div', AE.tabla(['NPU integrada (L6_1 · 29)', 'Cifra'], [['Intel Core Ultra 200V', 'hasta 48 TOPS'], ['AMD Ryzen AI 300/Max', 'hasta 50 TOPS'], ['Snapdragon X Elite (Hexagon)', '45 TOPS'], ['Apple M4', 'Neural Engine de 16 núcleos']]), h('p.nota', 'Con los intervalos de L6_1 · 55 (TPU/NPU 10 a 20 TOPS/W, GPU 2 a 5) la ventaja va de 2 a 10 veces. El «10 veces» es el extremo favorable. L6_1 · 30 muestra un chip AMD Zen 5 que reúne CPU, GPU y NPU.')) }] },

    { t: 'LPU y DPU/IPU', pdf: 'L6_1', idea: 'La LPU genera texto deprisa y con tiempos fijos. La DPU se ocupa de la red, el disco y la seguridad para que la CPU no lo haga.', bloques: [
      { t: 'LPU', f: [
        ['La LPU está pensada para la inferencia muy rápida de modelos de [[lenguaje]].', 'L6_1 · 33'],
        ['Es una categoría comercial de [[Groq]].', 'L6_1 · 33'],
        ['Su ejecución es [[determinista]]: el compilador fija la secuencia por adelantado.', 'L6_1 · 33'],
        ['Simplifica caché y planificación para reducir la [[latencia]].', 'L6_1 · 33'],
        ['Usa memoria [[SRAM]] dentro del chip.', 'L6_1 · 33'],
        ['Un modelo grande se reparte entre docenas o cientos de LPU unidas [[chip a chip|chip-to-chip]].', 'L6_1 · 33'],
        ['Groq la vende en tarjetas, nodos y racks, y da acceso por API con [[GroqCloud]].', 'L6_1 · 36'],
        ['NVIDIA presenta el Groq 3 LPX junto a [[Vera Rubin]].', 'L6_1 · 36'],
        ['Sirve para chatbots, voz, agentes y generación de [[tokens|token]].', 'L6_1 · 37'],
        ['Sus límites: solo está orientada a [[inferencia]] y obliga a partir el modelo.', 'L6_1 · 37']] },
      { t: 'NPU frente a LPU', f: [
        ['La NPU sirve para tareas generales de IA. La LPU, para generar [[texto]].', 'L6_1 · 35'],
        ['La NPU busca [[eficiencia]] energética. La LPU busca velocidad.', 'L6_1 · 35'],
        ['La NPU va dentro del procesador. La LPU forma [[nodos]] dedicados en centros de datos.', 'L6_1 · 35'],
        ['La NPU gasta del orden de [[1|un]] W. La LPU, del orden de 100 W.', 'L6_1 · 35']], ojo: ['La diapositiva de modelos de LPU empieza diciendo «la NPU». Es una errata: Groq hace [[LPU|LPUs]].', 'L6_1 · 36'] },
      { t: 'DPU / IPU', f: [
        ['DPU es Data Processing Unit. IPU es [[Infrastructure]] Processing Unit.', 'L6_1 · 39'],
        ['Se ocupan de red, almacenamiento, seguridad y virtualización, y liberan a la [[CPU]].', 'L6_1 · 39'],
        ['Tienen núcleos de propósito general ([[ARM]]) con su propio sistema operativo.', 'L6_1 · 39'],
        ['Llevan red rápida y aceleradores de [[cifrado]], compresión y enrutado.', 'L6_1 · 39'],
        ['BlueField-3 llega a 400 Gb/s y BlueField-4 a [[800]] Gb/s.', 'L6_1 · 40'],
        ['AMD Pensando llega a [[200]] Gb/s. Intel tiene la IPU E2000.', 'L6_1 · 40'],
        ['Se usan en nube, clústeres de IA, servidores de almacenamiento y como [[cortafuegos|firewall]].', 'L6_1 · 41'],
        ['Van aisladas del sistema anfitrión: un servidor comprometido no [[propaga|contagia]] el ataque a la infraestructura.', 'L6_1 · 41']] }] },

    { t: 'VPU, FPGA y QPU', pdf: 'L6_1', idea: 'La VPU mira junto al sensor. La FPGA es hardware que se vuelve a configurar. La QPU es un procesador cuántico, todavía experimental.', bloques: [
      { t: 'VPU', f: [
        ['Una VPU está especializada en [[visión]].', 'L6_1 · 43'],
        ['Cubre captura, procesado de imagen (ISP), visión clásica e inferencia [[neuronal]].', 'L6_1 · 43'],
        ['Combina procesadores vectoriales VLIW, ALU especiales y memoria [[local]].', 'L6_1 · 43'],
        ['Trabaja junto al [[sensor]], con poco consumo y poca latencia.', 'L6_1 · 43'],
        ['Myriad X tiene 16 núcleos [[SHAVE]] y más de 4 TOPS.', 'L6_1 · 44'],
        ['La cámara estéreo [[OAK-D|Luxonis|Luxonis OAK-D]] de Luxonis lleva un Myriad X. La lista añade Hailo-8 y Ambarella CVflow.', 'L6_1 · 44'],
        ['Se usa en [[drones|dron]], cámaras, seguridad, robótica, realidad aumentada y control de calidad.', 'L6_1 · 45'],
        ['Procesar en local reduce el tráfico de [[red]].', 'L6_1 · 45']] },
      { t: 'FPGA', f: [
        ['FPGA significa Field-Programmable [[Gate]] Array.', 'L6_1 · 47'],
        ['Es una matriz de lógica [[reconfigurable]].', 'L6_1 · 47'],
        ['Permite hardware a medida con paralelismo y baja [[latencia]].', 'L6_1 · 47'],
        ['Se puede cambiar el hardware después de la [[fabricación]].', 'L6_1 · 47'],
        ['Ejemplos: AMD Versal, Altera [[Agilex]] y Lattice Nexus 2.', 'L6_1 · 48'],
        ['Se usa en telecomunicaciones, ciencia, aeroespacial y [[trading|HFT]] de alta frecuencia.', 'L6_1 · 49'],
        ['Sirve para [[prototipar|probar]] procesadores antes de fabricar el ASIC.', 'L6_1 · 49'],
        ['Su coste está en las herramientas de desarrollo y de [[verificación]].', 'L6_1 · 49']] },
      { t: 'QPU', f: [
        ['Una QPU manipula [[qubits|cúbits|qubit]] con puertas y mediciones.', 'L6_1 · 51'],
        ['El cómputo es [[probabilístico]]: usa superposición y entrelazamiento.', 'L6_1 · 51'],
        ['Tecnologías: superconductores, iones atrapados, átomos neutros y [[fotónica]].', 'L6_1 · 51'],
        ['Se investiga en química, materiales, optimización y [[finanzas]].', 'L6_1 · 53'],
        ['Usa algoritmos [[híbridos]]: parte clásica y parte cuántica.', 'L6_1 · 53'],
        ['Se accede sobre todo por la [[nube|cloud]]: IBM Quantum, Google Cloud o Quantinuum.', 'L6_1 · 53'],
        ['No [[sustituye|reemplaza]] a la CPU ni a la GPU. Hoy su valor es experimental.', 'L6_1 · 53']],
        extra: tabla(['Procesador cuántico (L6_1 · 52)', 'Qubits'], [['IBM Heron r2/r3', '156'], ['IBM Nighthawk r2', '120'], ['Google Willow', '105'], ['Quantinuum H2 (iones atrapados)', '56']], [1]) }] },

    { t: 'Comparación y casos', pdf: 'L6_1', idea: 'Cuanto más especializado, más eficiente en lo suyo y menos flexible. Un sistema real junta varios.', bloques: [
      { t: 'De general a especializado', f: [
        ['Del lado general: CPU (control), GPU (paralelismo programable), FPGA (hardware [[adaptable|reconfigurable]]) y DSP (señal).', 'L6_1 · 55'],
        ['Del lado especializado: TPU, NPU y LPU (álgebra [[neuronal]]), VPU, DPU/IPU y QPU.', 'L6_1 · 55'],
        ['La CPU es SISD o [[MIMD]] y de baja latencia.', 'L6_1 · 55'],
        ['La GPU es SIMT o SIMD y de alto [[throughput|rendimiento|productividad]].', 'L6_1 · 55'],
        ['TPU y NPU se basan en un array [[sistólico]] de matrices.', 'L6_1 · 55'],
        ['El DSP es [[VLIW]] y Harvard, para tiempo real.', 'L6_1 · 55']],
        extra: tabla(['Familia (L6_1 · 55)', 'TOPS/W'], [['CPU', '≈ 0,1 a 0,5 (baja)'], ['GPU', '≈ 2 a 5 (media-alta)'], ['TPU / NPU', '≈ 10 a 20 (muy alta)'], ['DSP', 'alta en su dominio numérico']]) },
      { t: 'Modelos y consumo', f: [
        ['En la tabla de clase, la que más consume es la [[GPU]] B200: 1.000 W.', 'L6_1 · 56'],
        ['CPU, GPU y TPU tienen del orden de [[10^11|100000000000]] transistores.', 'L6_1 · 56'],
        ['Los que menos gastan son la VPU Myriad X y la NPU Hailo-8, con [[2,5]] W.', 'L6_1 · 56']],
        extra: tabla(['Tipo', 'Modelo', 'Transistores', 'Vatios'], [['CPU', 'AMD EPYC 9654', '10^11', '360'], ['GPU', 'NVIDIA B200', '10^11', '1.000'], ['TPU', 'TPU v6e', '10^11', '350'], ['DSP', 'TMS320C6678', '10^9', '10'], ['VPU', 'Myriad X', '10^9', '2,5'], ['NPU', 'Hailo-8', '10^10', '2,5'], ['LPU', 'GroqChip 1', '10^10', '215'], ['DPU', 'BlueField-3', '10^10', '150']], [3]) },
      { t: 'Tres casos', f: [
        ['En un PC, la CPU lleva el sistema, la GPU los gráficos, la NPU la inferencia, el DSP audio y sensores y la VPU las [[cámaras]].', 'L6_1 · 57'],
        ['En un centro de datos de IA, la CPU alimenta los aceleradores y GPU o TPU [[entrenan]] e infieren.', 'L6_1 · 58'],
        ['Allí la DPU/IPU gestiona red, seguridad y almacenamiento, y [[aísla]] la infraestructura.', 'L6_1 · 58'],
        ['En la industria, DSP y FPGA filtran y controlan; VPU y NPU perciben cerca del [[sensor]].', 'L6_1 · 59'],
        ['Allí la [[CPU]] coordina las decisiones y la seguridad.', 'L6_1 · 59']], extra: verSim('elegir', 'Practicar con casos') }] },

    { t: 'Buses', pdf: 'L6_2', idea: 'Un cable compartido. La regla que lo sostiene es una: en cada instante habla uno solo.', bloques: [
      { t: 'Qué es', f: [
        ['Un bus conecta dos o más [[dispositivos]].', 'L6_2 · 2'],
        ['Es [[compartido]] y normalmente difunde: todos ven lo que pasa (broadcast).', 'L6_2 · 2'],
        ['Debe asegurar que solo [[transmite]] un dispositivo en cada instante.', 'L6_2 · 2'],
        ['Los canales se agrupan: un bus de datos de 32 bits son [[32]] canales de 1 bit.', 'L6_2 · 2']] },
      { t: 'Triestado', f: [
        ['El [[triestado|buffer triestado]] se pone entre cada elemento y el bus.', 'L6_2 · 4'],
        ['Cuando se activa, deja [[mandar|enviar|escribir]] datos al bus.', 'L6_2 · 4'],
        ['No se pueden activar [[dos|2]] o más triestados del mismo bus a la vez.', 'L6_2 · 4'],
        ['En la figura de un procesador, la unidad de [[control]] decide qué triestado se abre en el bus interno.', 'L6_2 · 3']], ojo: ['Muchos pueden [[leer|escuchar]] el bus a la vez. Solo uno puede escribir.', 'L6_2 · 2'], extra: verSim('bus', 'Probar los triestados') },
      { t: 'Paralelo y serie', f: [
        ['Un bus paralelo tiene líneas separadas de datos, [[direcciones]] y control, además de alimentación.', 'L6_2 · 5'],
        ['En un bus serie, todo va [[secuencialmente|en serie|secuencial]] por una sola línea.', 'L6_2 · 5'],
        ['Un bus serie puede tener líneas de [[control]] adicionales.', 'L6_2 · 5']] },
      { t: 'Cómo se usa', f: [
        ['**Enviar**: conseguir el bus, transferir los datos y, si se quiere, [[asentimiento|ACK|acuse de recibo]].', 'L6_2 · 6'],
        ['**Recibir**: conseguir el bus y mandar primero la [[dirección]] de lo que se pide.', 'L6_2 · 6'],
        ['Después se [[espera]] a que el otro módulo envíe los datos.', 'L6_2 · 6'],
        ['El ACK es [[opcional|posible]] en los dos casos.', 'L6_2 · 6']] }] },

    { t: 'Discos magnéticos y SSD', pdf: 'L6_2', idea: 'En un disco hay que mover un brazo y esperar a que gire el plato. Un SSD no tiene piezas móviles.', bloques: [
      { t: 'Partes', f: [
        ['Hay discos magnéticos, ópticos, cintas, memorias flash y [[SSD|SSDs]].', 'L6_2 · 7'],
        ['Una **pista** es un [[anillo]] del plato.', 'L6_2 · 10'],
        ['Un **sector** es una división de la superficie hecha al formatear, típicamente de [[512]] bytes.', 'L6_2 · 10'],
        ['El sistema de ficheros escribe en [[bloques|bloque]], que son grupos de sectores.', 'L6_2 · 10'],
        ['Un **cilindro** es lo que alcanzan todas las [[cabezas|cabezales]] sin moverse, en una vuelta.', 'L6_2 · 9']] },
      { t: 'Tiempo de acceso', f: [
        ['Tacceso = n · T[[búsqueda]] + Tlatencia + Ttransferencia.', 'L6_2 · 11'],
        ['**n** es el número de [[pistas]] que hay que desplazar la cabeza.', 'L6_2 · 11'],
        ['**Tbúsqueda** es lo que tarda en moverse [[una|1]] pista.', 'L6_2 · 11'],
        ['**Tlatencia** es el tiempo medio de recorrer [[media|1/2|0,5]] pista, es decir, media vuelta.', 'L6_2 · 11'],
        ['**Ttransferencia** es lo que tarda en pasar un [[sector]] y transferir sus datos.', 'L6_2 · 11']], ojo: ['La búsqueda se multiplica por n. La latencia [[no]] depende de cuántas pistas se movieron.', 'L6_2 · 11'], extra: verSim('disco', 'Calcular un acceso') },
      { t: 'Densidad y evolución', f: [
        ['BPI son los bits a lo largo de la pista. TPI, las [[pistas]] por superficie.', 'L6_2 · 12'],
        ['Densidad por área = BPI [[×|x|por|·]] TPI.', 'L6_2 · 12'],
        ['La tabla pasa de 2 en 1973 a [[130.000|130000]] en 2006. No indica unidades.', 'L6_2 · 12'],
        ['La capacidad crece un 60 % al año y el ancho de banda un [[40]] %.', 'L6_2 · 13'],
        ['La rotación solo mejora un [[8]] % al año.', 'L6_2 · 13'],
        ['Leer todo un disco al azar tarda muchísimo más que [[secuencialmente|en secuencia|secuencial]].', 'L6_2 · 13'],
        ['Frente a la DRAM, el disco es mucho más barato por GB y mucho más [[lento]].', 'L6_2 · 14']],
        extra: tabla(['Año (L6_2 · 13)', 'Todo el disco, secuencial', 'Sector a sector al azar'], [['1990', '4 minutos', '6 horas'], ['2000', '12 minutos', '1 semana'], ['2006 (SCSI)', '56 minutos', '3 semanas'], ['2006 (SATA)', '171 minutos', '7 semanas']]) },
      { t: 'SSD', f: [
        ['Un SSD guarda la información en circuitos integrados, normalmente flash [[NAND]].', 'L6_2 · 15'],
        ['No tiene piezas [[móviles]] y su latencia es mínima.', 'L6_2 · 15'],
        ['Se conecta por buses como SATA o [[PCIe|PCI Express]].', 'L6_2 · 15'],
        ['El protocolo [[NVMe]] aprovecha el paralelismo interno de la flash.', 'L6_2 · 15'],
        ['Se desgasta con los ciclos de [[escritura]].', 'L6_2 · 16'],
        ['Rinde peor cuando le queda poca capacidad [[libre]].', 'L6_2 · 16'],
        ['Sin energía puede perder [[carga]] y, con ella, información.', 'L6_2 · 16'],
        ['Cuesta [[más|mas]] por GB que un disco magnético.', 'L6_2 · 16']],
        extra: tabla(['Métrica (L6_2 · 17)', 'HDD', 'SSD SATA', 'SSD NVMe'], [['Interfaz', 'SATA 3.0', 'SATA 3.0', 'PCIe 4.0 x4'], ['Lectura secuencial', '150 MB/s', '550 MB/s', '7.000 MB/s'], ['IOPS al azar, 4 K', '≈ 200', '95.000', '1.000.000'], ['Latencia', '5–10 ms', '100–300 µs', '15–20 µs'], ['Colas', '1 (32)', '1 (32)', '65.535']]) },
      { t: 'Fallos', f: [
        ['Puede fallar el disco, su [[controlador|controladora]], un bloque o haber un fallo transitorio.', 'L6_2 · 18'],
        ['Para aguantar fallos se usa almacenamiento [[redundante]]: RAID.', 'L6_2 · 19'],
        ['RAID es Redundant Array of [[Independent|Inexpensive]] Disks. Se propuso en 1988.', 'L6_2 · 19']] }] },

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
        ['Es muy caro de implementar y no se suele [[usar]].', 'L6_2 · 23'],
        ['RAID 3 reparte a nivel de [[byte]], con un disco de paridad.', 'L6_2 · 24'],
        ['RAID 3 tolera [[1|un|uno]] fallo.', 'L6_2 · 24'],
        ['Mejora el ancho de banda accediendo en [[paralelo]] a un bloque.', 'L6_2 · 24'],
        ['Su disco de paridad es un cuello de [[botella]].', 'L6_2 · 24']] },
      { t: 'RAID 4', f: [
        ['RAID 4 reparte a nivel de [[bloque]] y guarda la paridad en un disco fijo.', 'L6_2 · 25'],
        ['Tolera [[1|un|uno]] fallo.', 'L6_2 · 25'],
        ['Las [[escrituras]] salen caras, porque hay que actualizar la paridad.', 'L6_2 · 25'],
        ['Con n discos aprovecha 100·(n − [[1]]) / n por ciento.', 'L6_2 · 25'],
        ['En RAID 3 cada byte de un bloque va a un disco. En RAID 4 cada bloque entero va a [[un|uno|1]] disco.', 'L6_2 · 26']], ojo: ['En las figuras de RAID 4 y 5 la columna lógica empieza en b1 y los discos en [[b0]]. Es un descuido de numeración.', 'L6_2 · 25'] },
      { t: 'RAID 5 y RAID 6', f: [
        ['RAID 5 reparte también la [[paridad]] entre todos los discos.', 'L6_2 · 27'],
        ['La paridad de una franja no está en un disco que tenga sus [[datos]].', 'L6_2 · 27'],
        ['RAID 5 tolera 1 fallo y no tiene cuello de [[botella]] en la paridad.', 'L6_2 · 27'],
        ['RAID 5 aprovecha 100·(n − 1) / [[n]] por ciento de la capacidad.', 'L6_2 · 27'],
        ['RAID 6 guarda una paridad [[doble]] y distribuida.', 'L6_2 · 28'],
        ['RAID 6 tolera [[2|dos]] fallos.', 'L6_2 · 28']], ojo: ['La doble redundancia no puede ser la misma paridad copiada: dos cuentas iguales dan una sola [[ecuación]].', 'L6_2 · 28'], extra: verSim('raid', 'Romper discos en el simulador') }] },

    { t: 'Paridad, escrituras y RAID combinado', pdf: 'L6_2', idea: 'La paridad es un XOR. Sirve para recuperar lo que falta y obliga a tocar dos discos en cada escritura.', bloques: [
      { t: 'Leer en RAID 4 y 5', f: [
        ['Si el disco funciona, se lee [[solo|directamente|únicamente]] de él.', 'L6_2 · 29'],
        ['Si no funciona, se leen los demás bloques y la [[paridad]], y se calcula.', 'L6_2 · 29'],
        ['El cálculo es el [[XOR|o exclusivo]] de todo lo que queda.', 'L6_2 · 29']],
        extra: () => h('pre', 'P01 = b0 ⊕ b1\nb0  = P01 ⊕ b1     (porque x ⊕ x = 0)') },
      { t: 'Escribir en RAID 4 y 5', f: [
        ['Primero se [[leen|lee]] el bloque antiguo BA y la paridad antigua PA.', 'L6_2 · 29'],
        ['La paridad nueva es PN = (BA ⊕ [[BN]]) ⊕ PA.', 'L6_2 · 29'],
        ['Después se escriben BN y [[PN]].', 'L6_2 · 29'],
        ['Son [[4|cuatro]] operaciones de disco: dos lecturas y dos escrituras.', 'L6_2 · 29'],
        ['Si el disco no funciona, se actualiza el bloque o la paridad en el disco que [[funcione]].', 'L6_2 · 29'],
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
        ['Los nodos pueden ser homogéneos o [[heterogéneos]], con CPU y GPU.', 'L6_3 · 3'],
        ['El ejemplo de homogéneo es LineShine; el de heterogéneo, [[El Capitán|El Capitan|Capitán|Capitan]].', 'L6_3 · 3'],
        ['Aplicaciones: clima, física, genómica, [[aerodinámica]] y predicción financiera.', 'L6_3 · 3']],
        extra: () => h('p.nota', 'L6_3 · 4 y 5 muestran el reparto de los superordenadores por sector y país. En esas figuras, investigación es el sector con más superficie y Estados Unidos el país.') },
      { t: 'El Capitán', f: [
        ['Es un HPE Cray que alcanza [[1,809]] exaflop/s en el benchmark HPL.', 'L6_3 · 6'],
        ['Usa el AMD MI300A, que combina CPU y [[GPU]].', 'L6_3 · 6'],
        ['Cada nodo tiene [[4|cuatro]] MI300A y 96 núcleos de CPU.', 'L6_3 · 6'],
        ['Son 11.424 nodos, 5.760 TiB de memoria y red Cray [[Slingshot]] 11.', 'L6_3 · 6'],
        ['Se refrigera con [[líquido]].', 'L6_3 · 10'],
        ['En un nodo se ven además el regulador de corriente (SIVOC) y la tarjeta de [[red]] Slingshot.', 'L6_3 · 10']] },
      { t: 'Nube', f: [
        ['Se basa en [[hipervisores]] y en orquestación, como Kubernetes.', 'L6_3 · 11'],
        ['El [[autoescalado]] añade o quita recursos según la carga.', 'L6_3 · 11'],
        ['Guarda datos no estructurados en repositorios como [[Amazon S3|S3]], con acceso por API.', 'L6_3 · 11'],
        ['Es un entorno [[virtualizado]] que esconde el hardware.', 'L6_3 · 11'],
        ['Ahorra inversión inicial y se paga solo lo que se [[usa|utiliza]].', 'L6_3 · 12'],
        ['Con uso intensivo puede salir más [[caro]] que tener máquinas propias.', 'L6_3 · 12'],
        ['Usos: copias de seguridad, big data, IA, webs con tráfico variable, [[SaaS]] y escritorios virtuales.', 'L6_3 · 13'],
        ['El centro de datos de Google usa CPU de gama media, [[TPU|TPUs]] y Debian Linux.', 'L6_3 · 14']] },
      { t: 'Infraestructuras para IA', f: [
        ['Se basan en GPU con Tensor Cores o en [[TPU|TPUs]].', 'L6_3 · 15'],
        ['La memoria [[HBM]], apilada en 3D junto al procesador, combate el muro de memoria.', 'L6_3 · 15'],
        ['Enlaces propios como [[NVLink]] o Google ICI unen las GPU o TPU de un rack.', 'L6_3 · 15'],
        ['El software reparte el [[modelo]] o reparte los datos entre miles de aceleradores.', 'L6_3 · 15'],
        ['Ventajas: rendimiento masivo, memoria rápida y acceso por la [[nube|cloud]].', 'L6_3 · 16'],
        ['Inconvenientes: coste, [[consumo]] de energía y programación compleja.', 'L6_3 · 16'],
        ['Usos: LLM, visión, vehículos autónomos, fármacos, recomendación, IA generativa y detección de [[fraude]].', 'L6_3 · 17'],
        ['El RSC de Meta suma 16.000 GPU A100, red InfiniBand y [[5]] exaflops.', 'L6_3 · 18']], ojo: ['La diapositiva no dice con qué precisión son los exaflops del RSC. No lo compares sin más con el [[HPL]] de El Capitán.', 'L6_3 · 18'] }] },
  ];
})(globalThis);
