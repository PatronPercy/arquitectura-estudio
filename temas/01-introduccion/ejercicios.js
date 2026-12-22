/* Ejercicios propios del tema 01, al estilo de las cuestiones cortas de 0,5 puntos.
   El tema no tiene boletín ni cuestión propia en los exámenes. Los números salen de los motores. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, m = AE.m, f = AE.fmt;
  AE.ejercicios01 = function () {
    const tabla = (cab, filas) => () => AE.tabla(cab, filas);
    const sim = (id, t) => () => h('p', h('a', { href: '#sim-' + id }, t));
    const op = l => l.map(x => Array.isArray(x) ? x : [x, x]);
    const FLYNN = op(['SISD', 'SIMD', 'MIMD']);
    const sel = (t, r, o) => ({ t, r, op: op(o) });
    const vec = (n, U, ops) => m.flynnEjecuta({ a: Array(n).fill(1), b: Array(n).fill(2), ops: m.flynnOps(ops || '+', n), unidades: U });
    const v16 = vec(16, 4), v18 = vec(18, 4), mez = vec(8, 4, '++++**--');
    const grafo = m.tareasPlan(m.tareasLee('A 4\nB 3 A\nC 6 A\nD 2 B C'), { nucleos: 2 });
    const carga = m.tareasPlan(m.tareasLee('T1 5\nT2 5\nT3 5\nT4 9'), { nucleos: 4 });
    const igual = m.tareasPlan(m.tareasLee('T1 6\nT2 6\nT3 6\nT4 6'), { nucleos: 4 });
    const fino = m.tareasPlan(m.tareasLee('T1 1\nT2 1\nT3 1\nT4 1\nT5 1\nT6 1\nT7 1\nT8 1'), { nucleos: 4, coste: 3 });
    const curva = m.revCurva(1986, 2003), chips = m.REV_CHIPS;
    const mod = m.revRendimiento([{ nombre: 'A', ghz: 3.4, ipc: 1, nucleos: 1 }, { nombre: 'B', ghz: 3.2, ipc: 1.5, nucleos: 4 }], 0.8)[1];
    const clase = o => m.clsEvalua(o).ganadoras[0];
    const CL = m.CLS_LISTA.map(c => [c.id, c.nombre]);
    const casosC = [
      ['Un termostato de 30 $ con un chip de 2 $, que funciona años a pilas', { sistema: 30, micro: 2, factores: ['coste', 'energia', 'fiabilidad'] }],
      ['Una tienda en línea que no puede caerse y atiende miles de compras a la vez (equipo de 200.000 $ con procesadores de 1.800 $)', { sistema: 200000, micro: 1800, factores: ['throughput', 'disponibilidad', 'escalabilidad'] }],
      ['Una nave con decenas de miles de máquinas que trabajan como una sola (100 millones de dólares, chips de 150 $)', { sistema: 1e8, micro: 150, factores: ['precio-rend', 'throughput', 'proporcional', 'nodos'] }],
      ['Un sobremesa de 1.200 $ para jugar y ampliar, con chip de 300 $', { sistema: 1200, micro: 300, factores: ['precio-rend', 'grafico', 'ampliar'] }],
    ].map(([t, r]) => ({ t, r: clase(r) }));
    const top = [['El Capitan', 1809, 2821.10, 29685], ['JUPITER Booster', 1000, 1226.28, 15794]];
    const efi = ([, rmax, rpeak]) => rmax / rpeak * 100, gfw = ([, rmax, , kw]) => rmax * 1e6 / (kw * 1e3);

    return [
      { id: 'flynn', tipo: 'Flynn y paralelismo', t: 'Clasificar con Flynn', fte: 'Propio, según L1_1 · 19', puntos: 0.5, enun: ['Indica la categoría de Flynn de cada sistema.'],
        campos: [sel('Un núcleo sencillo que suma dos números por instrucción, uno detrás de otro', 'SISD', ['SISD', 'SIMD', 'MIMD']), sel('Una instrucción vectorial que suma 8 parejas de números', 'SIMD', ['SISD', 'SIMD', 'MIMD']),
          sel('Cuatro núcleos, cada uno ejecuta un programa distinto', 'MIMD', ['SISD', 'SIMD', 'MIMD']), sel('Miles de nodos que atienden peticiones independientes', 'MIMD', ['SISD', 'SIMD', 'MIMD'])],
        pistas: ['Cuenta flujos de instrucciones y flujos de datos.'],
        sol: ['Uno y uno: **SISD**.', 'Una instrucción, muchos datos: **SIMD**.', 'Cada núcleo lleva su propio control: **MIMD**. Las peticiones repartidas entre nodos son RLP, que también es MIMD.', 'Flynn no mira la memoria ni la red que une los nodos.'] },
      { id: 'tipos', tipo: 'Flynn y paralelismo', t: 'Qué paralelismo es', fte: 'Propio, según L1_1 · 18 y 19', puntos: 0.5, enun: ['Elige el tipo de paralelismo principal en cada situación.'],
        campos: [['El procesador capta una instrucción mientras ejecuta la anterior', 'instr'], ['Se aumenta el brillo de todos los píxeles con la misma operación', 'datos'], ['Un hilo descomprime audio y otro dibuja la ventana', 'tareas'], ['Mil usuarios consultan y cada petición va a un nodo', 'peticiones']]
          .map(([t, r]) => ({ t, r, op: [['instr', 'De instrucciones (ILP)'], ['datos', 'De datos'], ['tareas', 'De tareas'], ['peticiones', 'De peticiones (RLP)']] })),
        sol: ['Solapar etapas de instrucciones distintas es **ILP**: lo hacen hardware y compilador.', 'La misma operación sobre elementos independientes: **datos**.', 'Actividades diferentes: **tareas**.', 'Peticiones independientes repartidas entre nodos: **RLP**.'] },
      { id: 'vector', tipo: 'Flynn y paralelismo', t: 'Cuántas instrucciones SIMD', fte: 'Propio, según L1_1 · 19', puntos: 0.5, enun: ['Se suman dos vectores elemento a elemento. Cada suma tarda un ciclo. La máquina SIMD tiene 4 carriles y una instrucción opera sobre hasta 4 parejas.'],
        campos: [{ t: 'Instrucciones en SISD con 16 elementos', r: v16.maquinas[0].instrucciones }, { t: 'Instrucciones SIMD con 16 elementos', r: v16.maquinas[1].instrucciones }, { t: 'Instrucciones SIMD con 18 elementos', r: v18.maquinas[1].instrucciones }, { t: 'Ocupación de los carriles con 18', u: '%', r: v18.maquinas[1].ocupacion * 100 }],
        pistas: ['Con 18 sobran 2 elementos. Aun así hace falta una instrucción entera.'],
        sol: [`SISD: una por elemento, **${v16.maquinas[0].instrucciones}**.`, `SIMD: 16 / 4 = **${v16.maquinas[1].instrucciones}**.`, `18 / 4 = 4,5, así que hacen falta **${v18.maquinas[1].instrucciones}**.`, `Ocupación: 18 / (5 · 4) = **${f(v18.maquinas[1].ocupacion * 100, 1)} %**.`, sim('flynn', 'Verlo ciclo a ciclo')] },
      { id: 'mezcla', tipo: 'Flynn y paralelismo', t: 'Cuando las operaciones no son iguales', fte: 'Propio, según L1_1 · 19', puntos: 0.5, enun: ['Hay 8 operaciones independientes: 4 sumas, 2 multiplicaciones y 2 restas. Cada una tarda un ciclo. SIMD y MIMD tienen 4 unidades. SIMD solo junta operaciones iguales. No cuentes coste de coordinación.'],
        campos: [{ t: 'Ciclos en SISD', r: mez.maquinas[0].ciclos }, { t: 'Ciclos en SIMD', r: mez.maquinas[1].ciclos }, { t: 'Ciclos en MIMD', r: mez.maquinas[2].ciclos }],
        sol: [`SISD: una tras otra, **${mez.maquinas[0].ciclos}**.`, `SIMD: una instrucción de sumas, otra de multiplicaciones y otra de restas, **${mez.maquinas[1].ciclos}**.`, `MIMD: cada procesador ejecuta lo que quiera, **${mez.maquinas[2].ciclos}**. Es más general que SIMD.`] },
      { id: 'dag', tipo: 'Reparto de trabajo', t: 'Camino crítico', fte: 'Propio, según L1_1 · 17 y 18', puntos: 0.5, enun: ['Cuatro tareas en 2 núcleos, sin coste de coordinación. A dura 4. B (3) y C (6) necesitan A. D (2) necesita B y C.'],
        campos: [{ t: 'Longitud del camino crítico', u: 'ticks', r: grafo.critico }, { t: 'Tiempo total con 2 núcleos', u: 'ticks', r: grafo.total }, { t: 'Aceleración frente a un núcleo', r: grafo.aceleracion }],
        pistas: ['El camino crítico es la cadena de dependencias más larga.'],
        sol: [`Caminos: A, B, D = 9 y A, C, D = 12. Crítico: **${grafo.critico}**.`, `B cabe a la vez que C. Total: **${grafo.total}**.`, `En serie son ${grafo.serie}. Aceleración: ${grafo.serie} / ${grafo.total} = **${f(grafo.aceleracion, 2)}**.`, 'Más núcleos no la mejorarían: el camino crítico ya manda.', sim('tareas', 'Probar en el simulador')] },
      { id: 'carga', tipo: 'Reparto de trabajo', t: 'Reparto de carga', fte: 'Propio, según L1_1 · 13 y 17', puntos: 0.5, enun: ['Cuatro trozos independientes duran 5, 5, 5 y 9. Hay 4 núcleos y no hay coste de coordinación. En otro reparto, el mismo trabajo se divide en cuatro trozos de 6.'],
        campos: [{ t: 'Tiempo con 5, 5, 5 y 9', r: carga.total }, { t: 'Aceleración con ese reparto', r: carga.aceleracion }, { t: 'Aceleración con trozos de 6', r: igual.aceleracion }],
        sol: [`Manda el trozo más largo: **${carga.total}**.`, `En serie son 24. Aceleración: 24 / 9 = **${f(carga.aceleracion, 2)}**.`, `Con trozos iguales: 24 / 6 = **${f(igual.aceleracion, 2)}**. El reparto de la carga decide.`] },
      { id: 'grano', tipo: 'Reparto de trabajo', t: 'Grano demasiado fino', fte: 'Propio, según L1_1 · 17', puntos: 0.5, enun: ['Ocho tareas de 1 tick en 4 núcleos. Coordinar cada tarea cuesta 3 ticks más en el núcleo que la ejecuta. En serie y sin coordinar se tardan 8 ticks.'],
        campos: [{ t: 'Tiempo en paralelo', u: 'ticks', r: fino.total }, { t: 'Aceleración (serie entre paralelo)', r: fino.aceleracion }, { t: '¿Qué convendría?', r: 'gordo', op: [['gordo', 'Juntar trabajo en tareas más grandes'], ['mas', 'Partir en tareas aún más pequeñas'], ['nada', 'Nada: ya va más rápido que en serie']] }],
        sol: [`Cada tarea ocupa 4 ticks. Van dos tandas de 4 tareas: **${fino.total}**.`, `8 / ${fino.total} = **${f(fino.aceleracion, 2)}**: no se gana nada.`, 'Con tareas más grandes el coste fijo pesa menos. Es elegir la granularidad adecuada.'] },
      { id: 'curva', tipo: 'Revoluciones y cifras', t: 'Crecer un 52 % al año', fte: 'Propio, según L1_1 · 5', puntos: 0.5, enun: ['Entre 1986 y 2003 el rendimiento creció alrededor de un 52 % al año. Calcula el factor de esos 17 años. Calcula también cuántos años tarda en doblarse.'],
        campos: [{ t: 'Factor de mejora en 17 años', r: curva.factor, tol: 0.03 }, { t: 'Años para doblar al 52 %', r: m.revDoblar(0.52), tol: 0.03 }, { t: 'Años para doblar al 3,5 %', r: m.revDoblar(0.035), tol: 0.03 }],
        pistas: ['Factor = (1 + r) elevado a los años. Para doblar: ln 2 / ln(1 + r).'],
        sol: [`1,52^17 ≈ **${f(curva.factor, 0)}**. La gráfica pasa de 5 a 6.043, unas 1.209 veces.`, `ln 2 / ln 1,52 ≈ **${f(m.revDoblar(0.52), 2)}** años.`, `ln 2 / ln 1,035 ≈ **${f(m.revDoblar(0.035), 1)}** años. De ahí que el software ya no mejore solo.`, sim('curva', 'Ver la curva')] },
      { id: 'chips', tipo: 'Revoluciones y cifras', t: 'Tres chips', fte: 'Propio, según L1_1 · 7, 10 y 13', puntos: 0.5, enun: ['Usa estos datos.', tabla(['Chip', 'Transistores', 'Frecuencia'], [['Intel 4004', '2.300', '108 kHz'], ['Pentium 4', '50 millones', '3,4 GHz'], ['Core i7', '774 millones', 'no se da']])],
        campos: [{ t: 'Transistores: Core i7 entre Pentium 4', r: chips[2].transistores / chips[1].transistores }, { t: 'Frecuencia: Pentium 4 entre 4004', r: chips[1].ghz / chips[0].ghz, tol: 0.02 }, { t: '¿De qué revolución es el chip que más frecuencia busca?', r: '2', op: [['1', 'Primera'], ['2', 'Segunda'], ['3', 'Tercera']] }],
        sol: [`774 / 50 = **${f(chips[2].transistores / chips[1].transistores, 2)}**.`, `3,4 · 10⁹ / 108 · 10³ ≈ **${f(chips[1].ghz / chips[0].ghz, 0)}**.`, 'El Pentium 4 culmina la **segunda**: frecuencia alta, pipeline profundo e ILP agresivo.'] },
      { id: 'modelo', tipo: 'Revoluciones y cifras', t: 'Más núcleos, no más frecuencia', fte: 'Propio, según L1_1 · 13 y 14', puntos: 0.5, enun: ['Modelo: rendimiento = frecuencia × IPC × factor de los núcleos. El chip A tiene 1 núcleo, 3,4 GHz e IPC 1. El chip B tiene 4 núcleos, 3,2 GHz e IPC 1,5. El 80 % del programa se reparte entre núcleos. El factor de n núcleos es 1 / (0,2 + 0,8 / n).'],
        campos: [{ t: 'Factor de los 4 núcleos', r: mod.nucleos }, { t: 'Rendimiento de B entre el de A', r: mod.total }],
        sol: [`1 / (0,2 + 0,8 / 4) = 1 / 0,4 = **${f(mod.nucleos, 2)}**, no 4.`, `(3,2 / 3,4) · 1,5 · ${f(mod.nucleos, 2)} ≈ **${f(mod.total, 2)}**.`, 'La frecuencia baja un poco y aun así B gana. El beneficio depende de cuánto se reparte.', sim('revoluciones', 'Cambiar los supuestos')] },
      { id: 'top', tipo: 'Revoluciones y cifras', t: 'Leer el Top500', fte: 'Propio, según L1_1 · 20', puntos: 0.5, enun: ['Rmax es el rendimiento medido y Rpeak, el máximo teórico. La eficiencia es Rmax entre Rpeak. 1 PFlop/s = 10⁶ GFlop/s.', tabla(['Sistema', 'Rmax (PFlop/s)', 'Rpeak (PFlop/s)', 'Potencia (kW)'], [['El Capitan', '1.809,00', '2.821,10', '29.685'], ['JUPITER Booster', '1.000,00', '1.226,28', '15.794']])],
        campos: [{ t: 'Eficiencia de El Capitan', u: '%', r: efi(top[0]) }, { t: 'Eficiencia de JUPITER', u: '%', r: efi(top[1]) }, { t: 'GFlop/s por vatio de El Capitan', r: gfw(top[0]) }],
        sol: [`El Capitan: 1.809 / 2.821,1 = **${f(efi(top[0]), 1)} %**.`, `JUPITER: 1.000 / 1.226,28 = **${f(efi(top[1]), 1)} %**. Rinde menos en total, pero aprovecha mejor su pico.`, `1.809 · 10⁶ GFlop/s entre 29.685.000 W ≈ **${f(gfw(top[0]), 1)}**.`] },
      { id: 'clases', tipo: 'Clases y conceptos', t: 'Elegir la clase', fte: 'Propio, según L1_1 · 16', puntos: 0.5, enun: ['Asigna a cada caso su clase de computador.'],
        campos: casosC.map(c => ({ t: c.t, r: c.r, op: CL })),
        sol: ['Termostato: **IoT**. Precio, consumo y larga vida.', 'Tienda en línea: **servidor**. Disponibilidad, productividad y escalabilidad.', 'Nave con decenas de miles de máquinas: **clúster o gran escala**.', 'Sobremesa: **escritorio**. Gráficos, ampliación y precio-rendimiento.', sim('clases', 'Más casos en el simulador')] },
      { id: 'falsas', tipo: 'Clases y conceptos', t: 'Corregir afirmaciones falsas', fte: 'Propio, según L1_1 · 8, 17 y 19', puntos: 0.5, enun: ['Las cuatro afirmaciones son **falsas**. Elige la corrección de cada una.'],
        campos: [
          { t: '«Flynn clasifica según cómo está organizada la memoria»', r: 'b', op: [['a', 'Clasifica según la red que une los núcleos'], ['b', 'Clasifica según los flujos de instrucciones y de datos'], ['c', 'Clasifica según el lenguaje de programación']] },
          { t: '«SIMD es más general que MIMD»', r: 'a', op: [['a', 'MIMD es más general: cada procesador tiene su propio control'], ['b', 'Son igual de generales'], ['c', 'SIMD es más general porque opera sobre muchos datos']] },
          { t: '«Para aprovechar el ILP hay que reescribir el programa»', r: 'c', op: [['a', 'Hay que repartirlo en hilos a mano'], ['b', 'Solo el sistema operativo puede aprovecharlo'], ['c', 'El hardware lo aprovecha sin cambiar el programa ni su resultado']] },
          { t: '«Usar más unidades en paralelo siempre reduce el tiempo»', r: 'b', op: [['a', 'Solo lo reduce si el programa es secuencial'], ['b', 'Dependencias y coordinación pueden anular la ganancia'], ['c', 'Siempre lo reduce, pero gasta más energía']] }],
        sol: ['Flynn mira **instrucciones y datos**, no memoria ni interconexión (L1_1 · 19).', 'MIMD ofrece **mayor generalidad** (L1_1 · 19).', 'El ILP es transparente para el programador (L1_1 · 8).', 'Hay que reconocer dependencias y no dejar que la coordinación anule los beneficios (L1_1 · 17).'] },
      { id: 'etapas', tipo: 'Clases y conceptos', t: 'A qué revolución pertenece', fte: 'Propio, según L1_1 · 4 a 13', puntos: 0.5, enun: ['Asigna cada rasgo a su revolución.'],
        campos: [['Interfaces estables de UNIX y Linux entre generaciones', '1'], ['Predicción de saltos y especulación', '2'], ['El programador reparte tareas e hilos', '3'], ['Coherencia de caché entre núcleos', '3']]
          .map(([t, r]) => ({ t, r, op: [['1', 'Primera: microprocesador'], ['2', 'Segunda: ILP'], ['3', 'Tercera: paralelismo explícito']] })),
        sol: ['Las interfaces estables se citan en la **primera** (L1_1 · 6).', 'Predicción y especulación son ILP: **segunda** (L1_1 · 8).', 'El reparto explícito es la **tercera** (L1_1 · 11).', 'La coherencia aparece con el multinúcleo: **tercera** (L1_1 · 13).'] },
    ];
  };
})(globalThis);
