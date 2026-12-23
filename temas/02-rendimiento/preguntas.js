/* 15 preguntas del tema 02. c: índice de la correcta; el orden se baraja al mostrarlas. */
(function (g) {
  'use strict';
  g.AE.preguntas02 = [
    { p: 'A consume 1,5 veces la potencia de B y termina en la quinta parte del tiempo. ¿Qué energía gasta A comparada con B?', o: ['El 30 %', 'El 150 %', 'El 70 %', 'El 75 %'], c: 0, e: 'E = P · t: 1,5 · 0,2 = 0,3.', f: 'Tendencias · 8' },
    { p: 'Voltaje y frecuencia caen un 15 %. ¿Cómo queda la potencia dinámica?', o: ['0,61 de la original', '0,72 de la original', '0,85 de la original', '0,70 de la original'], c: 0, e: 'Va con V² · f: 0,85³ = 0,61. El 0,72 es la energía por conmutación.', f: 'Tendencias · 10' },
    { p: 'Con trabajo fijo que solo depende de la CPU, se baja **solo** la frecuencia a la mitad. ¿Qué pasa con la energía dinámica?', o: ['No cambia', 'Baja a la mitad', 'Baja a la cuarta parte', 'Se duplica'], c: 0, e: 'La potencia baja a la mitad, pero la tarea dura el doble: son las mismas conmutaciones al mismo voltaje.', f: 'Tendencias · 9' },
    { p: '¿Qué técnica desconecta la alimentación de un bloque y añade latencia al volver a usarlo?', o: ['Power gating', 'Clock gating', 'DVFS', 'Overclocking automático'], c: 0, e: 'El power gating corta la corriente, así que también reduce las fugas. El clock gating solo detiene el reloj.', f: 'Tendencias · 13' },
    { p: 'Una aplicación es paralela al 90 %. ¿Cuál es la aceleración máxima con infinitos procesadores, según Amdahl?', o: ['10', '9', '90', 'No tiene límite'], c: 0, e: '1 / (1 − F) = 1 / 0,1 = 10.', f: 'Rendimiento · 15' },
    { p: 'F = 0,8 y 100 procesadores. ¿Qué dice Gustafson?', o: ['80,2', '4,81', '100', '20,8'], c: 0, e: 'S = M − (1 − F)(M − 1) = 100 − 0,2 · 99 = 80,2. El 4,81 es la de Amdahl.', f: 'E2_2 · ej. 2' },
    { p: 'Con F fija, ¿qué le pasa a la eficiencia de Amdahl al añadir procesadores?', o: ['Baja hacia cero', 'Sube hacia uno', 'Se queda en F', 'Se queda en 1 − F'], c: 0, e: 'La aceleración se estanca en 1/(1 − F) y M sigue creciendo. La que tiende a F es la de Gustafson.', f: 'Rendimiento · 18' },
    { p: 'La coma flotante es el 5 % de las instrucciones, con CPI 20, y el CPI medio es 6. ¿Qué fracción F usas en Amdahl para mejorarla?', o: ['1/6', '0,05', '0,20', '0,30'], c: 0, e: 'F es fracción de tiempo: 0,05 · 20 / 6 = 1/6.', f: 'Enero 2026 · C7' },
    { p: 'Un programa ejecuta 2 millones de instrucciones con CPI 1,5 a 2 GHz. ¿Cuánto tarda?', o: ['1,5 ms', '6 ms', '1,5 µs', '0,67 ms'], c: 0, e: 't = IC · CPI / f = 3·10⁶ / 2·10⁹ = 1,5 ms.', f: 'Junio 2026 · C4' },
    { p: 'Un disco tiene MTTF = 999 horas y MTTR = 1 hora. ¿Disponibilidad?', o: ['99,9 %', '99 %', '99,99 %', '0,1 %'], c: 0, e: 'A = 999 / (999 + 1) = 0,999.', f: 'Enero 2025 · C1' },
    { p: '¿Qué significa FIT = 1 000?', o: ['1 000 fallos cada 10⁹ horas', 'Un fallo cada 1 000 horas', '1 000 fallos al año', 'Un MTTF de 1 000 años'], c: 0, e: 'FIT = 10⁹ / MTTF. Con 1 000, el MTTF es de 10⁶ horas.', f: 'Apuntes 2 · p. 10' },
    { p: 'Dos componentes iguales, de disponibilidad 0,9, en paralelo. ¿Disponibilidad del conjunto?', o: ['0,99', '0,81', '0,95', '0,90'], c: 0, e: '1 − 0,1 · 0,1 = 0,99. El 0,81 sería en serie.', f: 'Apuntes 2 · p. 9' },
    { p: '¿Qué es el yield?', o: ['La proporción de circuitos que funcionan', 'El coste de cada oblea fabricada', 'Los chips que se fabrican por hora', 'El área útil de cada dado'], c: 0, e: 'Es la proporción de dispositivos que superan las pruebas. Mide la curva de aprendizaje.', f: 'Tendencias · 16' },
    { p: '¿Qué tipo de benchmark está inventado para imitar el perfil de aplicaciones reales?', o: ['Sintético', 'Kernel', 'Programa de juguete', 'Suite'], c: 0, e: 'El kernel es un trozo de una aplicación real y el de juguete es un programa corto.', f: 'Rendimiento · 6' },
    { p: 'En Roofline, un kernel tiene intensidad 0,5 FLOP/byte, la memoria da 20 GB/s y el procesador 100 GFLOP/s. ¿Qué alcanza?', o: ['10 GFLOP/s', '100 GFLOP/s', '40 GFLOP/s', '50 GFLOP/s'], c: 0, e: 'min(100, 20 · 0,5) = 10: manda la memoria. Visto solo en examen.', f: 'Enero 2025 · C5' },
  ];
})(globalThis);
