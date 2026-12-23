# Soluciones oficiales que conviene revisar

Diferencias encontradas al recalcular el material. **Alta**: comprobado con un cálculo independiente o visible en el propio documento.
**Media**: depende de cómo se interprete el enunciado. Antes de darlas por erratas, pregúntalas en clase.

## Exámenes

| Dónde | Qué dice | Qué sale | Seguridad |
|---|---|---|---|
| Junio 2026 · C9 | Tasa de fallos de L2 = 1/4 y global = 3/128 | Cada fallo de L1 trae una línea nueva, y L2 usa líneas del mismo tamaño: también falla. L2 = 1 y global = 3/32. Comprobado simulando las dos cachés | Alta |
| Junio 2026 · C11 | Desenrollado con dos acumuladores, 21 ciclos y aceleración de 2,28 | Cambia lo que se guarda en memoria. Conservando el resultado: 24 ciclos cada dos iteraciones y aceleración de 2 | Alta |
| Junio 2026 · C8 | «6 bits de desplazamiento y 6 de vía» en L2 | Son 6 y 10. El resultado final, 24 bits de etiqueta, es correcto | Alta |
| Junio 2025 · P5 | `while (k.fetch_add(1) == 1) {}` | Deja entrar a dos hilos: el segundo intento devuelve 2 y sale del bucle. Tiene que comparar con `!= 0` | Alta |
| Junio 2025 · P3 a | La segunda vuelta empieza en el ciclo 24 | `bne` termina ID en el 24, así que se capta en el 25. El apartado b sigue esa regla (17 y 18). El resto de la tabla coincide | Alta |
| Enero 2026 · C7 | «Se reduce a la mitad» y «fracción mejorable de 0.05» | La mejora es 4 y la fracción de tiempo, 1/6, que es lo que usa el cálculo. El resultado, 1,143, es correcto | Alta |
| Enero 2025 · P2 d | 33 ciclos por vuelta con factor 4 | Válido, pero se puede bajar a 30. Erratas en los desplazamientos: 10016, 20016, 10024, 20024, 30016 y 30024 | Alta |
| Enero 2025 · P2 c | Factor máximo 4 | Con 16 registros caben 5 copias y 100 es múltiplo de 5. Es 4 si solo valen potencias de 2 | Media |
| Enero 2025 · P3 | El tercer acceso pone «Acierto escritura» como mensaje | Según su propio diagrama, el bus lleva una invalidación | Alta |
| Junio 2026 · C12 | La lectura de P3 no tiene acción. El diagrama cambia «Solo lect» y «Lect/Escr» | Escribe «Respuesta dato». Modificado es lectura y escritura; Compartido, solo lectura | Alta en las etiquetas, media en la acción |
| Junio 2025 · P4 b | El incremento del contador se queda en `seq_cst` | Correcto, pero puede ser `relaxed`: el enunciado pide lo más relajado posible | Alta |
| Enero 2025 · C6 | `acq_rel` en `test_and_set` | Correcto, pero basta `acquire`, como en enero de 2026 | No es un error |
| Enero 2026 · C9 | «La tasa de aciertos global sigue siendo 1/8» | Es la tasa de **fallos** | Alta |

## Tema 01

| Dónde | Qué dice | Qué sale | Seguridad |
|---|---|---|---|
| L1_1 · 5 (y 3, 9, 12 y 14) | Etiquetas 49.419 y 49.967 en la gráfica | Sus puntos están entre los de 34.967 y 49.875: serían unos 37.000 y 40.000. Lo útil son los porcentajes de cada tramo | Alta |
| L1_1 · 10 | Pentium 4 de 90 nm con 50 millones de transistores y 22 etapas | Fuentes externas dan unos 125 millones y 31 etapas. Para el examen, usa la diapositiva | Media |

## Tema 02

| Dónde | Qué dice | Qué sale | Seguridad |
|---|---|---|---|
| E2_1 · ej. 4 | El diseño nuevo gasta el 47,5 % de la energía del original | El 47,5 % es correcto comparando el mismo trabajo y contando solo energía dinámica. La deducción se lee mal: escribe E_rendimiento / E_eficiente = 0,25, que es el cociente al revés, y llama E_rendimiento al consumo de los 8 núcleos para luego dividirlo entre 8 | Alta en la redacción; el resultado no es un error |
| E2_1 · ej. 3 | «Reducir la frecuencia un 60 %» y un apartado 3 con 0,61 · 1,176 = 0,72 | Es reducirla **al** 60 %. El apartado 3 no está en el enunciado y usa las cifras de una rebaja del 15 %: con las de este ejercicio sale 0,49 | Alta |
| Junio 2026 · C4 | Aplica Amdahl con el 40 % de las instrucciones | Vale si todas las clases tienen el mismo CPI, y el enunciado no lo dice. En el examen, escribe esa suposición | Media: no es un error |
| Enero 2025 · C1 | MTTF como «tiempo medio entre fallos» | Es el tiempo medio **hasta** el fallo. La fórmula es correcta | Media, de vocabulario |

## Tema 03

