# Plan · arquitectura-estudio

Ocho webs interactivas en español para preparar el final de Arquitectura de Computadores.
Un solo repositorio, sin compilación: HTML, CSS y JavaScript. Se abren con doble clic o con GitHub Pages.

## 1. Reglas del encargo

| Regla | Cómo se cumple |
|---|---|
| No subir los PDF | Se trabaja con una copia fuera del repositorio; `.gitignore` bloquea PDF, ZIP y documentos |
| Ignorar la carpeta 99 | No se ha abierto ni descargado |
| C/C++: leer sí, escribir no | Las preguntas de examen que piden escribir código pasan a leerlo, completarlo con opciones o detectar el error, con la misma puntuación |
| No copiar los sitios de referencia | Solo se han mirado para calibrar el nivel. Diseño, código y textos propios |
| Datos personales | Los nombres, NIA y número de equipo de la práctica no aparecen en ningún sitio |
| Textos del profesorado | Se resumen con palabras propias y se cita PDF y diapositiva; no se reproducen |

## 2. Material leído

59 documentos y 5 ZIP de código. En Drive hay además copias repetidas con otro nombre, que se han descartado.

| Carpeta | Teoría | Ejercicios |
|---|---|---|
| 00 | Programa de la asignatura | |
| 01 Introducción | L1_1 (21 d.) | — |
| 02 Rendimiento y energía | Tendencias (17), Evaluación del rendimiento (20), apuntes «2» (11) y «2.2» (6) | E2_1, E2_2 |
| 03 CPU | L3_1 a L3_8 (162 d. en total) | E3_1 a E3_4, E3_6 a E3_8, resumen de cronogramas |
| 04 Memoria caché | L4_1 a L4_4 (58) | E4_1 a E4_4 y tres boletines resueltos |
| 05 Multiprocesadores | Coherencia 1 y 2, L5_3, L5_4, L5_5 (103) | Coherencia 1, E5_2 a E5_5, y versiones anteriores |
| 06 Procesamiento, almacenamiento e infraestructuras | L6_1 a L6_3 (110) | — |
| 07 Laboratorios y OpenMP | P1_1 OpenMP (34), Lab 1, Lab 2 | código de los laboratorios y 14 ejemplos de OpenMP |
| 08 Exámenes | enero 2025, junio 2025, enero 2026, junio 2026 | con solución |
| 09 Práctica final | enunciado y memoria | tres kernels en C y sus variantes |

## 3. Qué preguntan los exámenes

| Examen | Minutos | Reparto |
|---|---|---|
| Enero 2025 | 150 | 6 cuestiones de 0,5 · problemas de 1, 2,25, 1, 1 y 1,75 |
| Junio 2025 | 120 | 6 cuestiones de 0,5 · problemas de 1, 1, 2, 2 y 1 |
| Enero 2026 | 150 | 5 de 0,5 · 1 · 1 · 1 · 0,5 · 1 · 1 · 1 · 1 |
| Junio 2026 | 150 | 6 de 0,5 · 1 · 0,5 · 1 · 0,5 · 1 · 2 · 1 |

Siempre suman 10. Lo que se repite:

| Bloque | Aparece en | Peso habitual |
|---|---|---|
| Cronograma o planificación de código | 4 de 4 | 1 a 2,25 |
| Coherencia (espionaje o directorio) | 3 de 4 | 1 a 2 |
| Atómicos y orden de memoria | 4 de 4 | 0,5 a 2 |
| Cerrojos | 4 de 4 | 0,5 a 1 |
| Tasas de fallo o campos de la dirección | 2 de 4 | 0,5 a 1,5 |
| Amdahl, CPI o speedup | 4 de 4 | 0,5 a 1 |
| Herramientas: perf, cachegrind, lscpu | 3 de 4 | 0,5 a 1 |
| OpenMP u oneTBB | 3 de 4 | 0,5 a 1,5 |

oneTBB, Roofline, cachegrind y la comparación entre SIMD y vectoriales salen en exámenes, pero no en las diapositivas de este curso.
Se incluyen marcados como «visto solo en examen».

## 4. Estructura

```
index.html                portada con las ocho webs y el progreso
comun/css, comun/js       componentes compartidos (ver comun/LEEME.md)
temas/01-introduccion/ … temas/06-infraestructuras/
temas/07-laboratorios/    carpetas 07 y 09
temas/08-simulacro/       carpeta 08
  index.html · contenido*.js · motores/*.js · app.js
pruebas/                  motores con node y navegador con Playwright
PLAN.md · PROGRESO.md · AVISOS.md
```

