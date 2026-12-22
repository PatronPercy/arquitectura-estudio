/* Teoría del tema 02. [[hueco|variante]] es lo que se oculta en el modo Repaso. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const verSim = (id, t) => () => h('a.boton', { href: '#sim-' + id }, t + ' ▶');
  const caja = (...t) => () => h('div', t.map(x => h('div.formula', x)));
  const tabla = (cab, filas, num) => () => AE.tabla(cab, filas, { num });

  AE.teoria02 = [
    { t: 'Ley de Moore', pdf: 'Tendencias', idea: 'La tecnología cambia muy deprisa y cada componente a su ritmo. Un diseño tiene que contar con ello.', bloques: [
      { t: 'El marco', f: [
        ['La arquitectura de instrucciones es la interfaz entre el [[software]] y el hardware.', 'Tendencias · 2'],
        ['Diseñar es repartir: velocidad y consumo contra complejidad, superficie y [[coste|costo]].', 'Tendencias · 2'],
        ['No todas las piezas mejoran igual de rápido. La que se queda atrás se vuelve un [[cuello de botella|cuellos de botella]].', 'Tendencias · 2']] },
      { t: 'Más transistores', f: [
        ['Cada año cabían en la misma superficie un [[35|35 %]] % más de transistores.', 'Tendencias · 3'],
        ['El área del chip creció además entre un 10 y un [[20]] % al año.', 'Tendencias · 3'],
        ['Juntando las dos cosas, los transistores por chip crecían entre un 40 y un [[55]] % al año.', 'Apuntes 2 · p. 2'],
        ['La ley de Moore no es una ley física: es una tendencia industrial y [[económica]].', 'Tendencias · 3'],
        ['La regla se enunció como duplicar cada año (1965) y se corrigió a cada [[dos|2]] años (1975).', 'Tendencias · 3'],
        ['Hoy se duplican aproximadamente cada [[tres|3]] años.', 'Tendencias · 3'],
        ['El menor crecimiento impulsa el paralelismo, la heterogeneidad y los [[aceleradores|acelerador]].', 'Tendencias · 3']],
        ojo: ['La previsión para 2016 eran 18 720 millones. Un procesador doméstico de ese año se quedó en [[1750|1.750|1 750]].', 'Tendencias · 3'] },
      { t: 'Crecimiento compuesto', f: [
        ['Con una tasa anual r, tras n años el factor es (1 + r) elevado a [[n]].', 'E2_1 · ej. 1'],
        ['Un 42 % anual equivale a duplicar cada [[dos|2]] años.', 'E2_1 · ej. 1'],
        ['Duplicar cada dos años durante seis años multiplica por [[8|ocho]].', 'Tendencias · 3']],
        ojo: ['La cifra de 18 720 millones sale de duplicar cada 18 meses: con dos años serían [[9360|9.360|9 360]].', 'Tendencias · 3'],
        extra: verSim('tendencias', 'Probar tasas en el simulador') }] },

    { t: 'Ancho de banda y latencia', pdf: 'Tendencias', idea: 'Se mueven muchos más datos por segundo, pero cada acceso sigue tardando casi lo mismo. Esa diferencia manda en el diseño.', bloques: [
      { t: 'Dos medidas distintas', f: [
        ['Ancho de banda: cuántos datos pasan en cada unidad de [[tiempo]].', 'Tendencias · 5'],
        ['La latencia es el tiempo desde que empieza una operación hasta su [[resultado|final|fin]].', 'Tendencias · 6'],
        ['El ancho de banda mejora mucho más deprisa que la [[latencia]].', 'Apuntes 2 · p. 4']] },
      { t: 'Cuánto han mejorado', f: [
        ['En procesadores, el ancho de banda se multiplicó por decenas de miles (32 000 a 40 000). La latencia mejoró solo de 50 a [[90]] veces.', 'Apuntes 2 · p. 4'],
        ['Memoria y disco mejoraron su ancho de banda entre 400 y 2 400 veces. Su latencia, solo entre 8 y [[9]] veces.', 'Apuntes 2 · p. 4'],
        ['La brecha de ancho de banda entre CPU, memoria y [[disco]] crece con el tiempo.', 'Tendencias · 5'],
        ['Para esconder la espera se usan cachés, prefetching, predicción y [[multihilo|multithreading]].', 'Tendencias · 6']],
        ojo: ['Las gráficas de evolución usan escala [[logarítmica]]: una recta es un crecimiento exponencial.', 'Tendencias · 5'] },
      { t: 'Memorias', f: [
        ['La SRAM, rápida y cara, se usa en las [[cachés|cache]]. La DRAM, en la memoria principal.', 'Apuntes 2 · p. 2'],
        ['La DRAM necesita [[refresco|refrescarse|refrescar|refresh]] periódico: pierde la carga.', 'Apuntes 2 · p. 3'],
        ['La DRAM ha evolucionado sobre todo en ancho de banda, más que en [[latencia]].', 'Apuntes 2 · p. 2'],
        ['La memoria flash es [[no volátil|persistente]]: guarda los datos sin alimentación.', 'Apuntes 2 · p. 3'],
        ['La flash hay que borrarla por [[bloques|bloque]] antes de reescribirla.', 'Apuntes 2 · p. 4']] },
      { t: 'La presión sobre la memoria', f: [
        ['Con la CPU doblando cada cinco años y el ancho de banda subiendo un 50 %, la relación CPU / ancho de banda [[crece|sube|aumenta]].', 'E2_1 · ej. 2'],
        ['El tiempo de transferencia es datos partido por [[ancho de banda]].', 'E2_1 · ej. 2'],
        ['La brecha se palía con [[cachés|cache|memoria caché]] y registros.', 'E2_1 · ej. 2']] }] },

    { t: 'Potencia, TDP y energía', pdf: 'Tendencias', idea: 'La potencia dimensiona la fuente y el ventilador. La energía es lo que se paga y lo que gasta la batería. No son lo mismo.', bloques: [
      { t: 'TDP y potencia máxima', f: [
        ['La potencia térmica de diseño (TDP) se usa para dimensionar la [[refrigeración|disipación|enfriamiento]].', 'Tendencias · 7'],
        ['El TDP se puede superar durante intervalos [[limitados|cortos]].', 'Tendencias · 7'],
        ['Con temperaturas altas el hardware baja frecuencia, voltaje o [[actividad]].', 'Tendencias · 7'],
        ['Como regla práctica, el pico de potencia es el TDP por [[1,5|1.5]].', 'Tendencias · 7'],
        ['La fuente de alimentación se dimensiona para la potencia [[máxima]].', 'Tendencias · 7']] },
      { t: 'Energía', f: [
        ['La energía suma la potencia a lo largo del [[tiempo]].', 'Tendencias · 7'],
        ['Un vatio es un julio por [[segundo|s]].', 'Tendencias · 7'],
        ['Una ejecución más rápida puede gastar menos [[energía]] aunque use más potencia.', 'Tendencias · 7'],
        ['Con 1,5 veces la potencia y la quinta parte del tiempo, la energía queda en el [[30|30 %]] %.', 'Tendencias · 8'],
        ['Para consumo y tiempo a la vez se usa el producto [[energía–tiempo|energia-tiempo|EDP]].', 'Tendencias · 8']],
        ojo: ['Comparar solo potencias engaña. Hace falta E = P · [[t|tiempo]].', 'Tendencias · 8'] },
      { t: 'El muro de la potencia', f: [
        ['El Intel 80386 gastaba 2 W (1986); un i7-6700K, [[95]] W (2015).', 'Tendencias · 11'],
        ['El límite de disipación que frenó la frecuencia se llama power [[wall]].', 'Tendencias · 11'],
        ['La frecuencia creció un 40 % al año hasta 2003 y después apenas un [[2]] % al año.', 'Tendencias · 12'],
        ['Ese estancamiento de la frecuencia se llama frequency [[wall]].', 'Tendencias · 12']] }] },

    { t: 'Potencia dinámica y estática', pdf: 'Tendencias', idea: 'La dinámica se gasta al conmutar. La estática se gasta por estar encendido. Con el voltaje bajan las dos.', bloques: [
      { t: 'Dinámica', f: [
        ['En CMOS mucho consumo viene de cargar y descargar [[capacidades|capacitancias|condensadores]].', 'Tendencias · 9'],
        ['La energía dinámica de una conmutación es ½ · XC · V al [[cuadrado|2]].', 'Tendencias · 9'],
        ['La potencia dinámica es ½ · XC · V² · [[f|frecuencia]].', 'Tendencias · 9'],
        ['La energía por conmutación no depende de la [[frecuencia|f]]; la potencia sí.', 'Apuntes 2 · p. 5'],
        ['Bajar el voltaje reduce la potencia, pero limita la [[frecuencia]] máxima.', 'Tendencias · 9']],
        extra: caja('Ed ≈ ½ · XC · V²', 'Pd ≈ ½ · XC · V² · f') },
      { t: 'Bajar voltaje y frecuencia', f: [
        ['Con un 15 % menos de voltaje la energía dinámica queda en [[0,72|0.72]].', 'Tendencias · 10'],
        ['Con un 15 % menos de voltaje y de frecuencia la potencia queda en [[0,61|0.61]].', 'Tendencias · 10'],
        ['Una frecuencia menor puede alargar el [[tiempo]]: el ahorro se mide con E = P · t.', 'Tendencias · 10']],
        ojo: ['Bajar **solo** la frecuencia reduce la potencia dinámica, pero no la energía dinámica de una tarea: son los mismos [[ciclos|conmutaciones]].', 'Tendencias · 9'] },
      { t: 'Estática', f: [
        ['La potencia estática existe sin conmutación, por las corrientes de [[fuga|fugas]].', 'Tendencias · 14'],
        ['Se aproxima como corriente estática por [[voltaje|V|tensión]].', 'Tendencias · 14'],
        ['Más transistores aumentan las [[pérdidas|fugas]] acumuladas.', 'Tendencias · 14'],
        ['Reparto típico en una CPU trabajando: cuatro quintos dinámica y un [[20|20 %]] % estática.', 'Tendencias · 14'],
        ['Chips de alto rendimiento, con mucha SRAM, pueden perder hasta un [[50]] % en estática.', 'Apuntes 2 · p. 8']],
        extra: verSim('potencia', 'Comparar dos sistemas') }] },

    { t: 'Técnicas de eficiencia', pdf: 'Tendencias', idea: 'Apagar lo que no se usa y correr solo lo deprisa que haga falta.', bloques: [
      { t: 'Apagar', f: [
        ['Clock gating detiene el [[reloj|clock]] de las unidades inactivas.', 'Tendencias · 13'],
        ['Power gating desconecta la [[alimentación|corriente]] y así reduce las fugas.', 'Tendencias · 13'],
        ['El power gating añade [[latencia]] de reactivación.', 'Tendencias · 13'],
        ['Cuanto más dura la [[inactividad]], más profundo es el estado de reposo.', 'Tendencias · 13'],
        ['Por ejemplo: sin cálculo en coma flotante, se apaga la unidad de [[coma flotante|FP|punto flotante]].', 'Apuntes 2 · p. 6']] },
      { t: 'Ajustar el ritmo', f: [
        ['Con DVFS, si hay poco trabajo se baja el voltaje y la [[frecuencia]].', 'Tendencias · 13'],
        ['Mientras no se caliente demasiado, el chip puede acelerarse solo de forma [[temporal|temporalmente]].', 'Tendencias · 13'],
        ['Un Intel Core i9 de 120 W tiene picos de [[253]] W.', 'Tendencias · 13'],
        ['Un núcleo eficiente a la mitad de voltaje gasta la [[cuarta|1/4|0,25]] parte de energía dinámica.', 'E2_1 · ej. 4']],
        extra: verSim('dvfs', '¿A qué ritmo conviene correr?') }] },

    { t: 'Coste y yield', pdf: 'Tendencias', idea: 'El chip cuesta más que su silicio, y cuanto más grande es, peor sale.', bloques: [
      { t: 'Qué se paga', f: [
        ['Además del silicio se pagan la placa, la memoria, el encapsulado, el montaje, las pruebas y el [[desarrollo]].', 'Tendencias · 15'],
        ['Una caché mayor mejora las prestaciones, pero aumenta el área y el [[coste|costo]].', 'Tendencias · 15'],
        ['El coste de un circuito integrado suma dado, prueba y encapsulado, y lo divide por el [[yield|rendimiento]] final.', 'Tendencias · 15']],
        extra: caja('Coste del CI = (dado + prueba del dado + encapsulado y prueba final) / yield de la prueba final') },
      { t: 'Cómo baja', f: [
        ['Cómo baja con el tiempo lo que cuesta cada unidad es la curva de [[aprendizaje]].', 'Tendencias · 16'],
        ['Experiencia, automatización y menos [[defectos]] bajan el coste.', 'Tendencias · 16'],
        ['Yield: de todos los circuitos de una oblea, qué parte sale [[funcionales|funcional]].', 'Tendencias · 16'],
        ['Un chip grande tiene más fácil caer en un defecto, así que cada uno bueno sale más [[caro]].', 'Tendencias · 16'],
        ['Más volumen reparte los costes [[fijos]] y baja el precio unitario.', 'Tendencias · 16'],
        ['En centros de datos, energía, refrigeración, mantenimiento y espacio pueden pesar tanto como la [[compra|adquisición]].', 'Tendencias · 16'],
        ['La métrica de la curva de aprendizaje es el [[yield|rendimiento del proceso|rendimiento]].', 'Junio 2025 · C1']],
        ojo: ['Si el yield se duplica, el coste por chip bueno se reduce a la [[mitad]].', 'Apuntes 2 · p. 8'],
        extra: verSim('coste', 'Coste según el área') }] },

    { t: 'Fiabilidad y disponibilidad', pdf: 'Apuntes 2', idea: 'Fiabilidad: aguantar sin fallar un periodo. Disponibilidad: estar funcionando cuando te preguntan.', bloques: [
      { t: 'Fiabilidad', f: [
        ['La fiabilidad es la probabilidad de funcionar bien durante un [[periodo|intervalo]], en unas condiciones dadas.', 'Apuntes 2 · p. 8'],
        ['Si X es el tiempo de vida, R(t) es la probabilidad de que X supere t. Al empezar vale [[1|uno]].', 'Apuntes 2 · p. 9'],
        ['Con tasa de fallos constante la fiabilidad es [[exponencial]].', 'Apuntes 2 · p. 9'],
        ['Un sistema en **serie** falla si falla cualquiera: su fiabilidad es el [[producto|multiplicación]].', 'Apuntes 2 · p. 9'],
        ['Un sistema en **paralelo** falla solo si fallan todos: se multiplican las probabilidades de [[fallo]].', 'Apuntes 2 · p. 9']],
        extra: caja('Serie: R = R₁ · R₂ · … · Rₙ', 'Paralelo: R = 1 − (1 − R₁) · (1 − R₂) · … · (1 − Rₙ)') },
      { t: 'Disponibilidad', f: [
        ['La disponibilidad es la probabilidad de estar funcionando en un [[instante|momento]] dado.', 'Apuntes 2 · p. 10'],
        ['MTTF es el tiempo medio hasta el [[fallo]].', 'Apuntes 2 · p. 10'],
        ['MTTR es el tiempo medio de [[reparación]].', 'Apuntes 2 · p. 10'],
        ['A = MTTF / (MTTF + [[MTTR]]).', 'Enero 2025 · C1'],
        ['FIT son los fallos en 10⁹ horas: FIT = 10⁹ / [[MTTF]].', 'Apuntes 2 · p. 10'],
        ['En serie, la disponibilidad del sistema es el [[producto|multiplicación]] de las disponibilidades.', 'Apuntes 2 · p. 11']],
        ojo: ['Con FIT = 10⁹ / MTTF el MTTF sale en [[horas|h]]. Si el MTTR está en días, pásalo a horas.', 'Enero 2025 · P1'] },
      { t: 'Cuántos nueves', f: [
        ['Con un 99 % de disponibilidad hay unos [[3,65|3.65]] días al año sin servicio.', 'Apuntes 2 · p. 10'],
        ['Con un 99,9 % son unas [[8]] horas y 45 minutos.', 'Apuntes 2 · p. 10'],
        ['Con un 99,999 % son unos [[5]] minutos al año.', 'Apuntes 2 · p. 10']],
        extra: tabla(['Disponibilidad', 'Sin servicio al año'], [['99 %', '3,65 días'], ['99,9 %', '8 h 45 min'], ['99,99 %', '52 min'], ['99,999 %', '5 min 15 s']], [1]) }] },

    { t: 'Métricas de rendimiento', pdf: 'Rendimiento', idea: 'Rápido puede querer decir «responde antes» o «hace más trabajo por hora». Primero hay que decidir cuál.', bloques: [
      { t: 'Qué se mide', f: [
        ['En aplicaciones interactivas importa la [[latencia]]; en servicios, el throughput.', 'Rendimiento · 2'],
        ['El throughput son trabajos completados por unidad de [[tiempo]].', 'Rendimiento · 2'],
        ['Latencia y throughput pueden moverse en sentido [[opuesto|contrario]].', 'Rendimiento · 2'],
        ['El rendimiento depende del hardware, del software y de la [[carga de trabajo|carga]].', 'Rendimiento · 2']] },
      { t: 'Rendimiento y aceleración', f: [
        ['El rendimiento es el [[inverso]] del tiempo de ejecución.', 'Rendimiento · 3'],
        ['Decir que B corre n veces más que A es que n = tiempo de A / tiempo de [[B]].', 'Rendimiento · 3'],
        ['La aceleración no tiene unidades y necesita un sistema de [[referencia]].', 'Rendimiento · 3'],
        ['Para comparar hay que usar el mismo programa, los mismos datos y las mismas [[condiciones]].', 'Rendimiento · 3']],
        extra: caja('R = 1 / T', 'n = T_A / T_B = R_B / R_A') },
      { t: 'Tiempos', f: [
        ['El tiempo de respuesta lo cuenta todo: cálculo, sistema operativo, E/S y las [[interferencias]] de otros.', 'Rendimiento · 4'],
        ['El tiempo de CPU excluye la [[E/S|entrada/salida|entrada salida|IO]].', 'Rendimiento · 4'],
        ['Con varios procesadores, el tiempo de CPU puede ser [[mayor]] que el de respuesta.', 'Apuntes 2.2 · p. 2']] }] },

    { t: 'Benchmarks', pdf: 'Rendimiento', idea: 'Un programa fijo para medir siempre igual. Vale para su dominio, no para todo.', bloques: [
      { t: 'Qué son', f: [
        ['Un benchmark ejecuta un trabajo [[definido|definida|fijo]] para poder comparar cifras.', 'Rendimiento · 5'],
        ['Caracteriza el sistema en un [[dominio]], no da una cifra universal.', 'Rendimiento · 5'],
        ['La clasificación puede cambiar según la [[carga]].', 'Rendimiento · 5']] },
      { t: 'Tipos', f: [
        ['Un [[kernel|kernels|núcleo]] es un trozo crítico sacado de su programa.', 'Rendimiento · 6'],
        ['Los programas de [[juguete]] son simples y poco representativos.', 'Rendimiento · 6'],
        ['Un benchmark [[sintético|sintetico]] se inventa para parecerse a programas reales.', 'Rendimiento · 6'],
        ['Cuanto más artificial es la prueba, menor es su [[generalización]].', 'Rendimiento · 6']] },
      { t: 'Suites', f: [
        ['Una [[suite]] reúne programas diversos que se ejecutan por separado.', 'Rendimiento · 7'],
        ['Conviene mirar cada resultado, no solo la [[media|promedio]].', 'Rendimiento · 7'],
        ['SPEC CPU 2017 castiga sobre todo el procesador: tiene pruebas de enteros y de [[coma flotante|punto flotante]].', 'Rendimiento · 8'],
        ['Los benchmarks TPC miden el procesamiento de [[transacciones]].', 'Apuntes 2.2 · p. 4']] }] },

    { t: 'Ley de Amdahl', pdf: 'Rendimiento', idea: 'Lo que no mejoras acaba mandando. La parte mejorable se mide en tiempo.', bloques: [
      { t: 'La idea', f: [
        ['Acelerar una zona no acelera en la misma medida el [[programa|aplicación]] entero.', 'Rendimiento · 10'],
        ['Sirve igual para repartir en hilos, mejorar la memoria, el procesador o la [[E/S|entrada/salida]].', 'Rendimiento · 10'],
        ['La aceleración es tiempo original partido por tiempo [[mejorado|nuevo]].', 'Rendimiento · 11'],
        ['Una aceleración menor que 1 es una [[degradación|empeoramiento]].', 'Rendimiento · 11'],
        ['Los dos sistemas tienen que hacer exactamente el mismo [[trabajo]].', 'Rendimiento · 11']] },
      { t: 'La fórmula', f: [
        ['F es la fracción mejorable del [[tiempo]] de ejecución.', 'Rendimiento · 12'],
        ['El nuevo tiempo de la parte mejorable es F · T / [[SM]].', 'Rendimiento · 12'],
        ['La parte no mejorable sigue costando (1 − F) · T.', 'Rendimiento · 12'],
        ['El límite, con una mejora infinita, es 1 / ([[1-F|1−F]]).', 'Rendimiento · 13'],
        ['Con tamaño de problema fijo se llama [[strong scaling|escalado fuerte]].', 'Rendimiento · 13']],
        extra: caja('S = 1 / ((1 − F) + F / SM)', 'S máximo = 1 / (1 − F)') },
      { t: 'Qué implica', f: [
        ['Con un 90 % de cómputo que mejora 5 veces, el servidor entero mejora [[3,57|3.57]].', 'Rendimiento · 14'],
        ['Con F = 0,8 el máximo es [[5|cinco]].', 'Rendimiento · 15'],
        ['Aumentar la parte paralelizable puede aportar más que añadir [[procesadores|procesador]].', 'Rendimiento · 15'],
        ['Comunicación, sincronización y [[desequilibrio]] reducen la aceleración real.', 'Rendimiento · 15'],
        ['Primero mide dónde se va el [[tiempo]]; después decide qué rediseñar.', 'Rendimiento · 16'],
        ['Arreglado un cuello de botella, suele aparecer el [[siguiente]].', 'Rendimiento · 16']] },
      { t: 'Varias mejoras distintas', f: [
        ['Si trozos de la parte mejorable aceleran distinto, cada trozo se divide por [[su|su propia]] aceleración.', 'Apuntes 2.2 · p. 4'],
        ['En junio de 2025 se divide por 2 la coma flotante y por [[4|cuatro]] el resto del paralelo.', 'Junio 2025 · P1']],
        ojo: ['La parte que no se reparte entre núcleos no mejora al añadirlos, aunque el disco u otra mejora sí la [[acelere|acelerar]].', 'E2_2 · ej. 1'],
        extra: verSim('amdahl', 'Amdahl por partes') }] },

    { t: 'Eficiencia y Gustafson', pdf: 'Rendimiento', idea: 'La eficiencia dice cuánto aprovechas cada procesador. Gustafson pregunta otra cosa: cuánto trabajo más puedes hacer.', bloques: [
      { t: 'Eficiencia', f: [
        ['La eficiencia es la aceleración partida por el número de [[procesadores|M]].', 'Rendimiento · 17'],
        ['El valor ideal es [[1|100 %|100%]].', 'Rendimiento · 17'],
        ['Baja por sincronización, comunicación y la parte [[secuencial]].', 'Rendimiento · 17'],
        ['Con F fija, al añadir procesadores la eficiencia de Amdahl [[baja|cae|disminuye]].', 'Rendimiento · 18']],
        extra: caja('E = S / M') },
      { t: 'Gustafson', f: [
        ['Quien tiene más máquina suele resolver problemas más [[grandes|grande]].', 'Rendimiento · 19'],
        ['S = M − (1 − F) · (M − [[1|uno]]).', 'Rendimiento · 19'],
        ['1 − F es la parte no [[paralelizable]].', 'Rendimiento · 19'],
        ['También se llama [[weak scaling|escalado débil]].', 'Rendimiento · 19']] },
      { t: 'Compararlas', f: [
        ['Amdahl supone que el tamaño del problema es [[constante|fijo]].', 'E2_2 · ej. 2'],
        ['Con F = 0,8, la eficiencia de Gustafson tiende a [[0,8|80 %|80%]].', 'E2_2 · ej. 3'],
        ['Pasar de 10 a 100 procesadores con F = 0,8 sube la aceleración poco y hunde la [[eficiencia]].', 'E2_2 · ej. 3']],
        extra: verSim('escalado', 'Comparar las curvas') }] },

    { t: 'Ecuación de la CPU y CPI', pdf: 'L3_3', idea: 'Tiempo = instrucciones · ciclos por instrucción · periodo. Las tres cosas, y todas a la vez.', bloques: [
      { t: 'La ecuación', f: [
        ['El tiempo de un programa son sus ciclos partidos por la [[frecuencia]].', 'L3_3 · 2'],
        ['Más frecuencia no siempre reduce el tiempo: el hardware puede necesitar más [[ciclos]].', 'L3_3 · 2'],
        ['CPI son los ciclos partidos por el número de [[instrucciones|IC]].', 'L3_3 · 3'],
        ['T = IC · CPI · [[periodo|T]].', 'L3_3 · 3'],
        ['Reducir un 10 % cualquiera de los tres reduce un [[10|10 %]] % el tiempo, si los otros no cambian.', 'L3_3 · 4'],
        ['Los factores interactúan: bajar IC puede subir el [[CPI]] o el periodo.', 'L3_3 · 4']],
        extra: caja('t = IC · CPI / f') },
      { t: 'Por clases', f: [
        ['Los ciclos son la suma de IC de cada clase por su [[CPI]].', 'L3_3 · 5'],
        ['El CPI global es la media ponderada por la fracción de [[instrucciones]] de cada clase.', 'L3_3 · 5'],
        ['Acelerar toda la coma flotante (CPI 1,6225) gana a acelerar mucho solo la raíz cuadrada (CPI [[1,6375|1.6375]]).', 'L3_3 · 7'],
        ['La fracción de **tiempo** de una clase es su % de instrucciones por su CPI, partido por el [[CPI]] medio.', 'Enero 2026 · C7']],
        ojo: ['En Amdahl, F es fracción de [[tiempo]], no de instrucciones. Solo coinciden si todas las clases tienen el mismo CPI.', 'Enero 2026 · C7'],
        extra: verSim('cpi', 'CPI por clases') }] },

    { t: 'Roofline (solo en examen)', pdf: 'Enero 2025', idea: 'Visto solo en examen. Un programa está limitado por la memoria o por el cálculo, según cuántas operaciones hace por cada byte.', bloques: [
      { t: 'Lo que ha preguntado el examen', f: [
        ['La intensidad aritmética son las operaciones en coma flotante partidas por los [[bytes|byte]] accedidos.', 'Enero 2025 · C5'],
        ['Se expresa en FLOP/[[byte|B]].', 'Enero 2025 · C5'],
        ['El rendimiento máximo de coma flotante son las operaciones que se pueden hacer por unidad de [[tiempo]].', 'Enero 2025 · C5'],
        ['Se expresa en [[GFLOP/s|GFLOPS|gflop/s]].', 'Enero 2025 · C5']] },
      { t: 'Complemento (fuera del material)', f: [
        ['El rendimiento alcanzable es el menor de dos techos: el máximo y el ancho de banda por la [[intensidad]].', 'Complemento · fuera del material'],
        ['Los dos techos se cortan en máximo partido por [[ancho de banda]].', 'Complemento · fuera del material']],
        extra: caja('GFLOP/s = min(máximo, ancho de banda · intensidad)', 'corte = máximo / ancho de banda') },
      { t: 'Leer un bucle', f: [
        ['En a[i] = b[i] + s · c[i] hay [[2|dos]] FLOP por vuelta.', 'Complemento · fuera del material'],
        ['Con datos de 8 bytes se mueven [[24]] bytes: dos lecturas y una escritura.', 'Complemento · fuera del material']],
        extra: verSim('roofline', 'Probar el modelo') }] },
  ];
})(globalThis);
