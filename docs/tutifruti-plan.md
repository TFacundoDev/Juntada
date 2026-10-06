# Tutifruti — rediseño visual (plan completo)

## Cómo leer este documento

La fuente de verdad visual es `docs/referencias/tutifruti-referencia-v2.html`.
Abrilo en el navegador y leé su CSS y su script enteros antes de planear cada
fase. Colores, tamaños, tiempos, curvas de animación, sonidos y textos se toman
de ahí; no se inventan.

La consigna es **aplicar TODO lo que tiene la referencia**, salvo lo que está en
"Qué NO va". Cada punto de las listas de abajo es obligatorio.

- Si un punto no se puede implementar tal cual, no lo omitas ni lo simplifiques
  por tu cuenta: frená y preguntame.
- "Queda para después", "es opcional" o "no aporta" no son motivos válidos para
  saltear algo.
- Al cerrar cada fase entregá el checklist de esa fase punto por punto, con ✓ y
  el archivo donde quedó cada cosa. Un punto sin ✓ es una fase sin terminar.

La referencia simula una partida con datos falsos. Donde la demo y el juego real
no coinciden (cantidad de categorías, modo "tiempo" vs "¡Basta!", anfitrión que
confirma la letra, etc.), **manda el juego real** y el efecto visual se conecta a
los datos reales. Cada caso está resuelto abajo en su fase.

## Skills y reglas del repo que se aplican (obligatorio)

Antes de tocar código, leé y aplicá en cada fase:

| Archivo                                           | Qué exige en este trabajo                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.claude/skills/CLAUDE.md`                        | DRY, SoC, archivos de ~150-200 líneas como máximo, YAGNI, plan mode primero, verificación completa, commits y PRs convencionales en español sin co-author, nunca commitear ni pushear sin pedido explícito.                                                                                                                                              |
| `.claude/skills/frontend-deuda-tecnica/SKILL.md`  | **Todo archivo de `games/tutifruti/` que toques se migra completo a Tailwind** (nada de `style={{}}` ni `.css` dedicado). Tokens de color con nombre en `@theme` de `theme/tailwind.css`. Lógica pura en `packages/` con tests. Nada de imports desde otro juego. Esqueleto alineado a `rayado-libre/`. Layout que use todo el alto y ancho disponibles. |
| `.claude/skills/frontend-seguridad-a11y/SKILL.md` | Las palabras que escriben los jugadores son texto no confiable: se renderizan siempre como texto JSX, nunca con `dangerouslySetInnerHTML`. ARIA y teclado en todo lo interactivo. `useMemo`/`useCallback` en listas recalculadas en cada voto o tick. Cero `any` nuevo, y los `any` existentes en archivos tocados se tipan.                             |
| `.claude/skills/nuevo-juego-frontend/SKILL.md`    | Presentación / orquestación / reglas puras separadas. Reusar `components/game-kit/` y `components/ui/` antes de crear nada (consultá `references/game-kit-catalog.md`). Tests Vitest en `__tests__/` espejo de cada módulo con lógica. Checklist de verificación final.                                                                                  |
| `.claude/skills/backend-arquitectura/SKILL.md`    | Reglas de juego solo en `backend/src/games/tutifruti/engine.ts`, nunca en `ws/`. Payloads WS validados con zod en `shared-types`. Sin mensajes de error literales duplicados. Test en el mismo commit. Revisar si hace falta backfill de snapshot (acá no hace falta: ver fase 1). Si tocás un archivo con uno de los 9 gaps auditados, corregilo ahí.   |

## Qué NO va

1. **El título del juego arriba.** En la referencia es el `<header>` con el logo
   "TUTIFRUTTI" y la pastilla "referencia v2". El nombre ya está en el navbar de
   la app. El "Ronda N" de ese header sí va, pero en el indicador de ronda real
   (`RoundBadge`), con el estilo de pastilla de la referencia.
2. **El bloque de bienvenida del comienzo.** Es el panel `#start` con "Jugar una
   ronda".
