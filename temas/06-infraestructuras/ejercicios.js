/* Ejercicios de la web 06. El tema no tiene boletines: salvo el de examen, son propios.
   Los enunciados llevan todos los datos y las respuestas salen de los motores. */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h, m = AE.m, f = AE.fmt;
  AE.ejercicios06 = function () {
    const R = m.raid06, D = m.disco06, B = m.bus06, C = m.calculo06, E = m.energia06;
    const red = (x, d = 3) => Math.round(x * 10 ** d) / 10 ** d;
    const sim = (id, t) => () => h('p', h('a', { href: '#sim-' + id }, t || 'Probarlo en el simulador'));
    const tabla = (cab, filas, num) => () => AE.tabla(cab, filas, { num });
    const opc = (...t) => t.map((x, i) => [String(i), x]);
    const byte = v => [R.bin(v), R.bin(v).replace(' ', ''), '0b' + R.bin(v).replace(' ', '')];
    const SINO = [['si', 'Sí'], ['no', 'No']];

    /* discos */
    const a1 = D.acceso({ rpm: 7200, spt: 500, tb: 0.01, n: 300, sectores: 1 });
    const c3 = D.compara({ rpm: 10000, spt: 3000, tb: 0.004, n: 1000, sector: 512, bytes: 2048 * 512, porAcceso: 1, nMedio: 1000 });
    const a4 = D.acceso({ rpm: 30000 / 3, spt: 1000, tb: 0, n: 0, sectores: 1000 });
    const T = D.TABLA.map(x => ({ x, t: D.porTabla(x, 1e9), al: D.porTabla(x, 100000 * 4096) }));
    /* RAID */
    const capa = ['0', '5', '6', '10'].map(k => R.capacidad(R.reparto({ nivel: k, n: 6, bloques: [0] })).utiles * 4);
    const b7 = [0xA7, 0x3C, 0x5F], pa = R.calculaP(b7), bn = 0x0F, pn = (b7[1] ^ bn) ^ pa;
    const b8 = [0x6B, null, 0xD2], p8 = 0x94, perdido = b8[0] ^ b8[2] ^ p8;
    const L9 = R.reparto({ nivel: '5', n: 5, bloques: Array.from({ length: 20 }, (_, i) => i + 1) }), e9 = R.inicial({ nivel: '5', n: 5, bloques: Array.from({ length: 20 }, (_, i) => i + 1) }, L9);
    const d9 = L9.sitio[2][0].d, p9 = L9.mapa.findIndex(c => c[L9.sitio[2][0].r].t === 'P');
    const sano = R.escribirBloque(L9, e9, [], 2, [200]), roto = R.escribirBloque(L9, R.romper(e9, [d9]), [d9], 2, [200]), sinP = R.escribirBloque(L9, R.romper(e9, [p9]), [p9], 2, [200]);
    const dos = k => R.combinaciones(R.reparto({ nivel: k, n: 6, bloques: [0] }))[2].ok;
    const L11 = R.reparto({ nivel: '5', n: 4, bloques: Array(18).fill(0) }), s11 = L11.sitio[10][0], pp11 = L11.mapa.findIndex(c => c[s11.r].t === 'P');
    /* bus, GPU, SIMD, matriz, energía */
    const par = B.paralelo({ bits: 32, mhz: 100 }), ser = B.serie({ gbps: 5, util: 80 });
    const car = [C.carriles(256, 32), C.carriles(256, 8)], uno = Array(1000).fill(1);
    const v32 = C.vectores({ a: uno.slice(0, 64), b: uno.slice(0, 64), ancho: car[0] });
    const s15 = C.sistolico([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[9, 8, 7], [6, 5, 4], [3, 2, 1]]);
    const gpu = E.estima({ ops: 3.6e19, tw: 3, w: 1000, precio: 0.2 }), tpu = E.estima({ ops: 3.6e19, tw: 15, w: 350, precio: 0.2 });

    return [
      { id: 'jun25c6', tipo: 'Examen', t: 'SIMD frente a procesadores vectoriales', fte: 'Junio 2025 · C6 (visto solo en examen)', puntos: 0.5,
        enun: ['El examen pide al menos dos razones por las que las extensiones SIMD son más populares que los procesadores vectoriales. Aquí se convierte en decidir cuáles de estas frases son razones válidas.'],
        campos: [
          { t: 'Añadirlas cuesta poco: una unidad aritmética estándar', op: SINO, r: 'si' },
          { t: 'Admiten vectores más largos que un procesador vectorial', op: SINO, r: 'no' },
          { t: 'Añaden poco estado al procesador: cambiar de contexto es simple', op: SINO, r: 'si' },
          { t: 'Necesitan más ancho de banda de memoria', op: SINO, r: 'no' },
          { t: 'Su longitud fija y pequeña simplifica el trato con la memoria virtual', op: SINO, r: 'si' },
          { t: 'Eliminan la necesidad de que los datos sean independientes', op: SINO, r: 'no' }],
        pistas: ['Piensa en lo que cuesta añadir SIMD a una CPU que ya existe.'],
        sol: ['Valen la primera, la tercera y la quinta. La solución oficial añade otra: necesitan menos ancho de banda de memoria.', 'Las falsas dicen lo contrario de la realidad: los vectores SIMD son cortos, piden menos ancho de banda y siguen necesitando datos independientes.', 'En el examen bastan dos razones bien escritas.'] },

      { id: 'acceso', tipo: 'Discos', t: 'Tiempo de acceso a un sector', fte: 'Propio, según L6_2 · 11',
        enun: ['Un disco gira a 7200 rpm y tiene 500 sectores por pista. Mover la cabeza una pista cuesta 0,01 ms. Hay que desplazarla 300 pistas y leer un sector. Da los tiempos en milisegundos.'],
        campos: [{ t: 'Búsqueda (n · Tbúsqueda)', u: 'ms', r: red(a1.busqueda, 4) }, { t: 'Latencia de rotación media', u: 'ms', r: red(a1.latencia, 4) }, { t: 'Transferencia del sector', u: 'ms', r: red(a1.transferencia, 5) }, { t: 'Tiempo de acceso', u: 'ms', r: red(a1.total, 4) }],
        pistas: ['Una vuelta dura 60000 / rpm milisegundos.', 'La latencia es media vuelta. Un sector es la quinientosava parte de una vuelta.'],
        sol: [`Búsqueda: 300 · 0,01 = ${f(a1.busqueda)} ms.`, `Una vuelta: 60000 / 7200 = ${f(a1.vuelta, 4)} ms. Latencia: ${f(a1.latencia, 4)} ms.`, `Transferencia: ${f(a1.vuelta, 4)} / 500 = ${f(a1.transferencia, 5)} ms.`, `Total: ${f(a1.total, 4)} ms. Casi todo es mover y esperar.`, sim('disco')] },

      { id: 'secale', tipo: 'Discos', t: 'Secuencial o aleatorio', fte: 'Propio, según L6_2 · 11 y 13',
        enun: ['Disco de 10.000 rpm, 3000 sectores por pista y sectores de 512 bytes. Mover la cabeza una pista cuesta 0,004 ms. Hay que leer 2048 sectores.', 'Secuencial: la cabeza se desplaza 1000 pistas una vez y los 2048 sectores van seguidos en la misma pista.', 'Aleatorio: cada sector necesita su propio desplazamiento de 1000 pistas y su latencia.'],
        campos: [{ t: 'Tiempo secuencial', u: 'ms', r: red(c3.secuencial, 3) }, { t: 'Tiempo aleatorio', u: 'ms', r: red(c3.aleatorio, 1) }, { t: 'Cuántas veces más lento es el aleatorio', r: red(c3.veces, 0), tol: 0.02 }],
        pistas: ['En el aleatorio se paga búsqueda y latencia 2048 veces.'],
        sol: [`Búsqueda 4 ms, latencia 3 ms y ${f(c3.detalleSec.vuelta / 3000, 4)} ms por sector.`, `Secuencial: 4 + 3 + 2048 · 0,002 = ${f(c3.secuencial, 3)} ms.`, `Aleatorio: 2048 · (4 + 3 + 0,002) = ${f(c3.aleatorio, 1)} ms.`, `Unas ${f(c3.veces, 0)} veces más. Por eso la diapositiva da horas o semanas al recorrido aleatorio.`] },

      { id: 'rpm', tipo: 'Discos', t: 'Del giro al ancho de banda', fte: 'Propio, según L6_2 · 11',
        enun: ['La latencia de rotación media de un disco es de 3 ms. Tiene 1000 sectores de 512 bytes por pista. Con 1 MB = 10⁶ bytes, ¿a qué velocidad gira y cuánto lee por segundo mientras pasa una pista bajo la cabeza?'],
        campos: [{ t: 'Velocidad de giro', u: 'rpm', r: 10000 }, { t: 'Tiempo de transferir una pista entera', u: 'ms', r: red(a4.transferencia, 3) }, { t: 'Ancho de banda de transferencia', u: 'MB/s', r: red(512 * 1000 / (a4.transferencia / 1000) / 1e6, 2) }],
        pistas: ['La latencia media es media vuelta.'],
        sol: ['Una vuelta son 2 · 3 = 6 ms. En un minuto caben 60000 / 6 = 10.000 vueltas.', 'Una pista entera pasa en una vuelta: 6 ms.', `512 · 1000 bytes en 0,006 s son ${f(512 / 6, 2)} MB/s.`] },

      { id: 'ssd', tipo: 'Discos', t: 'HDD, SSD SATA y NVMe', fte: 'Propio, según L6_2 · 17',
        enun: ['Usa estas cifras. Toma 1 GB = 10⁹ bytes.', tabla(['Dispositivo', 'Secuencial (MB/s)', 'IOPS de 4 KB'], D.TABLA.map(x => [x.t, f(x.mbs, 0), f(x.iops, 0)]), [1, 2]), 'Calcula en segundos cuánto se tarda en cada caso.'],
        campos: [{ t: 'Leer 1 GB seguido en el HDD', u: 's', r: red(T[0].t.secuencial, 3) }, { t: 'Leer 1 GB seguido en el NVMe', u: 's', r: red(T[2].t.secuencial, 4) }, { t: '100.000 lecturas de 4 KB al azar en el HDD', u: 's', r: red(T[0].al.aleatorio, 1) }, { t: '100.000 lecturas de 4 KB al azar en el SSD SATA', u: 's', r: red(T[1].al.aleatorio, 3) }],
        pistas: ['Secuencial: datos / ancho de banda. Aleatorio: número de accesos / IOPS.'],
        sol: [`HDD: 1000 MB / 150 = ${f(T[0].t.secuencial, 3)} s.`, `NVMe: 1000 / 7000 = ${f(T[2].t.secuencial, 4)} s.`, `HDD al azar: 100.000 / 200 = ${f(T[0].al.aleatorio, 0)} s.`, `SATA al azar: 100.000 / 95.000 = ${f(T[1].al.aleatorio, 3)} s.`, 'Entre el HDD y el SSD SATA hay unas 475 veces al azar y solo 3,7 en secuencial.'] },

      { id: 'capacidad', tipo: 'RAID', t: 'Capacidad útil', fte: 'Propio, según L6_2 · 21 a 30',
        enun: ['Hay seis discos de 4 TB. Da la capacidad útil, en TB, con cada organización.'],
        campos: [{ t: 'RAID 0', u: 'TB', r: capa[0] }, { t: 'RAID 5', u: 'TB', r: capa[1] }, { t: 'RAID 6', u: 'TB', r: capa[2] }, { t: 'RAID 10', u: 'TB', r: capa[3] }],
        pistas: ['Cuenta cuántos discos de los seis se van en redundancia.'],
        sol: [`RAID 0 no gasta nada: ${capa[0]} TB.`, `RAID 5 gasta un disco en paridad: ${capa[1]} TB.`, `RAID 6 gasta dos: ${capa[2]} TB.`, `RAID 10 duplica todo: ${capa[3]} TB.`, sim('raid')] },

      { id: 'paridad', tipo: 'RAID', t: 'Calcular y actualizar la paridad', fte: 'Propio, según L6_2 · 29',
        enun: ['En una franja de RAID 4 hay tres bloques de datos de 8 bits:', () => h('pre', b7.map((v, i) => `b${i} = ${R.bin(v)}`).join('\n')), `Después se escribe en b1 el valor nuevo ${R.bin(bn)}. Escribe los resultados en binario, con 8 bits.`],
        campos: [{ t: 'Paridad inicial P', u: '8 bits', r: byte(pa) }, { t: 'BA ⊕ BN', u: '8 bits', r: byte(b7[1] ^ bn) }, { t: 'Paridad nueva PN', u: '8 bits', r: byte(pn) }],
        pistas: ['XOR: el bit vale 1 si hay un número impar de unos.', 'PN = (BA ⊕ BN) ⊕ PA.'],
        sol: [`P = b0 ⊕ b1 ⊕ b2 = ${R.bin(pa)}.`, `BA ⊕ BN = ${R.bin(b7[1])} ⊕ ${R.bin(bn)} = ${R.bin(b7[1] ^ bn)}.`, `PN = ${R.bin(b7[1] ^ bn)} ⊕ ${R.bin(pa)} = ${R.bin(pn)}.`, `Comprobación: b0 ⊕ BN ⊕ b2 = ${R.bin(b7[0] ^ bn ^ b7[2])}. Coincide.`] },

      { id: 'recupera', tipo: 'RAID', t: 'Recuperar un bloque perdido', fte: 'Propio, según L6_2 · 27 y 29',
        enun: ['RAID 5 con cuatro discos. Se rompe el disco que tenía b1. En esa franja queda:', () => h('pre', `b0 = ${R.bin(b8[0])}\nb1 = (perdido)\nb2 = ${R.bin(b8[2])}\nP  = ${R.bin(p8)}`)],
        campos: [{ t: 'b1 en binario', u: '8 bits', r: byte(perdido) }, { t: 'Lecturas de disco necesarias', r: 3 }, { t: 'Si se rompe además el disco de b2, ¿se puede recuperar b1?', op: SINO, r: 'no' }],
        pistas: ['El mismo XOR que calcula la paridad sirve para despejar.'],
        sol: [`b1 = b0 ⊕ b2 ⊕ P = ${R.bin(perdido)}.`, 'Se leen b0, b2 y P: tres lecturas.', 'Con dos discos rotos hay dos incógnitas y una sola ecuación. RAID 5 no puede.'] },

      { id: 'escrituras', tipo: 'RAID', t: 'Cuánto cuesta escribir', fte: 'Propio, según L6_2 · 29',
        enun: ['RAID 5 con cinco discos. Se escribe un solo bloque. Da el mínimo de lecturas de disco y las escrituras en tres situaciones. Cuando el disco del dato está roto, no se puede leer el bloque antiguo.'],
        campos: [{ t: 'Todo funciona: lecturas', r: sano.R }, { t: 'Todo funciona: escrituras', r: sano.W }, { t: 'Disco del dato roto: lecturas', r: roto.R }, { t: 'Disco del dato roto: escrituras', r: roto.W }, { t: 'Disco de paridad roto: lecturas', r: sinP.R }, { t: 'Disco de paridad roto: escrituras', r: sinP.W }],
        pistas: ['Con el dato roto, la paridad nueva sale de los otros datos y del valor nuevo.'],
        sol: ['Sano: se leen BA y PA, se escriben BN y PN. Cuatro operaciones.', 'La otra forma, leer los otros tres datos y calcular la paridad desde cero, pide tres lecturas. El mínimo son dos.', `Dato roto: se leen los otros ${roto.R} datos y se escribe solo la paridad.`, 'Paridad rota: se escribe el dato y nada más. No hay paridad que mantener.'] },

      { id: 'combos', tipo: 'RAID', t: 'Qué parejas de fallos se sobreviven', fte: 'Propio, según L6_2 · 28 y 30',
        enun: ['Seis discos. Se rompen exactamente dos a la vez. Hay 15 parejas posibles. ¿Cuántas permiten conservar todos los datos?', 'En RAID 10 hay tres parejas espejo. En RAID 0+1 hay dos grupos de tres discos, y un disco roto deja fuera todo su grupo.'],
        campos: [{ t: 'RAID 5', r: dos('5') }, { t: 'RAID 6', r: dos('6') }, { t: 'RAID 10', r: dos('10') }, { t: 'RAID 0+1', r: dos('01') }],
        pistas: ['En RAID 10, cuenta las parejas fatales. En 0+1, cuenta las que caen dentro de un mismo grupo.'],
        sol: [`RAID 5: ${dos('5')}. RAID 6: las ${dos('6')}.`, `RAID 10: solo fallan las 3 que rompen un espejo entero. Quedan ${dos('10')}.`, `RAID 0+1: hacen falta los dos discos en el mismo grupo. 3 + 3 = ${dos('01')}.`, 'Misma capacidad, distinta resistencia.'] },

      { id: 'donde', tipo: 'RAID', t: 'Dónde está un bloque', fte: 'Propio, según L6_2 · 27',
        enun: ['RAID 5 con cuatro discos, numerados del 1 al 4. Los bloques se numeran desde 0 y las franjas desde 1. La paridad de la franja 1 está en el disco 4, la de la 2 en el 3, y así rota. En cada franja los datos ocupan los discos que quedan, de menor a mayor.'],
        campos: [{ t: 'Franja del bloque 10', r: s11.r + 1 }, { t: 'Disco de la paridad de esa franja', r: pp11 + 1 }, { t: 'Disco del bloque 10', r: s11.d + 1 }],
        pistas: ['Cada franja guarda tres bloques de datos.'],
        sol: ['Franja 1: bloques 0 a 2. Franja 2: 3 a 5. Franja 3: 6 a 8. Franja 4: 9 a 11.', `En la franja 4 la paridad ha rotado hasta el disco ${pp11 + 1}.`, `Los bloques 9, 10 y 11 van a los discos 2, 3 y 4. El 10 está en el disco ${s11.d + 1}.`, sim('raid')] },

      { id: 'bus', tipo: 'Bus', t: 'Paralelo frente a serie', fte: 'Propio, según L6_2 · 4 y 5',
        enun: ['Bus paralelo: 32 líneas de datos a 100 MHz, una transferencia por ciclo. Enlace serie: una línea a 5 Gb/s en la que el 80 % de los bits son datos. Hay que mover 64 MB (1 MB = 10⁶ bytes).'],
        campos: [{ t: 'Ancho de banda paralelo', u: 'MB/s', r: par }, { t: 'Ancho de banda serie', u: 'MB/s', r: ser }, { t: 'Tiempo en paralelo', u: 'ms', r: red(B.tiempo(64e6, par), 2) }, { t: 'Tiempo en serie', u: 'ms', r: red(B.tiempo(64e6, ser), 2) },
          { t: 'Dos dispositivos quieren transmitir a la vez', op: opc('Se abren los dos triestados', 'Se concede el bus a uno y el otro espera', 'Cada uno usa la mitad de las líneas sin permiso'), r: '1' }],
        pistas: ['32 bits son 4 bytes. En serie, pasa de Gb a MB dividiendo entre 8.'],
        sol: [`Paralelo: 4 bytes · 100 millones = ${f(par, 0)} MB/s.`, `Serie: 5000 Mb/s · 0,8 / 8 = ${f(ser, 0)} MB/s.`, `Tiempos: ${f(B.tiempo(64e6, par), 0)} ms y ${f(B.tiempo(64e6, ser), 0)} ms. La línea serie gana por frecuencia.`, 'Solo puede haber un triestado abierto.'] },

      { id: 'gpu', tipo: 'Cómputo', t: 'SM, warps e hilos', fte: 'Propio, según L6_1 · 14 y 15',
        enun: ['Una GPU tiene 160 SM, 20.480 núcleos y 640 Tensor Cores. Un warp son 32 hilos. Un kernel lanza 1000 hilos.'],
        campos: [{ t: 'Núcleos por SM', r: 20480 / 160 }, { t: 'Tensor Cores por SM', r: 640 / 160 }, { t: 'Warps necesarios', r: Math.ceil(1000 / 32) }, { t: 'Hilos útiles en el último warp', r: 1000 - 32 * (Math.ceil(1000 / 32) - 1) }],
        pistas: ['No se puede usar una fracción de warp: redondea hacia arriba.'],
        sol: ['20.480 / 160 = 128 núcleos. 640 / 160 = 4 Tensor Cores.', '1000 / 32 = 31,25, así que hacen falta 32 warps.', 'Los 31 primeros llevan 992 hilos. El último, 8.'] },

      { id: 'simd', tipo: 'Cómputo', t: 'El ancho de los datos', fte: 'Propio, según L6_1 · 4 y 28',
        enun: ['Hay que sumar dos vectores de 64 elementos con un solo núcleo. Los registros SIMD son de 256 bits. Cuenta solo las instrucciones de suma.'],
        campos: [{ t: 'Elementos de 32 bits por registro', r: car[0] }, { t: 'Instrucciones con elementos de 32 bits', r: v32.instrucciones }, { t: 'Elementos de 8 bits por registro', r: car[1] }, { t: 'Instrucciones con elementos de 8 bits', r: 64 / car[1] }, { t: 'Instrucciones escalares', r: 64 }],
        pistas: ['Divide el ancho del registro entre el del elemento.'],
        sol: [`256 / 32 = ${car[0]} elementos y 64 / ${car[0]} = ${v32.instrucciones} instrucciones.`, `256 / 8 = ${car[1]} elementos y ${64 / car[1]} instrucciones.`, 'Bajar la precisión multiplica las unidades que trabajan a la vez. Es la razón de usar INT8 en una NPU.', sim('simd')] },

      { id: 'sistolico', tipo: 'Cómputo', t: 'Un array sistólico de 3×3', fte: 'Propio, según L6_1 · 20',
        enun: ['Se multiplican dos matrices 3×3 en un array de 3×3 celdas. La fila i de A entra por la izquierda con i ciclos de retraso y la columna j de B por arriba con j (i y j desde 0). Cada celda hace una multiplicación y una suma por ciclo y guarda su resultado.'],
        campos: [{ t: 'Multiplicaciones y sumas en total', r: s15.macs }, { t: 'Ciclos hasta que acaba la última celda', r: s15.total }, { t: 'Elementos de A y B leídos de memoria', r: s15.lecturas }, { t: 'Celdas que trabajan en el ciclo 3', r: s15.activas[2] }],
        pistas: ['La celda (i, j) empieza en el ciclo i + j + 1 y trabaja 3 ciclos.'],
        sol: [`Son 3 · 3 · 3 = ${s15.macs}.`, `La celda (2, 2) empieza en el ciclo 5 y acaba en el ${s15.total}.`, `Se leen 9 + 9 = ${s15.lecturas} elementos. Sin reutilizarlos serían ${s15.lecturasSinReuso}.`, `En el ciclo 3 trabajan las celdas que ya han empezado y no han acabado: ${s15.activas[2]}.`, sim('matriz')] },

      { id: 'energia', tipo: 'Energía', t: 'Energía y coste de una carga', fte: 'Propio, según L6_1 · 55 y 56',
        enun: ['Una carga son 3,6 · 10¹⁹ operaciones. Supón que la GPU rinde 3 TOPS/W y consume 1000 W, y que la TPU rinde 15 TOPS/W y consume 350 W. El kWh cuesta 0,20 €. 1 TOPS = 10¹² operaciones por segundo.', 'Los TOPS/W son valores inventados dentro de los intervalos de L6_1 · 55 (GPU de 2 a 5, TPU de 10 a 20). Los vatios son los de L6_1 · 56.'],
        campos: [{ t: 'Energía en la GPU', u: 'kWh', r: red(gpu.kwh, 4) }, { t: 'Energía en la TPU', u: 'kWh', r: red(tpu.kwh, 4) }, { t: 'Tiempo en la GPU', u: 's', r: red(gpu.segundos, 0) }, { t: 'Tiempo en la TPU', u: 's', r: red(tpu.segundos, 1) }, { t: 'Ahorro en euros con la TPU', u: '€', r: red(gpu.coste - tpu.coste, 4) }],
        pistas: ['TOPS/W son operaciones por julio divididas entre 10¹².', '1 kWh = 3,6 · 10⁶ J.'],
        sol: [`GPU: 3,6·10¹⁹ / 3·10¹² = 1,2·10⁷ J = ${f(gpu.kwh, 4)} kWh. TPU: ${f(tpu.kwh, 4)} kWh.`, `Tiempo: energía / potencia. GPU ${f(gpu.segundos, 0)} s y TPU ${f(tpu.segundos, 1)} s.`, `Coste: ${f(gpu.coste, 3)} € frente a ${f(tpu.coste, 3)} €.`, 'La TPU gasta aquí la quinta parte que la GPU, y gasta menos con cualquier valor de los intervalos.', 'El orden de los tiempos sí puede cambiar. Con 5 TOPS/W la GPU da 5000 TOPS. Con 10 TOPS/W la TPU da 3500 TOPS y tarda más.', sim('energia')] },

      { id: 'elige', tipo: 'Teoría corta', t: 'Un procesador para cada tarea', fte: 'Propio, según L6_1 · 57 a 59',
        enun: ['Elige el procesador que la asignatura asocia a cada tarea.'],
        campos: [
          { t: 'Gestionar red, seguridad y almacenamiento aislados de la CPU', op: opc('GPU', 'DPU / IPU', 'NPU', 'VPU'), r: '1' },
          { t: 'Percepción de varias cámaras junto al sensor', op: opc('VPU', 'LPU', 'QPU', 'CPU'), r: '0' },
          { t: 'Coordinar decisiones y ejecutar el sistema operativo', op: opc('TPU', 'DSP', 'CPU', 'LPU'), r: '2' },
          { t: 'Filtrar señal de radio y radar', op: opc('LPU', 'QPU', 'DPU / IPU', 'DSP o FPGA'), r: '3' },
          { t: 'Generar texto de un LLM con latencia determinista', op: opc('NPU', 'LPU', 'DSP', 'FPGA'), r: '1' }],
        sol: ['DPU/IPU para la infraestructura (L6_1 · 58). VPU para las cámaras (L6_1 · 57).', 'La CPU coordina (L6_1 · 59). DSP y FPGA filtran y controlan (L6_1 · 59).', 'La LPU ejecuta LLM de forma determinista (L6_1 · 33 y 58).', sim('elegir', 'Más casos en el simulador')] },

      { id: 'infra', tipo: 'Teoría corta', t: 'HPC, nube e IA', fte: 'Propio, según L6_3 · 2 a 16',
        enun: ['El Capitán tiene 11.424 nodos. Cada uno lleva 4 APU MI300A y 96 núcleos de CPU. Responde.'],
        campos: [
          { t: 'APU MI300A en total', r: 11424 * 4 },
          { t: 'Núcleos de CPU en total', r: 11424 * 96 },
          { t: 'Planificador de trabajos propio de HPC', op: opc('Slurm o PBS', 'Kubernetes', 'NVMe', 'Lustre'), r: '0' },
          { t: 'Añadir y quitar recursos solo, según la carga', op: opc('RAID', 'Autoescalado', 'Broadcast', 'HPL'), r: '1' },
          { t: 'Memoria apilada en 3D junto al acelerador', op: opc('SRAM', 'NAND', 'HBM', 'ROB'), r: '2' }],
        sol: ['11.424 · 4 = 45.696 APU. 11.424 · 96 = 1.096.704 núcleos.', 'Slurm y PBS son planificadores por lotes. Kubernetes orquesta la nube. Lustre es un sistema de ficheros (L6_3 · 2 y 11).', 'El autoescalado es de la nube (L6_3 · 11). La HBM combate el muro de memoria (L6_3 · 15).'] },
    ];
  };
})(globalThis);
