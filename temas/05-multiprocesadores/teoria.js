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
        ['Exprimir el paralelismo de [[instrucción|instrucciones]] rinde cada vez menos: cuesta mucha área y energía.', 'L5_1 · 2'],
        ['Con más núcleos corren más flujos a la vez, pero solo si el [[software|programa|código]] tiene trabajo paralelo que darles.', 'L5_1 · 2'],
        ['Los servidores atienden muchas peticiones [[concurrentes|simultáneas|simultaneas|a la vez|paralelas]] con alta disponibilidad.', 'L5_1 · 2']] },
      { t: 'Las tres clases', f: [
        ['Un **CMP** integra los procesadores en un solo [[chip|circuito integrado|circuito]] y se comunica por caché compartida y buses del chip.', 'L5_1 · 3'],
        ['Un **multiprocesador** tiene memoria [[compartida|común|global]] y se comunica por el bus del sistema o por una red.', 'L5_1 · 3'],
        ['Un **multicomputador** tiene memoria distribuida y se comunica por [[paso de mensajes|mensajes|envío de mensajes|pasos de mensajes]].', 'L5_1 · 3'],
        ['En un multicomputador hay un [[sistema operativo|SO|sistema]] por nodo.', 'L5_1 · 3'],
        ['Del CMP al multicomputador el acoplamiento es cada vez más [[débil|flojo|suelto|bajo|laxo]].', 'L5_1 · 3']],
        extra: tabla(['', 'CMP', 'Multiprocesador', 'Multicomputador'], [['Memoria', 'compartida', 'compartida', 'distribuida'], ['Se comunica por', 'caché compartida, buses del chip', 'bus o red', 'mensajes'], ['Sistema operativo', 'uno', 'uno o varios', 'uno por nodo'], ['Acoplamiento', 'muy fuerte', 'fuerte', 'débil']]) },
      { t: 'Cómo se usa', f: [
        ['Los hilos de un multiprocesador se comunican con cargas y almacenamientos ordinarios, pero necesitan [[sincronización|mecanismos de sincronización|sincronizarse]].', 'L5_1 · 5'],
        ['Que la memoria sea compartida es cosa [[lógica|virtual]]: físicamente puede estar en sitios distintos.', 'L5_1 · 5'],
        ['Para ocupar n procesadores hacen falta al menos [[n|n hilos]] hilos o procesos con trabajo.', 'L5_1 · 7'],
        ['Cada trozo de trabajo tiene que ser grande para amortizar lo que cuesta lanzarlo y coordinarlo: es la [[granularidad|grano|tamaño de grano]].', 'L5_1 · 7'],
        ['[[OpenMP|open mp]] convierte iteraciones de bucles en trabajo paralelo cuando las dependencias lo permiten.', 'L5_1 · 7']] }] },

    { t: 'UMA, NUMA y las cachés', pdf: 'L5_1', idea: 'La diferencia es si todos los accesos a memoria tardan lo mismo. En los dos casos cada procesador tiene su caché privada.', bloques: [
      { t: 'SMP y DSM', f: [
        ['En un **SMP** la memoria está en un [[único|solo|mismo|una]] nodo.', 'L5_1 · 10'],
        ['Su modelo es **UMA**: la latencia de acceso a memoria es la [[misma|igual|idéntica|uniforme|la misma]] para todos.', 'L5_1 · 10'],
        ['Si además las cachés son coherentes se llama [[CC-UMA|ccUMA|cache coherent UMA|UMA con coherencia|UMA coherente]].', 'L5_1 · 10'],
        ['En un **DSM** la memoria está repartida en [[varios|múltiples|muchos|distintos|diferentes]] nodos.', 'L5_1 · 12'],
        ['Su modelo es [[NUMA|non uniform memory access]]: la latencia depende de dónde esté el dato.', 'L5_1 · 12']],
        ojo: ['Las diapositivas 12 y 13 escriben «(UMA)» junto a Non-Uniform Memory Access. Es [[NUMA|non uniform memory access]].', 'L5_1 · 12'] },
      { t: 'Las cachés', f: [
        ['La caché [[privada|propia|local]] de cada procesador reduce la latencia de sus accesos frecuentes.', 'L5_1 · 14'],
        ['Una caché [[compartida|común|global]] facilita intercambiar datos y descarga la memoria principal.', 'L5_1 · 14'],
        ['La [[interconexión|red|red de interconexión|bus]] arbitra las peticiones concurrentes.', 'L5_1 · 14']] }] },

    { t: 'Coherencia: el problema', pdf: 'L5_1', idea: 'Al haber copias de un mismo dato en varias cachés, una escritura puede dejar las demás anticuadas. La coherencia lo evita.', bloques: [
      { t: 'De dónde sale', f: [
        ['Los datos [[privados|locales]] no necesitan coordinación con otras cachés.', 'L5_1 · 15'],
        ['Los datos compartidos se [[replican|copian|duplican|replica|copia]], y eso baja la latencia y la contención.', 'L5_1 · 15'],
        ['Tras una escritura, algunas copias pueden quedar [[obsoletas|anticuadas|desfasadas|desactualizadas|antiguas|viejas|inválidas]].', 'L5_1 · 15'],
        ['Sin coherencia, un hilo puede seguir leyendo de su caché el valor [[antiguo|viejo|anterior|obsoleto|desactualizado|anticuado|antigua|vieja]] aunque la memoria ya tenga el nuevo.', 'L5_1 · 16'],
        ['La pregunta que responde la coherencia es qué [[valor|dato]] puede salir al leer.', 'L5_1 · 17']] },
      { t: 'Qué aporta la caché', f: [
        ['La [[migración|migrar]] acerca un bloque a la caché de quien lo usa.', 'L5_1 · 18'],
        ['Gracias a la [[replicación|copia]], varios procesadores leen a la vez cada uno de su copia.', 'L5_1 · 18'],
        ['El [[hardware|hw|soporte hardware]] hace todo esto de forma transparente para el software.', 'L5_1 · 18']] },
      { t: 'Las tres condiciones', f: [
        ['**Orden de programa**: un procesador que escribe X y luego lee X ve [[su|su propio|el suyo|ese|ese mismo]] valor, si nadie escribe en medio.', 'L5_1 · 19'],
        ['**Visibilidad**: si pasa bastante tiempo desde que otro escribió y la lectura es [[posterior|tardía|tarde|separada|espaciada|después]], se ve lo nuevo.', 'L5_1 · 19'],
        ['**Serialización**: todos ven las escrituras a una misma posición en el mismo [[orden|secuencia]].', 'L5_1 · 19'],
        ['Las condiciones se aplican por [[dirección|posición|posición de memoria|variable|dirección de memoria]] de memoria.', 'L5_1 · 19']] }] },

    { t: 'Espionaje y directorio', pdf: 'L5_1', idea: 'Hay dos familias de protocolos: o todas las cachés miran el bus, o un directorio sabe quién tiene cada bloque. Y dos políticas al escribir: invalidar o actualizar.', bloques: [
      { t: 'Dos familias', f: [
        ['En **espionaje**, cada caché [[observa|mira|escucha|espía|vigila|monitoriza|monitorea]] el bus y ajusta el estado de sus propias líneas.', 'L5_1 · 20'],
        ['En **directorio** se apunta qué [[nodos|cachés|procesadores]] tienen cada bloque y se mandan mensajes solo a ellos.', 'L5_1 · 20'],
        ['El espionaje pide un bus que permita [[multidifusión|difusión|broadcast|multicast]].', 'L5_1 · 20'],
        ['El directorio [[escala|es escalable|escalabilidad]] mejor: sirve para redes con muchos nodos.', 'L5_1 · 20'],
        ['En un SMP el directorio está centralizado; en un DSM se [[distribuye|reparte|distribuido|repartido|descentraliza|distribuir]].', 'L5_1 · 20']] },
      { t: 'Invalidar o actualizar', f: [
        ['Con **invalidación**, quien escribe marca las demás copias como [[no válidas|inválidas|invalidas|no validas|invalid]].', 'L5_1 · 21'],
        ['Con **actualización**, la escritura se envía a todas las [[copias|cachés]].', 'L5_1 · 21'],
        ['La mayoría de las máquinas usa [[invalidación|write invalidate|invalidar]].', 'L5_1 · 22'],
        ['Solo actualizar no se suele usar porque genera mucho [[tráfico|mensajes|ancho de banda|transacciones]].', 'L5_1 · 22'],
        ['Algunas empiezan actualizando y pasan a invalidar si el tráfico [[crece|aumenta|sube|es alto|se dispara|supera un umbral]].', 'L5_1 · 22']] },
      { t: 'El bus', f: [
        ['Para invalidar, quien escribe consigue el bus y anuncia la [[dirección|posición|posición de memoria|variable|dirección de memoria]] afectada.', 'L5_1 · 23'],
        ['El bus [[serializa|ordena|arbitra|secuencia]] las peticiones: dos escrituras en conflicto no terminan a la vez.', 'L5_1 · 23']] },
      { t: 'Cuál gana', f: [
        ['Si productor y consumidor se alternan, gana la [[actualización|actualizar|write update]].', 'Coherencia 1 · ej. 1'],
        ['Si el productor escribe muchas veces seguidas, gana la [[invalidación|write invalidate|invalidar]]: solo avisa la primera vez.', 'Coherencia 1 · ej. 1']], extra: verSim('trafico', 'Probar con otros costes y patrones') }] },

    { t: 'MSI por espionaje', pdf: 'L5_2', idea: 'Tres estados por línea. Cambian por lo que pide la propia CPU y por lo que se ve en el bus.', bloques: [
      { t: 'Estados', f: [
        ['Cada línea tiene una máquina de estados; con tres estados bastan [[2|dos]] bits.', 'L5_2 · 3'],
        ['**Shared**: copia de solo [[lectura|leer]] que puede estar en más cachés.', 'L5_2 · 3'],
        ['**Modified**: es la [[única|sola]] copia válida y la memoria está anticuada.', 'L5_2 · 3'],
        ['**Invalid**: no hay copia utilizable; cualquier acceso debe [[pedir|traer|obtener|solicitar|captar|cargar|buscar]] el bloque.', 'L5_2 · 3'],
        ['El diagrama de espionaje llama [[Exclusive|exclusivo|exclusiva|E]] al estado que el texto llama Modified.', 'L5_2 · 4']] },
      { t: 'Peticiones de la CPU', f: [
        ['Desde I, una lectura pone en el bus un [[fallo de lectura|read miss|fallo lectura]] y deja la línea en S.', 'L5_2 · 4'],
        ['Desde I, una escritura pone un [[fallo de escritura|write miss|fallo escritura]] y deja la línea en M.', 'L5_2 · 4'],
        ['Escribir con acierto en S pone en el bus una [[invalidación|invalidate|write invalidate|invalidar]].', 'L5_2 · 4'],
        ['Si la línea está en M y hay que reemplazarla, primero se [[escribe|post-escribe|guarda|vuelca|copia|actualiza]] el bloque en memoria.', 'L5_2 · 4'],
        ['Con la línea en M, leer y escribir no genera [[tráfico|mensajes|ancho de banda|transacciones]].', 'L5_2 · 5']] },
      { t: 'Lo que llega del bus', f: [
        ['Una línea en S que ve un fallo de escritura o una invalidación pasa a [[I|invalid|inválido|invalida|inválida|invalidado]].', 'L5_2 · 4'],
        ['Una línea en M que ve un fallo de lectura escribe el bloque y pasa a [[S|shared|compartido|compartida]].', 'L5_2 · 4'],
        ['Una línea en M que ve un fallo de escritura escribe el bloque y pasa a [[I|invalid|inválido|invalida|inválida|invalidado]].', 'L5_2 · 4'],
        ['En esos dos casos la caché [[aborta|cancela|anula|interrumpe|abortar|cancelar]] la lectura de memoria, porque tiene la versión más reciente.', 'L5_2 · 6'],
        ['Mientras un bloque es exclusivo hay un único [[propietario|dueño|propietaria]].', 'L5_2 · 6']] },
      { t: 'Límite', f: [
        ['El espionaje exige que [[todas|todos|todas las]] las cachés vean las transacciones, y eso pide un bus común.', 'L5_2 · 7'],
        ['Se difunde ante fallos y escrituras de bloques compartibles, aunque participen [[pocas|pocos]] cachés.', 'L5_2 · 7']], extra: verSim('msi', 'Ver las transiciones paso a paso') }] },

    { t: 'Protocolo de directorio', pdf: 'L5_2', idea: 'Una tabla guarda, para cada bloque, su estado y quién lo tiene. Los mensajes van solo a los implicados.', bloques: [
      { t: 'Qué hace el directorio', f: [
        ['El directorio registra el estado del bloque y los nodos que tienen [[copia|copias]].', 'L5_2 · 9'],
        ['En los DSM se distribuye junto a la [[memoria|memoria principal]] para que no sea un cuello de botella.', 'L5_2 · 9'],
        ['Una escritura invalida solo las cachés que [[comparten|tienen|poseen|contienen]] el bloque.', 'L5_2 · 10'],
        ['La caché [[consulta|pregunta|pide|contacta|avisa]] al directorio cuando necesita datos o permiso.', 'L5_2 · 10'],
        ['Un directorio centralizado puede saturarse en capacidad, ancho de banda y [[latencia|retardo|tiempo de acceso]].', 'L5_2 · 11'],
        ['Cada dirección tiene un nodo de [[origen|home|casa|residencia|base]], así que las peticiones se reparten.', 'L5_2 · 11'],
        ['Repartirlo aumenta el ancho de banda total. A cambio, el protocolo se complica y algunos accesos tienen más [[latencia|retardo|tiempo de acceso]].', 'L5_2 · 13']] },
      { t: 'Estados del directorio', f: [
        ['**No cacheado** (U): ninguna caché lo tiene y la [[memoria|memoria principal]] está al día.', 'L5_2 · 15'],
        ['**Compartido** (S): nadie ha cambiado su copia, así que lo que hay en memoria es [[válida|válido|correcta|actualizada|al día]].', 'L5_2 · 15'],
        ['**Exclusivo** (E): una sola caché es [[propietaria|dueña|propietario|dueño|única]] y la memoria puede estar anticuada.', 'L5_2 · 15'],
        ['La entrada guarda un conjunto o [[mapa de bits|vector de bits|bitmap|bit vector|máscara de bits]] con los nodos.', 'L5_2 · 15']] },
      { t: 'Mensajes', f: [
        ['Fallo de lectura de un bloque exclusivo: el directorio manda [[Fetch|captar|captación]] al dueño, responde con el dato y añade al nodo.', 'L5_2 · 14'],
        ['Fallo de escritura de un bloque compartido: manda [[Invalidate|invalidar|invalidación]] a los que comparten y responde con el dato.', 'L5_2 · 14'],
        ['Fallo de escritura de un bloque exclusivo: manda [[Fetch/invalidate|fetch invalidate|captar/invalidar|captar e invalidar|fetch e invalidar]] al dueño.', 'L5_2 · 14'],
        ['La respuesta con el dato se llama [[Data value reply|data reply|respuesta dato|respuesta con el dato|respuesta de dato|data value]].', 'L5_2 · 14'],
        ['Cuando el dueño reemplaza el bloque hay una [[post-escritura|data write-back|write back|postescritura|write-back]] y el directorio vuelve a U con la lista vacía.', 'L5_2 · 16']], extra: verSim('directorio', 'Seguir los mensajes paso a paso') }] },

    { t: 'MESI, MOESI y compartición falsa', pdf: 'L5_2', idea: 'Las extensiones de MSI ahorran mensajes o escrituras en memoria. Y los bloques grandes traen fallos que no se deben a compartir datos.', bloques: [
      { t: 'Extensiones', f: [
        ['**MESI** añade [[Exclusive|exclusivo|E|exclusiva]]: bloque limpio en una sola caché.', 'L5_2 · 17'],
        ['Desde E se puede escribir y pasar a M sin [[invalidar|invalidación|mandar invalidaciones|avisar a nadie]].', 'L5_2 · 17'],
        ['**MESIF** añade [[Forward|F]]: dice qué caché responde, para no tener respuestas repetidas.', 'L5_2 · 17'],
        ['**MOESI** añade [[Owned|O]]: se comparte un bloque modificado sin haberlo escrito en memoria.', 'L5_2 · 17'],
        ['MESIF se usa en el [[Intel]] Core i9 y MOESI en el AMD Opteron.', 'L5_2 · 17']] },
      { t: 'Fallos de coherencia', f: [
        ['La coherencia añade fallos que no habría con un solo [[procesador|núcleo|hilo|CPU]].', 'L5_2 · 18'],
        ['**Compartición verdadera**: hay un [[mismo|misma]] dato en juego entre varios, y alguien lo modifica.', 'L5_2 · 18'],
        ['**Compartición falsa**: escriben [[palabras|variables|datos|posiciones]] distintas que caen en el mismo bloque.', 'L5_2 · 18'],
        ['Se reduce con alineación, relleno ([[padding]]) y un buen reparto de los datos.', 'L5_2 · 18']],
        extra: () => h('div', h('pre', 'struct { int a; int b; } c;               // a y b comparten bloque\nstruct { alignas(64) int a, b; } d;       // cada una en su línea'), verSim('msi', 'Comparar mismo bloque y bloques distintos')()) }] },

    { t: 'Consistencia secuencial', pdf: 'L5_3', idea: 'La coherencia habla de una dirección. La consistencia dice en qué orden se ven los accesos a direcciones distintas. El modelo más estricto es el secuencial.', bloques: [
      { t: 'Qué es un modelo de consistencia', f: [
        ['El programador piensa en accesos atómicos y en orden de [[programa|código]].', 'L5_3 · 2'],
        ['El compilador y el hardware no siempre respetan ese orden: búfer de [[escritura|escrituras]], ejecución fuera de orden.', 'L5_3 · 2'],
        ['La **coherencia** regula una [[única|sola|misma]] dirección.', 'L5_3 · 3'],
        ['La **consistencia** relaciona [[direcciones|posiciones|variables]] diferentes.', 'L5_3 · 3'],
        ['Un sistema puede ser coherente y a la vez tener un modelo de consistencia [[relajado|débil|relajada]].', 'L5_3 · 3']] },
      { t: 'El ejemplo de la bandera', f: [
        ['P1 escribe un dato y luego una bandera. Sin garantías, P2 puede ver la bandera y sacar el valor [[antiguo|viejo|anterior|obsoleto|desactualizado|anticuado|antigua|vieja]] del dato.', 'L5_3 · 5'],
        ['Basta con que el dato falle en caché y la [[flag|bandera]] acierte.', 'L5_3 · 5']], extra: codigo('P1                 P2\ndato = 66;         while (listo == 0) {}\nlisto = 1;         imprimir(dato);') },
      { t: 'Definición (Lamport)', f: [
        ['El resultado es como si todas las operaciones se ejecutaran en algún orden [[secuencial|global|total]] único.', 'L5_3 · 6'],
        ['Las operaciones de cada procesador aparecen en el orden de su [[programa|código]].', 'L5_3 · 6'],
        ['Se puede imaginar un [[conmutador|interruptor|switch]] que da la memoria a un procesador cada vez, al azar.', 'L5_3 · 7'],
        ['Basta con coherencia y con esperar a que cada acceso se [[complete|termine|completa|completara|finalice|acabe|haya completado]] antes de emitir el siguiente.', 'L5_3 · 8'],
        ['Se da por terminada una escritura cuando [[todos|todos los procesadores|todas]] pueden ver ya lo escrito.', 'L5_3 · 8'],
        ['Con el ejemplo de la bandera, P2 solo puede imprimir [[66]].', 'L5_3 · 9']] },
      { t: 'Atomicidad de las escrituras', f: [
        ['Con tres procesadores en NUMA, sin escrituras [[atómicas|atómica]] P3 podría leer X = 0.', 'L5_3 · 10'],
        ['P1 escribe dato y bandera; P2 lee bandera y luego dato. Desde ceros, no puede salir bandera 1 y dato [[0|cero]].', 'L5_3 · 12']], extra: verSim('consistencia', 'Enumerar todos los intercalados') },
      { t: 'El precio', f: [
        ['Los búferes de escritura, el fuera de orden y los fallos solapados pueden [[romper|infringir|violar|incumplir]] el orden secuencial.', 'L5_3 · 13'],
        ['Exigirlo limita muchas [[optimizaciones|mejoras]] del procesador y del compilador.', 'L5_3 · 13']] }] },

    { t: 'Modelos relajados', pdf: 'L5_3', idea: 'Se permite cambiar algunos órdenes para ganar velocidad. Cuando importa, el programa lo pide con una primitiva.', bloques: [
      { t: 'La notación', f: [
        ['La flecha X → Y obliga a [[completarse|terminar|completar|terminarse|acabar|ejecutarse|haber terminado]] X antes de empezar Y.', 'L5_3 · 15'],
        ['La consistencia secuencial mantiene los cuatro órdenes: W→R, W→W, R→R y [[R→W|read write|read→write|r w|lectura escritura|lectura-escritura]].', 'L5_3 · 15']] },
      { t: 'Processor consistency (Goodman)', f: [
        ['Se relaja [[W→R|write→read|write read|w r|escritura lectura|escritura-lectura]]: una lectura puede acabar antes que una escritura anterior a otra dirección.', 'L5_3 · 16'],
        ['Pasa de forma natural con un [[búfer|buffer|búfer de escritura|buffer de escritura]] de escritura: la lectura acierta en caché y no espera.', 'L5_3 · 16'],
        ['Con dos hilos que escriben una dirección y leen la del otro, los dos pueden leer [[0|cero]].', 'L5_3 · 18'],
        ['Si cada hilo lee la dirección que acaba de escribir, [[no|nunca]] puede leer el valor antiguo.', 'L5_3 · 20']],
        ojo: ['Las diapositivas 18 y 20 llaman r1 a lo que leen los hilos. Lo leído está en [[r2]] y r4.', 'L5_3 · 18'] },
      { t: 'Weak consistency (Dubois)', f: [
        ['Solo se garantiza el orden en los puntos de [[sincronización|mecanismos de sincronización|sincronizarse]], marcados con SYNC.', 'L5_3 · 21'],
        ['Entre dos SYNC los accesos pueden ir en [[cualquier|cualquiera]] orden, si no hay dependencias.', 'L5_3 · 21'],
        ['Poner SYNC tras cada acceso se comporta como la consistencia [[secuencial|global|total]].', 'L5_3 · 22'],
        ['El grado de relajación lo decide el [[programador]].', 'L5_3 · 22']] },
      { t: 'Release consistency (Gharachorloo)', f: [
        ['**ACQUIRE** es una lectura para tomar permiso; puede cruzarse con los accesos [[anteriores|previas|previos]].', 'L5_3 · 23'],
        ['**RELEASE** es una escritura para soltarlo; puede cruzarse con los accesos [[siguientes|posteriores]].', 'L5_3 · 23'],
        ['Se relajan los [[cuatro|4]] órdenes.', 'L5_3 · 23'],
        ['En el ejemplo, ACQUIRE puede cruzarse con lo de antes y RELEASE con lo de [[después|detrás|a continuación|luego|más tarde|posteriormente]].', 'L5_3 · 24']],
        extra: tabla(['Modelo', 'Qué se puede cambiar de orden', 'Para forzar el orden'], [['Secuencial', 'nada', '—'], ['Processor', 'W→R', 'SYNC'], ['Weak', 'los cuatro', 'SYNC'], ['Release', 'los cuatro', 'ACQUIRE y RELEASE']]) },
      { t: 'En hardware (visto solo en examen)', f: [
        ['En orden débil, una sincronización espera a que terminen todas las operaciones de datos [[anteriores|previas|previos]].', 'Enero 2026 · C5'],
        ['Las operaciones posteriores esperan a que termine la [[sincronización|mecanismos de sincronización|sincronizarse]].', 'Enero 2026 · C5'],
        ['Las sincronizaciones se hacen entre sí en orden de [[programa|código]].', 'Enero 2026 · C5'],
        ['Se puede hacer con un [[contador]]: sube al emitir un acceso y baja al completarse.', 'Enero 2026 · C5']] }] },

    { t: 'Primitivas atómicas', pdf: 'L5_4', idea: 'La sincronización se construye sobre instrucciones que leen y escriben sin que nadie se cuele en medio.', bloques: [
      { t: 'Leer, modificar y escribir', f: [
        ['Con memoria compartida, dónde está cada dato es [[transparente|indiferente]] para quien programa, casi como con una sola CPU.', 'L5_4 · 2'],
        ['Una operación de [[lectura-modificación-escritura|read modify write|rmw]] hace las tres cosas como una sola acción.', 'L5_4 · 3'],
        ['Con ellas se hacen la exclusión [[mutua]] y los contadores concurrentes.', 'L5_4 · 3'],
        ['En x86 el prefijo [[LOCK]] vuelve atómicas algunas instrucciones.', 'L5_4 · 4'],
        ['MIPS, PowerPC y Alpha usan la pareja [[LL/SC|LL SC|load-locked/store-conditional]].', 'L5_4 · 4']],
        ojo: ['La diapositiva 4 dice que LOCK vale para «cualquier» acceso. En el manual de Intel solo vale para una lista de instrucciones de [[leer-modificar-escribir|rmw|lectura-modificación-escritura]].', 'L5_4 · 4'] },
      { t: 'Las primitivas', f: [
        ['**Test-and-set** devuelve el valor anterior y escribe el que significa [[ocupado|1|cerrado|bloqueado]].', 'L5_4 · 5'],
        ['**Swap** intercambia un [[registro]] con una posición de memoria.', 'L5_4 · 6'],
        ['Swap es más general que t&s: el valor que escribe no tiene que ser [[1|uno|fijo|constante|siempre 1]].', 'L5_4 · 6'],
        ['**Fetch-and-op** devuelve el valor [[anterior|antiguo|viejo|previo]] y guarda el resultado de operar.', 'L5_4 · 7'],
        ['**LL** carga y crea un vínculo; **SC** solo escribe si nadie ha [[modificado|escrito|cambiado]] la posición.', 'L5_4 · 8'],
        ['SC devuelve éxito o [[fracaso|fallo|error]], y el software repite si falla.', 'L5_4 · 8']],
        extra: codigo('// con t&s                     // con swap\nmientras (t&s(m) != 0) {}      r = 1;\n                               hacer intercambiar(r, m);\n                               mientras (r != 0);') }] },

    { t: 'Cerrojos', pdf: 'L5_4', idea: 'Un cerrojo da exclusión mutua. Lo que cambia entre versiones es el tráfico que generan los que esperan y el orden en que entran.', bloques: [
      { t: 'Partes', f: [
        ['lock intenta adquirir y unlock libera; entre los dos está la sección [[crítica|critica]].', 'L5_4 · 9'],
        ['Solo puede hacer unlock el hilo que [[adquirió|tiene|posee|cogió|tomó|adquiere|lo tiene]] el cerrojo.', 'L5_4 · 9'],
        ['Hay tres componentes: adquisición, [[espera|método de espera|de espera]] y liberación.', 'L5_4 · 10'],
        ['En espera con [[bloqueo|suspensión]] el proceso se suspende y deja el procesador.', 'L5_4 · 11'],
        ['En espera [[activa|spin|spinlock|ocupada]] se consulta la variable una y otra vez.', 'L5_4 · 11'],
        ['La espera activa conviene si replanificar cuesta [[más|mas|mayor]] que el tiempo de espera.', 'L5_4 · 11'],
        ['La liberación suele ser un almacenamiento [[atómico|atómica]].', 'L5_4 · 12']] },
      { t: 'Implementaciones', f: [
        ['Con lw y sw normales [[no|nunca]] hay exclusión mutua.', 'L5_4 · 13'],
        ['El cerrojo con t&s genera mucho [[tráfico|mensajes|ancho de banda|transacciones]] de coherencia.', 'L5_4 · 14'],
        ['**Test and test-and-set** espera leyendo y solo hace t&s cuando ve el cerrojo [[libre|0|abierto|a 0]].', 'L5_4 · 15'],
        ['Con **backoff** se espera un tiempo antes de [[reintentar|volver a intentar|intentarlo otra vez|probar otra vez|reintentarlo]].', 'L5_4 · 16'],
        ['El retardo exponencial puede causar [[hambruna|inanición|starvation]]: los recién llegados esperan menos.', 'L5_4 · 16'],
        ['Aun así, en la práctica el que mejor funciona es el retardo [[exponencial]].', 'L5_4 · 16'],
        ['Con LL/SC, el SC falla si otro procesador ha [[escrito|modificado]] desde el LL.', 'L5_4 · 17']] },
      { t: 'Cuánto tráfico', f: [
        ['Con invalidación, repetir t&s en la línea propia en M no genera [[tráfico|mensajes|ancho de banda|transacciones]].', 'E5_4 · ej. 1'],
        ['Con tres hilos, los dos que esperan se [[invalidan|invalida]] uno a otro en cada intento.', 'E5_4 · ej. 1'],
        ['Con actualización, cada t&s que falla manda una [[actualización|actualizar|write update]].', 'E5_4 · ej. 1'],
        ['Con T&T&S los que esperan leen en estado [[S|compartido|shared|compartida]] y no molestan.', 'E5_4 · ej. 2']], extra: verSim('cerrojos', 'Contar bytes paso a paso') },
      { t: 'Orden de llegada', f: [
        ['Los cerrojos simples no dicen quién entra, y un hilo puede sufrir [[inanición|hambruna]].', 'L5_4 · 18'],
        ['El **ticket lock** usa dos contadores: adquisición y [[liberación]].', 'L5_4 · 19'],
        ['Cada hilo coge su etiqueta y espera a que el contador de liberación [[coincida|sea igual|iguale|coincide]].', 'L5_4 · 19'],
        ['Así se entra en orden [[FIFO|de llegada]].', 'L5_4 · 19'],
        ['Todos esperan sobre la [[misma|idéntica|uniforme|la misma]] variable.', 'L5_4 · 19'],
        ['En los cerrojos en **cola**, cada hilo espera en una variable [[propia|distinta|diferente]] y al salir solo se avisa al siguiente.', 'L5_4 · 20']],
        extra: codigo('lock:   mia = adq.fetch_add(1);\n        while (lib.load() != mia) {}\nunlock: lib.fetch_add(1);') }] },

    { t: 'Barreras', pdf: 'L5_5', idea: 'Nadie pasa hasta que han llegado todos. El problema aparece al reutilizar la misma barrera dentro de un bucle.', bloques: [
      { t: 'Qué son', f: [
        ['Una barrera hace que cada hilo [[espere|espera|aguarde]] hasta que llegue todo el grupo.', 'L5_5 · 2'],
        ['Se hacen con hardware, cerrojos, contadores e instrucciones [[atómicas|atómica]].', 'L5_5 · 3'],
        ['Merece la pena hacerlas en hardware si afectan a todos y se usan de forma [[frecuentes|frecuente]].', 'L5_5 · 3'],
        ['En software hay tres: simple, con inversión de sentido y en [[árbol]].', 'L5_5 · 3']] },
      { t: 'Barrera simple', f: [
        ['El primero que llega deja la bandera a [[0|cero]].', 'L5_5 · 4'],
        ['El [[último]] pone el contador a 0 y la bandera a 1.', 'L5_5 · 4'],
        ['Si se reutiliza, un hilo rápido puede borrar la bandera antes de que un hilo [[lento|rezagado]] haya visto el 1.', 'L5_5 · 4']],
        ojo: ['Las diapositivas comparan con np. El incremento devuelve de 0 a np − 1, así que hay que comparar con [[np-1|np − 1|np - 1]].', 'L5_5 · 4'],
        extra: codigo('cerrar(m);\nif (llegados == 0) bandera = 0;\npuesto = llegados++;\nabrir(m);\nif (puesto == np - 1) { llegados = 0; bandera = 1; }\nelse while (bandera == 0) {}') },
      { t: 'Con inversión de sentido', f: [
        ['En cada llamada, cada hilo da la vuelta a su [[sentido|flag_local|flag local|bandera local]].', 'L5_5 · 5'],
        ['El último copia ese sentido en la [[bandera|flag|barrera.flag]] compartida.', 'L5_5 · 5'],
        ['Los demás esperan hasta que la bandera [[coincida|sea igual|iguale|coincide]] con la suya.', 'L5_5 · 5'],
        ['Ya no hay que [[reiniciar|borrar|resetear|poner a 0]] la bandera al empezar, y la barrera se puede reutilizar.', 'L5_5 · 5']], extra: verSim('barreras', 'Ver cómo se atasca la simple') },
      { t: 'En árbol', f: [
        ['Las barreras centralizadas no [[escalan]]: todos tocan las mismas variables.', 'L5_5 · 6'],
        ['En árbol, los grupos avisan a nodos intermedios hasta la [[raíz]].', 'L5_5 · 6'],
        ['La liberación baja desde la raíz hasta las [[hojas]].', 'L5_5 · 6'],
        ['Es útil en multiprocesadores grandes y en sistemas [[NUMA|non uniform memory access]].', 'L5_5 · 6']] }] },

    { t: 'Atómicos y relaciones de orden', pdf: 'L5_5', idea: 'Las operaciones atómicas no solo son indivisibles: también ordenan. De ahí salen sincroniza-con y ocurre-antes.', bloques: [
      { t: 'Tipos atómicos', f: [
        ['Con mecanismos de sincronización hay exclusión mutua, pero cuestan llamadas al [[sistema operativo|sistema]].', 'L5_5 · 7'],
        ['Las operaciones atómicas usan primitivas [[hardware|hw|soporte hardware]] y no llaman al sistema.', 'L5_5 · 7'],
        ['En C11, atomic_bool es un booleano atómico; se usa con atomic_load y [[atomic_store]].', 'L5_5 · 8'],
        ['Las relaciones de ordenación están en C, C++, Rust, [[Java]], Go y C#.', 'L5_5 · 9']] },
      { t: 'Sincroniza-con', f: [
        ['Lleva la visibilidad de un hilo [[productor|escritor|emisor]] a un hilo consumidor.', 'L5_5 · 10'],
        ['Una escritura atómica sincroniza-con la lectura de otro hilo que [[lee|observa|recibe|obtiene]] el valor que escribió.', 'L5_5 · 10'],
        ['También si lee lo que el mismo hilo escribió [[después|a continuación|luego|más tarde|posteriormente]] en esa variable.', 'L5_5 · 10'],
        ['También si lee el final de una cadena de operaciones [[read-modify-write|rmw|leer-modificar-escribir]].', 'L5_5 · 10']] },
      { t: 'Ocurre-antes', f: [
        ['Si A ocurre-antes que B, B debe ver los [[efectos|cambios|resultados|escrituras]] de A.', 'L5_5 · 11'],
        ['En un hilo es el orden de las [[sentencias|instrucciones|operaciones]].', 'L5_5 · 11'],
        ['Entre hilos hace falta un sincroniza-con o una [[cadena|secuencia]] de ocurre-antes y sincroniza-con.', 'L5_5 · 11'],
        ['Con un escritor y un lector, escribir el dato ocurre-antes que el [[printf|print|imprimir|impresión]].', 'L5_5 · 12']],
        extra: codigo('std::atomic<bool> listo = false;   int dato;\nescritor:  dato = 7;   listo.store(true);\nlector:    while (!listo.load()) {}\n           imprimir(dato);   // 7') },
      { t: 'Carreras de datos (visto solo en examen)', f: [
        ['Dos hilos acceden a una variable normal, uno escribe y no hay ocurre-antes: es una [[carrera de datos|data race|carrera|condición de carrera]].', 'Enero 2026 · C13'],
        ['Un programa con carrera tiene comportamiento [[no definido|indefinido|sin definir]].', 'Enero 2026 · C13'],
        ['Cambiar los órdenes a seq_cst [[no|nunca]] arregla una escritura hecha después de publicar.', 'Enero 2026 · C13']], extra: verSim('ocurre', 'Dibujar el grafo de un programa') }] },

    { t: 'Órdenes de memoria de C++', pdf: 'Exámenes', idea: 'Las diapositivas no explican memory_order, pero los cuatro exámenes preguntan por atómicos y varios piden elegir órdenes. Visto solo en examen.', bloques: [
      { t: 'Los órdenes (visto solo en examen)', f: [
        ['**relaxed**: la operación es atómica pero no crea [[sincroniza-con|sincronizacion|sincroniza con|relación sincroniza-con]].', 'Enero 2025 · P5'],
        ['Una escritura **release** sincroniza con una lectura [[acquire|de adquisición|adquisición]] que lee su valor.', 'Junio 2025 · C5'],
        ['**seq_cst** es el orden por [[defecto|omisión|predeterminado]] y añade un orden total entre esas operaciones.', 'Enero 2025 · P5'],
        ['Para pasar datos entre hilos basta release al escribir la bandera y [[acquire]] al leerla.', 'Junio 2025 · P4'],
        ['Los datos que viajan detrás de la bandera pueden ser [[relaxed|relajados|relajadas|relajado]] si son atómicos.', 'Junio 2025 · P4']] },
      { t: 'Spinlock con atomic_flag (visto solo en examen)', f: [
        ['lock hace test_and_set con [[acquire]].', 'Enero 2026 · C12'],
        ['unlock hace clear con [[release]].', 'Enero 2026 · C12'],
        ['Con clear relajado no habría sincroniza-con entre quien sale y quien [[entra|adquiere|lo coge]].', 'Enero 2026 · C12'],
        ['Se puede esperar leyendo con test relajado, como en [[T&T&S|test and test and set|ttas]].', 'Enero 2025 · C6'],
        ['wait duerme al hilo y notify_one [[despierta|despertar|avisa]] a uno de los que esperan.', 'Enero 2026 · C12'],
        ['Todo con seq_cst sigue siendo correcto, aunque menos [[eficiente|rápido|óptimo]].', 'Enero 2026 · C12']],
        extra: codigo('while (f.test_and_set(std::memory_order_acquire))\n  while (f.test(std::memory_order_relaxed)) {}\n// sección crítica\nf.clear(std::memory_order_release);') },
      { t: 'Con un entero (visto solo en examen)', f: [
        ['fetch_or(1) pone el cerrojo a 1 y devuelve el valor [[anterior|antiguo|previo]].', 'Junio 2026 · C13'],
        ['El bucle repite mientras ese valor sea [[1|distinto de 0|no cero|constante|siempre 1]].', 'Junio 2026 · C13'],
        ['unlock hace store([[0|cero]]).', 'Junio 2026 · C13']] }] },
  ];
})(globalThis);