3. **Lo que es solo andamiaje de la demo y no del juego:**
   - el botón "Ver como celular" y el marco de celular (`body.frame`);
   - los rivales simulados: Lucía, Tomi y Nacho, sus colores fijos, sus palabras
     (`WORDS`), sus tiempos de escritura y sus votos al azar;
   - las 6 categorías fijas (`CATS`): se usan las categorías reales de la ronda
     (`round.categories`, cantidad variable) y `@juntada/tutifruti-data`;
   - las 4 letras de la demo: se usa `LETTERS` de `@juntada/tutifruti-data` y las
     letras habilitadas en la configuración;
   - los 60 segundos fijos de escritura y revisión: se usan `timerEnd` y
     `reviewEnd` del servidor;
   - el avance automático a los 3,2 s del botón "¡A escribir!": en el juego real
     el anfitrión confirma la letra.

   Los EFECTOS que la demo muestra con esos datos falsos sí van, conectados a los
   datos reales (ejemplo: los puntitos de progreso de un rival se llenan con el
   progreso real que manda el servidor).

## Qué no cambia

- **Flujo de fases del motor:** `lobby → setup → writing → review → result`.
- **Mecánicas reales que la referencia no muestra y se conservan con el estilo
  nuevo:** cambiar letra (reroll) y confirmarla solo el anfitrión; los dos modos
  de fin de ronda (`endMode: "timer"` con "Ya terminé", y `"basta"`); la opción
  `showAuthor` (autor visible en la revisión); cantidad de rondas y tabla final
  (`FinalStandings`); "Nueva partida".
- **El envío de respuestas de `WritingPhase`:** debounce por categoría,
  `flushPending` antes de "¡Basta!" y de "Ya terminé", y el margen de gracia
  del servidor (`WRITING_GRACE_MS`). No se reescribe esa lógica: se mueve a un
  hook si hace falta partir el archivo, sin cambiar su comportamiento.
- **Puntaje:** 10 por palabra válida, 5 si está repetida, 20 si es la única
  válida de la categoría, 0 si es inválida. Una palabra sin votos vale; un empate
  o mayoría de ✗ la invalida; si no empieza con la letra es inválida siempre. La
  fase 1 mueve este cálculo a un package **sin cambiar ningún resultado**.
- **Modo local:** `LocalGame` solo sortea la letra y sugiere categorías (no hay
  escritura, votos ni puntaje en local). En local se aplica todo lo que existe
  ahí: fondo de letras, ruleta, revelación de la letra, letras que ya salieron,
  tarjetas de categoría, modo foco, sonido y silencio.

## Cambios de reglas que trae la referencia (confirmados por mí)

1. **¡Basta! solo con todas las categorías completas.** El botón queda
   deshabilitado con el texto "Completá las N para cantar ¡Basta!" hasta que el
   jugador llenó las N categorías de la ronda. El backend lo valida también
   (fase 3): si no, se puede saltear desde el cliente.
2. **Un voto se puede retirar.** Tocar de nuevo el ✓ o ✗ ya elegido lo quita,
   como en la referencia. El backend acepta `valid: null` en `mark_word` para
   borrar el voto (fase 4). Sigue bloqueado después de confirmar la revisión.

## Requisitos transversales (todas las fases)

- **Tamaños a verificar:** compu 1440×900, celular 390×800, celular chico 320×568
  y celular horizontal 844×390. Con Playwright (capturas) antes de cerrar cada
  fase, y a mano en el navegador (Claude in Chrome) como pide `CLAUDE.md`. En las
  fases online, con al menos 2 jugadores y siendo tanto anfitrión como invitado.
- **Layouts:** dependen del ancho del contenedor del juego, no de la pantalla.
  - Container queries (variante `@container` de Tailwind v4).
  - Cortes iguales a la referencia: `max-width: 359px` (celular chico),
    `min-width: 700px` (tablet: 2 columnas) y `min-width: 1000px` (compu: barra
    lateral y 3 columnas).
  - Celular horizontal: `@media (orientation: landscape) and (max-height: 520px)`,
    con las barras de acción compactas a la derecha como en la referencia.
