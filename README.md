# arquitectura-estudio

Ocho webs interactivas en español para preparar el final de Arquitectura de Computadores.

Son HTML, CSS y JavaScript, sin compilación ni dependencias. Abre `index.html` con doble clic o publícalo con GitHub Pages.
El progreso se guarda solo en tu navegador.

| | Web | Estado |
|---|---|---|
| 01 | [Introducción](temas/01-introduccion/index.html) | hecha |
| 02 | [Rendimiento y energía](temas/02-rendimiento/index.html) | hecha |
| 03 | [CPU](temas/03-cpu/index.html) | hecha |
| 04 | [Memoria caché](temas/04-cache/index.html) | hecha |
| 05 | [Multiprocesadores](temas/05-multiprocesadores/index.html) | hecha |
| 06 | [Procesadores, almacenamiento e infraestructuras](temas/06-infraestructuras/index.html) | hecha |
| 07 | [Laboratorios y práctica](temas/07-laboratorios/index.html) | hecha |
| 08 | [Simulacro de examen](temas/08-simulacro/index.html) | hecha |

- [PLAN.md](PLAN.md): qué se hace y cómo.
- [PROGRESO.md](PROGRESO.md): qué está terminado.
- [AVISOS.md](AVISOS.md): soluciones oficiales que conviene revisar.
- [comun/LEEME.md](comun/LEEME.md): componentes compartidos.

## Pruebas

```bash
node --test pruebas/*.test.js
```

```bash
node pruebas/navegador-03.js rutas
```

```bash
node pruebas/navegador-03.js funciones
```

```bash
node pruebas/navegador-04.js rutas
```

```bash
node pruebas/navegador-04.js funciones
```

Las de navegador necesitan Playwright.

Apuntes no oficiales. El material original de la asignatura no está en este repositorio.
Tipografía IBM Plex, con licencia OFL (`comun/fuentes/OFL.txt`).
