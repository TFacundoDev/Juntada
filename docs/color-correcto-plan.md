# Color Correcto — rediseño visual (plan completo)

## Cómo leer este documento

La fuente de verdad visual es `docs/referencias/color-correcto-referencia-v2.html`.
Abrila en el navegador y leé su CSS y su script enteros antes de planear cada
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
no coinciden (modo sin fin, tiempo opcional, anfitrión que inicia cada ronda,
modo local pasándose el celular), **manda el juego real**, y el efecto visual se
conecta a los datos reales. Cada caso está resuelto abajo en su fase.

## Skills y reglas del repo que se aplican (obligatorio)

Antes de tocar código, leé y aplicá en cada fase:

| Archivo                                           | Qué exige en este trabajo                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.claude/skills/CLAUDE.md`                        | DRY, SoC, archivos de ~150-200 líneas como máximo, YAGNI, plan primero, verificación completa, commits y PRs convencionales en español sin co-author.                                                                                                                                                                        |
| `.claude/skills/frontend-deuda-tecnica/SKILL.md`  | Todo archivo de `games/color-correcto/` que toques se migra completo a Tailwind (nada de `style={{}}` ni `.css` dedicado; los colores que cambian en vivo van por variable CSS). Tokens con nombre en `@theme`. Lógica pura en `packages/` con tests. Nada de imports desde otro juego. Layout que use todo el alto y ancho. |
| `.claude/skills/frontend-seguridad-a11y/SKILL.md` | Los nombres de jugadores son texto no confiable: se renderizan como texto JSX, nunca con `dangerouslySetInnerHTML`. ARIA y teclado en todo lo interactivo (sliders con etiqueta y valor, visor como `radiogroup`). `useMemo` en listas recalculadas. Cero `any` nuevo.                                                       |
| `.claude/skills/nuevo-juego-frontend/SKILL.md`    | Presentación / orquestación / reglas puras separadas. Reusar `components/game-kit/` y `components/ui/` antes de crear nada (`references/game-kit-catalog.md`). Tests Vitest en `__tests__/`. Checklist de verificación final.                                                                                                |
| `.claude/skills/backend-arquitectura/SKILL.md`    | Reglas de juego solo en `backend/src/games/color-correcto/engine.ts`. Sin mensajes de error duplicados. Test en el mismo commit. Revisar el backfill de snapshot (acá no hace falta: ver fase 1).                                                                                                                            |
| `.claude/skills/assets-imagenes-juego/SKILL.md`   | Logo y fondo del juego (fase 4): `assets/logo.webp` y `assets/background.webp` convertidos con `cwebp -q 85`, conectados en `GameDef` y `GameTheme`.                                                                                                                                                                         |

## Trabajo en paralelo con Tutifruti

Esta rama avanza al mismo tiempo que el rediseño de Tutifruti. Hay tres lugares
que tocan las dos, y el objetivo es que el conflicto sea trivial:

- **`frontend/src/theme/tailwind.css`:** los tokens de este juego van en un bloque
  propio y separado (`/* color-correcto */`, `--color-cc-*`), sin reordenar ni
  reformatear el resto del archivo.
- **`frontend/index.html`:** la fuente Instrument Serif se suma en el `<link>` de
  Google Fonts que ya existe, sin mover lo demás.
- **`MuteButton`:** antes de cada fase traé lo último de `staging`. Si
  `components/game-kit/MuteButton.tsx` ya existe, usalo. Si no, promovelo desde
  `rayado-libre` exactamente a esa ruta, con el mismo nombre y las mismas props
  (el plan de Tutifruti hace lo mismo).

Nada más de fuera de `games/color-correcto/`, `packages/color-correcto-scoring/`,
`backend/src/games/color-correcto/` y `backend/test/color-correcto/` se toca sin
preguntarme antes.

## Qué NO va

1. **La cabecera de la demo:** el logo "Color Correcto" en cursiva, la pastilla
   "referencia v2" y el botón de sonido de arriba. El nombre ya está en el navbar.
   El "Ronda N/M" sí va, en el indicador de ronda del juego (ver fase 2), y el
   botón de silencio va donde lo pone `MuteButton`.
2. **El panel de bienvenida** (`#start`, "Empezar").
3. **Lo que es solo andamiaje de la demo:** Lucía, Tomi y Nacho con sus colores
   fijos y su "puntería" simulada (`skill`), los tiempos al azar en que confirman,
   las 3 rondas fijas (`ROUNDS`) y los 30 segundos fijos (`GUESS_SECONDS`). Se
   usan los jugadores, la configuración y los tiempos reales.
