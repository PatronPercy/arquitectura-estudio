/* Montaje de la web del tema 06 */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const RAID = [
    ['0', 'Reparte bloques', 'Ninguno', 'n', 'L6_2 · 21'],
    ['1', 'Copia en espejo', '1 con dos discos', '1 de 2', 'L6_2 · 22'],
    ['3', 'Reparte bytes, un disco de paridad', '1', 'n − 1', 'L6_2 · 24'],
    ['4', 'Reparte bloques, un disco de paridad (cuello de botella)', '1', 'n − 1', 'L6_2 · 25'],
    ['5', 'Reparte bloques y paridad', '1', 'n − 1', 'L6_2 · 27'],
    ['6', 'Paridad doble repartida', '2', 'n − 2 (deducido)', 'L6_2 · 28'],
    ['10 y 0+1', 'Espejo y reparto combinados', '1 seguro; más según cuáles', 'n / 2 (deducido)', 'L6_2 · 30'],
  ];
  function inicio(el) {
    const p = AE.progreso.ver(), nT = AE.teoria06.length, te = Object.keys(p).filter(k => /^teoria-/.test(k)).length, nE = Object.keys(p).filter(k => /^ej-/.test(k)).length;
    /* portada viva: se rompe un disco de un RAID 5 y el dato sigue saliendo */
    const R = AE.m.raid06, cfg = { nivel: '5', n: 4, bloques: [23, 92, 200, 7, 61, 158, 99, 4, 250] }, L = R.reparto(cfg), est = R.inicial(cfg, L);
    let roto = -1;
    const demo = h('div');
    const pinta = () => {
      const fallos = roto < 0 ? [] : [roto];
      AE.sims06.conFoco(demo, () => AE.vaciar(demo, h('div.rueda', h('div.discos.demo', Array.from({ length: L.n }, (_, d) => h('div.disco' + (d === roto ? '.roto' : ''), h('header', h('button.mini', { type: 'button', 'aria-pressed': String(d === roto), onclick: () => { roto = roto === d ? -1 : d; pinta(); } }, `Disco ${d + 1}`)),
        Array.from({ length: L.filas }, (_, r) => { const c = L.mapa[d][r], x = d === roto ? R.recuperar(L, est, fallos, d, r) : null; return h(`div.bq${c.t === 'D' ? '' : '.' + c.t}${x ? '.esc' : ''}`, h('b', R.nombreCelda(L, d, r)), h('span', String(x ? x.v : est[d][r])), h('code', x ? 'recalculado' : R.bin(est[d][r]))); }))))),
        h('p.nota', { 'aria-live': 'polite' }, roto < 0 ? 'RAID 5 con cuatro discos. Pulsa un disco para romperlo.' : `Disco ${roto + 1} roto. Cada uno de sus bloques sale del XOR de los otros tres.`)));
    };
    pinta();
    AE.poner(el, h('h1', 'Procesadores, almacenamiento e infraestructuras'), h('p', { style: 'font-size:19px;margin:14px 0 22px' }, 'De la CPU a la TPU, del bus al RAID y del superordenador a la nube. En los cuatro exámenes revisados solo ha caído una cuestión relacionada: junio 2025, sobre SIMD y vectoriales.'),
      h('div.panel', demo),
      h('div.fila', { style: 'margin:22px 0 40px' }, h('a.boton.pri', { href: '#teoria-1' }, te ? `Seguir con la teoría (${te} de ${nT} repasadas)` : 'Empezar por la teoría'), h('a.boton', { href: '#sim-raid' }, 'Ir a los simuladores'), h('a.boton', { href: '#ejercicios' }, nE ? `Ejercicios (${nE} resueltos)` : 'Hacer ejercicios'), h('a.boton', { href: '#test' }, p.test != null ? `Test (mejor marca: ${Math.round(p.test * 15)} de 15)` : 'Hacer el test')),
      h('h2', 'Los niveles de RAID de un vistazo'), h('p', 'n es el número de discos. La capacidad se da en discos útiles.'),
      AE.tabla(['RAID', 'Qué hace', 'Fallos que aguanta', 'Discos útiles', 'Fuente'], RAID.map(r => [h('b', r[0]), r[1], r[2], r[3], AE.fuente(r[4])])),
      h('h2', { style: 'margin-top:44px' }, 'Simuladores'), h('div.unidades', AE.sims06.lista.map(([id, n, d]) => h('a', { href: '#sim-' + id }, n, h('span', d)))));
  }
  function sim(el, sub) {
    const L = AE.sims06.lista, id = L.some(x => x[0] === sub) ? sub : L[0][0];
    AE.poner(el, h('nav.unidades', { 'aria-label': 'Simuladores', style: 'margin-top:0' }, L.map(([k, n, d]) => h('a', { href: '#sim-' + k, 'aria-current': k === id ? 'true' : null }, n, h('span', d)))));
    const c = h('div'); el.append(c); AE.centrar(el); return AE.sims06[id](c);
  }
  const AVISOS = [
    ['L6_1 · 36', 'La diapositiva de modelos de LPU empieza con «La NPU se implementa en procesadores dedicados». Debe decir LPU: lo que lista son productos de Groq, y la diapositiva 35 dice que la NPU va dentro de los procesadores.', 'Alta'],
    ['L6_2 · 20', 'Dice que RAID 3 entrelaza bits. Las diapositivas 24 y 26 dicen bytes, y la figura de la 24 numera bytes. La web usa bytes.', 'Alta: las diapositivas no coinciden entre sí'],
    ['L6_2 · 27', 'En la figura de RAID 5 el tercer disco se llama «Disco P», pero guarda datos (b3 y b5) y la paridad va rotando.', 'Alta'],
    ['L6_2 · 28', '«La paridad está replicada por partida doble». Léelo como «doble redundancia», no como la misma paridad copiada dos veces. Con los datos 1 y 2, el XOR es 3; con 2 y 1, también. Si se pierden los dos datos, dos copias de ese 3 no los distinguen: hacen falta dos cuentas distintas.', 'Media: es cuestión de redacción'],
    ['L6_1 · 44', 'Hailo-8 aparece como VPU. En las diapositivas 29 y 56 aparece como NPU. Para el examen, la tabla lo clasifica como NPU.', 'Media: un chip puede servir para las dos cosas'],
  ];
  function avisos(el) {
    AE.poner(el, h('h2', 'Cosas del material que conviene revisar'), h('p', 'Ninguna cambia una solución de examen. Son puntos que pueden confundir al estudiar.'),
      AE.tabla(['Dónde', 'Qué pasa', 'Seguridad'], AVISOS.map(a => [h('b', a[0]), h('span', a[1]), a[2]])),
      h('p.nota', 'Nota sobre L6_2 · 23: la figura de RAID 2 dibuja un solo disco de ECC para dos de datos. Léela como un esquema, porque un código Hamming para 2 bits de datos necesita 3 de comprobación.'),
      h('h2', { style: 'margin-top:44px' }, 'Suposiciones de los simuladores'),
      h('ul', [
        'RAID: cada bloque es un byte. La segunda paridad de RAID 6 es un Reed-Solomon en GF(2⁸), con polinomio 0x11D y generador 2. Las diapositivas no la detallan.',
        'RAID 5: la paridad empieza en el último disco y retrocede uno por franja, como la figura de L6_2 · 27. En RAID 6, P va justo antes de Q y las dos rotan: es una elección nuestra.',
        'RAID 0+1: un disco roto deja fuera todo su grupo. Con la casilla «mezcla copias», la controladora usa cualquier copia buena.',
        'RAID 3: un bloque lógico es una franja entera y se escribe sin leer antes.',
        'RAID: si cambias algo con una escritura a medias, la operación se descarta. No se simula que los discos queden incoherentes.',
        'Disco: la latencia es siempre media vuelta. Una lectura larga usa una sola superficie. Cada pista de más cuesta un salto de una pista y ninguna latencia.',
        'Bus: el arbitraje es un añadido propio, con sus dos políticas. El cálculo del ancho de banda también.',
        'SIMD y MIMD: un ciclo por instrucción aritmética, sin contar memoria ni reparto del trabajo.',
        'Array sistólico: modelo didáctico en el que cada celda guarda su suma. Hay otras organizaciones, y no describe el interior de una TPU concreta.',
        'Energía: combina los TOPS/W por familia con los vatios de un modelo. Es una estimación y da intervalos.',
      ].map(x => h('li', { style: 'margin:7px 0;max-width:80ch' }, x))));
  }
  AE.montar({ id: '06', titulo: '06 · Infraestructuras', color: '#ff8fb0', secciones: [
    { id: 'inicio', t: 'Inicio', render: inicio },
    { id: 'teoria', t: 'Teoría', render: (el, s) => AE.teoria(el, AE.teoria06, s) },
    { id: 'sim', t: 'Simuladores', render: sim },
    { id: 'ejercicios', t: 'Ejercicios', render: (el, s) => AE.ejercicios(el, AE.ejercicios06(), s) },
    { id: 'test', t: 'Test', render: el => AE.test(el, AE.preguntas06) },
    { id: 'avisos', t: 'Avisos', render: avisos }] });
})(globalThis);
