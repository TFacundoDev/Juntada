---
name: assets-imagenes-juego
description: Gestiona el arte propio de un juego (logo, background/backdrop) en apps/web/src/games/<juego>/assets/ — convención de nombre, conversión obligatoria a webp con cwebp, y cómo enchufarlo en GameDef y GameTheme. Usar SIEMPRE que el usuario pegue archivos de imagen sueltos en la carpeta de un juego, o mencione agregar/reemplazar el logo, el background o la imagen de fondo de un juego (propio o de picker), incluso si no pide explícitamente "optimizar" o "convertir".
---

# Assets de imagen por juego

Cada juego con arte propio (logo, background) sigue el mismo patrón que ya usan `impostor` y
`recamara` — no inventar una ubicación o formato nuevo por juego.

## Dónde van y cómo se llaman

- Carpeta: `apps/web/src/games/<juego>/assets/`.
- Nombre fijo, minúsculas, sin sufijo del juego (la carpeta ya lo identifica):
  `logo.webp`, `background.webp`. No usar `Logo-<juego>.jpg` ni mayúsculas.
- Si el usuario pega un `.jpg`/`.png` suelto directo en la carpeta del juego (no en `assets/`),
  es la señal de que hay que aplicar este flujo: no lo dejes ahí ni lo importes tal cual.

## Conversión obligatoria a webp

Nunca importar el jpg/png original. Convertir siempre primero:

```bash
cwebp -q 85 Logo-recamara.jpg -o assets/logo.webp
cwebp -q 85 Background-recamara.jpg -o assets/background.webp
```

`cwebp` viene del paquete `webp` (`apt install webp` / `brew install webp`); si no está en la
máquina, instalalo antes de convertir — no subas el jpg/png original "por ahora". Calidad 85 es el punto ya validado en
este repo (recamara: 2.2MB→228KB, 2.8MB→460KB) — no bajar de ahí sin revisar visualmente el
resultado. Borrar el jpg/png original una vez confirmada la conversión; no dejar ambos.

## Cómo engancharlo en el código

En `apps/web/src/games/<juego>/index.tsx`, importar como módulo ES (Vite ya tipa `*.webp` vía
`vite/client` en `vite-env.d.ts`, no hace falta declarar nada) y asignarlo a los campos ya
existentes en `GameDef` (`apps/web/src/games/gameTypes.ts`):

```ts
import logo from "./assets/logo.webp";
import backgroundImage from "./assets/background.webp";

export const miJuegoGame: GameDef = {
  // ...
  logo, // reemplaza el emoji `icon` en header/GameDetailDialog
  backgroundImage, // preview de GameDetailDialog al tocar la card
};
```

Si además el juego tiene un `gameTheme` propio en `apps/web/src/theme/gameThemes.ts`, el logo
puede reusarse como marca de agua de pantalla completa vía `backdropImage` en `GameTheme`
(tiene prioridad sobre `backdropEmoji`; ver `AppBackdrop.tsx`) — preferí arte oscuro/casi
transparente ahí, porque se renderiza tenue sin tinte.

## ¿Local o servicio externo?

**Hoy: local, en el repo.** Vite importa estos webp como asset estático: los hashea y cachea en
el build igual que cualquier otro chunk, sin infra adicional.

**Decisión a futuro (2026-10-06): pasar a un servicio externo de imágenes** (Cloudinary,
Cloudflare Images o similar), para no seguir sumando binarios a git a medida que los ~30 juegos
tengan arte propio. Está anotado en `docs/MEJORAS_PENDIENTES.md`; hasta que esa migración se
encare como trabajo propio, este flujo local sigue siendo el correcto. No migres un juego suelto
al servicio externo de paso: cuando se haga, se hace para todos y este skill se reescribe.
