---
name: nuevo-juego
description: Orden y checklist para agregar un juego completo a Juntada (o migrar uno del proyecto viejo) — protocolo, motor, sala, UI y registro. Usar SIEMPRE que se empiece, migre o termine un juego, aunque solo se mencione el nombre del juego.
---

# Nuevo juego (o migración)

Un juego atraviesa cuatro capas. Se construye en este orden, cada paso con sus
tests en verde antes de seguir. Cada paso carga su skill.

1. **Diseño en una página**: reglas, fases, información oculta, cantidad de
   jugadores, tipo (`simple`, `2d`, `3d`). Si el juego viejo existe, leer su
   código solo para entender reglas, no para copiar estructura.
2. **Protocolo** (`protocolo`): mensajes y errores en `packages/protocol`.
3. **Motor** (`motor-de-juego`): `packages/engines/<juego>` con tests y propiedades.
4. **Sala** (`realtime-colyseus`): `apps/realtime/src/rooms/<juego>` con test de integración.
5. **🎨 Mockups de Facu:** las pantallas no se diseñan por cuenta propia. Se
   implementan solo con los mockups de `docs/disenos/<juego>/` y su tarea 🎨 tildada.
6. **UI** (`web-next`): `packages/games/<juego>` con la estructura del ADR 0024 (`Juego.tsx` por fases, `componentes/` presentacionales, `useAcciones`), según los mockups, registrado en web con carga diferida. Si tiene `motor`, se prueba también en modo local.
7. **E2E**: una partida completa con Playwright.
8. **Revisión**: subagente `revisor`.

En una migración, paridad funcional con el juego viejo: mismas reglas y modos (`docs/migracion.md`).

## Checklist final

- [ ] El motor no importa nada salvo `protocol`.
- [ ] La sala no contiene reglas.
- [ ] La UI no abre conexiones propias ni decide información secreta.
- [ ] El juego no importa de otro juego.
- [ ] Colores y tipografía vienen de los tokens; CSS solo en los casos del ADR 0025.
- [ ] El juego no tiene lobby ni revancha propios (son de la plataforma).
- [ ] Tests de motor, sala y E2E en verde.