4. **El `ConfigPanel` y el lobby:** no se tocan acá. Se rediseñan aparte con la
   referencia del lobby.

Los EFECTOS que la demo muestra con esos datos falsos sí van, conectados a los
datos reales.

## Qué no cambia

- **Reglas y puntaje:** `scoreGuess` de `@juntada/color-correcto-scoring` (redmean,
  0 a 10 con dos decimales) queda igual. El color objetivo sigue saliendo de
  `randomTargetColor` y dura `SHOW_SECONDS`.
- **Flujo del motor:** `show → guess → result`, el anfitrión inicia cada ronda,
  `force_finish_round` si hay desconectados, y `new_game`.
- **Configuración real:** `playMode` (`"endless"`, el valor por defecto, o
  `"rounds"`), `roundLimit` y `guessSeconds` (0 = sin tiempo).
- **Reconexión:** si alguien vuelve en `guess` con su elección ya enviada, ve el
  estado "enviado" y no el selector (como hoy con `role.myGuess`).
- **Modo local:** sigue siendo pasándose el celular (`handoff` entre jugadores).
  Recibe todo lo visual que aplique; los rivales en vivo no existen en local.

## Requisitos transversales (todas las fases)

- **Tamaños a verificar:** compu 1440×900, celular 390×800, celular chico 320×568
  y celular horizontal 844×390, en online (anfitrión e invitado, con al menos 2
  jugadores) y en local.
- **Layouts con container queries** sobre el contenedor del juego, no la
  pantalla. Cortes de la referencia: `max-width: 520px` (celular: chips del visor
  compactos) y `min-width: 900px` (compu: resultado en 2 columnas y el resto
  centrado a 520 px).
- **El color de fondo ("wash"):** durante mostrar y adivinar, el color tiñe toda
  el área del juego, como en la referencia (`#wash`, transición de 0,5 s). En
  mostrar es la versión oscurecida del color (`paint(t, true)`). El texto encima
  cambia entre claro y oscuro según la luminancia (`inkOn`), así nunca queda
  ilegible. Revisá que el navbar de la app se siga leyendo encima de colores muy
  claros; si no se lee, frená y preguntame antes de tocar el navbar.
- **Textura de grano** (`#grain`) encima del fondo, `aria-hidden`, sin eventos de
  puntero.
- **Movimiento reducido:** todo respeta `usePrefersReducedMotion` de
  `game-kit/hooks`. Sin confeti, sin disolución del orbe y con transiciones casi
  instantáneas.