**Motores separados de la pantalla.** Cada simulador es una función pura que recibe parámetros y devuelve el resultado.
Así se puede probar con los ejercicios oficiales sin abrir el navegador, y las soluciones que se muestran salen del mismo cálculo.

**Colores fijos.** Cada etapa tiene siempre el mismo color en todas las webs: IF, ID/IS, RO, EX, M, WB y C.

## 5. Componentes comunes

- **Teoría**: frases cortas con fuente. Modo Estudio con la palabra clave resaltada; modo Repaso con un hueco para escribirla.
- **Simulador**: parámetros editables, casos del curso y control paso a paso con teclado.
- **Cronograma**: se revela ciclo a ciclo o se rellena a mano y se corrige celda a celda.
- **Ejercicios**: enunciado, casillas que se corrigen, pistas y solución por pasos.
- **Test**: 15 preguntas con explicación y repaso de las falladas.
- **Progreso**: se guarda solo en el navegador.

## 6. Webs

| Web | Simuladores | Ejercicios tipo examen |
|---|---|---|
| 01 Introducción | clasificador de Flynn y de tipos de paralelismo; línea temporal de las tres revoluciones | clasificar sistemas, elegir clase de computador |
| 02 Rendimiento y energía | Amdahl, Gustafson y eficiencia; CPI por clases; potencia, energía y DVFS; MTTF, FIT y disponibilidad; fiabilidad serie y paralelo | E2_1, E2_2, enero 2025 C1 y P1, junio 2025 C1 y P1, junio 2026 C4, enero 2026 C7 |
| **03 CPU** | segmentado de 5 etapas; políticas de salto; predictores; planificación y desenrollado; Marcador; Tomasulo y ROB; rendimiento; multihilo | E3_1 a E3_8, enero 2025 C3 y P2, junio 2025 C3 y P3, enero 2026 C2, C7 y C10, junio 2026 C5 y C11 |
| 04 Caché | campos de la dirección; caché con LRU, FIFO y aleatoria; bucles sobre L1 y L2; tiempo medio de acceso; escrituras y búfer; optimizaciones del compilador | E4_1 a E4_4, junio 2025 C2 y P2, enero 2026 C1, C8 y C9, junio 2026 C8 a C10 |
| 05 Multiprocesadores | MSI por espionaje; directorio; MESI y MOESI; intercalados y modelos de consistencia; cerrojos y tráfico; barreras; ocurre-antes | boletines del 5, enero 2025 P3 y P5, junio 2025 C4, C5, P4 y P5, enero 2026 C3, C5 y C11 a C13, junio 2026 C6, C12 y C13 |
| 06 Infraestructuras | elegir acelerador; disco magnético; RAID 0 a 6 con paridad y reconstrucción; bus | tiempos de disco, RAID, junio 2025 C6 |
| 07 Laboratorios y práctica | planificaciones de OpenMP; ámbito de variables; CSC y reparto de carga; lectura de scripts de Slurm y perf | lectura de código de los ejemplos, enero 2025 C2, C4 y P4, enero 2026 C4, junio 2026 C1 y C2 |
| 08 Simulacro | 150 minutos, cuatro modelos con el reparto real y uno que mezcla | todos, con corrección por apartados |

## 7. Orden de trabajo

1. Web 03. Pruebas de motores y de navegador, revisión independiente y **parada hasta tu aprobación**.
2. Con la 03 aprobada, las webs 01, 02, 04, 05, 06 y 07 se hacen **a la vez**, por decisión de la estudiante.
   Cada una tiene su rama y su worktree, salvo la 04, que ya había empezado en la carpeta principal. El simulacro (08) va al final porque reutiliza los motores de las demás.
3. Cada web la hace un subagente Sonnet con esfuerzo alto, a partir de este plan y de `comun/LEEME.md`.
4. Un subagente Opus nuevo recalcula los ejercicios desde el enunciado y prueba los simuladores.
5. Se corrige, se integra en `main` con un commit por web y se actualiza `PROGRESO.md`.

## 8. Cuándo está terminada una web

- [ ] Cada frase de teoría lleva PDF y diapositiva.
- [ ] Los modos Estudio y Repaso funcionan y los huecos aceptan variantes razonables.
- [ ] Los simuladores reproducen los ejemplos oficiales, o la diferencia está explicada en `AVISOS.md`.
- [ ] Los parámetros se pueden cambiar y las entradas incorrectas dan un mensaje claro.
- [ ] Ejercicios resueltos por pasos y 15 preguntas con explicación.
- [ ] Sin errores en consola y utilizable en móvil, en claro y en oscuro.
- [ ] Ningún PDF ni dato personal en el repositorio.
