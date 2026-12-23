/* Teoría del tema 05. [[hueco|variante]] es lo que se oculta en el modo Repaso. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const verSim = (id, t) => () => h('a.boton', { href: '#sim-' + id }, t + ' ▶');
  const tabla = (cab, filas) => () => AE.tabla(cab, filas);
  const codigo = t => () => h('pre', t);

  AE.teoria05 = [
    { t: 'Por qué multiprocesadores', pdf: 'L5_1', idea: 'Exprimir más una sola CPU cuesta cada vez más. La salida es poner varios procesadores, y que el programa tenga trabajo para ellos.', bloques: [
      { t: 'De dónde viene', f: [
        ['El paralelismo de [[instrucción|instrucciones]] ofrece mejoras cada vez menores: área y energía crecen más deprisa que las prestaciones.', 'L5_1 · 2'],
        ['Varios núcleos ejecutan varios flujos de instrucciones, siempre que el [[software|programa]] exponga paralelismo suficiente.', 'L5_1 · 2'],
        ['Los servidores atienden muchas peticiones [[concurrentes|simultáneas]] con alta disponibilidad.', 'L5_1 · 2']] },
      { t: 'Las tres clases', f: [
        ['Un **CMP** integra los procesadores en un solo [[chip]] y se comunica por caché compartida y buses del chip.', 'L5_1 · 3'],
        ['Un **multiprocesador** tiene memoria [[compartida]] y se comunica por el bus del sistema o por una red.', 'L5_1 · 3'],
        ['Un **multicomputador** tiene memoria distribuida y se comunica por [[paso de mensajes]].', 'L5_1 · 3'],
        ['En un multicomputador cada nodo ejecuta su propio [[sistema operativo|SO]].', 'L5_1 · 3'],
        ['Del CMP al multicomputador el acoplamiento es cada vez más [[débil|flojo]].', 'L5_1 · 3']],
        extra: tabla(['', 'CMP', 'Multiprocesador', 'Multicomputador'], [['Memoria', 'compartida', 'compartida', 'distribuida'], ['Se comunica por', 'caché compartida, buses del chip', 'bus o red', 'mensajes'], ['Sistema operativo', 'uno', 'uno o varios', 'uno por nodo'], ['Acoplamiento', 'muy fuerte', 'fuerte', 'débil']]) },
      { t: 'Cómo se usa', f: [
        ['Los hilos de un multiprocesador se comunican con cargas y almacenamientos ordinarios, pero necesitan [[sincronización]].', 'L5_1 · 5'],
        ['La memoria compartida es una abstracción [[lógica]]: los módulos no tienen que estar físicamente juntos.', 'L5_1 · 5'],
        ['Para ocupar n procesadores hacen falta al menos [[n]] hilos o procesos con trabajo.', 'L5_1 · 7'],
        ['La [[granularidad]] debe compensar los costes de crear, planificar, sincronizar y comunicar.', 'L5_1 · 7'],
        ['[[OpenMP]] convierte iteraciones de bucles en trabajo paralelo cuando las dependencias lo permiten.', 'L5_1 · 7']] }] },

    { t: 'UMA, NUMA y las cachés', pdf: 'L5_1', idea: 'La diferencia es si todos los accesos a memoria tardan lo mismo. En los dos casos cada procesador tiene su caché privada.', bloques: [
      { t: 'SMP y DSM', f: [
        ['En un **SMP** la memoria está en un [[único|solo]] nodo.', 'L5_1 · 10'],
        ['Su modelo es **UMA**: la latencia de acceso a memoria es la [[misma|igual]] para todos.', 'L5_1 · 10'],
        ['Si además las cachés son coherentes se llama [[CC-UMA|ccUMA]].', 'L5_1 · 10'],
        ['En un **DSM** la memoria está repartida en [[varios|múltiples]] nodos.', 'L5_1 · 12'],
        ['Su modelo es [[NUMA]]: la latencia depende de dónde esté el dato.', 'L5_1 · 12']],
        ojo: ['Las diapositivas 12 y 13 escriben «(UMA)» junto a Non-Uniform Memory Access. Es [[NUMA]].', 'L5_1 · 12'] },
      { t: 'Las cachés', f: [
        ['La caché [[privada]] de cada procesador reduce la latencia de sus accesos frecuentes.', 'L5_1 · 14'],
        ['Una caché [[compartida]] facilita intercambiar datos y descarga la memoria principal.', 'L5_1 · 14'],
        ['La [[interconexión|red|red de interconexión]] arbitra las peticiones concurrentes.', 'L5_1 · 14']] }] },

    { t: 'Coherencia: el problema', pdf: 'L5_1', idea: 'Al haber copias de un mismo dato en varias cachés, una escritura puede dejar las demás anticuadas. La coherencia lo evita.', bloques: [
      { t: 'De dónde sale', f: [
        ['Los datos [[privados]] no necesitan coordinación con otras cachés.', 'L5_1 · 15'],
        ['Los datos compartidos se [[replican|copian]], y eso baja la latencia y la contención.', 'L5_1 · 15'],
        ['Tras una escritura, algunas copias pueden quedar [[obsoletas|anticuadas|desfasadas]].', 'L5_1 · 15'],
        ['Sin coherencia, un hilo puede seguir leyendo de su caché el valor [[antiguo|viejo|anterior]] aunque la memoria ya tenga el nuevo.', 'L5_1 · 16'],
        ['La coherencia define qué [[valor]] puede devolver una lectura.', 'L5_1 · 17']] },
      { t: 'Qué aporta la caché', f: [
        ['La [[migración]] acerca un bloque a la caché de quien lo usa.', 'L5_1 · 18'],
        ['La [[replicación]] mantiene copias de solo lectura y permite leer a la vez.', 'L5_1 · 18'],
        ['El [[hardware]] hace todo esto de forma transparente para el software.', 'L5_1 · 18']] },
      { t: 'Las tres condiciones', f: [
        ['**Orden de programa**: un procesador que escribe X y luego lee X ve [[su]] valor, si nadie escribe en medio.', 'L5_1 · 19'],
        ['**Visibilidad**: una lectura suficientemente [[posterior|tardía]] a la escritura de otro ve el valor nuevo.', 'L5_1 · 19'],
        ['**Serialización**: todos ven las escrituras a una misma posición en el mismo [[orden]].', 'L5_1 · 19'],
        ['Las condiciones se aplican por [[dirección|posición]] de memoria.', 'L5_1 · 19']] }] },

    { t: 'Espionaje y directorio', pdf: 'L5_1', idea: 'Hay dos familias de protocolos: o todas las cachés miran el bus, o un directorio sabe quién tiene cada bloque. Y dos políticas al escribir: invalidar o actualizar.', bloques: [
      { t: 'Dos familias', f: [
        ['En **espionaje**, cada caché guarda el estado de sus bloques y [[observa|mira|escucha]] todo lo que pasa por el bus.', 'L5_1 · 20'],
        ['En **directorio** se apunta qué [[nodos]] tienen cada bloque y se mandan mensajes solo a ellos.', 'L5_1 · 20'],
        ['El espionaje encaja en buses con [[multidifusión|difusión|broadcast]].', 'L5_1 · 20'],
        ['El directorio [[escala]] mejor: sirve para redes con muchos nodos.', 'L5_1 · 20'],
        ['En un SMP el directorio está centralizado; en un DSM se [[distribuye|reparte]].', 'L5_1 · 20']] },
      { t: 'Invalidar o actualizar', f: [
        ['Con **invalidación**, quien escribe marca las demás copias como [[no válidas|inválidas|invalidas]].', 'L5_1 · 21'],
        ['Con **actualización**, la escritura se envía a todas las [[copias]].', 'L5_1 · 21'],
        ['La mayoría de las máquinas usa [[invalidación]].', 'L5_1 · 22'],
        ['Solo actualizar no se suele usar porque genera mucho [[tráfico]].', 'L5_1 · 22'],
        ['Algunas empiezan actualizando y pasan a invalidar si el tráfico [[crece|aumenta|sube]].', 'L5_1 · 22']] },
      { t: 'El bus', f: [
        ['El que escribe toma el bus y difunde la [[dirección]] del bloque a invalidar.', 'L5_1 · 23'],
        ['El bus [[serializa|ordena]] las peticiones: dos escrituras en conflicto no terminan a la vez.', 'L5_1 · 23']] },
      { t: 'Cuál gana', f: [
        ['Si productor y consumidor se alternan, gana la [[actualización]].', 'Coherencia 1 · ej. 1'],
        ['Si el productor escribe muchas veces seguidas, gana la [[invalidación]]: solo avisa la primera vez.', 'Coherencia 1 · ej. 1']], extra: verSim('trafico', 'Probar con otros costes y patrones') }] },

    { t: 'MSI por espionaje', pdf: 'L5_2', idea: 'Tres estados por línea. Cambian por lo que pide la propia CPU y por lo que se ve en el bus.', bloques: [
      { t: 'Estados', f: [
        ['Cada línea tiene una máquina de estados; con tres estados bastan [[2|dos]] bits.', 'L5_2 · 3'],
        ['**Shared**: copia de solo [[lectura]] que puede estar en más cachés.', 'L5_2 · 3'],
        ['**Modified**: es la [[única]] copia válida y la memoria está anticuada.', 'L5_2 · 3'],
        ['**Invalid**: no hay copia utilizable; cualquier acceso debe [[pedir|traer|obtener]] el bloque.', 'L5_2 · 3'],
        ['El diagrama de espionaje llama [[Exclusive|exclusivo]] al estado que el texto llama Modified.', 'L5_2 · 4']] },
      { t: 'Peticiones de la CPU', f: [
        ['Desde I, una lectura pone en el bus un [[fallo de lectura|read miss]] y deja la línea en S.', 'L5_2 · 4'],
        ['Desde I, una escritura pone un [[fallo de escritura|write miss]] y deja la línea en M.', 'L5_2 · 4'],
        ['Escribir con acierto en S pone en el bus una [[invalidación|invalidate]].', 'L5_2 · 4'],
        ['Si la línea está en M y hay que reemplazarla, primero se [[escribe|post-escribe]] el bloque en memoria.', 'L5_2 · 4'],
        ['Con la línea en M, leer y escribir no genera [[tráfico|mensajes]].', 'L5_2 · 5']] },
      { t: 'Lo que llega del bus', f: [
        ['Una línea en S que ve un fallo de escritura o una invalidación pasa a [[I|invalid|inválido]].', 'L5_2 · 4'],
        ['Una línea en M que ve un fallo de lectura escribe el bloque y pasa a [[S|shared|compartido]].', 'L5_2 · 4'],
        ['Una línea en M que ve un fallo de escritura escribe el bloque y pasa a [[I|invalid|inválido]].', 'L5_2 · 4'],
        ['En esos dos casos la caché [[aborta|cancela]] la lectura de memoria, porque tiene la versión más reciente.', 'L5_2 · 6'],
        ['Mientras un bloque es exclusivo hay un único [[propietario|dueño]].', 'L5_2 · 6']] },
      { t: 'Límite', f: [
        ['El espionaje exige que [[todas]] las cachés vean las transacciones, y eso pide un bus común.', 'L5_2 · 7'],
        ['Se difunde ante fallos y escrituras de bloques compartibles, aunque participen [[pocas]] cachés.', 'L5_2 · 7']], extra: verSim('msi', 'Ver las transiciones paso a paso') }] },

    { t: 'Protocolo de directorio', pdf: 'L5_2', idea: 'Una tabla guarda, para cada bloque, su estado y quién lo tiene. Los mensajes van solo a los implicados.', bloques: [
      { t: 'Qué hace el directorio', f: [
        ['El directorio registra el estado del bloque y los nodos que tienen [[copia|copias]].', 'L5_2 · 9'],
        ['En los DSM se distribuye junto a la [[memoria]] para que no sea un cuello de botella.', 'L5_2 · 9'],
        ['Una escritura invalida solo las cachés que [[comparten|tienen]] el bloque.', 'L5_2 · 10'],
        ['La caché [[consulta|pregunta]] al directorio cuando necesita datos o permiso.', 'L5_2 · 10'],
        ['Un directorio centralizado puede saturarse en capacidad, ancho de banda y [[latencia]].', 'L5_2 · 11'],
        ['Cada dirección tiene un nodo de [[origen|home]], así que las peticiones se reparten.', 'L5_2 · 11'],
        ['Distribuirlo da más ancho de banda agregado, pero sube la [[latencia]] de algunas operaciones y la complejidad.', 'L5_2 · 13']] },
      { t: 'Estados del directorio', f: [
        ['**No cacheado** (U): ninguna caché lo tiene y la [[memoria]] está al día.', 'L5_2 · 15'],
        ['**Compartido** (S): hay copias limpias y la memoria sigue siendo [[válida]].', 'L5_2 · 15'],
        ['**Exclusivo** (E): una sola caché es [[propietaria|dueña]] y la memoria puede estar anticuada.', 'L5_2 · 15'],
        ['La entrada guarda un conjunto o [[mapa de bits|vector de bits]] con los nodos.', 'L5_2 · 15']] },
      { t: 'Mensajes', f: [
        ['Fallo de lectura de un bloque exclusivo: el directorio manda [[Fetch|captar]] al dueño, responde con el dato y añade al nodo.', 'L5_2 · 14'],
        ['Fallo de escritura de un bloque compartido: manda [[Invalidate|invalidar]] a los que comparten y responde con el dato.', 'L5_2 · 14'],
        ['Fallo de escritura de un bloque exclusivo: manda [[Fetch/invalidate|fetch invalidate|captar/invalidar]] al dueño.', 'L5_2 · 14'],
        ['La respuesta con el dato se llama [[Data value reply|data reply|respuesta dato]].', 'L5_2 · 14'],
        ['Cuando el dueño reemplaza el bloque hay una [[post-escritura|data write-back|write back]] y el directorio vuelve a U con la lista vacía.', 'L5_2 · 16']], extra: verSim('directorio', 'Seguir los mensajes paso a paso') }] },

    { t: 'MESI, MOESI y compartición falsa', pdf: 'L5_2', idea: 'Las extensiones de MSI ahorran mensajes o escrituras en memoria. Y los bloques grandes traen fallos que no se deben a compartir datos.', bloques: [
      { t: 'Extensiones', f: [
        ['**MESI** añade [[Exclusive|exclusivo|E]]: bloque limpio en una sola caché.', 'L5_2 · 17'],
        ['Desde E se puede escribir y pasar a M sin [[invalidar]].', 'L5_2 · 17'],
        ['**MESIF** añade [[Forward|F]]: dice qué caché responde, para no tener respuestas repetidas.', 'L5_2 · 17'],
        ['**MOESI** añade [[Owned|O]]: se comparte un bloque modificado sin haberlo escrito en memoria.', 'L5_2 · 17'],
        ['MESIF se usa en el [[Intel]] Core i9 y MOESI en el AMD Opteron.', 'L5_2 · 17']] },
      { t: 'Fallos de coherencia', f: [
        ['La coherencia añade fallos que no habría con un solo [[procesador]].', 'L5_2 · 18'],
        ['**Compartición verdadera**: varios usan el [[mismo]] dato y al menos uno lo escribe.', 'L5_2 · 18'],
        ['**Compartición falsa**: escriben [[palabras|variables|datos]] distintas que caen en el mismo bloque.', 'L5_2 · 18'],
        ['Se reduce con alineación, relleno ([[padding]]) y un buen reparto de los datos.', 'L5_2 · 18']],
        extra: () => h('div', h('pre', 'struct { int a; int b; } c;               // a y b comparten bloque\nstruct { alignas(64) int a, b; } d;       // cada una en su línea'), verSim('msi', 'Comparar mismo bloque y bloques distintos')()) }] },

    { t: 'Consistencia secuencial', pdf: 'L5_3', idea: 'La coherencia habla de una dirección. La consistencia dice en qué orden se ven los accesos a direcciones distintas. El modelo más estricto es el secuencial.', bloques: [
      { t: 'Qué es un modelo de consistencia', f: [
        ['El programador piensa en accesos atómicos y en orden de [[programa]].', 'L5_3 · 2'],
        ['El compilador y el hardware no siempre respetan ese orden: búfer de [[escritura]], ejecución fuera de orden.', 'L5_3 · 2'],
        ['La **coherencia** regula una [[única|sola|misma]] dirección.', 'L5_3 · 3'],
        ['La **consistencia** relaciona [[direcciones]] diferentes.', 'L5_3 · 3'],
        ['Un sistema puede ser coherente y a la vez tener un modelo de consistencia [[relajado]].', 'L5_3 · 3']] },
      { t: 'El ejemplo de la bandera', f: [
        ['P1 escribe A y después flag; sin garantías, P2 puede ver flag a 1 e imprimir el valor [[antiguo|viejo|anterior]] de A.', 'L5_3 · 5'],
        ['Pasa, por ejemplo, si A da fallo de caché y [[flag]] da acierto.', 'L5_3 · 5']], extra: codigo('P1                 P2\nA = 66;            while (flag == 0) {}\nflag = 1;          print A;') },
      { t: 'Definición (Lamport)', f: [
        ['El resultado es como si todas las operaciones se ejecutaran en algún orden [[secuencial]] único.', 'L5_3 · 6'],
        ['Las operaciones de cada procesador aparecen en el orden de su [[programa]].', 'L5_3 · 6'],
        ['Se puede imaginar un [[conmutador]] que da la memoria a un procesador cada vez, al azar.', 'L5_3 · 7'],
        ['Basta con coherencia y con esperar a que cada acceso se [[complete|termine]] antes de emitir el siguiente.', 'L5_3 · 8'],
        ['Una escritura se completa cuando el nuevo valor es visible para [[todos]].', 'L5_3 · 8'],
        ['Con el ejemplo de la bandera, P2 solo puede imprimir [[66]].', 'L5_3 · 9']] },
      { t: 'Atomicidad de las escrituras', f: [
        ['Con tres procesadores en NUMA, sin escrituras [[atómicas]] P3 podría leer X = 0.', 'L5_3 · 10'],
        ['A=flag=0. Si P1 escribe A y flag y P2 lee flag y luego A, el resultado (1, [[0]]) es imposible.', 'L5_3 · 12']], extra: verSim('consistencia', 'Enumerar todos los intercalados') },
      { t: 'El precio', f: [
        ['Los búferes de escritura, el fuera de orden y los fallos solapados pueden [[romper|infringir|violar]] el orden secuencial.', 'L5_3 · 13'],
        ['Exigirlo limita muchas [[optimizaciones]] del procesador y del compilador.', 'L5_3 · 13']] }] },

    { t: 'Modelos relajados', pdf: 'L5_3', idea: 'Se permite cambiar algunos órdenes para ganar velocidad. Cuando importa, el programa lo pide con una primitiva.', bloques: [
      { t: 'La notación', f: [
        ['X → Y significa que X debe [[completarse|terminar|completar]] antes de que se haga Y.', 'L5_3 · 15'],
        ['La consistencia secuencial mantiene los cuatro órdenes: W→R, W→W, R→R y [[R→W|read write|read→write]].', 'L5_3 · 15']] },
      { t: 'Processor consistency (Goodman)', f: [
        ['Se relaja [[W→R|write→read|write read|w r]]: una lectura puede acabar antes que una escritura anterior a otra dirección.', 'L5_3 · 16'],
        ['Es lo que pasa cuando la escritura espera en un [[búfer|buffer]] y la lectura se resuelve desde la caché.', 'L5_3 · 16'],
        ['Con dos hilos que escriben una dirección y leen la del otro, los dos pueden leer [[0]].', 'L5_3 · 18'],
        ['Si cada hilo lee la dirección que acaba de escribir, [[no]] puede leer el valor antiguo.', 'L5_3 · 20']],
        ojo: ['Las diapositivas 18 y 20 llaman r1 a lo que leen los hilos. Lo leído está en [[r2]] y r4.', 'L5_3 · 18'] },
      { t: 'Weak consistency (Dubois)', f: [
        ['Solo se garantiza el orden en los puntos de [[sincronización]], marcados con SYNC.', 'L5_3 · 21'],
        ['Entre dos SYNC los accesos pueden ir en [[cualquier]] orden, si no hay dependencias.', 'L5_3 · 21'],
        ['Poner SYNC tras cada acceso se comporta como la consistencia [[secuencial]].', 'L5_3 · 22'],
        ['El grado de relajación lo decide el [[programador]].', 'L5_3 · 22']] },
      { t: 'Release consistency (Gharachorloo)', f: [
        ['**ACQUIRE** es una lectura que da acceso; se puede reordenar con las instrucciones [[anteriores|previas]].', 'L5_3 · 23'],
        ['**RELEASE** es una escritura que libera; se puede reordenar con las instrucciones [[siguientes|posteriores]].', 'L5_3 · 23'],
        ['Se relajan los [[cuatro|4]] órdenes.', 'L5_3 · 23'],
        ['En el ejemplo, ACQUIRE puede cruzarse con lo de antes y RELEASE con lo de [[después|detrás]].', 'L5_3 · 24']],
        extra: tabla(['Modelo', 'Qué se puede cambiar de orden', 'Para forzar el orden'], [['Secuencial', 'nada', '—'], ['Processor', 'W→R', 'SYNC'], ['Weak', 'los cuatro', 'SYNC'], ['Release', 'los cuatro', 'ACQUIRE y RELEASE']]) },
      { t: 'En hardware (visto solo en examen)', f: [
        ['En orden débil, una sincronización espera a que terminen todas las operaciones de datos [[anteriores|previas]].', 'Enero 2026 · C5'],
        ['Las operaciones posteriores esperan a que termine la [[sincronización]].', 'Enero 2026 · C5'],
        ['Las sincronizaciones se hacen entre sí en orden de [[programa]].', 'Enero 2026 · C5'],
        ['Se puede hacer con un [[contador]]: sube al emitir un acceso y baja al completarse.', 'Enero 2026 · C5']] }] },

    { t: 'Primitivas atómicas', pdf: 'L5_4', idea: 'La sincronización se construye sobre instrucciones que leen y escriben sin que nadie se cuele en medio.', bloques: [
      { t: 'Leer, modificar y escribir', f: [
        ['En memoria compartida la ubicación de los datos es [[transparente]] y se programa como con un solo procesador.', 'L5_4 · 2'],
        ['Una operación de [[lectura-modificación-escritura|read modify write|rmw]] hace las tres cosas como una sola acción.', 'L5_4 · 3'],
        ['Con ellas se hacen la exclusión [[mutua]] y los contadores concurrentes.', 'L5_4 · 3'],
        ['En x86 el prefijo [[LOCK]] vuelve atómicas algunas instrucciones.', 'L5_4 · 4'],
        ['MIPS, PowerPC y Alpha usan la pareja [[LL/SC|LL SC|load-locked/store-conditional]].', 'L5_4 · 4']],
        ojo: ['La diapositiva 4 dice que LOCK vale para «cualquier» acceso. En el manual de Intel solo vale para una lista de instrucciones de [[leer-modificar-escribir|rmw|lectura-modificación-escritura]].', 'L5_4 · 4'] },
      { t: 'Las primitivas', f: [
        ['**Test-and-set** devuelve el valor anterior y escribe el que significa [[ocupado|1]].', 'L5_4 · 5'],
        ['**Swap** intercambia un [[registro]] con una posición de memoria.', 'L5_4 · 6'],
        ['Swap es más general que t&s: el valor que escribe no tiene que ser [[1|uno|fijo]].', 'L5_4 · 6'],
        ['**Fetch-and-op** devuelve el valor [[anterior|antiguo|viejo|previo]] y guarda el resultado de operar.', 'L5_4 · 7'],
        ['**LL** carga y crea un vínculo; **SC** solo escribe si nadie ha [[modificado|escrito]] la posición.', 'L5_4 · 8'],
        ['SC devuelve éxito o [[fracaso|fallo]], y el software repite si falla.', 'L5_4 · 8']],
        extra: codigo('lock:  t&s   r1, cerrojo        lock:  mv    r1, 1\n       bnz   r1, lock                  xchg  r1, cerrojo\n                                       bnz   r1, lock') }] },

    { t: 'Cerrojos', pdf: 'L5_4', idea: 'Un cerrojo da exclusión mutua. Lo que cambia entre versiones es el tráfico que generan los que esperan y el orden en que entran.', bloques: [
      { t: 'Partes', f: [
        ['lock intenta adquirir y unlock libera; entre los dos está la sección [[crítica]].', 'L5_4 · 9'],
        ['Solo puede hacer unlock el hilo que [[adquirió|tiene|posee]] el cerrojo.', 'L5_4 · 9'],
        ['Hay tres componentes: adquisición, [[espera]] y liberación.', 'L5_4 · 10'],
        ['En espera con [[bloqueo]] el proceso se suspende y deja el procesador.', 'L5_4 · 11'],
        ['En espera [[activa|spin|spinlock]] se consulta la variable una y otra vez.', 'L5_4 · 11'],
        ['La espera activa conviene si replanificar cuesta [[más|mas]] que el tiempo de espera.', 'L5_4 · 11'],
        ['La liberación suele ser un almacenamiento [[atómico]].', 'L5_4 · 12']] },
      { t: 'Implementaciones', f: [
        ['Con lw y sw normales [[no]] hay exclusión mutua.', 'L5_4 · 13'],
        ['El cerrojo con t&s genera mucho [[tráfico]] de coherencia.', 'L5_4 · 14'],
        ['**Test and test-and-set** espera leyendo y solo hace t&s cuando ve el cerrojo [[libre|0]].', 'L5_4 · 15'],
        ['Con **backoff** se espera un tiempo antes de [[reintentar|volver a intentar]].', 'L5_4 · 16'],
        ['El retardo exponencial puede causar [[hambruna|inanición]]: los recién llegados esperan menos.', 'L5_4 · 16'],
        ['Aun así, el retardo [[exponencial]] da los mejores resultados en la práctica.', 'L5_4 · 16'],
        ['Con LL/SC, el SC falla si otro procesador ha [[escrito|modificado]] desde el LL.', 'L5_4 · 17']] },
      { t: 'Cuánto tráfico', f: [
        ['Con invalidación, repetir t&s en la línea propia en M no genera [[tráfico|mensajes]].', 'E5_4 · ej. 1'],
        ['Con tres hilos, los dos que esperan se [[invalidan]] uno a otro en cada intento.', 'E5_4 · ej. 1'],
        ['Con actualización, cada t&s que falla manda una [[actualización]].', 'E5_4 · ej. 1'],
        ['Con T&T&S los que esperan leen en estado [[S|compartido|shared]] y no molestan.', 'E5_4 · ej. 2']], extra: verSim('cerrojos', 'Contar bytes paso a paso') },
      { t: 'Orden de llegada', f: [
        ['Los cerrojos simples no dicen quién entra, y un hilo puede sufrir [[inanición|hambruna]].', 'L5_4 · 18'],
        ['El **ticket lock** usa dos contadores: adquisición y [[liberación]].', 'L5_4 · 19'],
        ['Cada hilo coge su etiqueta y espera a que el contador de liberación [[coincida|sea igual|iguale]].', 'L5_4 · 19'],
        ['Así se entra en orden [[FIFO|de llegada]].', 'L5_4 · 19'],
        ['Todos esperan sobre la [[misma]] variable.', 'L5_4 · 19'],
        ['En los cerrojos en **cola**, cada hilo espera en una variable [[propia]] y al salir solo se avisa al siguiente.', 'L5_4 · 20']],
        extra: codigo('lock:   mia = adq.fetch_add(1);\n        while (lib.load() != mia) {}\nunlock: lib.fetch_add(1);') }] },

    { t: 'Barreras', pdf: 'L5_5', idea: 'Nadie pasa hasta que han llegado todos. El problema aparece al reutilizar la misma barrera dentro de un bucle.', bloques: [
      { t: 'Qué son', f: [
        ['Una barrera hace que cada hilo [[espere]] hasta que llegue todo el grupo.', 'L5_5 · 2'],
        ['Se hacen con hardware, cerrojos, contadores e instrucciones [[atómicas]].', 'L5_5 · 3'],
        ['Las de hardware son útiles cuando las barreras son globales y [[frecuentes]].', 'L5_5 · 3'],
        ['En software hay tres: simple, con inversión de sentido y en [[árbol]].', 'L5_5 · 3']] },
      { t: 'Barrera simple', f: [
        ['El primero que llega pone flag a [[0]].', 'L5_5 · 4'],
        ['El [[último]] pone el contador a 0 y flag a 1.', 'L5_5 · 4'],
        ['Si se reutiliza, un hilo rápido puede poner flag a 0 antes de que un hilo [[lento]] haya visto el 1.', 'L5_5 · 4']],
        ojo: ['Las diapositivas comparan con np. contador++ devuelve de 0 a np − 1, así que hay que comparar con [[np-1|np − 1|np - 1]].', 'L5_5 · 4'],
        extra: codigo('lock(c);\nif (contador == 0) flag = 0;\nmio = contador++;\nunlock(c);\nif (mio == np - 1) { contador = 0; flag = 1; }\nelse while (flag == 0) {}') },
      { t: 'Con inversión de sentido', f: [
        ['Cada hilo invierte su [[flag_local|flag local|bandera local]] en cada llamada.', 'L5_5 · 5'],
        ['El último copia su flag_local en la [[bandera|flag|barrera.flag]] compartida.', 'L5_5 · 5'],
        ['Los demás esperan hasta que la bandera [[coincida|sea igual|iguale]] con la suya.', 'L5_5 · 5'],
        ['Ya no hay que [[reiniciar|borrar]] la bandera al empezar, y la barrera se puede reutilizar.', 'L5_5 · 5']], extra: verSim('barreras', 'Ver cómo se atasca la simple') },
      { t: 'En árbol', f: [
        ['Las barreras centralizadas no [[escalan]]: todos tocan las mismas variables.', 'L5_5 · 6'],
        ['En árbol, los grupos avisan a nodos intermedios hasta la [[raíz]].', 'L5_5 · 6'],
        ['La liberación baja desde la raíz hasta las [[hojas]].', 'L5_5 · 6'],
        ['Es útil en multiprocesadores grandes y en sistemas [[NUMA]].', 'L5_5 · 6']] }] },

    { t: 'Atómicos y relaciones de orden', pdf: 'L5_5', idea: 'Las operaciones atómicas no solo son indivisibles: también ordenan. De ahí salen sincroniza-con y ocurre-antes.', bloques: [
      { t: 'Tipos atómicos', f: [
        ['Con mecanismos de sincronización hay exclusión mutua, pero cuestan llamadas al [[sistema operativo|sistema]].', 'L5_5 · 7'],
        ['Las operaciones atómicas usan primitivas [[hardware]] y no llaman al sistema.', 'L5_5 · 7'],
        ['En C11, atomic_bool es un booleano atómico; se usa con atomic_load y [[atomic_store]].', 'L5_5 · 8'],
        ['Las relaciones de ordenación están en C, C++, Rust, [[Java]], Go y C#.', 'L5_5 · 9']] },
      { t: 'Sincroniza-con', f: [
        ['Lleva la visibilidad de un hilo [[productor]] a un hilo consumidor.', 'L5_5 · 10'],
        ['Una escritura atómica sincroniza-con la lectura de otro hilo que [[lee]] el valor que escribió.', 'L5_5 · 10'],
        ['También si lee lo que el mismo hilo escribió [[después|a continuación]] en esa variable.', 'L5_5 · 10'],
        ['También si lee el final de una cadena de operaciones [[read-modify-write|rmw|leer-modificar-escribir]].', 'L5_5 · 10']] },
      { t: 'Ocurre-antes', f: [
        ['Si A ocurre-antes que B, B debe ver los [[efectos]] de A.', 'L5_5 · 11'],
        ['En un hilo es el orden de las [[sentencias|instrucciones]].', 'L5_5 · 11'],
        ['Entre hilos hace falta un sincroniza-con o una [[cadena]] de ocurre-antes y sincroniza-con.', 'L5_5 · 11'],
        ['En el ejemplo del escritor y el lector, v = 10 ocurre-antes que el [[printf|print|imprimir]].', 'L5_5 · 12']],
        extra: codigo('atomic_bool f = false;  int v;\nescritor:  v = 10;\n           atomic_store(&f, true);\nlector:    while (!atomic_load(&f)) {}\n           printf("%d\\n", v);       // 10') },
      { t: 'Carreras de datos', f: [
        ['Dos hilos acceden a una variable normal, uno escribe y no hay ocurre-antes: es una [[carrera de datos|data race|carrera]].', 'Enero 2026 · C13'],
        ['Un programa con carrera tiene comportamiento [[no definido|indefinido]].', 'Enero 2026 · C13'],
        ['Cambiar los órdenes a seq_cst [[no]] arregla una escritura hecha después de publicar.', 'Enero 2026 · C13']], extra: verSim('ocurre', 'Dibujar el grafo de un programa') }] },

    { t: 'Órdenes de memoria de C++', pdf: 'Exámenes', idea: 'Las diapositivas no explican memory_order, pero los cuatro exámenes preguntan por atómicos y varios piden elegir órdenes. Visto solo en examen.', bloques: [
      { t: 'Los órdenes (visto solo en examen)', f: [
        ['**relaxed**: la operación es atómica pero no crea [[sincroniza-con|sincronizacion|sincroniza con]].', 'Enero 2025 · P5'],
        ['Una escritura **release** sincroniza con una lectura [[acquire|de adquisición|adquisición]] que lee su valor.', 'Junio 2025 · C5'],
        ['**seq_cst** es el orden por [[defecto]] y añade un orden total entre esas operaciones.', 'Enero 2025 · P5'],
        ['Para pasar datos entre hilos basta release al escribir la bandera y [[acquire]] al leerla.', 'Junio 2025 · P4'],
        ['Los datos que viajan detrás de la bandera pueden ser [[relaxed|relajados]] si son atómicos.', 'Junio 2025 · P4']] },
      { t: 'Spinlock con atomic_flag (visto solo en examen)', f: [
        ['lock hace test_and_set con [[acquire]].', 'Enero 2026 · C12'],
        ['unlock hace clear con [[release]].', 'Enero 2026 · C12'],
        ['Con clear relajado no habría sincroniza-con entre quien sale y quien [[entra]].', 'Enero 2026 · C12'],
        ['Se puede esperar leyendo con test relajado, como en [[T&T&S|test and test and set|ttas]].', 'Enero 2025 · C6'],
        ['wait duerme al hilo y notify_one [[despierta]] a uno de los que esperan.', 'Enero 2026 · C12'],
        ['Todo con seq_cst sigue siendo correcto, aunque menos [[eficiente]].', 'Enero 2026 · C12']],
        extra: codigo('while (f.test_and_set(std::memory_order_acquire))\n  while (f.test(std::memory_order_relaxed)) {}\n// sección crítica\nf.clear(std::memory_order_release);') },
      { t: 'Con un entero (visto solo en examen)', f: [
        ['fetch_or(1) pone el cerrojo a 1 y devuelve el valor [[anterior|antiguo|previo]].', 'Junio 2026 · C13'],
        ['El bucle repite mientras ese valor sea [[1|distinto de 0|no cero]].', 'Junio 2026 · C13'],
        ['unlock hace store([[0]]).', 'Junio 2026 · C13']] }] },
  ];
})(globalThis);