- **Barras fijas de abajo (¡Basta!, Ya terminé, Confirmar revisión):**
  `position: sticky; bottom: 0` como **último elemento del flujo con scroll**,
  empujadas abajo con `margin-top: auto`. Nunca `position: absolute` dentro de un
  contenedor con scroll: ese fue el bug de la v1 de la referencia (la barra
  quedaba en el medio de la lista al scrollear). Si ya existe
  `components/setup/StickyActionBar` y cumple esto, reusalo; si no, ajustalo ahí
  (afecta a otros juegos: probalos) en vez de crear otra barra.
- **Tamaño final de los sellos VALE / NO VALE:** lo define una clase, no la
  animación. Un sello que se pinta sin animar (categoría que no estás mirando en
  celular) tiene que quedar a escala 1. Ese fue el otro bug de la v1 (el sello
  aparecía al doble de tamaño).
- **Fuentes:** Unbounded (títulos, números, letra) y Figtree (texto). Figtree ya
  se carga en `frontend/index.html`; sumá Unbounded (pesos 600 y 800) en ese mismo
  `<link>` y definí las dos como tokens de fuente en `@theme`.
- **Colores:** los de `:root` de la referencia pasan a tokens `--color-tf-*` en
  `@theme`. Antes de crear uno, fijate si ya existe un token con el mismo valor
  (varios coinciden con `--color-rl-*`); si dos juegos necesitan el mismo valor,
  proponeme un token compartido en vez de duplicarlo.
- **Keyframes** de la referencia (`drift`, `beat`, `glowpulse`, `shimmer`) en CSS
  global invocados desde Tailwind, como hace `rayado-libre` (`--animate-rl-*`).
- **Movimiento reducido:** todo respeta `prefers-reduced-motion` usando
  `usePrefersReducedMotion` de `game-kit/hooks`. Con movimiento reducido las
  transiciones duran casi 0, sin confeti, sin temblor de pantalla y sin
  animaciones en loop.
- **Sonido:** todos los sonidos de la referencia (`sfx`: tick, whoosh, reveal,
  key, good, bad, beat, slam, pop, page, stampOk, stampNo, count, fanfare),
  sintetizados con Web Audio y sin archivos. Se enchufan a `useGameAudio` de
  `game-kit/hooks` en un hook `useTutifrutiSfx` (no se reimplementa el desbloqueo
  ni el silencio). Botón de silencio que se recuerda: reusá el `MuteButton` de
  `rayado-libre`; como sería el segundo juego que lo usa, promovelo a `game-kit`.
- **Vibración:** es un extra y no puede romper nada: `navigator.vibrate` no existe
  en iOS.
- **Volver de segundo plano o reconectar:** la pantalla muestra el estado actual
  sin repetir animaciones que ya pasaron (no se vuelve a girar la ruleta, no se
  repite el ¡BASTA!, no se repiten los sellos). Mirá `useAnimationGate` en
  `game-kit/hooks`.
- **Rendimiento:** probar con CPU 4× más lenta en Chrome DevTools. No animar
  `box-shadow`, `filter` ni `blur` en loop: el brillo pulsante del botón ¡Basta!
  (`glowpulse`) y el de la ruleta se hacen animando la `opacity` de un
  pseudo-elemento que ya tiene la sombra. Mismo aspecto, sin repintar.
- **Colores por jugador:** los del avatar que la app ya usa (`components/ui`
  `Avatar`), no los fijos de la demo.
- **Textos:** los de la referencia; con N categorías reales, "Completá las N…",
  "k/N completas", etc. Singular y plural correctos ("1 palabra sin votos").

## Fase 1 — `feat/tutifruti-base` (cimientos)

Sin cambios visibles grandes todavía; todo lo que usan las fases siguientes.

- [ ] Tokens `--color-tf-*`, fuentes y keyframes en `theme/tailwind.css` (ver
      transversales).
