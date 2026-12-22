# Componentes comunes

Scripts clásicos que cuelgan de `AE`. No hay módulos, para que las webs se abran también con doble clic.
Cada web carga, en este orden: `nucleo`, `app`, `pasos`, `crono` (si lo usa), `teoria`, `ejercicios`, `test`, sus motores, su contenido y `app.js`.

## Reglas

- Los cálculos van en `temas/XX/motores/`, sin tocar el DOM, colgados de `AE.m`. Se prueban con node en `pruebas/motores-XX.test.js`.
- Las soluciones que se enseñan salen del motor siempre que se pueda. No se escriben a mano.
- Las rutas son `#seccion` o `#seccion-sub`, solo con letras, números y guiones.
- Lo que escribe la persona se pinta como texto. `html:` y `AE.md` solo se usan con textos propios.
- Nada de `alert`, descargas ni recursos externos.
- Los colores de etapa (`--e-IF`, `--e-EX`…) significan lo mismo en todas las webs.
- Anchura mínima: 360 px. Lo que no quepa va dentro de `.rueda`.

## Piezas

| Pieza | Uso |
|---|---|
| `AE.h('div.clase', {atributos}, hijos…)` | crea elementos |
| `AE.fmt(x, decimales)` · `AE.num(texto)` | coma decimal al escribir; al leer acepta coma, punto, fracción y % |
| `AE.tabla(cabecera, filas, {num, activa})` | tabla con desplazamiento propio |
| `AE.cifra(valor, texto, clave)` | cifra grande de resultado, dentro de `div.cifras` |
| `AE.campos(defs, alCambiar)` | formulario de un simulador. `leer()` lanza un error con mensaje si algo no vale |
| `AE.casos(casos, alElegir, nota)` | botones de casos preparados. Llama a `soltar()` cuando la persona cambie algo: también quita la nota del caso |
| `AE.pasos({nombre, alCambiar})` | control paso a paso. `fijar(max, t)`; llama a `limpiar()` al salir |
| `AE.crono(filas, {n, hasta, hoy})` · `AE.cronoHueco` | cronograma para ver o para rellenar |
| `AE.teoria(el, unidades, sub)` | teoría con Estudio y Repaso |
| `AE.ejercicios(el, lista, sub)` | ejercicios con corrección |
| `AE.test(el, preguntas)` | test de 15 preguntas |
| `AE.montar({id, titulo, secciones})` | cabecera, pestañas y rutas. `render` puede devolver una función de limpieza |
| `AE.progreso.marcar(clave, valor)` | guarda el avance; la portada cuenta las claves `teoria-`, `ej-` y `test` |

## Formato del contenido

```js
// Unidad de teoría. [[respuesta|variante]] es el hueco del modo Repaso.
{ t: 'Título', pdf: 'L3_2', idea: 'Una o dos frases que lo resumen.', bloques: [
  { t: 'Subtítulo', f: [['Frase corta con [[hueco]].', 'L3_2 · 9']], ojo: ['Error típico.', 'L3_2 · 9'], extra: () => nodo } ] }

// Ejercicio. r puede ser número (con tol relativa, 1 % por defecto), texto o una opción de op.
// En un campo de texto, norma:(s)=>… cambia cómo se comparan respuesta y solución (por defecto, AE.norma).
{ id: 'corto', tipo: 'Grupo', t: 'Título', fte: 'Enero 2026 · C10', puntos: 1, enun: ['texto', () => nodo],
  campos: [{ t: 'Etiqueta', u: 'ciclos', r: 13 }], pistas: ['…'], sol: ['texto', () => nodo], aviso: 'si la oficial falla' }

// Pregunta. c es el índice de la correcta; las opciones se barajan al mostrarlas.
{ p: '¿…?', o: ['a', 'b', 'c', 'd'], c: 0, e: 'Por qué.', f: 'L3_6 · 7' }
```

## Color de cada web

`--acento`, `--acento-suave` y `--sobre-acento` se pueden redefinir en un `<style>` del `index.html` de la web, después de `base.css`.
La 03 usa el naranja por defecto y la 04, azul. `AE.montar({color})` cambia la línea de la pestaña activa.

## Estilo de los textos

Español de España, frases cortas, una idea por frase. Sin copiar las frases del material.
Cada dato lleva su PDF y diapositiva. En los exámenes: mes, año y cuestión.
