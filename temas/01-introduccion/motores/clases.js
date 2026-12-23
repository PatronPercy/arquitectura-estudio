/* Las cinco clases de computador de L1_1 · 16 y un comparador de requisitos. Sin DOM. */
(function (g) {
  'use strict';
  const AE = g.AE = g.AE || {}; AE.m = AE.m || {};

  /** Factores. Los «tabla» salen de la fila de la tabla; los demás, de las viñetas de la misma diapositiva. */
  AE.m.CLS_FACTORES = [
    ['coste', 'Coste o precio bajo', 'tabla'], ['precio-rend', 'Relación precio-rendimiento', 'tabla'], ['energia', 'Energía y consumo', 'tabla'],
    ['multimedia', 'Rendimiento multimedia', 'tabla'], ['respuesta', 'Capacidad de respuesta', 'tabla'], ['grafico', 'Rendimiento gráfico', 'tabla'],
    ['throughput', 'Productividad (throughput)', 'tabla'], ['disponibilidad', 'Disponibilidad', 'tabla'], ['escalabilidad', 'Escalabilidad', 'tabla'],
    ['proporcional', 'Proporcionalidad energética', 'tabla'], ['aplicacion', 'Rendimiento propio de una aplicación', 'tabla'],
    ['autonomia', 'Autonomía y conectividad', 'texto'], ['ampliar', 'Versatilidad y ampliación', 'texto'], ['virtualizar', 'Virtualización, memoria y seguridad', 'texto'],
    ['nodos', 'Miles de nodos como una sola máquina', 'texto'], ['tiemporeal', 'Tiempo real', 'texto'], ['fiabilidad', 'Fiabilidad y larga vida útil', 'texto'],
  ];
  AE.m.CLS_LISTA = [
    { id: 'pmd', nombre: 'Móvil (PMD)', sistema: [100, 1000], micro: [10, 100], factores: ['coste', 'energia', 'multimedia', 'respuesta', 'autonomia'] },
    { id: 'pc', nombre: 'Escritorio', sistema: [300, 2500], micro: [50, 500], factores: ['precio-rend', 'energia', 'grafico', 'ampliar'] },
    { id: 'srv', nombre: 'Servidor', sistema: [5000, 10000000], micro: [200, 2000], factores: ['throughput', 'disponibilidad', 'escalabilidad', 'energia', 'virtualizar'] },
    { id: 'wsc', nombre: 'Clúster o gran escala', sistema: [100000, 200000000], micro: [50, 250], factores: ['precio-rend', 'throughput', 'proporcional', 'nodos'] },
    { id: 'iot', nombre: 'IoT o empotrado', sistema: [10, 100000], micro: [0.01, 100], factores: ['coste', 'energia', 'aplicacion', 'tiemporeal', 'fiabilidad'] },
  ];

  /** req: {sistema?, micro?, factores:[…]}. Descarta por precio y ordena por factores que coinciden. */
  AE.m.clsEvalua = function (req) {
    const fs = req.factores || [];
    const fuera = (x, r) => x != null && (x < r[0] || x > r[1]);
    const todas = AE.m.CLS_LISTA.map(c => ({
      id: c.id, nombre: c.nombre,
      fueraSistema: fuera(req.sistema, c.sistema), fueraMicro: fuera(req.micro, c.micro),
      coincide: fs.filter(f => c.factores.includes(f)), faltan: fs.filter(f => !c.factores.includes(f)),
    }));
    const aptas = todas.filter(c => !c.fueraSistema && !c.fueraMicro);
    const mejor = aptas.length ? Math.max(...aptas.map(c => c.coincide.length)) : 0;
    return { todas, aptas: aptas.map(c => c.id), ganadoras: aptas.filter(c => c.coincide.length === mejor).map(c => c.id), puntos: mejor };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
