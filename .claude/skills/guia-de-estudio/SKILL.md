---
name: guia-de-estudio
description: Cómo escribir la guía de estudio que acompaña cada PR de Juntada, para que Facu entienda lo que se hizo — qué y por qué, diagramas Mermaid de arquitectura y flujo, archivos en orden de lectura, glosario de conceptos nuevos, decisiones y preguntas de autoevaluación. Usar SIEMPRE al abrir o actualizar un PR, y cuando Facu pida entender un PR o un cambio.
---

# Guía de estudio de un PR

Facu revisa cada PR mientras aprende las tecnologías. La guía tiene que poder
leerse sin conocer el tema: cada término técnico se explica la primera vez.

## Dónde va

1. **Archivo en el repo:** `docs/aprendizaje/<hu>-<t>-<slug>.md` (ej.
   `docs/aprendizaje/hu-01-t2-monorepo-base.md`), en el mismo PR. GitHub
   dibuja los diagramas Mermaid, así se lee bien desde el PR.
2. **Artifact (si la herramienta de artifacts está disponible):** una página
   con el mismo contenido, diagramas renderizados y navegación por secciones.
   Su link va en el PR y en la tarjeta de Trello. Si no está disponible, alcanza con el archivo.
3. En el cuerpo del PR, un resumen de 3 líneas y el link a la guía.

## Estructura (en este orden)

1. **En una frase:** qué cambia para el proyecto.
2. **Dónde encaja:** historia y tarea, capa y ADRs relacionados.
3. **Diagrama de arquitectura** (Mermaid `flowchart`): las piezas que tocó el
   PR y cómo se conectan con lo que ya existía. Lo nuevo resaltado.
4. **Diagrama de flujo o secuencia** (Mermaid `sequenceDiagram`): qué pasa
   paso a paso cuando se usa (ej. un jugador manda una acción → sala → motor → estado → clientes).
5. **Conceptos nuevos:** glosario corto; cada término con una definición simple y un ejemplo del propio código.
6. **Archivos para leer, en orden:** ruta, qué mirar ahí y por qué en ese orden (de adentro hacia afuera).
7. **Decisiones tomadas:** qué se eligió, qué se descartó y por qué.
8. **Cómo probarlo:** comandos y qué deberías ver.
9. **Preguntas de autoevaluación:** 3 a 5, con la respuesta escondida en un `<details>`.
10. **Para profundizar** (opcional): 1-3 links a documentación oficial.

## Reglas

- Corto y concreto: mejor 2 diagramas claros que 6 confusos.
- Ejemplos sacados del código del PR, no genéricos.
- Si el PR no tiene 🎓, la guía puede ser breve (secciones 1, 3, 6 y 8).
