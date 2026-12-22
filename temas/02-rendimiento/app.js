/* Montaje de la web del tema 02 */
(function (g) {
  'use strict';
  const { AE } = g, h = AE.h;
  const FORMULAS = [
    ['Amdahl', 'S = 1 / ((1 − F) + F / SM)', 'Rendimiento · 13'],
    ['Gustafson', 'S = M − (1 − F) · (M − 1)', 'Rendimiento · 19'],
    ['Eficiencia', 'E = S / M', 'Rendimiento · 17'],
    ['Tiempo de CPU', 't = IC · CPI / f', 'L3_3 · 3'],
    ['Potencia dinámica', 'P = ½ · XC · V² · f', 'Tendencias · 9'],
    ['Potencia estática', 'P = I · V', 'Tendencias · 14'],
    ['Energía', 'E = P · t', 'Tendencias · 7'],
    ['Disponibilidad', 'A = MTTF / (MTTF + MTTR)', 'Enero 2025 · C1'],
    ['FIT', 'FIT = 10⁹ / MTTF (en horas)', 'Apuntes 2 · p. 10'],
  ];
  function inicio(el) {
    const p = AE.progreso.ver(), nT = AE.teoria02.length, te = Object.keys(p).filter(k => /^teoria-/.test(k)).length, nE = Object.keys(p).filter(k => /^ej-/.test(k)).length;
    const F = AE.campos([{ id: 'F', t: 'Parte paralela (%)', tipo: 'num', v: 80, min: 0, max: 100, paso: .1 }, { id: 'M', t: 'Procesadores', tipo: 'num', v: 16, min: 1, max: 100000 }].map(d => ({ ...d, pre: 'ini-' })), pinta), out = h('div');
    function pinta() {
      try {
        const v = F.leer(), S = AE.m.t02.amdahl(v.F / 100, v.M);
        AE.vaciar(out, h('div.cifras', AE.cifra(AE.fmt(S, 2), 'veces más rápido', true), AE.cifra(v.F < 100 ? AE.fmt(100 / (100 - v.F), 1) : '∞', 'como mucho, por más que añadas'), AE.cifra(AE.fmt(100 * S / v.M, 1) + ' %', 'de eficiencia')));
      } catch (e) { AE.vaciar(out, h('div.error', { role: 'alert' }, e.message)); }
    }
    AE.poner(el, h('h1', 'Rendimiento y energía'), h('p', { style: 'font-size:19px;margin:14px 0 22px' }, 'Amdahl, CPI, potencia y fiabilidad. En los cuatro exámenes anteriores cayó alguna cuestión o problema de este tema.'),
      h('div.panel', h('b', 'Cambia los números: la ley de Amdahl en una línea'), F.caja, out),
      h('div.fila', { style: 'margin:22px 0 40px' }, h('a.boton.pri', { href: '#teoria-1' }, te ? `Seguir con la teoría (${te} de ${nT} repasadas)` : 'Empezar por la teoría'), h('a.boton', { href: '#sim-amdahl' }, 'Ir a los simuladores'), h('a.boton', { href: '#ejercicios' }, nE ? `Ejercicios (${nE} resueltos)` : 'Hacer ejercicios'), h('a.boton', { href: '#test' }, p.test != null ? `Test (mejor marca: ${Math.round(p.test * 15)} de 15)` : 'Hacer el test')),
      h('h2', 'Las fórmulas del tema'), AE.tabla(['Para', 'Fórmula', 'Fuente'], FORMULAS.map(r => [h('b', r[0]), h('span.mono', r[1]), AE.fuente(r[2])])),
      h('h2', { style: 'margin-top:44px' }, 'Simuladores'), h('div.unidades', AE.sims02.lista.map(([id, n, d]) => h('a', { href: '#sim-' + id }, n, h('span', d)))));
    pinta();
  }
  function sim(el, sub) {
    const L = AE.sims02.lista, id = L.some(x => x[0] === sub) ? sub : L[0][0];
    AE.poner(el, h('nav.unidades', { 'aria-label': 'Simuladores', style: 'margin-top:0' }, L.map(([k, n, d]) => h('a', { href: '#sim-' + k, 'aria-current': k === id ? 'true' : null }, n, h('span', d)))));
    const c = h('div'); el.append(c); AE.centrar(el); return AE.sims02[id](c);
  }
  /* [dónde, qué pasa, seguridad, ejercicio] */
  const AVISOS = [
    ['Enero 2026 · C7', 'El texto dice que se reduce «a la mitad», habla de «aceleración global de 4» y de «fracción mejorable de 0.05». El 4 es la mejora local y la fracción de tiempo es 1/6, que es lo que usa el cálculo. El resultado, 1,143, está bien. El CPI 5,06 es 5,07.', 'Alta', 'ene26c7'],
    ['Enero 2025 · P1', 'Los 28 650 € salen de redondear A a 0,99427. Sin redondear son 28 635 €. El método está bien.', 'Alta: es un redondeo', 'ene25p1'],
    ['E2_1 · ej. 3', 'Tras los dos apartados del enunciado hay un «Apartado 3» con 0,61 · 1,176 = 0,72. Son las cifras de una rebaja del 15 % (Tendencias · 10), no las de este ejercicio, que darían 0,49.', 'Alta', 'e213'],
    ['E2_1 · ej. 3', 'Dice reducir la frecuencia «un 60 %» donde es «al 60 %».', 'Alta', 'e213'],
    ['E2_1 · ej. 3', 'El enunciado supone que el tiempo se mantiene y el cálculo alternativo lo alarga. La energía por conmutación (0,49) y la potencia (0,294) no dependen de eso.', 'Media: se puede leer como dos casos', 'e213'],
    ['E2_1 · ej. 4', 'El 47,5 % es correcto si la aplicación ocupa un núcleo cada vez. La deducción escrita pone un cociente al revés y define «E rendimiento» como los 8 núcleos para luego dividirlo entre 8.', 'Alta en la redacción. El resultado no es un error', 'e214'],
    ['Junio 2026 · C4', 'Usa el 40 % de las instrucciones como fracción de tiempo. Solo vale si todas las clases tienen el mismo CPI, y no se dice.', 'Media: es una suposición no escrita, no un error', 'jun26c4'],
    ['Enero 2025 · C1', 'Llama a MTTF «tiempo medio entre fallos». Es el tiempo medio hasta el fallo. La fórmula que da es correcta.', 'Media: es de vocabulario', 'ene25c1'],
    ['Tendencias · 3', 'La previsión de 18 720 millones para 2016 supone duplicar cada 18 meses. Con la regla de dos años que da la misma diapositiva serían 9 360.', 'Media: es una previsión citada', 'moore'],
  ];
  function avisos(el) {
    AE.poner(el, h('h2', 'Cosas del material que conviene revisar'), h('p', 'Al recalcular los ejercicios han aparecido estas diferencias. Pregúntalas en clase antes de darlas por erratas: puede haber una suposición que no esté escrita.'),
      AVISOS.map(a => h('article.avisoitem', h('h3', a[0]), h('p', { html: AE.md(a[1]) }), h('p.nota', h('b', 'Seguridad: '), a[2], a[3] ? [' · ', h('a', { href: '#ejercicios-' + a[3] }, 'Ver ejercicio')] : null))),
      h('h2', { style: 'margin-top:44px' }, 'Suposiciones de los simuladores'),
      h('ul', ['En «Amdahl por partes», lo que se reparte entre núcleos lo hace a la perfección, sin comunicación ni desequilibrio.',
        'En CPI, si no se sabe el CPI de ninguna clase se toma el CPI medio para todas.',
        'En DVFS, el voltaje sigue a la frecuencia hasta un mínimo, la corriente de fuga es constante y el resto del equipo gasta una potencia fija. No está en las diapositivas.',
        'En disponibilidad y serie-paralelo, los fallos son independientes. La fiabilidad en el tiempo supone tasa de fallos constante. El año tiene 8 760 horas.',
        'En el coste, los dados por oblea y el yield del dado siguen un modelo estándar que el material no desarrolla. La fórmula del circuito integrado sí es de Tendencias · 15.',
        'En Roofline solo hay un techo de memoria y uno de cómputo.'].map(x => h('li', { style: 'margin:7px 0;max-width:80ch' }, x))),
      h('p.nota', '«Apuntes 2» y «Apuntes 2.2» son apuntes de otros estudiantes. La página que se cita es la del PDF. Si no coinciden con las diapositivas, mandan las diapositivas.'));
  }
  AE.montar({ id: '02', titulo: '02 · Rendimiento y energía', color: '#7fd18b', secciones: [
    { id: 'inicio', t: 'Inicio', render: inicio },
    { id: 'teoria', t: 'Teoría', render: (el, s) => AE.teoria(el, AE.teoria02, s) },
    { id: 'sim', t: 'Simuladores', render: sim },
    { id: 'ejercicios', t: 'Ejercicios', render: (el, s) => AE.ejercicios(el, AE.ejercicios02(), s) },
    { id: 'test', t: 'Test', render: el => AE.test(el, AE.preguntas02) },
    { id: 'avisos', t: 'Avisos', render: avisos }] });
})(globalThis);
