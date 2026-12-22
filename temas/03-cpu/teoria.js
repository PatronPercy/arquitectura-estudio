/* Teoría del tema 03. [[hueco|variante]] es lo que se oculta en el modo Repaso. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const verSim = (id, t) => () => h('a.boton', { href: '#sim-' + id }, t + ' ▶');
  const mini = (filas, n, etapas) => () => h('div', AE.crono(filas.map(([texto, s]) => { const celdas = {}; let ult = ''; s.split(' ').forEach(p => { const [c, e] = p.split(':'); if (e !== '-' && e !== 'Cancel') ult = e; celdas[c] = { e: e === 'Cancel' ? 'X' : ult || 'IF', x: e }; }); return { texto, celdas, mala: /Cancel/.test(s) }; }), { n }), etapas && AE.leyenda(etapas));

  AE.teoria03 = [
    { t: 'Segmentación', pdf: 'L3_1', idea: 'Dividir cada instrucción en etapas para que varias estén en marcha a la vez. No acaba antes cada instrucción: acaban más por unidad de tiempo.', bloques: [
      { t: 'Qué se gana', f: [
        ['La segmentación divide una operación en [[suboperaciones|etapas]] simples y especializadas.', 'L3_1 · 3'],
        ['Mejora sobre todo el [[throughput|productividad|rendimiento]]: instrucciones terminadas por unidad de tiempo.', 'L3_1 · 3'],
        ['La latencia de cada instrucción se mantiene o incluso [[crece|aumenta|sube]], por los registros intermedios.', 'L3_1 · 3'],
        ['Con el pipeline lleno y sin riesgos se completa [[una]] instrucción por ciclo.', 'L3_1 · 5'],
        ['En programas [[cortos]] se nota menos: pesan el llenado y el vaciado.', 'L3_1 · 5']], ojo: ['Segmentar no reduce el tiempo de una instrucción suelta. Reduce el tiempo de [[muchas]].', 'L3_1 · 3'] },
      { t: 'Las cinco etapas', f: [
        ['**IF**: lee la instrucción a la que apunta el [[PC|contador de programa]].', 'L3_1 · 6'],
        ['**ID**: decodifica, lee los registros [[fuente]] y amplía los inmediatos.', 'L3_1 · 9'],
        ['En las bifurcaciones, ID evalúa la condición y calcula el [[destino]].', 'L3_1 · 9'],
        ['**EX**: la [[ALU]] opera. En cargas y almacenamientos calcula la dirección: base más desplazamiento.', 'L3_1 · 10'],
        ['**MEM**: solo las cargas y los [[almacenamientos|stores]] acceden a datos. Las demás la atraviesan.', 'L3_1 · 11'],
        ['**WB**: escribe el resultado en el banco de [[registros]]. Viene de memoria o de la ALU.', 'L3_1 · 12']],
        extra: mini([['i', '1:IF 2:ID 3:EX 4:MEM 5:WB'], ['i + 1', '2:IF 3:ID 4:EX 5:MEM 6:WB'], ['i + 2', '3:IF 4:ID 5:EX 6:MEM 7:WB'], ['i + 3', '4:IF 5:ID 6:EX 7:MEM 8:WB'], ['i + 4', '5:IF 6:ID 7:EX 8:MEM 9:WB']], 9) },
      { t: 'Escribir y leer en el mismo ciclo', f: [
        ['El banco de registros se escribe en la [[primera]] mitad del ciclo y se lee en la segunda.', 'L3_1 · 15'],
        ['Por eso WB de una instrucción puede coincidir con [[ID]] de otra que lee ese registro.', 'L3_2 · 6']], ojo: ['La diapositiva 15 de L3_1 habla de solapar IF con WB. Lo que se solapa es [[ID]] con WB, como dice L3_2.', 'L3_1 · 15'] },
      { t: 'Registros de pipeline', f: [
        ['Entre etapas hay registros que guardan operandos, resultados, direcciones y señales de [[control]].', 'L3_1 · 18'],
        ['En una **detención** se bloquea el avance y el registro [[mantiene|conserva]] su contenido.', 'L3_1 · 18'],
        ['En una **anulación** la instrucción se convierte en una [[NOP|operación nula]].', 'L3_1 · 18'],
        ['Separar la caché de instrucciones y la de [[datos]] permite hacer IF y MEM a la vez.', 'L3_1 · 17']], extra: verSim('segmentado', 'Abrir el simulador') }] },

    { t: 'Riesgos y adelantamiento', pdf: 'L3_2', idea: 'Un riesgo es cualquier cosa que impide que la siguiente instrucción entre en su etapa cuando le toca. La solución segura es parar; la buena es adelantar el dato.', bloques: [
      { t: 'Tres clases de riesgo', f: [
        ['**Estructural**: varias etapas piden a la vez el mismo [[recurso]].', 'L3_2 · 3'],
        ['**De datos**: se necesita un valor que otra instrucción aún está [[calculando|procesando]].', 'L3_2 · 2'],
        ['**De control**: tras una bifurcación no se sabe la [[siguiente]] dirección.', 'L3_2 · 2'],
        ['Detener el pipeline siempre da un resultado correcto, pero sube el [[CPI]].', 'L3_2 · 2']] },
      { t: 'Riesgo estructural', f: [
        ['Con una memoria de un solo [[puerto]], una carga en MEM choca con el IF de otra instrucción.', 'L3_2 · 4'],
        ['El riesgo depende del [[hardware]], no del programa.', 'L3_2 · 4'],
        ['Se elimina [[duplicando|duplicar|replicando]] recursos, a cambio de área y consumo.', 'L3_2 · 3']] },
      { t: 'RAW, WAR y WAW', f: [
        ['**RAW** (lectura después de escritura) es una dependencia [[real|verdadera]]: no se puede eliminar.', 'L3_2 · 9'],
        ['**WAR** es una [[antidependencia]]: aparece por reutilizar el nombre de un registro.', 'L3_2 · 10'],
        ['**WAW** es una dependencia de [[salida]]: dos instrucciones escriben el mismo destino.', 'L3_2 · 11'],
        ['En un pipeline en orden de 5 etapas solo da problemas [[RAW]].', 'E3_2 · p. 2'],
        ['WAR y WAW se eliminan con [[renombrado|renombrado de registros|renombramiento|renombre]].', 'L3_2 · 12']], ojo: ['`sw R3` y después `mult R3`: es [[WAR]], porque el almacenamiento **lee** R3. La tabla del boletín E3_2 lo llama WAW.', 'E3_2 · p. 2'] },
      { t: 'Adelantamiento', f: [
        ['Lleva el resultado desde EX/MEM o [[MEM/WB]] a la ALU sin esperar a WB.', 'L3_2 · 13'],
        ['Entre dos operaciones aritméticas seguidas quedan [[0|cero|ninguna]] detenciones.', 'L3_2 · 15'],
        ['Sin adelantamiento serían [[2|dos]].', 'L3_2 · 15'],
        ['Una carga tiene el dato al final de [[MEM|M]]: si la siguiente lo usa, hay que parar un ciclo.', 'L3_2 · 16']],
        extra: mini([['lw r1, 0(r9)', '1:IF 2:ID 3:EX 4:MEM 5:WB'], ['mult r4, r1, r3', '2:IF 3:ID 4:- 5:EX 6:MEM 7:WB'], ['add r5, r1, r3', '3:IF 4:- 5:ID 6:EX 7:MEM 8:WB']], 8) },
      { t: 'Saltos que esperan un dato', f: [
        ['El salto lee sus registros en [[ID]], una etapa antes que las demás.', 'E3_2 · p. 5'],
        ['Con adelantamiento, si depende de la suma anterior espera [[1|un|uno]] ciclo.', 'E3_2 · p. 5'],
        ['Si depende de una carga anterior espera [[2|dos]], igual que sin adelantamiento.', 'E3_2 · p. 7']] },
      { t: 'Más frecuencia no es siempre mejor', f: [
        ['Diseño A: 2 ns y CPI 1, es decir [[2]] ns por instrucción.', 'L3_2 · 17'],
        ['Diseño B: 1,5 ns y un 40 % de instrucciones con un ciclo más. CPI [[1,4]] y 2,1 ns por instrucción.', 'L3_2 · 17'],
        ['Gana [[A]], aunque su reloj sea más lento.', 'L3_2 · 17']], extra: verSim('segmentado', 'Probar con otros programas') }] },

    { t: 'Rendimiento', pdf: 'L3_3', idea: 'El tiempo es el producto de tres factores: instrucciones, ciclos por instrucción y periodo. Mejorar uno solo sirve si no empeora los otros.', bloques: [
      { t: 'La ecuación', f: [
        ['Tiempo = IC · [[CPI]] · T.', 'L3_3 · 4'],
        ['El CPI es la media [[ponderada]] de los ciclos de cada clase de instrucción.', 'L3_3 · 3'],
        ['CPI global = Σ [[pᵢ|p|pi|porcentaje|proporción]] · CPIᵢ.', 'L3_3 · 5'],
        ['Los factores interactúan: reducir IC puede aumentar el CPI o el [[periodo]].', 'L3_3 · 4']] },
      { t: 'Mejora amplia o mejora extrema', f: [
        ['Coma flotante: 25 % con CPI 4. La raíz es el 2 % y tiene CPI 20. El resto, CPI 1,33.', 'L3_3 · 6'],
        ['CPI original = [[1,9975|2]].', 'L3_3 · 7'],
        ['Bajar solo la raíz a CPI 2 deja un CPI de [[1,6375|1,64]].', 'L3_3 · 7'],
        ['Bajar toda la coma flotante a 2,5 deja [[1,6225|1,62]]. Es la mejor.', 'L3_3 · 7']] },
      { t: 'Aceleración de la segmentación', f: [
        ['S = (CPI · T) sin segmentar / (CPI · T) [[segmentado]].', 'L3_3 · 9'],
        ['S ≈ profundidad / (1 + [[detenciones]] por instrucción).', 'L3_3 · 10'],
        ['Más profundidad no siempre da más aceleración: crecen las [[penalizaciones]].', 'L3_3 · 10'],
        ['Los registros de pipeline [[alargan|aumentan|incrementan]] el periodo.', 'L3_3 · 11']], extra: verSim('rendimiento', 'Calcular con tus números') }] },

    { t: 'Riesgos de control', pdf: 'L3_4', idea: 'Hasta que el salto se resuelve no se sabe qué captar. Cada política decide qué hacer en esos ciclos, y cada una falla en un caso distinto.', bloques: [
      { t: 'El problema', f: [
        ['En el pipeline de 5 etapas el salto se resuelve al final de [[ID]].', 'L3_4 · 2'],
        ['Es **no tomado** cuando el PC pasa a la instrucción [[siguiente]].', 'L3_4 · 3'],
        ['Si se toma, la instrucción ya captada se [[anula|cancela]].', 'L3_4 · 4']] },
      { t: 'Políticas estáticas', f: [
        ['**Congelar**: se espera siempre. La penalización es [[fija|constante]].', 'L3_4 · 7'],
        ['**Predecir no tomado**: se sigue en secuencia. Solo se pierde si el salto [[se toma|toma|es tomado|tomado]].', 'L3_4 · 9'],
        ['**Predecir tomado**: capta el destino en cuanto se conoce. Es útil si el destino se sabe [[antes]] que la condición.', 'L3_4 · 11'],
        ['Una detención por salto puede quitar entre un 10 % y un [[30|30 %]] % de rendimiento.', 'L3_4 · 8']], ojo: ['En el pipeline de 5 etapas predecir tomado casi no ayuda: destino y condición se conocen [[a la vez|juntos]].', 'L3_4 · 11'] },
      { t: 'Bifurcación retrasada', f: [
        ['La instrucción de la ranura se ejecuta [[siempre]], se tome o no el salto.', 'L3_4 · 13'],
        ['Rellenarla es tarea del [[compilador]] o de quien programa.', 'L3_4 · 13'],
        ['Una ranura con NOP equivale a una [[detención|parada]].', 'L3_4 · 15'],
        ['RISC-V [[no]] usa ranuras de retraso.', 'L3_4 · 16']] },
      { t: 'Cuánto cuesta', f: [
        ['CPI que añaden los saltos = frecuencia · [[penalización]].', 'L3_4 · 17'],
        ['S = profundidad / (1 + frecuencia · penalización).', 'L3_4 · 17'],
        ['MIPS R4000: 2 ciclos hasta el destino y [[3|tres]] hasta la condición.', 'L3_4 · 19'],
        ['Vaciar añade 0,56 al CPI; predecir tomado, 0,46; predecir no tomado, [[0,38]].', 'L3_4 · 20'],
        ['Frente a vaciar, predecir no tomado es [[1,13|1,130]] veces mejor.', 'L3_4 · 20']], extra: verSim('saltos', 'Comparar políticas') }] },

    { t: 'Predicción de saltos', pdf: 'L3_5', idea: 'El pasado de un salto suele repetirse. Cuantos más bits de historia, mejor se distinguen los patrones, a cambio de más tabla.', bloques: [
      { t: 'Predicción con perfil', f: [
        ['Se ejecuta antes el programa y se [[registra|apunta|anota]] qué hace cada salto.', 'L3_5 · 3'],
        ['Falla más en programas [[enteros]] (15 %) que en coma flotante (9 %).', 'L3_5 · 4']] },
      { t: 'BHT de 1 bit', f: [
        ['La tabla se indexa con bits del [[PC]].', 'L3_5 · 5'],
        ['Repite la última decisión. Si falla, [[invierte|cambia]] el estado.', 'L3_5 · 5'],
        ['Con 10 bits hay [[1024]] entradas. Dos saltos pueden compartir una: se llama «aliasing».', 'L3_5 · 5'],
        ['En un bucle falla [[2|dos]] veces por ejecución: al salir y al volver a entrar.', 'L3_5 · 6']] },
      { t: 'BHT de 2 bits', f: [
        ['Hay [[4|cuatro]] estados: fuerte y débil para cada decisión.', 'L3_5 · 7'],
        ['Hacen falta [[2|dos]] resultados contrarios seguidos para cambiar desde un estado fuerte.', 'L3_5 · 7'],
        ['En un bucle falla solo [[1|una]] vez por ejecución.', 'L3_5 · 8']], ojo: ['En el autómata de clase, desde 10 un «no tomado» lleva a [[00]], y desde 01 un «tomado» lleva a 11. No es el contador que sube y baja de uno en uno.', 'L3_5 · 7'] },
      { t: 'Predictores correlacionados (m,n)', f: [
        ['Usan los últimos [[m]] saltos para elegir entre 2ᵐ predictores.', 'L3_5 · 10'],
        ['Cada predictor tiene [[n]] bits.', 'L3_5 · 10'],
        ['Coste = 2ᵐ · n · [[E|entradas]] bits.', 'L3_5 · 13'],
        ['Un (2,2) con 1 K entradas ocupa [[8]] Kbit, lo mismo que un (0,2) con 4 K.', 'L3_5 · 13']], ojo: ['Un (0,2) no mira ningún salto anterior y un (1,2) mira [[uno|1]]. La diapositiva 13 lo describe con uno de más en cada caso.', 'L3_5 · 13'] },
      { t: 'Torneo', f: [
        ['Combina un predictor local y uno [[global]].', 'L3_5 · 14'],
        ['Un [[selector]] elige el más preciso para cada salto.', 'L3_5 · 14'],
        ['El Core i7 combina uno simple de 2 bits, una BHT y uno de salida de [[bucle|bucles]].', 'L3_5 · 16']], extra: verSim('predictores', 'Simular una secuencia') }] },

    { t: 'Planificar y desenrollar', pdf: 'L3_5', idea: 'El compilador tapa las esperas con instrucciones útiles. Si el bucle es corto y no hay con qué, junta varias iteraciones.', bloques: [
      { t: 'Operaciones multiciclo', f: [
        ['Las operaciones largas dedican varios ciclos a EX para no [[alargar|aumentar]] el periodo de reloj.', 'L3_5 · 17'],
        ['**Latencia**: ciclos entre la instrucción que produce un dato y la que lo [[usa|consume|utiliza]].', 'Junio 2026 · C5'],
        ['**Intervalo de iniciación**: ciclos entre dos emisiones del mismo [[tipo]] de operación.', 'Junio 2026 · C5']] },
      { t: 'Bloques básicos', f: [
        ['Un bloque básico es una secuencia sin [[saltos]].', 'L3_5 · 19'],
        ['Suele tener entre [[tres|3]] y seis instrucciones: da poco paralelismo.', 'L3_5 · 19']] },
      { t: 'Planificación', f: [
        ['Se mueven instrucciones [[independientes]] a los ciclos de espera.', 'L3_5 · 20'],
        ['Si se adelanta la suma del índice, hay que corregir el [[desplazamiento]] de las direcciones.', 'L3_5 · 22'],
        ['El bucle de ejemplo pasa de 12 a [[9]] ciclos por iteración.', 'L3_5 · 22']], ojo: ['La diapositiva 22 dice «decrementar t1», pero se [[incrementa]]: por eso el desplazamiento pasa a −8.', 'L3_5 · 22'] },
      { t: 'Desenrollado', f: [
        ['Replica el cuerpo del bucle y reparte el coste del [[control]] entre varias iteraciones.', 'L3_5 · 23'],
        ['Cada copia usa registros [[distintos|diferentes]].', 'L3_5 · 23'],
        ['Con factor 2 y planificado, el ejemplo baja a [[5|cinco]] ciclos por iteración.', 'L3_5 · 24'],
        ['Limitan el factor los registros, el tamaño del [[código]] y que cada vez se gana menos.', 'L3_5 · 25']], extra: verSim('bucles', 'Planificar un bucle') }] },

    { t: 'Marcador', pdf: 'L3_6', idea: 'El hardware deja que se adelanten las instrucciones que no dependen de nada. Todo pasa por los registros, así que los riesgos de nombre siguen costando esperas.', bloques: [
      { t: 'Por qué planificar en ejecución', f: [
        ['El compilador no puede prever los fallos de [[caché]] ni las latencias variables.', 'L3_6 · 2'],
        ['El hardware reordena sin cambiar el [[resultado]].', 'L3_6 · 3'],
        ['La decodificación se divide en emisión en [[orden]] y lectura de operandos fuera de orden.', 'L3_6 · 4'],
        ['El Marcador nació en el CDC [[6600]], en 1963.', 'L3_6 · 5']] },
      { t: 'Etapas y esperas', f: [
        ['**IS**: espera si la unidad está ocupada (riesgo [[estructural]]) o si hay riesgo WAW.', 'L3_6 · 7'],
        ['**RO**: espera hasta que todos los operandos estén escritos. Resuelve [[RAW]].', 'L3_6 · 8'],
        ['**EX**: cada unidad tarda su latencia. La memoria es otra unidad, con EX para la [[dirección]] y M para el acceso.', 'L3_6 · 9'],
        ['**WB**: espera si una instrucción anterior aún no ha leído ese registro. Resuelve [[WAR]].', 'L3_6 · 10']], ojo: ['Una espera en IS [[bloquea|para|detiene]] todas las instrucciones que vienen detrás.', 'L3_6 · 18'] },
      { t: 'Reglas para el cronograma', f: [
        ['RAW: WB del productor y [[RO]] del consumidor pueden ir en el mismo ciclo.', 'Resumen · p. 1'],
        ['WAR: el WB de la posterior va [[después]] de que la anterior termine RO.', 'Resumen · p. 1'],
        ['WAW: la posterior pasa a RO en el ciclo siguiente al [[WB]] de la anterior.', 'Resumen · p. 1'],
        ['Solo una instrucción por ciclo en IF y en [[IS]].', 'Resumen · p. 1']] },
      { t: 'Límites', f: [
        ['No hay [[adelantamiento|forwarding]]: el dato pasa siempre por los registros.', 'L3_6 · 18'],
        ['No hay [[renombrado|renombre|renombramiento|renombrado de registros]]: WAR y WAW siguen parando.', 'L3_6 · 18']], extra: verSim('marcador', 'Simular el Marcador') }] },

    { t: 'Tomasulo', pdf: 'L3_7', idea: 'Cada unidad guarda sus operandos en estaciones de reserva. Al emitir, los nombres de registro se cambian por valores o por la etiqueta de quien los producirá.', bloques: [
      { t: 'Las tres mejoras', f: [
        ['Control [[distribuido]] en las estaciones de reserva.', 'L3_7 · 4'],
        ['[[Renombrado|Renombramiento|Renombre]] de registros: elimina WAR y WAW.', 'L3_7 · 4'],
        ['Bus común de datos (siglas: [[CDB]]): difunde el resultado a quien lo espera sin pasar por los registros.', 'L3_7 · 4']] },
      { t: 'Cómo desaparecen WAR y WAW', f: [
        ['WAR: al emitir se [[copia]] el valor en la estación. Quien escriba después ya no molesta.', 'L3_7 · 5'],
        ['WAW: el registro apunta solo a la estación más [[reciente|última|nueva]].', 'L3_7 · 5']] },
      { t: 'Etapas', f: [
        ['**IS**: necesita una [[estación|estación de reserva]] libre. Si no la hay, espera.', 'L3_7 · 8'],
        ['**EX**: empieza cuando están todos los [[operandos|datos]].', 'L3_7 · 9'],
        ['**WB**: el resultado va por el CDB a estaciones y registros, y la estación queda [[libre]].', 'L3_7 · 10'],
        ['Una instrucción puede empezar EX en el mismo ciclo en que su productor hace [[WB]].', 'Resumen · p. 2']], ojo: ['La espera por operandos se dibuja con guiones después de [[IS]]: la instrucción ya está emitida y espera en la estación.', 'L3_7 · 17'] },
      { t: 'Memoria', f: [
        ['Una carga espera si un almacenamiento anterior tiene dirección [[desconocida]] o igual.', 'L3_7 · 6'],
        ['Los almacenamientos se hacen en [[orden]].', 'L3_7 · 6']] },
      { t: 'Límites', f: [
        ['El [[CDB|bus común|bus común de datos]] se satura si varias unidades acaban a la vez.', 'L3_7 · 16'],
        ['Buscar en las estaciones aumenta el [[consumo|potencia|energía|consumo de energía|consumo de potencia]].', 'L3_7 · 16'],
        ['Los procesadores actuales añaden un [[ROB|búfer de reordenación|reorder buffer|buffer de reordenación]] para retirar las instrucciones en orden.', 'L3_7 · 16']], extra: verSim('tomasulo', 'Simular Tomasulo') }] },

    { t: 'Especulación y ROB', pdf: 'L3_8', idea: 'Se ejecuta por el camino predicho sin comprometerse. El resultado espera en el ROB y solo se hace definitivo, en orden, cuando ya es seguro.', bloques: [
      { t: 'Tres ideas juntas', f: [
        ['Predicción [[dinámica]], especulación que se puede deshacer y planificación dinámica.', 'L3_8 · 3'],
        ['Hacer definitivo un resultado se llama [[confirmación|commit|confirmar]].', 'L3_8 · 3']] },
      { t: 'Búfer de reordenación', f: [
        ['Guarda los resultados desde que acaba la instrucción hasta el [[commit|confirmación]].', 'L3_8 · 5'],
        ['Cada entrada tiene tipo, destino, [[valor]] y un indicador de listo.', 'Junio 2025 · C3'],
        ['Para emitir hace falta sitio en la estación y en el [[ROB|búfer de reordenación|reorder buffer|buffer de reordenación]].', 'L3_8 · 7'],
        ['Las instrucciones posteriores pueden leer operandos [[especulativos]] del ROB.', 'L3_8 · 5']] },
      { t: 'Confirmar', f: [
        ['Solo confirma la instrucción que está en la [[cabeza]] del ROB y ya tiene resultado.', 'L3_8 · 10'],
        ['Un almacenamiento escribe en [[memoria]] al confirmar.', 'L3_8 · 11'],
        ['Si el salto se predijo mal, se [[vacía]] el ROB y se capta el camino correcto.', 'L3_8 · 11'],
        ['La captación correcta empieza en el ciclo siguiente a la [[C|confirmación]] del salto.', 'Resumen · p. 2']], ojo: ['Terminar no es confirmar. Una instrucción puede acabar pronto y esperar muchos ciclos con su [[WB]] hecho.', 'L3_8 · 13'] },
      { t: 'Excepciones precisas', f: [
        ['Una excepción es **imprecisa** si el estado no es el de una ejecución en estricto [[orden]].', 'Enero 2026 · C2'],
        ['Pasa si ya terminó alguna instrucción [[posterior]] a la que falla.', 'Enero 2026 · C2'],
        ['También pasa si queda por terminar alguna [[anterior]].', 'Enero 2026 · C2']], extra: verSim('rob', 'Simular el ROB') }] },

    { t: 'Emisión múltiple y multihilo', pdf: 'L3_8', idea: 'Para pasar de una instrucción por ciclo hay que emitir varias. Y como un solo hilo no llena todos los huecos, se mezclan hilos.', bloques: [
      { t: 'IPC mayor que uno', f: [
        ['**Superescalar estático**: ejecuta en [[orden]] y planifica el compilador.', 'L3_8 · 16'],
        ['**Superescalar dinámico**: ejecuta fuera de [[orden]], pero no especula.', 'L3_8 · 19'],
        ['**Superescalar especulativo**: añade [[especulación]] al dinámico. Ejemplos: Intel Core i7 e IBM Power 7.', 'L3_8 · 16 y 19'],
        ['**VLIW**: el [[compilador]] junta varias operaciones en una instrucción larga.', 'L3_8 · 17']] },
      { t: 'Paralelismo a nivel de hilo', f: [
        ['Cada hilo tiene su [[PC]], sus registros y su contexto.', 'L3_8 · 18'],
        ['El objetivo principal es aumentar el [[throughput|productividad|rendimiento]].', 'L3_8 · 20']] },
      { t: 'Tres formas de mezclar hilos', f: [
        ['**Grano fino**: cambia de hilo cada [[ciclo]]. Ejemplo: Sun Niagara.', 'L3_8 · 21'],
        ['**Grano grueso**: cambia solo en detenciones [[largas]]. Ejemplo: IBM AS/400.', 'L3_8 · 22'],
        ['Con grano grueso, el cambio obliga a [[rellenar|vaciar]] el pipeline.', 'L3_8 · 22'],
        ['**SMT**: emite instrucciones de varios hilos en el [[mismo]] ciclo.', 'L3_8 · 24'],
        ['SMT aprovecha mejor las unidades, pero los hilos se [[interfieren|estorban|molestan]] en las cachés.', 'L3_8 · 23']], ojo: ['Con grano fino cada hilo va más [[lento|despacio]], aunque el conjunto rinda más.', 'L3_8 · 21'], extra: verSim('hilos', 'Comparar los cuatro casos') }] },
  ];
})(globalThis);