- [ ] Package nuevo `packages/tutifruti-scoring` (`@juntada/tutifruti-scoring`),
      con tests, siguiendo el formato de `packages/rayado-libre-scoring`:
  - función pura que, para una categoría, recibe palabras por jugador, votos
    (`marks`) y letra, y devuelve por jugador `valid`, `wrongLetter`,
    `duplicate`, `ticks`, `crosses` y `points`, usando `normalizeWord` y
    `startsWithLetter` de `@juntada/tutifruti-words`;
  - `finishRound` de `engine.ts` pasa a usarla. Los tests actuales de
    `backend/test/tutifruti/` quedan en verde **sin modificarlos** (prueba de que
    el puntaje no cambió);
  - tests del package: sin votos = válida, empate = inválida, mayoría ✗,
    letra incorrecta con todos ✓ = inválida, repetida = 5, única = 20, vacía = 0,
    normalización de tildes y de la ñ.
- [ ] `useTutifrutiSfx` con los 14 sonidos de la referencia sobre `useGameAudio`,
      con test (mirá `rayado-libre/__tests__/sfx.test.ts`).
- [ ] `MuteButton` promovido a `game-kit` y `rayado-libre` importándolo de ahí.
- [ ] Fondo de letras que flotan (`#bgLetters`): 18 letras al azar de `LETTERS`,
      tamaño, posición, giro y duración como en la referencia, `aria-hidden`,
      detrás de todas las pantallas del juego (online y local). Quieto con
      movimiento reducido.
- [ ] `hooks/useCountdown.ts` de tutifruti: si hace lo mismo que
      `useCountdownSeconds` de `game-kit`, reemplazalo y borralo (DRY).
- [ ] Esqueleto de `games/tutifruti/` alineado a `rayado-libre/` (`components/`,
      `hooks/`, `utils/`, `types/`, `__tests__/`).

## Fase 2 — `feat/tutifruti-sorteo` (ruleta y revelación de la letra)

Online en `SetupPhase` y local en `LocalGame`. Reemplaza el modo `hero` de
`LetterReveal`.

- [ ] **Ruleta cilíndrica 3D:** todas las letras de `LETTERS` en un cilindro
      (`rotateY` + `translateZ`), celdas de 66 px (90 px desde 1000 px), fuente de
      58 px (80 px), máscara con bordes que se desvanecen, marco dorado sobre la
      letra del frente, letra del frente con brillo dorado y las demás más
      transparentes según el ángulo.
- [ ] **Giro:** `whoosh` al arrancar, al menos 4 vueltas con desaceleración
      `1 - (1-t)^4` en 3,8 s, `tick` con tono que sube cada vez que pasa una letra
      (como mucho uno cada 45 ms), pulso de la letra ganadora (escala 1,35) y la
      ruleta se achica y desaparece. El cilindro se recalcula al cambiar el ancho.
- [ ] **Revelación:** "La letra es", insignia circular con la letra (190 px;
      240 px desde 1000 px) que entra con giro y rebote en 520 ms, dos anillos que
      se expanden, 14 letras chicas que salen disparadas, sonido `reveal` y
      vibración de 40 ms.
- [ ] **Letras que ya salieron:** fila "Ya salieron:" con chips. Online sale de
      `room.roundHistory`; local, del estado `usedLetters`.
- [ ] **Online, anfitrión:** "Cambiar letra" es un botón secundario con estilo de
      pastilla. Al tocarlo la ruleta gira en loop y, cuando llega la letra nueva
      del servidor, desacelera hasta ella (respetando el giro mínimo que ya tiene
      `SetupPhase`). "Confirmar y empezar" usa el estilo del botón principal de la
      referencia ("¡A escribir!"). Se mantiene "Letra cambiada N veces".
- [ ] **Online, invitado:** ve el mismo giro cuando cambia la letra y el texto
      "Esperando que el anfitrión confirme la letra…".
- [ ] **Al entrar a la fase o reconectar** con la letra ya decidida: se muestra la
      insignia directamente, sin volver a girar.
- [ ] `RoundIntro` (cuenta 3-2-1 al pasar a escribir) se conserva porque es parte
      del flujo real, pero con el estilo de la referencia: números en Unbounded
      dentro de la insignia violeta.