- **Sonido:** todos los de la referencia (`pad`, `hide`, `tick`, `confirm`, `pop`,
  `count`, `verdict`, `whoosh`, más el zumbido que sigue al color mientras
  arrastrás), sintetizados con Web Audio, en un hook `useColorCorrectoSfx` sobre
  `useGameAudio`. Silencio que se recuerda con `MuteButton` (ver "Trabajo en
  paralelo").
- **Vibración:** es un extra y no puede romper nada: no existe en iOS.
- **Volver de segundo plano o reconectar:** se ve el estado actual sin repetir
  animaciones que ya pasaron (el orbe, la costura, las cuentas). Mirá
  `useAnimationGate`.
- **Rendimiento:** probar con CPU 4× más lenta. No animar `filter`, `blur` ni
  `box-shadow` en loop. La disolución del orbe es una sola animación corta y se
  permite.
- **Colores por jugador:** los del `Avatar` de la app, no los de la demo.

## Fase 1 — `feat/color-correcto-base` (cimientos)

- [ ] **Package `@juntada/color-correcto-scoring`**, con tests de cada función:
  - `hexToHsl(hex)`: la inversa de `hslToHex` (el objetivo y las elecciones
    viajan en hex, y la rueda y los nombres necesitan HSL). Test de ida y vuelta.
  - `colorName(hsl)`: los nombres en español de la referencia ("rojo", "celeste",
    "gris claro", "mostaza", con "oscuro", "claro" y "apagado").
  - `inkOn(hex)`: texto claro u oscuro según la luminancia (umbral de la
    referencia: 0,36).
- [ ] **Utils puros del juego** en `games/color-correcto/utils/`, con tests:
  - `verdictFor(score)`: "Ojo de halcón" desde 9,6, "Casi perfecto" desde 9, "Muy
    cerca" desde 8, "Bien encaminado" desde 6,5, "Te acordabas algo" desde 4,5 y
    "Ni cerca" debajo;
  - `wheelPosition(hsl, size)`: posición en la rueda (ángulo = tono, distancia al
    centro = saturación, al 92 % del radio).
- [ ] **Backend:** `getPublicRoundView` en `guess` agrega `submittedIds` (solo los
      ids de quienes ya confirmaron, **nunca** su color). Test que verifique que en
      `guess` no sale ningún color de otro jugador. Actualizá
      `ColorCorrectoRoundView`. No hace falta backfill en `persistence.ts`: se
      calcula al vuelo desde `r.guesses`. Dejalo escrito en la PR.
- [ ] Tokens `--color-cc-*`, la fuente Instrument Serif (titulares y números
      grandes) y los keyframes, como dice "Trabajo en paralelo".
- [ ] `useColorCorrectoSfx` con todos los sonidos y el zumbido, con test.
- [ ] Componente `ColorWash` (fondo que se tiñe + grano) que reciben mostrar,
      adivinar y resultado, con la regla de contraste del texto.

## Fase 2 — `feat/color-correcto-mostrar-adivinar`

**Intro de ronda** (nueva, entre rondas, online y local):

- [ ] "Ronda N" en Instrument Serif de 88 px, que entra con escala y
      espaciado de letras en 600 ms, con el subtítulo de la referencia según sea
      la primera, la última o una del medio. En modo sin fin es "Ronda N" sin total
      y nunca dice "Última". Dura 1,4 s.
- [ ] El indicador "Ronda N/M" (o "Ronda N" en sin fin) reemplaza a `RoundBadge`.

**Mostrar** (reemplaza a `TargetSwatch`):

- [ ] "Memorizalo" y "En unos segundos desaparece", el orbe circular con el
      color, su brillo y la sombra; entra desde escala 0,2 en 700 ms; fondo con el
      color oscurecido; sonido `pad`.
- [ ] Cuenta regresiva grande en serif sincronizada con `showEndsAt` del
      servidor, con pulso en cada número y `tick` en los últimos 2, más la barra
      que se vacía.
- [ ] Al terminar: el orbe se achica, se desenfoca y desaparece (900 ms), el
      fondo vuelve a oscuro, sonido `hide` y vibración de 25 ms.

**Adivinar** (reemplaza la pantalla actual y restyla `ColorPicker`):

- [ ] Todo el fondo toma el color que vas armando, en vivo.
- [ ] Arriba, el nombre del color (`colorName`) en serif grande y el hex en
      mayúsculas.
- [ ] Reloj en pastilla arriba a la derecha, **solo si `guessSeconds > 0`**, desde
      `guessEndsAt`. En rojo y con `tick` en los últimos 5 s.
- [ ] Rivales: chip por jugador (avatar + nombre) que suma ✓, `pop` y un saltito
      cuando confirma (`submittedIds`). En local no hay rivales.
- [ ] Panel de vidrio esmerilado con los tres deslizadores (Tono, Saturación,
      Brillo): pistas de 36 px con el degradé real de cada uno, la bolita del color
      actual con borde blanco que crece al arrastrar, y la etiqueta con el valor
      (°, %). Accesibles: `<label>` asociado y `aria-valuetext` con el nombre del
      color.
- [ ] Mientras arrastrás: el zumbido (altura = tono, timbre = brillo) y una
      vibración de 4 ms cada 15° de tono o 5 % de saturación o brillo.
- [ ] Botón blanco "Es este". Al confirmar: `confirm`, vibración de 20 ms, el
      panel hace un pequeño rebote, los deslizadores se bloquean y el botón dice
      "Listo · esperando al resto".
- [ ] El aviso de "Esperando a que se reconecte…" y el botón del anfitrión
      "Terminar la ronda con los intentos ya enviados" se conservan, con el estilo
      del panel.
- [ ] **Local:** la pantalla de "Pasale el celular a X" con el estilo nuevo (serif
      grande y fondo oscuro), antes de mostrar y adivinar de cada jugador.

## Fase 3 — `feat/color-correcto-resultado` (resultado y comparación de todos)

Reemplaza `RevealCountdown` + `ColorCompareRow` + la tabla de la fase `result`.
La costura que se abre cumple el rol de suspenso que hoy tiene la cuenta
"Revelando el color…".

**Revelación, en este orden:**

- [ ] **Comparación grande** (visor): mitad izquierda con el color real
      ("Real"), mitad derecha con tu color ("Vos"). `whoosh`, la costura blanca
      aparece (300 ms) y tu mitad entra con un barrido (650 ms).
- [ ] **Nota grande** en serif con cuenta tipo odómetro (1,3 s) y "/ 10". Después,
      el veredicto (`verdictFor`), un rebote de la nota, `verdict` con el acorde
      según la nota y la vibración de la referencia. Confeti con los dos colores
      si sacaste 9 o más.
- [ ] **Rueda de colores:** el color real con borde blanco; cada jugador cae
      desde el real hasta su lugar, del peor al mejor, con `pop`. Tu línea es
      sólida y se dibuja; las de los demás, punteadas. Texto "El de borde blanco
      es el color real: cuanto más cerca, mejor".
- [ ] **Tabla:** cada fila muestra avatar, **mini comparación "real | suyo"**,
      nombre, nombre del color que eligió, "+puntos" de la ronda y total que suma
      contando. Después las filas se reordenan con animación FLIP (600 ms). La mía
      tiene borde verde.

**Comparación de todos (lo nuevo):**

- [ ] Al terminar la revelación aparece debajo de la nota la fila de chips del
      visor (`role="radiogroup"`), un chip por jugador ordenado por nota, con
      avatar, nombre y nota. Empieza en vos. Debajo, el texto "Tocá a otro jugador
      (o deslizá el color) para ver cómo le fue".
- [ ] Elegir a otro jugador (chip, fila de la tabla, flechas ← → del teclado o
      deslizar el visor más de 40 px): su color entra en la mitad derecha con
      barrido (420 ms), la etiqueta pasa a su nombre, arriba a la derecha aparece
      "Estás viendo el color de X", la nota cuenta hasta la suya (450 ms), el
      veredicto dice "X: …", suena `pop` y vibra 8 ms.
- [ ] En la rueda, su punto se agranda con borde blanco y su línea se marca; los
      demás quedan al 35 %. En la tabla, su fila queda marcada (`aria-pressed`).
- [ ] En celular (hasta 520 px) los chips muestran solo avatar y nota, y el
      nombre aparece solo en el elegido, para que entren en una fila.
- [ ] Tocar una fila de la tabla en celular sube hasta el visor.

**Layout y acciones:**

- [ ] **Desde 900 px:** 2 columnas. A la izquierda y fija, el visor, la nota, el
      veredicto y los chips. A la derecha, la rueda, la tabla y los botones.
- [ ] "Siguiente ronda" / "Nueva partida" solo para el anfitrión, como hoy, con
      el estilo de la referencia; el texto de espera para invitados, con el estilo
      nuevo; `LeaveToLobbyButton` se conserva.
- [ ] **Local:** el mismo resultado con los jugadores locales (sin tabla de
      "online").

## Fase 4 — `feat/color-correcto-final-arte` (final, arte y limpieza)

**Final** (solo en modo `rounds`, cuando se jugaron todas):

- [ ] "¡Ganaste!" o "Ganó X" en serif (con empate: "Ganaron X e Y", como ya
      resuelve `Leaderboard`), puntos y "la paleta de la partida:".
- [ ] La paleta: una fila por ronda con el color real grande ("R1", "R2"…) y la
      grilla con el color de cada jugador, su nombre y su nota. Sale de
      `room.roundHistory` (online) o del historial local. Las fichas entran en
      cascada.
- [ ] Si ganaste: fanfarria y confeti con los colores de la partida. Si no, el
      acorde de `verdict`.
- [ ] "Nueva partida" (`new_game`) para el anfitrión.

**Arte del juego** (con la skill `assets-imagenes-juego`):

- [ ] Te voy a pasar dos imágenes (logo y fondo). Convertilas con
      `cwebp -q 85` a `games/color-correcto/assets/logo.webp` y `background.webp`,
      borrá los originales y conectalas en `GameDef` (`logo`, `backgroundImage`).
- [ ] Agregá (o completá) el `gameTheme` de Color Correcto en
      `theme/gameThemes.ts` con colores sacados del logo, y `backdropImage` si el
      arte funciona tenue de fondo.

**Limpieza final:**

- [ ] Sin `style={{}}` salvo los colores que cambian en vivo (por variable CSS),
      sin `.css` dedicado, ningún archivo de más de ~200 líneas, y
      `ColorCompareRow`/`TargetSwatch` borrados si ya no los usa nadie. Mostrame el
      `grep` que lo demuestra.

## Tests y verificación (cada fase)

- **Unitarios:** Vitest para toda la lógica nueva (package, utils, hook de
  sonido, qué jugador enfoca el visor, orden de la tabla, textos según el modo y
  la nota).
- **Backend:** `backend/test/color-correcto/` con el agregado de `submittedIds`.
- **E2E:** `e2e/flujo-color-correcto-online.spec.ts` con 2 jugadores: mostrar,
  adivinar con ✓ del rival, resultado y cambiar el visor a otro jugador. Se agrega
  en la fase 2 y se extiende en la 3.
- **Antes de cerrar cada fase, todo en verde:** `pnpm lint`, `pnpm format:check`,
  los typecheck de frontend y backend, los tests unitarios y `pnpm test:e2e`.
- **Si el entorno no permite algo** (navegador para capturas, Postgres para la
  e2e): decímelo explícitamente al cerrar la fase, sin darlo por hecho, y lo
  pruebo yo en local.

## Reglas de trabajo

- Una rama por fase, en orden, partiendo de `staging` actualizado.
- Primero el plan de la fase; esperá mi aprobación antes de escribir código.
- Commits convencionales en español, sin co-author, solo al terminar la fase y
  verificada. No abras la PR a `staging` sin que te lo pida.
- Al cerrar: el checklist punto por punto con ✓ y archivo, qué se migró a
  Tailwind, qué se reusó de `game-kit`, qué tests se agregaron, qué no se pudo
  verificar en este entorno, y las decisiones no obvias. Si viste un error previo
  que no tiene que ver con la fase, mencionámelo sin arreglarlo.
