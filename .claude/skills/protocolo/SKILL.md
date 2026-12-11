---
name: protocolo
description: Cómo definir el contrato entre apps en packages/protocol — esquemas Zod como fuente de verdad, mensajes de juego como uniones discriminadas, DTOs de la api, catálogo de códigos de error y versionado. Usar SIEMPRE que se agregue o cambie un mensaje, un DTO, un código de error o cualquier dato que viaje por red.
---

# Protocolo

`packages/protocol` es el único lugar donde se define lo que viaja entre web,
api y realtime. Se define primero el contrato y después se implementa.

## Reglas

- El esquema Zod es la fuente de verdad; el tipo se deriva: `type X = z.infer<typeof X>`.
- Mensajes de juego como unión discriminada por `type`, con prefijo del juego:

```ts
export const TatetiMensaje = z.discriminatedUnion("type", [
  z.object({ type: z.literal("tateti/colocar"), celda: z.number().int().min(0).max(8) }),
]);
```

- Límites explícitos en todo: largo de strings, rangos numéricos, tamaño de arrays.
  Un mensaje sin límites es una puerta para abusos.
- Códigos de error en un catálogo (`errores.ts`), compartidos por api, realtime y la UI
  (que los traduce a texto). Nunca textos de error libres viajando por red.
- Eventos de dominio en `eventos/`: nombre en pasado, campos `id`, `v` (versión) y `ocurrioEn`, más los datos del hecho.
- Nada de lógica: solo esquemas, tipos y constantes.

## Cambios

- Agregar un campo opcional es compatible; quitar o renombrar no lo es.
- Un cambio incompatible actualiza emisor y receptor en el mismo cambio, y se
  menciona en la descripción del PR.

## Tests

- Un test por esquema con un caso válido y los inválidos importantes (límites).
