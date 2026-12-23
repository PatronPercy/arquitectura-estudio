/* Teoría del tema 04. [[hueco|variante]] es lo que se oculta en el modo Repaso. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const verSim = (id, t) => () => h('a.boton', { href: '#sim-' + id }, t + ' ▶');
  const tabla = (cab, filas, num) => () => AE.tabla(cab, filas, { num });
  const codigo = (...bloques) => () => h('div.dos', bloques.map(([t, c]) => h('div', h('b', t), h('pre', c))));

  AE.teoria04 = [
    { t: 'Jerarquía y muro de memoria', pdf: 'L4_1', idea: 'La memoria rápida es pequeña y la grande es lenta. Se apilan niveles para que casi todo parezca rápido.', bloques: [
      { t: 'Los niveles', f: [
        ['De arriba abajo van los registros, la [[caché|memoria caché|cachés]], la memoria principal y el disco.', 'L4_1 · 2'],
        ['Cuanto más abajo, más capacidad y más [[latencia|tiempo de acceso|retardo|tiempo]].', 'L4_1 · 2'],
        ['Los registros los gestiona el [[compilador]].', 'L4_1 · 2'],
        ['La caché la gestiona el [[hardware|hw|circuitería]].', 'L4_1 · 2'],
        ['La memoria principal y el disco los gestiona el [[sistema operativo|SO|S.O.|sistema|el sistema operativo]].', 'L4_1 · 2']],
        extra: tabla(['Nivel', 'Tamaño típico', 'Acceso (ns)', 'Ancho de banda (MB/s)'], [['Registros', 'menos de 4 KB', '0,1', '10 000 000'], ['Caché', '32 KB a 256 MB', '0,5', '50 000'], ['Memoria principal', '8 GB a 1 TB', '30', '30 000'], ['Disco', 'más de 1 TB', '5 000 000', '1000']], [2, 3]) },
      { t: 'El muro de memoria', f: [
        ['Entre 1980 y 2005 la CPU mejoró mucho más [[deprisa|rápido|rápidamente|aprisa]] que la memoria.', 'L4_1 · 3'],
        ['Esa brecha se llama [[muro de memoria|muro de la memoria|muro|brecha de memoria|memory wall]].', 'L4_1 · 3'],
        ['Tener más núcleos exige más [[ancho de banda|bandwidth]].', 'L4_1 · 4'],
        ['Varios niveles de caché, bancos y cachés separadas de instrucciones y datos no quitan la latencia: reducen los [[accesos|referencias|viajes]] a memoria.', 'L4_1 · 4']] },
      { t: 'El bloque', f: [
        ['Entre niveles no viajan bytes sueltos, sino [[bloques|líneas]] de palabras contiguas.', 'L4_1 · 4'],
        ['Cada bloque ocupa una [[línea]] de caché.', 'L4_1 · 4']] },
      { t: 'Un ejemplo real: Core i7', f: [
        ['Cada núcleo tiene una L1 de datos y otra de instrucciones de [[32|32 KB|treinta y dos]] KB, a 3 ciclos.', 'L4_3 · 5'],
        ['La L2 es privada: [[256|256 KB]] KB, 8 vías y 9 ciclos.', 'L4_3 · 5'],
        ['La L3 es [[compartida|común]]: 8 MB, 16 vías y 39 ciclos.', 'L4_3 · 5'],
        ['Cuanto más lejos de la CPU, la caché suele tener más [[vías|asociatividad|número de vías]].', 'L4_3 · 5']] }] },

    { t: 'Localidad y correspondencia', pdf: 'L4_1', idea: 'La caché funciona porque los programas repiten datos y usan vecinos. Falta decidir en qué líneas puede caer cada bloque.', bloques: [
      { t: 'Localidad', f: [
        ['Durante un rato [[corto|breve|pequeño|reducido]], un programa usa pocas direcciones.', 'L4_1 · 5'],
        ['Localidad [[temporal|temporalidad]]: lo usado hace poco se vuelve a usar pronto.', 'L4_1 · 5'],
        ['Localidad [[espacial|espacialidad]]: tras un dato se suelen usar sus vecinos.', 'L4_1 · 5'],
        ['Acumular en la misma variable en cada vuelta es localidad [[temporal|temporalidad]].', 'L4_1 · 5'],
        ['Recorrer un vector en orden es localidad [[espacial|espacialidad]].', 'L4_1 · 5']],
        extra: codigo(['Temporal', 'for (int i = 0; i < n; i++)\n    total += paso;'], ['Espacial', 'for (int i = 0; i < n; i++)\n    v[i] = 0;']) },
      { t: 'Dónde puede ir un bloque', f: [
        ['Correspondencia [[directa|mapeo directo|directo|correspondencia directa]]: cada bloque tiene una sola línea posible.', 'L4_1 · 6'],
        ['Totalmente [[asociativa|asociativo|completamente asociativa]]: cualquier bloque cabe en cualquier línea.', 'L4_1 · 6'],
        ['Asociativa por [[conjuntos|sets]]: la dirección fija el conjunto y dentro se elige una vía.', 'L4_1 · 6'],
        ['El conjunto es el número de bloque [[módulo|mod|modulo|%]] el número de conjuntos.', 'L4_1 · 6'],
        ['Con 8 líneas en directa, el bloque 24 va a la línea [[0|cero]].', 'L4_1 · 6'],
        ['Con 8 líneas y 2 vías hay [[4|cuatro]] conjuntos.', 'L4_1 · 6']],
        ojo: ['Más asociatividad quita conflictos, pero cuesta área, energía y [[latencia|tiempo|retardo|tiempo de acceso]].', 'L4_1 · 6'],
        extra: verSim('campos', 'Partir una dirección') }] },

    { t: 'Identificar y reemplazar', pdf: 'L4_1', idea: 'La dirección dice dónde mirar y cómo reconocer el bloque. Si el conjunto está lleno, alguien tiene que salir.', bloques: [
      { t: 'Los campos de la dirección', f: [
        ['La dirección se parte en etiqueta, [[índice|index]] y desplazamiento.', 'L4_1 · 8'],
        ['El índice elige la línea o el [[conjunto|set]].', 'L4_1 · 8'],
        ['La [[etiqueta|tag]] identifica qué bloque está guardado.', 'L4_1 · 8'],
        ['El [[desplazamiento|offset]] elige el dato dentro del bloque.', 'L4_1 · 8'],
        ['El bit de [[validez|válido|valid]] dice si la línea contiene algo utilizable.', 'L4_1 · 8'],
        ['Las etiquetas de un conjunto se comparan en [[paralelo|en paralelo|a la vez|simultáneo|simultáneamente]].', 'L4_1 · 8']],
        ojo: ['A igual capacidad, más vías dan menos bits de índice y más de [[etiqueta|tag]].', 'L4_1 · 8'] },
      { t: 'Las cuentas', f: [
        ['Líneas = capacidad / tamaño de [[línea|bloque]].', 'E4_1 · ej. 1'],
        ['Conjuntos = líneas / [[vías|asociatividad|número de vías]].', 'E4_1 · ej. 2'],
        ['Bits de desplazamiento = log₂ del tamaño de [[línea|bloque]].', 'E4_1 · ej. 1'],
        ['En una totalmente asociativa no hay bits de [[índice|index]].', 'E4_1 · ej. 3']] },
      { t: 'Reemplazo', f: [
        ['Solo hay que reemplazar cuando todas las vías del conjunto están [[ocupadas|llenas|usadas|completas]].', 'L4_1 · 9'],
        ['En directa no hay nada que [[elegir|decidir|escoger|seleccionar]]: sale el bloque de esa línea.', 'L4_1 · 9'],
        ['[[LRU|menos usado recientemente|least recently used]] expulsa el que lleva más tiempo sin usarse.', 'L4_1 · 9'],
        ['[[FIFO|first in first out]] expulsa el que lleva más tiempo dentro.', 'L4_1 · 9'],
        ['La política [[aleatoria|al azar|random|aleatorio|azar]] es sencilla y funciona bien con muchas vías.', 'L4_1 · 9'],
        ['El coste de LRU crece con el número de [[vías|asociatividad|número de vías]].', 'L4_1 · 9']],
        ojo: ['FIFO no mira los usos: un bloque muy usado puede salir solo por ser el más [[antiguo|viejo|veterano]].', 'L4_1 · 9'],
        extra: verSim('cache', 'Ejecutar accesos paso a paso') }] },

    { t: 'Tipos de fallo y remedios', pdf: 'L4_2', idea: 'Saber por qué falla un acceso dice qué cambiar: la línea, la capacidad o las vías.', bloques: [
      { t: 'Tres clases de fallo', f: [
        ['Fallo [[obligatorio|forzoso|en frío|compulsorio|inicial|de arranque|de arranque en frío]]: el primer acceso a un bloque.', 'L4_1 · 7'],
        ['Fallo de [[capacidad|tamaño]]: los datos de trabajo no caben y hay que volver a traer uno expulsado.', 'L4_1 · 7'],
        ['Fallo de [[conflicto|colisión]]: varios bloques pelean por un conjunto aunque haya sitio en otros.', 'L4_1 · 7'],
        ['Al arrancar la caché está [[vacía|fría]].', 'L4_2 · 3']],
        ojo: ['En una caché totalmente asociativa no hay fallos de [[conflicto|colisión]].', 'L4_1 · 7'] },
      { t: 'Bloques más grandes', f: [
        ['Aprovechan la localidad [[espacial|espacialidad]].', 'L4_2 · 4'],
        ['Dejan menos líneas y pueden subir los fallos de [[capacidad|tamaño]].', 'L4_2 · 4'],
        ['La [[penalización|tiempo de fallo|coste]] crece, porque se transfieren más bytes.', 'L4_2 · 4'],
        ['Convienen con mucha latencia y buen [[ancho de banda|bandwidth]].', 'L4_2 · 4']] },
      { t: 'Más capacidad', f: [
        ['Reduce los fallos de [[capacidad|tamaño]].', 'L4_2 · 5'],
        ['Sube la [[latencia|tiempo de acceso|retardo|tiempo]], el consumo y el área.', 'L4_2 · 5'],
        ['Por eso se combina una L1 rápida con niveles mayores y más [[lentos|lento]].', 'L4_2 · 5']] },
      { t: 'Más asociatividad', f: [
        ['Reduce los fallos de [[conflicto|colisión]].', 'L4_2 · 6'],
        ['Con [[8|ocho]] vías suele ser suficiente.', 'L4_2 · 6'],
        ['La L1 prioriza la [[velocidad|rapidez|latencia baja]]; los niveles de abajo admiten más vías.', 'L4_2 · 6']] }] },

    { t: 'Escrituras', pdf: 'L4_1', idea: 'Una escritura puede bajar de nivel en el momento o cuando la línea salga. Un búfer evita que la CPU espere.', bloques: [
      { t: 'Cuándo baja el dato', f: [
        ['Con write-[[through]] cada escritura va a la caché y al nivel siguiente.', 'L4_1 · 10'],
        ['Con write-[[back]] un acierto de escritura solo cambia la copia de la caché.', 'L4_1 · 10'],
        ['La línea escrita queda marcada como [[modificada|sucia|dirty|modificado|sucio]].', 'L4_1 · 10'],
        ['Esa línea se copia abajo cuando se [[reemplaza|expulsa|sustituye|desaloja|echa]].', 'L4_1 · 11'],
        ['Write-through genera más [[tráfico|transferencias]].', 'L4_1 · 10'],
        ['Write-back es más [[complejo|complicado|difícil|caro]].', 'L4_1 · 10']],
        ojo: ['Con write-back, un fallo puede obligar a escribir antes la línea [[modificada|sucia|víctima|dirty|reemplazada]].', 'L4_1 · 11'] },
      { t: 'Fallo de escritura', f: [
        ['El boletín supone que un fallo de escritura [[carga|trae|lleva|copia]] la línea en todos los niveles.', 'E4_2 · ej. 2']] },
      { t: 'Búfer de escritura', f: [
        ['El búfer guarda dirección y dato para que la CPU no tenga que [[esperar|pararse|detenerse|parar|detener|bloquearse]].', 'L4_1 · 12'],
        ['La CPU sigue mientras el búfer tenga [[sitio|espacio|hueco|entradas libres|capacidad]].', 'L4_1 · 12'],
        ['En write-through recibe [[todas|todas las escrituras]] las escrituras.', 'L4_1 · 12'],
        ['En write-back recibe las líneas [[modificadas|sucias|dirty]] expulsadas.', 'L4_1 · 12'],
        ['Antes de leer se miran las escrituras pendientes, para evitar un riesgo [[RAW|lectura después de escritura|lectura tras escritura|read after write]].', 'L4_1 · 12']] },
      { t: 'Prioridad a las lecturas', f: [
        ['Las [[lecturas]] frenan la ejecución; las escrituras se pueden aplazar.', 'L4_2 · 9'],
        ['Con write-through, el dato más reciente puede estar en el [[búfer|buffer|bufer]].', 'L4_2 · 9'],
        ['Con write-back, la víctima va a un búfer y la [[lectura]] empieza antes.', 'L4_2 · 9']],
        extra: verSim('bufer', 'Probar el búfer') }] },

    { t: 'Tiempo medio y detenciones', pdf: 'L4_1', idea: 'Las tasas de fallo importan por los ciclos que cuestan. Estas fórmulas caen en el examen.', bloques: [
      { t: 'Aciertos y fallos', f: [
        ['Tasa de aciertos h = aciertos / [[accesos|referencias|viajes]].', 'L4_1 · 13'],
        ['Tasa de fallos m = [[1 - h|1-h|1 − h|1−h]].', 'L4_1 · 13'],
        ['La espera extra de un fallo es la [[penalización|tiempo de fallo|coste]] de fallo.', 'L4_1 · 13']] },
      { t: 'Tiempo medio de acceso', f: [
        ['Tiempo medio = tiempo de acierto + tasa de [[fallos|misses|fallo]] × penalización.', 'L4_1 · 14'],
        ['La penalización suma el acceso al nivel inferior y la [[transferencia|transmisión|copia]] del bloque.', 'L4_1 · 14'],
        ['El acceso depende de la latencia; la transferencia, del tamaño de bloque y del [[ancho de banda|bandwidth]].', 'L4_1 · 14']],
        ojo: ['Mejorar uno de los tres términos puede [[empeorar|perjudicar|estropear|dañar]] otro.', 'L4_1 · 14'] },
      { t: 'Tiempo de CPU', f: [
        ['Tiempo de CPU = (ciclos de CPU + ciclos de [[detención|parada|espera|stall|bloqueo]]) × periodo de reloj.', 'L4_1 · 15'],
        ['Ciclos de CPU = IC × [[CPI|ciclos por instrucción]].', 'L4_1 · 15'],
        ['Fallos = IC × accesos por instrucción × tasa de [[fallos|misses|fallo]].', 'L4_1 · 15'],
        ['Ciclos de detención = número de fallos × [[penalización|tiempo de fallo|coste]].', 'L4_1 · 15'],
        ['Con penalizaciones grandes, bajar un poco la tasa de fallos mejora [[mucho|bastante|notablemente|significativamente|considerablemente]].', 'L4_1 · 15']] },
      { t: 'Lecturas, escrituras y latencia', f: [
        ['Las detenciones de lecturas y escrituras se suman [[por separado|aparte|separadamente|independientemente|separado]].', 'L4_1 · 16'],
        ['Una escritura puede completarse después desde el [[búfer|buffer|bufer]] de escritura.', 'L4_1 · 16'],
        ['La latencia [[expuesta|visible|efectiva|no oculta]] es la parte de la penalización que no se logra solapar.', 'L4_1 · 17']],
        extra: verSim('tiempo', 'Calcular tiempos y CPI') }] },

    { t: 'Varios niveles', pdf: 'L4_2', idea: 'Una caché pequeña delante para acertar deprisa y otra grande detrás para no ir a memoria.', bloques: [
      { t: 'Qué se puede reducir', f: [
        ['Hay tres objetivos: los fallos, la [[penalización|tiempo de fallo|coste]] y el tiempo de acierto.', 'L4_2 · 2'],
        ['La penalización baja con varios niveles, prioridad a las lecturas y transferencias [[solapadas|solapada|superpuestas|en paralelo|simultáneas]].', 'L4_2 · 2']] },
      { t: 'Por qué varios niveles', f: [
        ['Una sola caché no puede ser a la vez muy rápida y muy [[grande|amplia|grandes]].', 'L4_2 · 7'],
        ['L1 busca un tiempo de acierto [[corto|bajo|pequeño|reducido|menor]].', 'L4_2 · 7'],
        ['L2 y L3 aportan [[capacidad|tamaño]].', 'L4_2 · 7']] },
      { t: 'Tasa local y global', f: [
        ['Tasa [[local]]: fallos de un nivel entre los accesos que llegan a ese nivel.', 'L4_2 · 8'],
        ['Tasa [[global]]: fallos de un nivel entre todos los accesos del procesador.', 'L4_2 · 8'],
        ['Global de L2 = local de L1 × [[local]] de L2.', 'L4_2 · 8'],
        ['En L1, la tasa local y la global son [[iguales|la misma|igual|idénticas|lo mismo|coinciden]].', 'L4_2 · 8'],
        ['Tiempo medio = t(L1) + m(L1) × (t(L2) + m(L2) × [[penalización|tf|tiempo de fallo]] de L2).', 'L4_2 · 8']],
        ojo: ['Que L2 falle el 100 % de lo que le llega no hace que la global sea 1: en la versión SoA de enero sigue en [[1/8|0,125|12,5%|12,5 %]].', 'Enero 2026 · C9'],
        extra: verSim('bucles', 'Simular L1 y L2') }] },

    { t: 'Direcciones virtuales y TLB', pdf: 'L4_2', idea: 'Se busca en L1 a la vez que se traduce la dirección, usando los bits que no cambian al traducir.', bloques: [
      { t: 'El problema', f: [
        ['El programa usa direcciones virtuales y la caché, [[físicas]].', 'L4_2 · 10'],
        ['Traducir antes de buscar añade [[latencia|tiempo|retardo|tiempo de acceso]].', 'L4_2 · 10']] },
      { t: 'La solución', f: [
        ['El desplazamiento de [[página]] es igual en la dirección virtual y en la física.', 'L4_2 · 10'],
        ['Con esos bits se elige el conjunto de L1 sin [[traducir|traducirla|traducción]] antes.', 'L4_2 · 10'],
        ['A la vez, la [[TLB|búfer de traducción]] traduce el número de página.', 'L4_2 · 10'],
        ['La etiqueta de L1 se compara con la parte alta de la dirección [[física]].', 'L4_2 · 10'],
        ['Si falla L1, a L2 se va con la dirección [[física]].', 'L4_2 · 10']] },
      { t: 'Las cuentas de la figura de clase', f: [
        ['Con 13 bits de desplazamiento de página, cada página mide [[8|ocho]] KB.', 'L4_2 · 10'],
        ['Índice de L1 (7 bits) y desplazamiento de bloque (6) suman [[13|trece]]: caben en el desplazamiento de página.', 'L4_2 · 10'],
        ['Deducción: para que funcione, capacidad / vías no puede pasar del tamaño de [[página]].', 'Deducido de L4_2 · 10']],
        ojo: ['Con 41 bits físicos, la etiqueta de L1 mide [[28|veintiocho]] bits, aunque una casilla de la figura rotule 43.', 'L4_2 · 10'],
        extra: tabla(['Campo', 'Bits', 'De dónde sale'], [['Número de página virtual', '51', 'va a la TLB'], ['Desplazamiento de página', '13', 'no se traduce'], ['Índice de L1', '7', 'del desplazamiento de página'], ['Desplazamiento de bloque', '6', 'del desplazamiento de página'], ['Dirección física', '41', '28 que da la TLB + 13']], [1]) }] },

    { t: 'Optimizaciones avanzadas', pdf: 'L4_3', idea: 'Trucos de hardware para acertar antes, atender más accesos a la vez o esperar menos en un fallo.', bloques: [
      { t: 'Cachés pequeñas y simples', f: [
        ['Una caché pequeña y cercana responde en [[pocos|unos pocos|menos]] ciclos.', 'L4_3 · 3'],
        ['Más capacidad alarga las distancias y sube el tiempo de [[acceso|búsqueda]].', 'L4_3 · 3'],
        ['En directa se puede leer el dato mientras se comprueba la [[etiqueta|tag]].', 'L4_3 · 4']] },
      { t: 'Predicción de vía', f: [
        ['Adivina qué [[vía|via]] tiene el bloque antes de comparar las demás.', 'L4_3 · 6'],
        ['Si acierta, cuesta casi como una caché [[directa|mapeo directo|de correspondencia directa]].', 'L4_3 · 6'],
        ['Si falla la predicción, mira el resto de vías y gasta más [[ciclos|tiempo]].', 'L4_3 · 8'],
        ['Con 4 vías acierta más del [[80|ochenta|80%|80 %]] % de las veces.', 'L4_3 · 6']] },
      { t: 'Segmentada y multibanco', f: [
        ['Segmentar el acceso permite empezar una referencia por [[ciclo|ciclo de reloj]].', 'L4_3 · 9'],
        ['A cambio, cada acceso tarda [[más|varios]] ciclos.', 'L4_3 · 9'],
        ['Con varios [[bancos|banco]] se atienden a la vez bloques distintos.', 'L4_3 · 9'],
        ['Los bancos también alargan la [[latencia]] de cada acceso.', 'L4_3 · 9'],
        ['Con 4 bancos entrelazados, el bloque 6 está en el banco [[2|dos|banco 2]].', 'L4_3 · 9'],
        ['Convienen a los procesadores [[superescalares|superescalar]].', 'L4_3 · 9']],
        extra: tabla(['Banco 0', 'Banco 1', 'Banco 2', 'Banco 3'], [['bloque 0', 'bloque 1', 'bloque 2', 'bloque 3'], ['bloque 4', 'bloque 5', 'bloque 6', 'bloque 7'], ['bloque 8', 'bloque 9', 'bloque 10', 'bloque 11']]) },
      { t: 'Caché no bloqueante', f: [
        ['Una caché [[bloqueante|blocking]] no atiende nada más mientras resuelve un fallo.', 'L4_3 · 10'],
        ['Hit under miss: sirve [[aciertos|hits|acierto]] mientras hay un fallo pendiente.', 'L4_3 · 10'],
        ['Miss under miss: admite varios [[fallos|misses|fallo]] a la vez.', 'L4_3 · 10'],
        ['Para eso tiene que anotar las peticiones [[pendientes|en curso|en vuelo|sin resolver]].', 'L4_3 · 10'],
        ['Baja la penalización expuesta, pero complica el [[control|diseño|lógica de control]].', 'L4_3 · 10']] },
      { t: 'No esperar a la línea entera', f: [
        ['Palabra [[crítica|critical]] primero: llega antes la palabra que provocó el fallo.', 'L4_3 · 11'],
        ['Reinicio [[temprano|anticipado|adelantado]]: el orden no cambia, pero la CPU sigue en cuanto llega su palabra.', 'L4_3 · 11'],
        ['Las dos se notan más con líneas [[grandes|largas|anchas|largos]].', 'L4_3 · 11']],
        extra: verSim('bufer', 'Comparar tiempos') }] },

    { t: 'Mezcla de escrituras y prefetch', pdf: 'L4_3', idea: 'Juntar escrituras ahorra viajes. Pedir antes de necesitar oculta la latencia.', bloques: [
      { t: 'Búfer con mezcla', f: [
        ['Antes de abrir una entrada se compara la [[dirección]] con las pendientes.', 'L4_3 · 13'],
        ['Las escrituras a la misma línea se [[combinan|mezclan|fusionan|unen|juntan|agrupan]] en una entrada.', 'L4_3 · 13'],
        ['De cada byte queda el valor más [[reciente|nuevo|último|actual]].', 'L4_3 · 13'],
        ['Hay menos transacciones y menos paradas por búfer [[lleno|saturado|completo]].', 'L4_3 · 13'],
        ['Comparar las direcciones tiene un [[coste|precio|gasto|sobrecoste]], que compensa en ráfagas.', 'L4_3 · 13'],
        ['Las escrituras en 100, 108, 116 y 124 pueden ir en [[una|1|una sola]] sola entrada.', 'L4_3 · 14']] },
      { t: 'Prefetch de instrucciones', f: [
        ['Se lanza con un [[fallo|miss]] de instrucción.', 'Junio 2025 · C2'],
        ['Se traen [[dos|2]] bloques: el pedido y el siguiente.', 'L4_3 · 15'],
        ['El siguiente se guarda en un [[búfer|buffer|bufer]].', 'L4_3 · 15'],
        ['Si la ejecución salta a otro sitio, ese bloque se [[descarta|tira|desecha|pierde|elimina]].', 'L4_3 · 15']] },
      { t: 'Prefetch de datos', f: [
        ['Detecta patrones regulares y pide los datos antes de que se [[necesiten|pidan|demanden|usen|soliciten]].', 'L4_3 · 16'],
        ['El Pentium 4 anticipaba dentro de páginas de [[4|cuatro]] KB.', 'L4_3 · 16']],
        ojo: ['Si llega tarde no oculta nada; si llega demasiado pronto puede [[expulsar|echar|desalojar|reemplazar|sacar]] datos útiles.', 'L4_3 · 16'] }] },

    { t: 'Compilador: instrucciones', pdf: 'L4_4', idea: 'El compilador también coloca el código para que falle menos.', bloques: [
      { t: 'La idea', f: [
        ['El compilador reorganiza el programa para aprovechar mejor la [[jerarquía]] de memoria.', 'L4_4 · 2'],
        ['Lo que consigue depende de los datos, el perfil, la caché y las [[dependencias|dependencia]].', 'L4_4 · 2']] },
      { t: 'Reordenar procedimientos', f: [
        ['Dos funciones muy usadas con los mismos índices se [[expulsan|echan|desalojan|reemplazan|sacan]] una a otra.', 'L4_4 · 3'],
        ['Un [[perfil|profile|perfilado]] de ejecución dice cuáles son las más usadas.', 'L4_4 · 3']] },
      { t: 'Alinear bloques básicos', f: [
        ['Un bloque básico tiene una sola [[entrada|punto de entrada]] y ningún salto dentro.', 'L4_4 · 4'],
        ['Si empieza al final de una línea puede ocupar [[dos|2]].', 'L4_4 · 4'],
        ['El relleno agranda el [[código|programa|ejecutable]], así que solo compensa en bloques críticos.', 'L4_4 · 4']] },
      { t: 'Linealizar saltos', f: [
        ['El camino más probable se deja como continuación [[lineal|secuencial|seguida|contigua]].', 'L4_4 · 5'],
        ['Así se aprovecha la línea ya traída y el [[prefetch|lectura adelantada|prebúsqueda|precarga]].', 'L4_4 · 5'],
        ['Si la estimación del camino falla, puede [[empeorar|perjudicar|estropear|dañar]].', 'L4_4 · 5']],
        extra: codigo(['Antes: casi siempre salta', 'beq  x1, x2, comun\nsub  x1, x1, x3   # casi nunca\nsub  x2, x2, x3   # casi nunca\ncomun:\nadd  x3, x3, 1\nmul  x1, x2, x3'], ['Después: casi siempre sigue', 'bne  x1, x2, raro\nvuelta:\nadd  x3, x3, 1\nmul  x1, x2, x3\n...\nraro:\nsub  x1, x1, x3\nsub  x2, x2, x3\nj    vuelta']) }] },

    { t: 'Compilador: datos', pdf: 'L4_4', idea: 'Cuatro transformaciones que cambian dónde están los datos o en qué orden se recorren.', bloques: [
      { t: 'Fusión de arrays', f: [
        ['Junta en una estructura los campos que se usan [[juntos|a la vez|al mismo tiempo|simultáneamente|juntas|conjuntamente]].', 'L4_4 · 6'],
        ['Reduce los conflictos entre arrays [[paralelos|paralelo]] que se recorren a la vez.', 'L4_4 · 6']],
        ojo: ['Si solo se usa un campo, se trae información [[innecesaria|inútil|sobrante|que no se usa]].', 'L4_4 · 6'],
        extra: verSim('compilador', 'Ver las cuatro transformaciones') },
      { t: 'Intercambio de bucles', f: [
        ['C y C++ guardan las matrices por [[filas|row-major]].', 'L4_4 · 7'],
        ['El bucle interno tiene que recorrer el índice de [[columna|columnas|j]].', 'L4_4 · 7'],
        ['Fortran las guarda por [[columnas|column-major]].', 'L4_4 · 7']] },
      { t: 'Fusión de bucles', f: [
        ['Une dos bucles que recorren las mismas [[iteraciones|vueltas|índices]].', 'L4_4 · 8'],
        ['Cada dato se reutiliza antes de salir de la caché: mejora la localidad [[temporal|temporalidad]].', 'L4_4 · 8'],
        ['Además gasta menos instrucciones de [[control|diseño|lógica de control]].', 'L4_4 · 8']] },
      { t: 'Acceso por bloques', f: [
        ['El blocking trabaja por submatrices que [[caben|entran|quepan]] en la caché.', 'L4_4 · 9'],
        ['El tamaño del bloque depende de la capacidad, las vías, la línea y los datos que [[compiten|chocan|colisionan]].', 'L4_4 · 9'],
        ['Complica el código, pero reduce el [[tráfico|transferencias]] con memoria.', 'L4_4 · 9']] },
      { t: 'AoS y SoA', f: [
        ['Cambiar un array de estructuras por una estructura de [[arrays|vectores|matrices|arreglos]] es pasar de AoS a SoA.', 'Junio 2025 · P2'],
        ['Ayuda cuando un bucle usa solo [[algunos|unos|pocos|varios|unos pocos|ciertos]] campos, porque no arrastra los demás.', 'L4_4 · 6']] }] },

    { t: 'lscpu y cachegrind', pdf: 'Visto solo en examen', idea: 'No salen en las diapositivas de caché, pero han caído en enero y en junio de 2026. Son preguntas cortas y fáciles de asegurar.', bloques: [
      { t: 'lscpu (visto solo en examen)', f: [
        ['lscpu da el tamaño total de cada caché y el número de [[instancias|copias]].', 'Enero 2026 · C1'],
        ['El tamaño de una sola caché es el total dividido entre las [[instancias|copias]].', 'Enero 2026 · C1'],
        ['Núcleos físicos = núcleos por socket × número de [[sockets|socket|zócalos|procesadores]].', 'Enero 2026 · C1'],
        ['Núcleos lógicos = físicos × [[hilos|threads|hebras]] por núcleo.', 'Enero 2026 · C1']] },
      { t: 'cachegrind (visto solo en examen)', f: [
        ['Cachegrind simula el primer nivel y el [[último|LL|ultimo nivel]] nivel de caché.', 'Enero 2026 · C4'],
        ['Datos e instrucciones solo van separados en el nivel [[1|L1|uno|primero]].', 'Enero 2026 · C4'],
        ['De cada caché se indican capacidad en [[bytes|B]], vías y tamaño de línea en bytes.', 'Enero 2026 · C4'],
        ['La herramienta cg_[[annotate]] reparte los resultados por el código fuente.', 'Enero 2026 · C4'],
        ['Las opciones de Valgrind van [[antes|delante]] del nombre del ejecutable.', 'Junio 2026 · C2'],
        ['Lo que va detrás del ejecutable son argumentos del [[programa|ejecutable]].', 'Junio 2026 · C2'],
        ['Desde Valgrind 3.21 hay que añadir `--cache-sim=`[[yes|sí|si]] para que simule las cachés.', 'Nota de la web · comprobado con Valgrind 3.22']],
        extra: codigo(['Orden correcto', 'valgrind --tool=cachegrind --cache-sim=yes \\\n         --D1=16384,4,64 ./programa']) }] },
  ];
})(globalThis);
