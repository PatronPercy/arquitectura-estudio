/* Teoría del tema 07. [[hueco|variante]] es lo que se oculta en el modo Repaso. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const verSim = (id, t) => () => h('a.boton', { href: '#sim-' + id }, t + ' ▶');
  const cod = (txt, id, t) => () => h('div', h('pre', txt), id && h('a.boton', { href: '#sim-' + id }, t + ' ▶'));

  AE.teoria07 = [
    { t: 'El clúster y Slurm', pdf: 'Lab 1', idea: 'No se calcula en la máquina a la que te conectas. Se deja un script en una cola y el gestor, Slurm, lo ejecuta en un nodo libre.', bloques: [
      { t: 'La plataforma', f: [
        ['Se entra por SSH en el nodo de [[acceso|front-end|front end|login|entrada|frontal|front]]. No está pensado para cálculo intensivo.', 'Lab 1 · p. 3'],
        ['Hay tres particiones de cómputo: avignon, [[gpus|gpu]] y stan.', 'Lab 1 · p. 3'],
        ['La partición avignon tiene [[8|ocho]] nodos multinúcleo y es la que se usa por defecto.', 'Lab 1 · p. 2'],
        ['La partición gpus tiene [[4|cuatro]] nodos con aceleradores.', 'Lab 1 · p. 3'],
        ['La partición stan es un solo nodo con muchos [[núcleos|cores|CPU|core|núcleo]].', 'Lab 1 · p. 3'],
        ['Todos los nodos ven los mismos ficheros gracias a un sistema de archivos en [[red|network]].', 'Lab 1 · p. 3']],
        ojo: ['El laboratorio dice que stan tiene 128 núcleos. Según lscpu tiene [[56|cincuenta y seis]] físicos y 112 lógicos.', 'Enero 2026 · C1'] },
      { t: 'Cómo funciona Slurm', f: [
        ['Slurm sigue una arquitectura maestro-[[esclavo|trabajador|worker|slave]]: un demonio en el nodo de acceso y otro en cada nodo de cómputo.', 'Lab 1 · p. 4'],
        ['Cuando los recursos pedidos quedan libres, Slurm los [[reserva|asigna|bloquea|reservan]] y ejecuta el script.', 'Lab 1 · p. 4'],
        ['[[sbatch]] envía un script a la cola y lo ejecuta en segundo plano.', 'Lab 1 · p. 4'],
        ['[[squeue]] muestra los trabajos en la cola.', 'Lab 1 · p. 4'],
        ['[[scancel]] cancela un trabajo por su identificador.', 'Lab 1 · p. 4'],
        ['[[sinfo]] informa del estado de las particiones y los nodos.', 'Lab 1 · p. 5']] },
      { t: 'La cabecera de un script', f: [
        ['Las líneas `#SBATCH` son [[directivas|opciones|directrices]] que piden recursos.', 'Lab 1 · p. 6'],
        ['`--partition` elige la [[partición|particion|particiones|cola]] y `--nodes` cuántos nodos.', 'Lab 1 · p. 6'],
        ['`--ntasks` dice cuántas [[tareas|procesos|tasks]] tiene el trabajo.', 'Lab 1 · p. 6'],
        ['`--time` pone un tope de duración: al pasarlo, Slurm [[cancela|mata|detiene|corta|aborta|termina|para]] el trabajo.', 'Lab 1 · p. 6'],
        ['`--output` y `--error` guardan las dos salidas. `%j` se sustituye por el [[identificador|ID|JobID|número|job id|identificación]] del trabajo.', 'Lab 1 · p. 6'],
        ['Para reservar varias CPU para los hilos de una tarea se usa la opción --[[cpus-per-task]].', 'Memoria · p. 3']],
        extra: cod('#!/bin/bash\n#SBATCH --job-name=medida\n#SBATCH --partition=avignon\n#SBATCH --cpus-per-task=8\n#SBATCH --time=00:05:00\n#SBATCH --output=salida_%j.out\n\nexport OMP_NUM_THREADS=8\n./programa', 'slurm', 'Cambiar las directivas en el lector') }] },

    { t: 'Medir: perf, energía y potencia', pdf: 'Lab 1 · Práctica', idea: 'perf mide desde fuera. Da tiempos y energía; la potencia la calculas tú dividiendo.', bloques: [
      { t: 'El benchmark del laboratorio', f: [
        ['El programa hace primero una fase [[secuencial|en serie|serie]] y luego reparte el resto entre hilos.', 'Lab 1 · p. 7'],
        ['Los hilos se crean con [[pthreads|pthread|hilos POSIX|POSIX|pthread_create]] y se reúnen con `pthread_join`.', 'Lab 1 · p. 7'],
        ['Sus cuatro parámetros son tamaño, iteraciones, fracción [[secuencial|en serie|serie]] y número de hilos.', 'Lab 1 · p. 7']] },
      { t: 'Tiempo', f: [
        ['`perf stat programa` ejecuta el programa y da el tiempo [[transcurrido|elapsed|total|real|de ejecución|de reloj]].', 'Junio 2026 · C1'],
        ['El tiempo **user** es tiempo de [[CPU|procesador]] en modo usuario, sumado entre todos los núcleos.', 'Lab 1 · p. 9'],
        ['El tiempo que mide el propio programa es tiempo de [[reloj|pared|wall|wallclock|real]]: lo que esperas.', 'Lab 1 · p. 9'],
        ['Con varios hilos trabajando a la vez, user suele ser [[mayor|más grande|superior|más alto]] que el tiempo transcurrido.', 'Lab 1 · p. 9']],
        ojo: ['Un user muy grande no significa que el programa tarde más. Significa que trabajan [[varios|muchos|múltiples|más]] núcleos a la vez.', 'Lab 1 · p. 9'] },
      { t: 'Energía y potencia', f: [
        ['La energía se pide con eventos como `power/energy-pkg/` y sale en [[julios|J|joules]].', 'Enero 2025 · C2'],
        ['perf no da la potencia. Se obtiene dividiendo la energía entre el [[tiempo|duración|tiempo transcurrido]].', 'Junio 2026 · C1'],
        ['La potencia se expresa en [[vatios|W|watts]].', 'Enero 2025 · C2'],
        ['El laboratorio añade `-a` para medir [[todo el sistema|el sistema entero|el sistema|sistema|la máquina|el nodo|todo el nodo|el nodo entero]].', 'Lab 1 · p. 9'],
        ['La energía no se puede leer desde sbatch: el laboratorio reserva el nodo con [[salloc]].', 'Lab 1 · p. 9'],
        ['La orden debe lanzarse con [[srun]] para que corra en el nodo de cómputo y no en el de acceso.', 'Memoria · p. 10']] },
      { t: 'Leer lscpu', f: [
        ['Núcleos físicos = núcleos por socket × número de [[sockets|zócalos|procesadores|chips]].', 'Enero 2026 · C1'],
        ['CPU lógicas = núcleos físicos × [[hilos|threads|hebras]] por núcleo.', 'Enero 2026 · C1'],
        ['lscpu suele dar el total de cada caché. Para saber la de un núcleo se divide entre las [[instancias|copias|cachés]].', 'Enero 2026 · C1']],
        extra: verSim('perf', 'Calcular potencia y energía') }] },

    { t: 'Ripes: el laboratorio de RISC-V', pdf: 'Lab 2', idea: 'El mismo programa en tres procesadores distintos. Cambian los ciclos, no el resultado.', bloques: [
      { t: 'Las tres máquinas', f: [
        ['Ripes es un simulador de la arquitectura [[RISC-V|riscv|RISC V]].', 'Lab 2 · p. 2'],
        ['En el procesador de **ciclo único** cada instrucción tarda un ciclo: el CPI es [[1|uno]].', 'Lab 2 · p. 3'],
        ['Ese ciclo único tiene que ser muy [[largo|lento|grande]]: cubre todas las etapas.', 'Lab 2 · p. 3'],
        ['El procesador de [[5|cinco]] etapas sin forwarding resuelve las dependencias deteniendo.', 'Lab 2 · p. 4'],
        ['Con [[forwarding|adelantamiento|anticipación|cortocircuito|bypass]] el resultado pasa de una etapa a otra sin esperar al banco de registros.', 'Lab 2 · p. 5']] },
      { t: 'Saltos', f: [
        ['Por defecto el salto se predice [[no tomado|no se toma|not taken|no saltar]].', 'Lab 2 · p. 6'],
        ['Ripes decide si salta, y adónde, en [[EX|de ejecución|ejecución]].', 'Lab 2 · p. 6'],
        ['Si el salto se toma, se anulan las [[2|dos]] instrucciones ya captadas.', 'Lab 2 · p. 6'],
        ['Con pocas vueltas conocidas, [[desenrollar|desenrollando|desenrollado|unroll|unrolling]] el bucle quita los saltos y su coste.', 'Lab 2 · p. 6']],
        ojo: ['En el examen de enero de 2026 el salto se resuelve en [[ID|decodificación|de decodificación]]. En Ripes, en EX.', 'Enero 2026 · C10 · Lab 2 · p. 6'] },
      { t: 'Reordenar', f: [
        ['Una dependencia [[RAW|lectura después de escritura|read after write]] obliga a esperar al dato.', 'Lab 2 · p. 7'],
        ['Meter instrucciones [[independientes]] entre productor y consumidor evita detenciones.', 'Lab 2 · p. 7']],
        extra: verSim('lab2', 'Probar los programas del laboratorio') }] },

    { t: 'OpenMP: regiones e hilos', pdf: 'P1_1', idea: 'El programa empieza con un hilo. En una región paralela se abre un equipo, todos ejecutan el mismo bloque y al final se vuelven a juntar.', bloques: [
      { t: 'La idea', f: [
        ['OpenMP es una API para sistemas de memoria [[compartida|común]].', 'P1_1 · 2'],
        ['Se usa con directivas `#pragma omp`, una biblioteca y variables de [[entorno|ambiente]].', 'P1_1 · 2'],
        ['Se puede paralelizar un programa secuencial poco a poco, de forma [[incremental|gradual|progresiva]].', 'P1_1 · 2'],
        ['Sin activar OpenMP, el compilador [[ignora|omite|descarta|se salta]] las directivas. Las llamadas `omp_*` sí necesitan la biblioteca.', 'P1_1 · 2'],
        ['Con GCC se activa con la opción -[[fopenmp]].', 'P1_1 · 3']] },
      { t: 'Fork y join', f: [
        ['`parallel` abre un equipo de hilos. A esa apertura se la llama [[fork|bifurcación]].', 'P1_1 · 5'],
        ['El hilo que ya existía [[forma parte|es parte|pertenece|es miembro]] del equipo.', 'P1_1 · 5'],
        ['Cada hilo ejecuta la región entera, a menos que una construcción de [[reparto|reparto de trabajo|work sharing|worksharing]] trocee el trabajo.', 'P1_1 · 5'],
        ['Al final de la región hay una barrera [[implícita|automática]]: operación join.', 'P1_1 · 5'],
        ['El orden en que los hilos imprimen no está [[determinado|definido|garantizado|fijado]].', 'P1_1 · 4']],
        extra: cod('#pragma omp parallel num_threads(4)\n{\n    int yo = omp_get_thread_num();   // 0…3\n    printf("soy %d\\n", yo);          // cuatro líneas, en cualquier orden\n}') },
      { t: 'Identificarse', f: [
        ['`omp_get_thread_num()` da el número del hilo, entre 0 y [[n-1|n − 1|n - 1]].', 'P1_1 · 6'],
        ['`omp_get_num_threads()` da el tamaño del equipo [[actual|en curso]].', 'P1_1 · 6'],
        ['`omp_get_max_threads()` da el máximo que usará una [[futura|próxima|siguiente|posterior|nueva]] región paralela.', 'P1_1 · 6'],
        ['El número de hilos se fija con la variable [[OMP_NUM_THREADS]] o con `num_threads`.', 'P1_1 · 4']],
        ojo: ['Fuera de una región paralela, `omp_get_num_threads()` no da los hilos disponibles. Para eso está omp_get_[[max|máximo]]_threads().', 'P1_1 · 6'] }] },

    { t: 'single, master y secciones', pdf: 'P1_1', idea: 'Dentro de una región no todo tiene que hacerlo todo el mundo. Lo que hay que recordar es quién ejecuta y quién espera.', bloques: [
      { t: 'single', f: [
        ['`single` hace que el bloque lo ejecute [[un solo|un único|solo un|un|uno|1|solamente un]] hilo, cualquiera.', 'P1_1 · 7'],
        ['El resto se queda esperando en una barrera que hay al [[final|fin]] del bloque.', 'P1_1 · 7'],
        ['[[nowait|no wait]] quita esa barrera. Solo vale si nadie depende después de lo que hace el bloque.', 'P1_1 · 7'],
        ['A `single` también se le pueden poner `private` y [[firstprivate|first private]].', 'P1_1 · 7']] },
      { t: 'master', f: [
        ['`master` hace que el bloque lo ejecute el hilo [[principal|0|cero|maestro|master|inicial]].', 'P1_1 · 8'],
        ['`master` no añade ninguna [[barrera|sincronización|espera]].', 'P1_1 · 8']],
        ojo: ['single: cualquier hilo y [[con]] barrera. master: el hilo 0 y sin barrera.', 'P1_1 · 8'] },
      { t: 'sections', f: [
        ['Cada `section` es un trabajo distinto que se ejecuta [[una|1|una sola|una única|sola]] vez.', 'P1_1 · 9'],
        ['Las secciones se reparten entre los hilos: es paralelismo [[funcional|de tareas|tareas|de funciones|task]].', 'P1_1 · 9'],
        ['Al final hay una barrera implícita, salvo con [[nowait|no wait]].', 'P1_1 · 9'],
        ['El tiempo total lo marca la sección más [[lenta|larga|lento|largo|costosa]].', 'P1_1 · 10'],
        ['Si varias secciones escriben la misma variable hace falta [[sincronización|sincronizacion|sincronizar|proteger|protección|exclusión mutua]].', 'P1_1 · 10'],
        ['Con 4 hilos y 2 secciones no está garantizado que sean dos hilos distintos: eso lo decide la [[implementación|implementacion|compilador|runtime|implementaciones]].', 'P1_1 · 9']],
        extra: verSim('region', 'Ver quién espera en cada caso') }] },

    { t: 'Ámbito de los datos', pdf: 'P1_1', idea: 'La pregunta de siempre al leer un bucle paralelo: esta variable, ¿es una para todos o una por hilo? ¿Y con qué valor empieza y termina?', bloques: [
      { t: 'Carreras', f: [
        ['Hay **condición de carrera** si varios hilos acceden al mismo dato, al menos uno [[escribe|escribiendo|escriba|modifica]] y no hay sincronización.', 'P1_1 · 11'],
        ['El resultado puede [[cambiar|variar|diferir|ser distinto|ser diferente]] de una ejecución a otra.', 'P1_1 · 11'],
        ['Se arregla con `atomic`, `critical`, [[reduction|reducción|reducciones]] o rediseñando el programa.', 'P1_1 · 11']],
        extra: cod('int visitas = 0;\n#pragma omp parallel for\nfor (int k = 0; k < 500; k++)\n    visitas += 2;    // carrera: puede acabar por debajo de 1000', 'carrera', 'Ver cómo se pierde una suma') },
      { t: 'shared, private y firstprivate', f: [
        ['`shared`: todos los hilos usan el [[mismo|único]] objeto.', 'P1_1 · 12'],
        ['`private`: cada hilo tiene una copia sin [[inicializar|inicialización|iniciar|valor inicial]].', 'P1_1 · 12'],
        ['Con `private` la variable original [[no]] cambia.', 'P1_1 · 16'],
        ['`firstprivate`: la copia empieza con el valor [[anterior|previo|original|inicial]].', 'P1_1 · 13'],
        ['Con `firstprivate` los cambios de cada hilo no llegan a la variable [[original|de fuera|externa]].', 'P1_1 · 13']] },
      { t: 'lastprivate', f: [
        ['Con `lastprivate`, la variable de fuera recibe lo que dejó la [[última|ultima|final]] vuelta, contando como en un bucle normal.', 'P1_1 · 14'],
        ['Es la iteración de mayor índice, aunque no sea la que [[termina|acaba|finaliza]] más tarde.', 'P1_1 · 14'],
        ['`lastprivate` por sí solo no [[inicializa|inicia]] la copia.', 'P1_1 · 14']],
        ojo: ['Para empezar con el valor previo y además sacar el último hacen falta [[firstprivate|first private]] y `lastprivate`.', 'P1_1 · 16'] },
      { t: 'Quién es qué sin decirlo', f: [
        ['El índice del bucle repartido es [[privado|private|privada]].', 'P1_1 · 15'],
        ['Una variable declarada dentro del cuerpo es [[privada|private|privado]].', 'P1_1 · 15'],
        ['default([[none]]) obliga a declarar el ámbito de cada variable de fuera.', 'P1_1 · 15']],
        extra: verSim('ambito', 'Ver las copias de cada hilo') }] },

    { t: 'Reparto de iteraciones', pdf: 'P1_1', idea: 'El mismo bucle puede tardar la mitad o el doble según cómo se repartan las vueltas entre los hilos.', bloques: [
      { t: 'omp for', f: [
        ['`parallel` + `for` se puede escribir junto como [[parallel for|parallelfor]].', 'P1_1 · 17'],
        ['Las iteraciones tienen que ser [[independientes]] o estar sincronizadas.', 'P1_1 · 17'],
        ['Al final del `for` hay una barrera implícita, salvo con [[nowait|no wait]].', 'P1_1 · 17']] },
      { t: 'static', f: [
        ['`static` decide quién hace cada vuelta [[antes]] de empezar el bucle.', 'P1_1 · 18'],
        ['Sin chunk: un bloque [[contiguo|seguido|consecutivo|continuo]] por hilo, de tamaño parecido.', 'P1_1 · 18'],
        ['Con chunk: bloques de tamaño fijo repartidos de forma [[cíclica|round robin|circular|por turnos|cíclico|rotatoria|rotativa]].', 'P1_1 · 18'],
        ['Tiene poca [[sobrecarga|overhead]] y buena localidad.', 'P1_1 · 18'],
        ['Va bien cuando todas las iteraciones cuestan [[parecido|lo mismo|igual|similar|iguales|similares|parecidos]].', 'P1_1 · 18']] },
      { t: 'dynamic y guided', f: [
        ['En `dynamic`, cada hilo pide un bloque nuevo cuando [[termina|acaba|finaliza]] el anterior.', 'P1_1 · 19'],
        ['Un chunk pequeño equilibra mejor, pero sube la [[sobrecarga|overhead]].', 'P1_1 · 19'],
        ['`dynamic` puede empeorar la [[localidad]].', 'P1_1 · 19'],
        ['`guided` empieza con bloques grandes y los va [[reduciendo|reduce|disminuyendo|haciendo más pequeños|decreciendo|disminuye]].', 'P1_1 · 20'],
        ['En `guided` el chunk es el tamaño [[mínimo|minimo]], salvo en el último bloque.', 'P1_1 · 20'],
        ['Con `static` y chunk [[1|uno]] el reparto es cíclico iteración a iteración.', 'P1_1 · 22']] },
      { t: 'auto, runtime y cuál elegir', f: [
        ['`auto` deja la decisión a la [[implementación|implementacion|compilador|runtime|implementaciones]].', 'P1_1 · 21'],
        ['`runtime` la toma de la variable [[OMP_SCHEDULE]], sin recompilar.', 'P1_1 · 21'],
        ['Coste uniforme: empieza por [[static|estática]].', 'P1_1 · 23'],
        ['Coste irregular e impredecible: empieza por [[dynamic|dinámica]].', 'P1_1 · 23'],
        ['Muchas iteraciones con desequilibrio: prueba [[guided|guiada]].', 'P1_1 · 23']],
        ojo: ['`ordered` no reparte: hace que un trozo del cuerpo se ejecute en el orden de las [[iteraciones|iteración|vueltas]]. Aparece en los ejemplos.', 'Ejemplos OpenMP · ej. 10'],
        extra: verSim('planificacion', 'Comparar las planificaciones') }] },

    { t: 'Reducción y sincronización', pdf: 'P1_1', idea: 'Acumular entre hilos se hace con reduction. Para lo demás, atomic si es una sola operación y critical si es un bloque.', bloques: [
      { t: 'reduction', f: [
        ['En una reducción cada hilo acumula en una copia [[privada|private|privado]].', 'P1_1 · 24'],
        ['Al final las copias se [[combinan|suman|juntan|unen|reducen]] con el operador indicado.', 'P1_1 · 24'],
        ['Así se evita actualizar la variable compartida en cada [[iteración|iteracion|vuelta]].', 'P1_1 · 24'],
        ['Además de `+` y `*`, hay `min`, [[max|máximo]] y operadores lógicos y de bits.', 'P1_1 · 24'],
        ['Puede haber [[varias|múltiples|muchas|más de una]] cláusulas `reduction` en la misma directiva.', 'P1_1 · 27'],
        ['Para `min` y `max` hay que partir de un valor [[extremo|neutro|inicial]] adecuado.', 'P1_1 · 27']],
        ojo: ['En coma flotante, sumar no es una operación [[asociativa|asociativo]]: cambiar los hilos puede mover los últimos decimales.', 'P1_1 · 25'] },
      { t: 'atomic y critical', f: [
        ['`atomic` solo cubre [[un|un solo|uno|1|un único]] acceso a memoria, y por eso suele costar menos.', 'P1_1 · 29'],
        ['`atomic` se traduce en instrucciones [[atómicas|atomicas|atómica]].', 'P1_1 · 29'],
        ['`critical` ejecuta un bloque en exclusión [[mutua]]: de uno en uno.', 'P1_1 · 29'],
        ['`atomic` tiene variantes `update`, `read`, `write` y [[capture|captura]].', 'P1_1 · 30'],
        ['Con `atomic` no se hace indivisible un [[bloque|conjunto]] entero.', 'P1_1 · 30']] },
      { t: 'barrier y nowait', f: [
        ['`barrier` detiene a cada hilo hasta que [[todos|todos los hilos]] han llegado.', 'P1_1 · 29'],
        ['`nowait` elimina la barrera del [[final|fin]] de una construcción de reparto.', 'P1_1 · 29']] },
      { t: 'Cuál usar', f: [
        ['Para acumular en un bucle, mejor [[reduction|reducción|reducciones]].', 'P1_1 · 31'],
        ['Para actualizar un contador, [[atomic|omp atomic]].', 'P1_1 · 31'],
        ['Para varias operaciones inseparables, [[critical|omp critical]].', 'P1_1 · 31'],
        ['Si se puede, lo mejor es no [[compartir]] el dato: partirlo o usar copias privadas.', 'P1_1 · 31']] }] },

    { t: 'Medir en OpenMP y errores frecuentes', pdf: 'P1_1', idea: 'Que compile y dé bien una vez no prueba nada. Compara con la versión secuencial y mide varias veces.', bloques: [
      { t: 'Medir', f: [
        ['`omp_get_wtime()` devuelve tiempo de [[reloj|pared|wallclock]] en segundos.', 'P1_1 · 32'],
        ['Si se mide alrededor de la región paralela, se incluye crear y [[sincronizar|sincronización]] los hilos.', 'P1_1 · 32'],
        ['Hay que medir con carga [[grande|suficiente|suficientemente grande]] y repetir varias veces.', 'P1_1 · 3'],
        ['La corrección se comprueba comparando con la versión [[secuencial|en serie|serie]].', 'P1_1 · 28']] },
      { t: 'Errores que buscar al leer código', f: [
        ['Paralelizar un bucle con [[dependencias]] entre iteraciones.', 'P1_1 · 33'],
        ['Compartir sin querer una variable [[temporal|auxiliar]].', 'P1_1 · 33'],
        ['Poner [[nowait|no wait]] donde sí hacía falta esperar.', 'P1_1 · 33'],
        ['Usar `critical` en cada iteración en vez de [[reduction|reducción|reducciones]].', 'P1_1 · 33'],
        ['Dar por hecho que con más hilos siempre se [[reducen|bajan|disminuyen|mejoran]] los tiempos.', 'P1_1 · 33']] }] },

    { t: 'oneTBB', pdf: 'Visto solo en examen', idea: 'Visto solo en examen. Biblioteca de C++ que reparte un rango en trozos y los ejecuta en paralelo. Hay que saber leerla.', bloques: [
      { t: 'parallel_reduce', f: [
        ['`tbb::parallel_reduce` calcula un resultado [[acumulado|reducido|total|agregado]] recorriendo un rango en paralelo.', 'Junio 2026 · C7'],
        ['El rango se describe con un tbb::[[blocked_range]]: principio y final.', 'Junio 2026 · C7'],
        ['El segundo argumento es la [[identidad|valor neutro|neutro|elemento neutro]]: 0 para una suma.', 'Junio 2026 · C7'],
        ['El cuerpo recibe un subrango y el acumulado que lleva, y [[devuelve|retorna]] el nuevo.', 'Junio 2026 · C7'],
        ['El último argumento [[combina|une|junta|suma|reduce|fusiona]] dos resultados parciales.', 'Junio 2026 · C7']],
        ojo: ['El cuerpo tiene que sumar sobre el valor que recibe. Si empieza en 0, [[pierde|perderá|descarta]] parciales.', 'Junio 2026 · C7'],
        extra: cod('double s = tbb::parallel_reduce(\n    tbb::blocked_range<std::size_t>(0, v.size()),   // qué recorrer\n    0.0,                                            // identidad\n    [&](auto const& r, double acc) {                // un trozo\n        for (auto i = r.begin(); i != r.end(); ++i) acc += v[i];\n        return acc;\n    },\n    std::plus<>{});                                 // unir parciales') },
      { t: 'Particionadores', f: [
        ['El **particionador** decide cómo se [[divide|parte|trocea|particiona|reparte]] el rango en tareas.', 'Junio 2026 · C3'],
        ['[[simple_partitioner|simple]] divide hasta llegar al tamaño de grano, que por defecto es 1.', 'Junio 2026 · C3'],
        ['[[auto_partitioner|auto]] puede dejar de dividir antes. Es el particionador por defecto.', 'Junio 2026 · C3'],
        ['[[static_partitioner|static]] reparte de forma uniforme, sin equilibrar carga: el de menos sobrecarga.', 'Junio 2026 · C3'],
        ['[[affinity_partitioner|affinity]] recuerda qué hilo hizo cada trozo para aprovechar la caché al repetir.', 'Junio 2026 · C3']] }] },

    { t: 'cachegrind', pdf: 'Visto solo en examen', idea: 'Visto solo en examen. Simula la caché mientras el programa corre y dice cuántos fallos hay y en qué línea.', bloques: [
      { t: 'Qué simula', f: [
        ['cachegrind es una herramienta de [[valgrind]].', 'Enero 2026 · C4'],
        ['Simula dos niveles: L1 y el último nivel, [[LL|last level|último nivel]].', 'Enero 2026 · C4'],
        ['Solo en [[L1|primer nivel]] separa instrucciones y datos.', 'Enero 2026 · C4'],
        ['Cada caché pide tres números: bytes totales, [[vías|asociatividad|vía]] y bytes por línea.', 'Enero 2026 · C4']] },
      { t: 'Cómo se lanza', f: [
        ['Las opciones de valgrind van [[antes]] del nombre del ejecutable.', 'Junio 2026 · C2'],
        ['Lo que va después del ejecutable se le pasa al [[programa|ejecutable]].', 'Junio 2026 · C2'],
        ['`--D1=16384,4,64` describe la L1 de datos: 16 KB, asociativa de [[4|cuatro]] vías, 64 B por línea.', 'Junio 2026 · C2'],
        ['cg_[[annotate]] reparte los contadores por función y por línea de código.', 'Enero 2026 · C4']],
        ojo: ['Desde Valgrind 3.21 hay que pedir además --cache-sim=[[yes|sí]]. Sin eso solo cuenta instrucciones.', 'Comprobado con Valgrind 3.22'],
        extra: cod('valgrind --tool=cachegrind --cache-sim=yes --D1=16384,4,64 ./programa\ncg_annotate cachegrind.out.<pid>') }] },

    { t: 'La práctica: matriz dispersa', pdf: 'Práctica', idea: 'El kernel multiplica una matriz casi vacía por un vector. Guardarla por columnas ahorra memoria y decide cómo se puede repartir el trabajo.', bloques: [
      { t: 'El formato CSC', f: [
        ['CSC guarda solo los elementos [[no nulos|distintos de cero|no ceros|distintos de 0]], recorridos por columnas.', 'Práctica · p. 1'],
        ['`values` contiene sus [[valores|valor]].', 'Práctica · p. 1'],
        ['`row_ind` dice en qué [[fila]] está cada uno.', 'Práctica · p. 1'],
        ['`col_ptr` dice dónde empieza cada columna. Tiene [[N+1|N + 1]] posiciones.', 'Práctica · p. 1'],
        ['Los no nulos de la columna j empiezan en `col_ptr[j]` y acaban justo antes de la posición de col_ptr con índice [[j+1|j + 1]].', 'Práctica · p. 1']] },
      { t: 'El kernel', f: [
        ['El bucle exterior recorre las [[columnas]].', 'Práctica · p. 2'],
        ['El bucle intermedio recorre los no nulos de cada [[columna]].', 'Práctica · p. 2'],
        ['El bucle interior repite 99 veces una operación sobre la misma entrada de [[y|el vector y]]: añade carga.', 'Práctica · p. 2'],
        ['Dos columnas distintas pueden escribir en la misma [[fila]]: al repartir columnas hay carrera sobre y.', 'Práctica · p. 2']],
        extra: cod('for (int col = 0; col < N; col++)\n  for (int p = col_ptr[col]; p < col_ptr[col + 1]; p++) {\n    double parte = values[p] * x[col];\n    for (int d = 1; d <= 99; d++)         // 99 vueltas de carga extra\n      y[row_ind[p]] += parte / d;\n  }', 'csc', 'Recorrerlo paso a paso') }] },

    { t: 'La práctica: repartir bien', pdf: 'Práctica · Memoria', idea: 'Primero evita la carrera. Luego reparte el trabajo de verdad, que no son columnas sino no nulos.', bloques: [
      { t: 'Dos formas de evitar la carrera', f: [
        ['**kernel2**: cada hilo acumula en su propio `y_local` y al final lo suma en `y` dentro de un [[critical|omp critical]].', 'Práctica · p. 2'],
        ['**kernel3**: todos escriben en el mismo `y` con [[atomic|omp atomic]].', 'Práctica · p. 3'],
        ['Privatizar cuesta [[memoria|espacio]]: un vector entero por hilo.', 'Práctica · p. 2'],
        ['Con atómicos, cada una de las actualizaciones paga una operación [[atómica|atomica]].', 'Memoria · p. 6'],
        ['En una medición de la práctica, kernel3 con un hilo tardó casi [[5|cinco]] veces más que el secuencial.', 'Memoria · p. 6'],
        ['Para sumar un `double`, GCC usa un bucle con comparar e [[intercambiar|intercambio|cambiar|intercambia]].', 'Memoria · p. 6']] },
      { t: 'Desequilibrio', f: [
        ['`schedule(static)` iguala el número de [[columnas]] de cada hilo, no su trabajo.', 'Memoria · p. 4'],
        ['Una columna cuesta tanto como [[no nulos]] tenga.', 'Memoria · p. 4'],
        ['Con pocas columnas muy densas y juntas, un solo [[hilo|thread]] carga con casi todo.', 'Memoria · p. 6'],
        ['El kernel no termina hasta que acaba el hilo más [[lento|rezagado]].', 'Memoria · p. 6']] },
      { t: 'Balanceo a mano (opt1)', f: [
        ['Se reparten bloques contiguos de columnas con parecido número de [[no nulos]].', 'Memoria · p. 4'],
        ['`col_ptr` ya da los no nulos [[acumulados|sumados]], así que no hay que recorrer la matriz.', 'Memoria · p. 4'],
        ['No puede partir una columna: una columna enorme sigue siendo el [[límite|limite|cuello de botella]].', 'Memoria · p. 5']] },
      { t: 'Balanceo con OpenMP (opt2)', f: [
        ['Con schedule([[runtime]]) en el bucle se ensayan repartos distintos compilando una sola vez.', 'Memoria · p. 4'],
        ['En la práctica solo se permitía cambiar los bucles o los [[pragmas|directivas]], no el algoritmo.', 'Práctica · p. 6'],
        ['En una medición de la práctica, la mejor fue [[dynamic,1|dynamic 1|dynamic, 1]].', 'Memoria · p. 4'],
        ['Con bloques grandes, la zona densa vuelve a caer en [[pocos|uno|un]] hilos.', 'Memoria · p. 8']],
        extra: verSim('csc', 'Comparar los tres repartos') }] },

    { t: 'La práctica: caché y energía', pdf: 'Memoria', idea: 'Son mediciones de una práctica, con una matriz concreta. Sirven para entender tendencias, no como cifras que memorizar.', bloques: [
      { t: 'Speedup', f: [
        ['El kernel2 original se quedó en un speedup de [[2,5]] aun usando 16 hilos.', 'Memoria · p. 6'],
        ['Con `dynamic,1`, el speedup con 16 hilos fue de [[13,3]].', 'Memoria · p. 7'],
        ['Balanceado, kernel3 siguió siendo unas [[4|cuatro]] veces más lento que kernel2.', 'Memoria · p. 9']] },
      { t: 'Fallos de caché', f: [
        ['El hilo sobrecargado tiene muchos más fallos de [[L1|primer nivel]] porque recorre más elementos.', 'Memoria · p. 6'],
        ['Los fallos extra de kernel3 se atribuyen a la coherencia, que [[invalide|invalida]] líneas al escribir todos en y. Es una explicación probable, no medida.', 'Memoria · p. 6'],
        ['`dynamic,1` falla más que los bloques contiguos: pierde [[localidad]].', 'Memoria · p. 8']] },
      { t: 'Energía', f: [
        ['Con más hilos activos sube la [[potencia|potencia media]].', 'Memoria · p. 8'],
        ['Si el trabajo está bien repartido, baja la [[energía|energia]] total porque se acaba mucho antes.', 'Memoria · p. 8'],
        ['El nodo consume también en [[reposo|idle|parado]], así que terminar antes ahorra.', 'Memoria · p. 10'],
        ['Un nodo compartido mezcla en la medida el consumo de otros [[usuarios|trabajos|procesos]].', 'Memoria · p. 9']],
        ojo: ['Más potencia no implica más energía. Energía = potencia × [[tiempo|duración|tiempo transcurrido]].', 'Memoria · p. 8'],
        extra: verSim('perf', 'Comparar esas mediciones') }] },
  ];
})(globalThis);