- [ ] **Local:** misma ruleta y revelación al tocar "🎲 Sortear letra" / "🔀 Nueva
      letra" (el botón pasa al estilo del botón principal). Las tarjetas de
      categoría y el modo foco pasan al estilo de las tarjetas `.cat`.
- [ ] Todo lo que se toca en esta fase migrado a Tailwind, y los `.css` que quedan
      sin uso, borrados.

## Fase 3 — `feat/tutifruti-escritura` (escritura, ¡Basta! y el golpe)

Online en `WritingPhase`, más un agregado de backend.

**Backend (`backend/src/games/tutifruti/engine.ts`):**

- [ ] `getPublicRoundView` en `writing` agrega `progressByPlayer`: para cada
      participante, **cuántas** categorías tiene con texto. Solo números: ninguna
      palabra puede salir del servidor durante la escritura. Test que lo verifique.
- [ ] `call_basta` se rechaza si el jugador no tiene todas las categorías con
      texto (regla 1). Test. El `flushPending` que ya se manda antes llega primero
      por el mismo WebSocket; comprobá con un test que ese orden alcanza.
- [ ] Actualizá `types/roundView.ts` con `progressByPlayer`.
- [ ] No hace falta backfill en `state/persistence.ts`: `progressByPlayer` se
      calcula al vuelo y no se guarda. Dejalo escrito en la PR.

**Layout:**