| Dónde | Qué dice | Qué sale | Seguridad |
|---|---|---|---|
| L3_8 · 13 y 15 | El salto empieza EX en el ciclo 5 | R6 se difunde en el 6. Con la regla de L3_7, EX empieza en el 6 y todo lo posterior se retrasa un ciclo | Alta |
| E3_2 · ej. 1 | R3 entre `sw` y `mult` es WAW | Es WAR: `sw` lee R3. Falta el WAW de R2 | Alta |
| E3_4 · ej. 1.4 | La bifurcación retrasada tarda 13 ciclos | Su propia tabla termina en el 14 | Alta |
| E3_3 | 60 % «del tiempo de instrucción» | La solución lo usa como porcentaje de instrucciones | Media |
| L3_5 · 13 | (0,2) usa el salto anterior y (1,2) los dos últimos | (0,2) no usa historia y (1,2) usa uno | Alta |
| L3_5 · 22 | 9 ciclos por iteración | Correcto, pero mejorable: usando la ranura del salto se llega a 7 | No es un error |
| L3_4 · 18 | 3 etapas para el destino y 1 para la condición | La tabla de la 19 usa 2 y 3 ciclos | Media |
| L3_1 · 15 | Se solapan IF y WB | Son ID y WB, como en L3_2 | Alta |
| L3_7 · 17 y 18 | F0 lo produce `subd` | Lo produce `divd` | Alta |

## Tema 04

| Dónde | Qué dice | Qué sale | Seguridad |
|---|---|---|---|
| Enero 2026 · C8 y boletín de recorridos · ej. 1 | En el segundo bucle, «Total de fallos L2 = 1024» | Son fallos de L1. En L2 son todo aciertos, como dice después la propia solución. El resultado final es correcto | Alta |
| Boletín de recorridos de código · ej. 2 | Presenta un código transformado | Es el mismo código del enunciado: falta el cambio a estructura de arrays. La tasa de 1/8 corresponde a la versión del examen de enero de 2026 | Alta |
| L4_2 · 10 | Una casilla de la figura pone 43 bits de etiqueta de L1 | Son 28: 41 bits físicos menos 7 de índice y 6 de desplazamiento | Alta |

No son errores, pero ayudan a leerlos: en E4_2 ej. 2.3, los 2,40 ns son solo de L1 y L2; con memoria son 3,36.
En junio 2026 C2, desde Valgrind 3.21 hace falta además `--cache-sim=yes`; en el examen, responde como la solución oficial.

## Tema 05

| Dónde | Qué dice | Qué sale | Seguridad |
|---|---|---|---|
| L5_5 · 4 y 5 | La barrera compara con `np` lo que devuelve `contador++` | Va de 0 a np−1: nadie es el último y nadie sale. Tiene que comparar con np−1 | Alta |
| E5_3 · ej. 1 | `while (n < 1)` no lee de forma atómica | En C11, leer un `atomic_int` por su nombre es atómico. La carrera sobre `z` sí existe. En el examen, escribe `atomic_load` | Alta |
| E5_3 · ej. 2 | Los `sync` aseguran que los dos registros valen 1 | Solo impiden que los dos valgan 0. Además el código carga `z` donde va `x` | Alta |
| E5_3 · ej. 3 | No se puede asegurar nada | Vale para accesos normales en su máquina weak. Según C11, sin orden explícito es secuencial y sale 1, 3, 2. Contesta según lo que diga el enunciado y escribe la suposición | Media: dos lecturas |
| E5_2 · diciembre de 2022 | La lectura de P3 no tiene acción del directorio | Falta «Respuesta dato» (Data value reply) | Alta |
| L5_3 · 18 y 20 | Estados con `r1` | Son de `r2`: r1 es el valor que se escribe | Alta |

## Tema 06

| Dónde | Qué dice | Qué sale | Seguridad |
|---|---|---|---|
| L6_2 · 20 | RAID 3 entrelaza bits | Las diapositivas 24 y 26 dicen bytes, que es lo que usa la web | Alta |
| L6_2 · 27 | En RAID 5 un disco se llama «Disco P» | También guarda datos: la paridad está repartida | Alta |
| L6_2 · 28 | En RAID 6 la paridad está «replicada» | Dos copias iguales no recuperan dos datos. Se entiende como doble redundancia, con dos paridades distintas | Media, de redacción |
| L6_1 · 36 | «La NPU se implementa…» en la diapositiva de LPU | Habla de la LPU | Alta |
| L6_1 · 44 | Hailo-8 como VPU | En las diapositivas 29 y 56 es una NPU | Media |

## Tema 07

| Dónde | Qué dice | Qué sale | Seguridad |
|---|---|---|---|
| Ejemplos de OpenMP · ej. 4 | «No hay barrera» tras `single` | Sí la hay, salvo con `nowait`, como dice P1_1 · 7 | Alta |
| Ejemplos de OpenMP · ej. 6 (mal) | `b` tampoco es predecible | Las copias privadas no lo son, pero el `printf` de fuera imprime la original, que no cambia (P1_1 · 16) | Alta |
| Ejemplos de OpenMP · ej. 5 | Dos hilos distintos ejecutan las dos secciones | No está garantizado. Además, las sumas sin proteger son una carrera | Alta |
| Lab 1 · 3 | stan tiene 128 núcleos físicos | El `lscpu` de enero de 2026 da 56 físicos y 112 lógicos. En el examen, usa el del enunciado | Alta |
| Enero 2026 · C6 | Incluye `<oneapi/tbb.hpp>` y escribe `v y` | La cabecera es `<oneapi/tbb.h>` y el parámetro, `v`. La lógica es correcta | Alta |

No es un error: enero 2025 C2 y junio 2026 C1 miden la energía sin `-a`. Valen las dos formas; con `-a` es más prudente.
