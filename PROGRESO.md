# Progreso

| Web | Hecha | Pruebas | Revisión independiente | Aprobada |
|---|---|---|---|---|
| 03 CPU | sí | motores 34/34, navegador 105/105 | hecha, con todo corregido | sí |
| 04 Memoria caché | sí | motores 26/26, navegador 179/179 | hecha, con todo corregido | no hacía falta |
| 05 Multiprocesadores | sí | motores 46/46, navegador 200/200 | hecha, con todo corregido | no hacía falta |
| 02 Rendimiento y energía | sí | motores 31/31, navegador 213/213 | hecha, con todo corregido | no hacía falta |
| 07 Laboratorios y práctica | sí | motores 33/33, navegador 194/194 | hecha, con todo corregido | no hacía falta |
| 06 Infraestructuras | sí | motores 25/25, navegador 148/148 | hecha, con todo corregido | no hacía falta |
| 01 Introducción | sí | motores 11/11, navegador 103/103 | hecha, con todo corregido | no hacía falta |
| 08 Simulacro | sí | motores 38/38, navegador 56/56 | hecha, con todo corregido | no hacía falta |

## Registro

### 03 CPU
- Los cronogramas oficiales de E3_2, E3_4, E3_6, L3_6, L3_7, enero de 2026 y junio de 2025 salen casilla a casilla. Las dos diferencias (L3_8 y junio de 2025 a) están en `AVISOS.md`.
- La revisión independiente comparó los motores con una implementación propia en más de 100 000 ejecuciones al azar, sin discrepancias en los cronogramas.
- Encontró 5 errores de contenido y 8 fallos de funcionamiento. Están corregidos; los de los motores y la mayoría de los de pantalla tienen prueba de regresión.
- Queda como suposición, porque el material no trae ningún ejemplo: en el Marcador, una unidad ocupada bloquea la emisión hasta el WB.

### 01 Introducción
- 6 unidades, 4 simuladores, 11 ejercicios propios (el tema no tiene boletín ni cuestión de examen) y 15 preguntas.
- La revisión no encontró resultados erróneos: 30 000 casos de Flynn y 8000 repartos de tareas comparados con otra implementación.
- Corregidos dos errores de contenido (una suma acumulada sí se puede repartir; la prueba del aviso de la gráfica) y las notas que se quedaban en pantalla al editar.
- Se recortaron tres ejercicios y un simulador, porque el tema es corto.

### 04 Memoria caché
- 13 unidades, 6 simuladores, 19 ejercicios y 15 preguntas.
- La revisión no encontró ningún resultado erróneo. Comparó las cachés, el búfer y los tiempos con implementaciones propias en más de 50 000 casos y compiló el código de las transformaciones.
- E4_3 no tiene solución oficial. Sale 5/56, 1 y 5/56 en el ejercicio 1, y 13/28, 5/26 y 5/56 en el 2, leyendo `d` una vez por vuelta.
- Corregidos dos textos, controles que bloqueaban el simulador y avisos que no eran errores.

### 02 Rendimiento y energía
- 13 unidades, 10 simuladores, 20 ejercicios y 15 preguntas.
- La revisión recalculó los 20 ejercicios y comparó los motores en 50 000 rondas al azar, sin discrepancias.
- Corregidos un CPI medio mal puesto, resultados que se veían antes de empezar y la evolución de la frecuencia (un 15 % al año hasta finales de los 80 y un 40 % después).
- De nueve avisos quedan cinco. Dos de la primera lectura estaban mal y se han rehecho.

### 06 Infraestructuras
- 9 unidades, 7 simuladores, 18 ejercicios (17 propios, no hay boletín) y 15 preguntas.
- La revisión comparó RAID en 60 000 configuraciones al azar, el array sistólico y el disco, sin discrepancias.
- La teoría bajó de 261 a 153 huecos: los modelos y cifras comerciales están en tablas de consulta.
- Quitada la conclusión de que la TPU acaba antes que la GPU: los datos no la sostienen.

### 07 Laboratorios y práctica
- 12 unidades, 8 simuladores, 22 ejercicios y 15 preguntas. Va primero lo que cae en los exámenes: `perf`, cachegrind, OpenMP y oneTBB.
- La revisión rehízo los 22 ejercicios y comparó planificaciones, carreras, ámbito de variables y la matriz dispersa con código propio y con GCC, sin discrepancias.
- Corregidos un enunciado contradictorio, las esperas entre varios `critical` y un aviso injusto.
- Sin comprobar: Slurm, `perf` y Ripes de verdad, que aquí no están disponibles.

### 05 Multiprocesadores
- 15 unidades, 7 simuladores, 22 ejercicios y 15 preguntas.
- La revisión comparó MSI, MESI, MOESI, directorio, consistencia, atómicos, cerrojos y barreras con implementaciones propias. Las tablas de los exámenes coinciden.
- Corregidos tres casos límite de consistencia y atómicos. Tras el arreglo, 108 000 programas de atómicos y 3400 de consistencia sin discrepancias.
- El aviso de E5_3 ej. 3 era injusto: el ejercicio tiene dos lecturas válidas. Los avisos bajan de unos 20 a 10.

### 08 Simulacro
- Los cuatro exámenes reales, con sus 48 cuestiones y sus puntos, y una mezcla con números nuevos en 16 cuestiones.
- La revisión contrastó cada cuestión con el PDF y miles de variantes de la mezcla con cálculos propios, sin errores en los resultados.
- Corregidos cinco casos en los que una respuesta buena perdía puntos, el castigo doble en los cronogramas y preguntas casi iguales en la misma mezcla.
- Sin comprobar: Safari, Firefox y un móvil de verdad.
