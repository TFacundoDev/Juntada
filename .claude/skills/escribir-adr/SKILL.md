---
name: escribir-adr
description: Cómo redactar un ADR para Juntada en docs/adr — cuándo hace falta, formato MADR en español, alternativas y consecuencias honestas, y cómo reemplazar uno. Usar SIEMPRE que se proponga una dependencia nueva, un servicio externo, un cambio de stack o de límites entre módulos, o cuando el usuario diga "ADR" o "decisión".
---

# Escribir un ADR

## Cuándo hace falta

- Dependencia nueva que no sea trivial (librería de UI, ORM, motor gráfico).
- Servicio externo (hosting, storage, auth, monitoreo).
- Cambio en la estructura o en las reglas de dependencia del monorepo.
- Cambio de un patrón establecido en `docs/arquitectura/patrones.md`.

No hace falta para decisiones locales y reversibles (nombre de una función,
orden de un archivo).

## Cómo

1. Copiar `docs/adr/0000-plantilla.md` con el siguiente número libre.
2. **Contexto**: hechos y restricciones, sin conclusiones.
3. **Decisión**: una o dos frases.
4. **Alternativas**: al menos dos reales, cada una con el motivo concreto del descarte.
5. **Consecuencias**: incluir siempre las negativas y qué haría reconsiderarla.
6. Estado `Propuesto`; pasa a `Aceptado` solo cuando Facu lo aprueba.
7. Agregar la fila al índice de `docs/adr/README.md`.

## Reemplazar

Nunca editar un ADR aceptado. Escribir uno nuevo con `Reemplaza a NNNN` y
cambiar solo el estado del viejo a `Reemplazado por NNNN`.

Escribir corto: un ADR que no se lee en dos minutos es demasiado largo.
