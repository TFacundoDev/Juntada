# 0020 — App instalable: PWA primero, escritorio después

- **Estado:** Aceptado (PWA). Escritorio y tiendas: a decidir más adelante
- **Fecha:** 2026-12-11

## Contexto

Se quiere que Juntada se pueda instalar como aplicación en el celular y en la
computadora. La idea inicial era Electron para escritorio.

## Decisión

1. **Primero, PWA** (Progressive Web App) desde `apps/web`: manifest, íconos y
   service worker. Se instala desde el navegador en Android, iOS y escritorio,
   sin tiendas, con un solo código. El modo local (ADR 0018) funciona sin
   internet si los assets del juego quedan en caché.
2. **Escritorio con tienda o integración nativa, cuando haga falta:** envolver
   la misma web con **Tauri** (preferido) o Electron.
3. **Tiendas móviles, cuando haga falta:** envolver la web con **Capacitor**.

## Alternativas consideradas

- **Electron desde el inicio** — funciona, pero cada app pesa ~100 MB porque
  incluye un Chromium entero; Tauri usa el navegador del sistema y pesa pocos MB.
  Electron sigue siendo válido si se necesita algo que Tauri no soporte.
- **Flutter para móvil** — implicaría reescribir toda la UI en otro lenguaje;
  con la arquitectura actual se pierde la reutilización de la web.
- **React Native** — también obliga a reescribir la UI.

## Consecuencias

- Positivas: una sola base de código para web, celular y escritorio; instalable desde el primer momento.
- Negativas: en iOS las PWA tienen limitaciones (notificaciones y almacenamiento más restringidos).
- La versión vieja ya es PWA (`vite-plugin-pwa`): se reutilizan manifest e íconos, pero la implementación se rehace para Next.js.
- Tauri vs Electron se decide en un ADR nuevo cuando se encare la app de escritorio.