- [ ] **Celular:** cabecera fija arriba (letra chica de 58 px, texto "Todas con M.
      Completá las N y cantá ¡Basta! antes que los demás." y reloj circular), fila
      de rivales, lista de categorías y barra fija abajo.
- [ ] **Desde 700 px:** categorías en 2 columnas y la barra de abajo centrada con
      un ancho máximo de 520 px.
- [ ] **Desde 1000 px:** barra lateral fija de 300 px con letra grande (110 px),
      texto, reloj de 84 px, rivales en lista con "k/N" o "listo ✓", botón ¡Basta!
      y la ayuda de teclado. Categorías a la derecha.
- [ ] **Celular horizontal:** sin el texto de ayuda, letra y reloj chicos, y el
      botón compacto a la derecha (ver la referencia).
- [ ] **Celular chico:** rivales solo con avatar, sin nombre.
- [ ] Con muchos jugadores, los rivales hacen scroll horizontal en celular en vez
      de achicarse hasta no leerse.

**Categorías:**

- [ ] Tarjeta por categoría: ícono, nombre chico y campo grande. Placeholder
      "Con M…", `maxLength={60}` (el servidor corta en 60), `autoComplete="off"`,
      `autoCapitalize="words"`, `spellCheck={false}`, `enterKeyHint="next"` y un
      `<label>` asociado.
- [ ] Borde violeta al enfocar. Sonido `key` al tipear (como mucho uno cada 60 ms).
- [ ] Chequeo de letra 450 ms después de dejar de tipear y al salir del campo:
      ✓ verde que aparece girando y sonido `good`, o ✗ rojo, sacudida, sonido
      `bad` y vibración de 20 ms. Usa `startsWithLetter` del package, no una
      comparación propia.
- [ ] Enter pasa a la categoría siguiente; en la última, sale del campo.
- [ ] Ctrl/Cmd + Enter canta ¡Basta! si está habilitado. Ayuda de teclado visible
      solo desde 1000 px.
- [ ] En compu con mouse (`pointer: fine`), foco automático en la primera
      categoría. En celular, al enfocar, la tarjeta se centra por encima del
      teclado. Reusá `useResizesContentViewport` de `rayado-libre` (promovelo a
      `game-kit` si lo necesitan los dos) o su equivalente, para que el teclado no
      tape la barra de abajo.
- [ ] Al terminar la escritura, las tarjetas quedan bloqueadas (opacidad 0,75).

**Reloj y rivales:**

- [ ] Reloj circular con `timerEnd` del servidor: verde con más de 30 s, naranja
      con menos de 30 y rojo con menos de 15. En los últimos 10 s late (`beat`),
      suena `beat` y vibra 8 ms una vez por segundo. En modo ¡Basta! sin tiempo
      límite (`timerEnd` null) no hay reloj y no queda un hueco vacío.
- [ ] Rivales: avatar con el color del jugador, nombre y un puntito por categoría
      que se llena con `progressByPlayer` (animación de escala). Cuando un rival
      completa todo (o marca "Ya terminé" en modo tiempo): borde verde, "listo ✓",
      sonido `pop` y un pequeño salto.

**Barra de abajo (sticky, ver transversales):**

- [ ] Modo `basta`: "k/N completas" arriba. Botón deshabilitado, con borde
      punteado y el texto "Completá las N para cantar ¡Basta!" mientras falten
      categorías. Con todas completas pasa a verde con brillo pulsante y dice
      "¡BASTA!".
- [ ] Modo `timer`: mismo lugar y estilo con "Ya terminé". Después, "Marcaste que
      ya terminaste — esperando a los demás" y "k de N jugadores ya terminaron".
      Los campos quedan bloqueados.

**El golpe de fin de escritura (reemplaza a `ReviewIntro`):**

- [ ] Capa oscura a pantalla completa con texto enorme dorado inclinado -6°
      (`clamp(56px,17vw,120px)`, sombra 3D y borde). Entra desde escala 3 con
      rebote en 380 ms. La pantalla tiembla 420 ms (arranca a los 180 ms). Sonido
      `slam`, vibración `[60,30,120]`. Queda 1,7 s y se desvanece en 250 ms.
- [ ] Textos: con `bastaBy` es "¡BASTA!" y abajo "Lo cantaste vos" o "Lo cantó
      Fulano". Si se terminó el tiempo, "¡TIEMPO!" y "Se terminó el reloj". Si en
      modo tiempo marcaron todos "Ya terminé", "¡LISTOS!" y "Terminaron todos"
      (caso que la demo no tiene; mismo estilo).
- [ ] El nombre de quien cantó se muestra como texto (viene del jugador).
      `aria-live="assertive"` para lectores de pantalla.
- [ ] Se muestra una sola vez por ronda: al reconectar ya en revisión, no aparece.

## Fase 4 — `feat/tutifruti-revision` (revisión y votos)

Online en `ReviewPhase`, más un agregado de backend.

**Backend:**

- [ ] `mark_word` acepta `valid: null` para borrar el voto de ese jugador
      (regla 2), solo antes de que confirme. Schema zod actualizado en
      `shared-types`. Tests: borrar, borrar sin voto previo y borrar después de
      confirmar (rechazado).

**Layout:**

- [ ] Arriba: título "Revisión", chip con la cuenta regresiva de `reviewEnd` (se
      pone roja en los últimos 10 s) y chip "Anónima" (o "Con autores" si
      `showAuthor` está activo).
- [ ] **Celular:** una categoría por vez en una tarjeta con ‹ › (deshabilitados en
      los extremos), "k/N", puntitos de página y deslizar con el dedo (más de
      60 px, sin empezar sobre un botón). Transición lateral de 260 ms, sonido
      `page` y scroll arriba al cambiar.
- [ ] **Desde 700 px:** todas las categorías en grilla de 2 columnas, sin
      paginado. **Desde 1000 px:** 3 columnas.

**Filas (una por palabra):**

- [ ] Orden mezclado una vez por ronda (se conserva el `useMemo` sobre
      `roundNumber` que ya existe) para que no se sepa de quién es cada palabra.
- [ ] Palabra en grande. Con `showAuthor`, el nombre del autor al lado.
- [ ] Etiquetas: "tuya" (solo en la tuya), "repetida · ½", "no empieza con M" y
      "¡única! · 20" dorada con brillo que recorre. Todo sale del package de
      puntaje de la fase 1, no de una cuenta propia.
- [ ] Puntitos de votantes con el color de cada jugador y ✓ o ✗, salidos de
      `marks`, con el nombre en `title`/`aria-label`. Aparecen cayendo cuando
      llega un voto, con sonido `pop` si la tarjeta está a la vista.
- [ ] Mis botones ✓ ✗ (38 px; 34 px en celular chico), con `aria-pressed` y
      `aria-label` que incluya la palabra ("Vale: Perú"). Tocar el ya elegido lo
      quita. Bloqueados después de confirmar.
- [ ] **Sello VALE / NO VALE** (girado -10°, borde de 2 px, Unbounded 11 px) con el
      veredicto que da el package:
  - aparece cuando la palabra tiene al menos un voto, o de entrada si no empieza
    con la letra (siempre NO VALE);
  - cuando cambia el veredicto con la tarjeta a la vista, "golpe" de escala
    1,45 → 0,94 → 1 en 260 ms y sonido `stampOk` o `stampNo`;
  - sin animar (tarjeta fuera de vista o movimiento reducido), queda a escala 1
    (ver transversales).
- [ ] Palabra inválida: raya roja que la cruza de izquierda a derecha (350 ms) y
      texto apagado.
- [ ] "¡única! · 20" aparece cuando todas las palabras de la categoría tienen al
      menos un voto (para que no parpadee al empezar).
- [ ] Entrada de las filas: giro en X desde -70° con 50 ms entre filas (máximo 14).

**Barra de abajo (sticky):**

- [ ] Aviso "N palabras sin votos: cuentan como válidas" (singular y plural), que
      se actualiza con cada voto.
- [ ] "Confirmaron:" con un punto por jugador online. Se prende y salta al
      confirmar cada uno (`reviewConfirmed`).
- [ ] Botón "Confirmar revisión", habilitado desde el principio (regla real).
      Después dice "Confirmaste · esperando al resto", con sonido `stampOk` y
      vibración de 15 ms.

## Fase 5 — `feat/tutifruti-resultados` (resultados, tabla final y limpieza)

`ResultPhase`, `RoundResult` y `FinalStandings`.

- [ ] Título "Puntos de la ronda N" y "Letra M".
- [ ] "Tus palabras": chips con ícono, palabra y "+puntos". Dorado con brillo si
      vale 20, naranja si vale 5, tachado y apagado si vale 0, "No escribiste
      nada" si no hay ninguna. Entran con rebote cada 90 ms.
- [ ] "Todas las respuestas": tabla jugadores × categorías con la palabra y los
      puntos de cada celda (★ 20 dorado, 10 verde, 5 naranja, 0 gris, "sin
      respuesta" en cursiva), total de la ronda a la derecha, primera columna
      fija al scrollear en horizontal y filas que entran cada 80 ms. En celular es
      un desplegable cerrado; desde 1000 px está siempre abierta y sin flecha.
- [ ] Tabla de posiciones: fila por jugador con posición, avatar y total, la mía
      con borde verde. Suma "+puntos" contando (700 ms, sonido `count`) y después
      el total. Las filas se reordenan con animación FLIP de 650 ms y la corona 👑
      cae sobre el primero. Si el primero soy yo: `fanfare`, confeti (70 piezas,
      sin movimiento reducido) y vibración `[30,40,30,40,80]`; si no, `stampOk`.
- [ ] **Desde 1000 px:** 2 columnas, con la tabla de posiciones en una barra
      lateral fija de 380 px.
- [ ] Botón principal "Otra ronda" que aparece al terminar la cuenta, solo para
      el anfitrión como hoy. Los demás ven el texto de espera actual con el
      estilo nuevo.
- [ ] **Última ronda (`isFinalRound`):** `FinalStandings` con el mismo estilo
      (filas, corona, confeti si ganaste) y "Nueva partida" (`new_game`) para el
      anfitrión. Si `PodiumBoard` de `game-kit` sirve, reusalo con este estilo en
      vez de uno propio.
- [ ] Datos reales: `pointsByPlayer`, `breakdown` y los totales que ya usa hoy
      `ResultPhase`. Nada recalculado en el cliente.
- [ ] **Limpieza final:** la carpeta `games/tutifruti/css/` borrada entera, sin
      `style={{}}` en ningún archivo de `games/tutifruti/` y ningún archivo de más
      de ~200 líneas. Con `grep` mostrame que no queda nada.

## Desempate por el primer puesto (agregado el 2026-10-06)

Si al terminar la última ronda dos o más jugadores empatan arriba, se juega una
**ronda extra solo entre ellos**; el resto de la sala solo mira.

- **Cuándo:** cuando todos los conectados piden "Ver resultados finales" y el puntaje
  total más alto está repetido (`tiedLeaders` en `backend/src/games/tutifruti/engine.ts`).
  Se desempata solo el 1.º puesto: los empates por el 2.º o 3.º comparten puesto.
- **Cómo se juega:** igual que una ronda común (letra nueva, escritura, revisión), pero con
  `participantIds` = los empatados y `round.tiebreak = { playerIds, attempt, winnerIds? }`.
  Los espectadores no pueden escribir, votar ni confirmar (el engine los rechaza) y no frenan el
  avance. Si el anfitrión no empató, los empatados también pueden sortear y confirmar la letra
  (el anfitrión conserva el control por si ellos se desconectan).
- **Qué no toca:** el puntaje acumulado (`config.score`) y `roundHistory` quedan como estaban;
  la ronda extra solo decide quién queda primero (`winnerIds`).
- **Si vuelven a empatar:** otra ronda entre los que siguen empatados, sin límite, hasta que
  haya un único ganador. Si quedan menos de dos de los empatados en la sala, se muestra el
  podio directamente.
- **Pantallas:** `TiebreakNotice` (aviso en el sorteo), `TiebreakSpectator` (quien mira durante
  escritura y revisión), "Puntos del desempate" / "Otro desempate" en `RoundResult`, y en
  `FinalStandings` el ganador va primero entre los empatados con la leyenda "Ganó el desempate"
  (`tiebreakWin` en `PodiumBoard`).
- **Modo local:** no aplica — el modo de un solo dispositivo no lleva puntaje (solo sortea la
  letra y sugiere categorías), así que no hay empates que resolver.
- **Tests:** engine (`backend/test/tutifruti/`), `Tiebreak.test.tsx` y `tiebreak.test.ts`, y el
  e2e `e2e/tutifruti-desempate.spec.ts` (tres jugadores reales).

## Tests y verificación (cada fase)

- **Unitarios:** Vitest en `games/tutifruti/__tests__/` para toda la lógica con
  ramas nuevas (paginado y deslizar, cuándo mostrar el sello y la etiqueta
  "única", textos del golpe según el caso, conteo de categorías completas, orden
  de la tabla, etc.). Para lo online usá el mock `frontend/src/test/mockWebSocket.ts`.
- **Backend:** tests en `backend/test/tutifruti/` de cada agregado del engine.
- **E2E (Playwright):** agregá `e2e/flujo-tutifruti-online.spec.ts` con 2
  jugadores. Cubre: escribir, ¡Basta! deshabilitado hasta completar, el golpe,
  votar, retirar un voto, confirmar y ver los resultados. Se agrega en la fase 3
  y se extiende en la 4 y la 5.
- **Antes de cerrar cada fase, todo en verde:** `pnpm lint`, `pnpm format:check`,
  `pnpm --filter @juntada/frontend typecheck`,
  `pnpm --filter @juntada/backend typecheck`, tests unitarios del frontend, del
  backend y de los packages tocados, y `pnpm test:e2e`.
- **Capturas** de Playwright en los 4 tamaños de "Requisitos transversales" de
  cada pantalla tocada, en modo local y online.

## Reglas de trabajo

- Una rama y una PR a `staging` por fase, en orden. No se empieza una fase sin
  que la anterior esté aprobada.
- Plan mode primero: mostrame el plan de la fase y esperá mi aprobación antes de
  escribir código.
- Nunca commitear ni pushear sin que lo pida. Commits y PR convencionales en
  español, sin co-author, con el template de `.github/pull_request_template.md`
  y el checklist marcado según lo que realmente verificaste.
- Al cerrar la fase: el checklist de la fase punto por punto con ✓ y archivo, qué
  se migró a Tailwind y qué `.css` se borró, qué se reusó de `game-kit`, qué
  tests se agregaron, y una explicación corta de las decisiones no obvias. Si
  apareció un error previo que no tiene que ver con la fase, mencionámelo sin
  arreglarlo.
