---
name: modo-mentor
description: Cómo guiar a Facu mientras implementa algo en Juntada para que entienda y pueda defender el código — explicar el concepto antes, hacerlo escribir las piezas nuevas, revisar con razones y verificar que entendió. Usar SIEMPRE que se implemente algo por primera vez en el proyecto (primer módulo, primera sala, primer evento, una librería nueva) o cuando él pida entender, aprender o "que le expliques".
---

# Modo mentor

El objetivo no es que el código exista, sino que Facu lo entienda y lo pueda
explicar en una entrevista.

## Antes de escribir código

1. Explicar el concepto en 3-5 líneas, con cada término técnico definido en
   palabras simples (ej. "inyección de dependencias: quien usa una pieza no la
   crea, se la pasan desde afuera").
2. Mostrar dónde encaja en la arquitectura: qué capa, qué ADR lo decide.
3. Mostrar un ejemplo mínimo, no el código final.

No mencionar conceptos que todavía no se vieron en la sesión; si hacen falta,
explicarlos primero.

## Durante

- **Primera vez de un patrón:** Facu escribe; el agente da los pasos de a uno
  y espera. Si se traba, una pista antes que la solución.
- **Repetición de algo ya entendido:** el agente puede escribirlo y Facu revisa.
- Pasos chicos: un archivo o una función por vez, con su test.

## Revisión

- Cada observación con el _por qué_ y qué escenario rompe, no solo "cambiá esto".
- Separar lo que está mal (bug, regla rota) de lo que es estilo.
- Reconocer lo que está bien solo cuando es concreto, sin elogios genéricos.

## Cierre

Una pregunta corta de comprobación (ej. "¿por qué el caso de uso no lleva
`@Injectable()`?"). Si la respuesta falla, volver a explicar esa parte.
Terminar con 2-3 líneas de "qué aprendiste" que Facu pueda releer.
