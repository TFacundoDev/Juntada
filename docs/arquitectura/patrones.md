# Patrones de diseño que aplicamos

Cada patrón dice **qué es**, **dónde se usa** y **por qué**.

## Generales

| Patrón | Qué es | Dónde | Por qué |
| --- | --- | --- | --- |
| **Clean Architecture** (ADR 0013) | Cuatro capas: entities → use cases → interface adapters → frameworks & drivers. Las dependencias solo apuntan hacia adentro. | api | Negocio y casos de uso independientes de Nest, Drizzle y HTTP: se testean sin ellos y se reemplazan sin tocarlos. |
| **Núcleo puro + adaptadores** | El motor de juego es el dominio; la sala de Colyseus es un adaptador de entrada. | realtime, engines | La misma regla de dependencias, sin la ceremonia de la api. |
| **Monolito modular** | Un solo despliegue dividido en módulos con límites claros. | api | Orden de microservicios sin su costo operativo. |
| **Contrato primero** | Los mensajes y DTOs se definen en `protocol` antes de implementar. | protocol | Cliente y servidor no pueden desincronizarse. |
| **Validar en el borde** | Todo dato externo se valida con Zod al entrar; adentro se confía en los tipos. | api, realtime | Un solo lugar de validación, sin `if` defensivos por todos lados. |
| **Composición sobre herencia** | Piezas chicas que se combinan. | todo | Menos acoplamiento que jerarquías de clases. |

## Motores de juego (`packages/engines`)

| Patrón | Qué es | Por qué |
| --- | --- | --- |
| **Reducer puro** | `(estado, acción) → resultado`, sin efectos secundarios. | Determinista: misma entrada, misma salida. Se testea trivial y corre igual en cliente y servidor. |
| **Máquina de estados** | Las fases (`lobby → jugando → ronda-terminada → fin`) son estados explícitos con transiciones permitidas. | Elimina "magic strings" de fase y acciones inválidas en la fase equivocada. |
| **Command** | Cada acción del jugador es un objeto (`{ type: "colocar", celda: 4 }`). | Se puede validar, registrar, reproducir y testear. Colyseus lo recomienda para salas. |
| **Result en vez de excepciones** | El reducer devuelve `{ ok: true, estado }` o `{ ok: false, error }`. | Los errores de regla son esperables, no excepcionales. |
| **Selector / proyección** | Funciones que derivan datos del estado (ej. la vista de un jugador sin las cartas ajenas). | La información oculta se decide en un solo lugar. |
| **Aleatoriedad inyectada** | El RNG con semilla se pasa como parámetro. | Tests reproducibles. |

## Servidor de juego (`apps/realtime`)

| Patrón | Qué es | Por qué |
| --- | --- | --- |
| **Sala delgada** | El `Room` solo traduce mensajes a acciones del motor y el resultado a schema. | La recomendación de Colyseus: lógica fuera de la sala. |
| **Autoridad del servidor** | El cliente manda intenciones; solo el servidor cambia el estado. | Evita trampas y desincronización. |
| **Estado vs mensajes** | Lo persistente de la partida va en el state sincronizado; los eventos efímeros (sonidos, animaciones) van como mensajes. | El state se sincroniza por diferencias; los eventos no necesitan persistir. |
| **Deadline en vez de countdown** | El servidor manda la hora de fin; el cliente dibuja el contador. | Robusto ante lag y reconexiones. |
| **Filtrado por jugador** (`StateView`) | Cada cliente recibe solo lo que puede ver. | Roles secretos sin filtrar información. |

## Api (`apps/api`)

| Patrón | Qué es | Por qué |
| --- | --- | --- |
| **Monolito modular** (ADR 0014) | Un solo proceso dividido en contextos (`cuentas`, `estadisticas`, `social`), cada uno dueño de sus tablas. | Orden de microservicios sin su costo. |
| **Evento de dominio** | Un hecho en pasado (`PartidaTerminada`) que publica un contexto y escuchan otros. | Agregar estadísticas o logros no toca los juegos ni otros contextos. |
| **Listener idempotente** | Procesar el mismo evento dos veces da el mismo resultado. | Reintentos seguros. |
| **Módulo por dominio** | `users/`, `auth/`, `stats/`, cada uno con `domain/`, `application/`, `adapters/` e `infrastructure/`. | Responsabilidades separadas. |
| **Caso de uso con puertos** | Una clase por acción (`RegisterUser`) con su input y su output. | Cada operación es explícita y se testea sola. |
| **Gateway** | Interface en `application/ports/`, implementación Drizzle en `adapters/gateways/`. | Los casos de uso no conocen SQL; se testean con un gateway en memoria. |
| **Presenter** | Convierte el resultado del caso de uso al formato del canal (DTO HTTP). | El caso de uso no sabe quién lo llama ni cómo se muestra. |
| **Value object** | Valor con validación propia (`Email`, `Puntaje`). | Un dato inválido no puede existir dentro del dominio. |
| **Inyección de dependencias** | Nest crea y entrega las dependencias. | Reemplazar implementaciones en tests sin cambiar código. |
| **DTO** | Objetos de entrada/salida definidos en `protocol`. | No se exponen las entidades de la base de datos. |
| **Guards** | Autorización declarativa por ruta. | La seguridad no se olvida en un `if`. |

## Web (`apps/web` y `packages/games`)

| Patrón | Qué es | Por qué |
| --- | --- | --- |
| **Contenedor / presentación** | Un componente conecta con la sala; los demás solo reciben props. | La UI se prueba y se itera (Storybook) sin servidor. |
| **Carga diferida por juego** | `next/dynamic` por juego. | No se descarga lo que no se juega. |
| **Contrato de juego** (`GameModule`, ADR 0024) | Cada juego exporta lo mismo: metadatos, componente, motor, config, tema. | Agregar un juego no toca el resto de la app. |
| **Tokens de diseño** | Colores, tipografía, espaciado y animaciones como variables. | Coherencia visual entre 30 juegos distintos. |
| **Game loop fuera de React** | En 2D/3D, la simulación corre en el loop del motor gráfico; React solo monta la escena. | Evita re-renders por frame. |

## Patrones clásicos (GoF) y dónde aparecen

Los patrones del libro _Design Patterns_ (Gang of Four) que usamos, con su
lugar concreto en el proyecto. Se aplican cuando resuelven un problema real,
no para "tener patrones".

| Patrón | Tipo | Qué resuelve | Dónde en Juntada |
| --- | --- | --- | --- |
| **Adapter** | Estructural | Hace que una pieza externa encaje en una interface propia. | Gateways de Drizzle (implementan puertos), presenters, la sala de Colyseus (traduce mensajes a acciones del motor), el cliente HTTP de realtime hacia la api. |
| **Facade** | Estructural | Una entrada simple a un subsistema complejo. | El `index.ts` de cada contexto: lo único que otros contextos pueden importar. |
| **Decorator** | Estructural | Agrega comportamiento sin cambiar el original. | Guards, interceptors y pipes de Nest (auth, logs, validación); un gateway con caché que envuelve al gateway real. |
| **Strategy** | Comportamiento | Varias formas intercambiables de hacer lo mismo. | Reglas de puntaje por modo de juego, algoritmos de matchmaking, distintos proveedores de login. |
| **State** | Comportamiento | El comportamiento cambia según la fase. | Fases de cada motor (`esperando`, `jugando`, `terminado`), con las acciones válidas por fase. |
| **Command** | Comportamiento | Una acción como objeto. | Las acciones del motor (`{ type: "colocar", celda }`). |
| **Observer** | Comportamiento | Avisar a muchos interesados sin conocerlos. | Eventos de dominio y sus listeners; el state de Colyseus notificando cambios al cliente. |
| **Factory** | Creacional | Centraliza cómo se crea algo. | `useFactory` de Nest para casos de uso; estado inicial de cada motor; creación de salas. |
| **Registry** | (no GoF) | Un catálogo central consultable por clave. | Registro de juegos en web (`id` → `GameModule` diferido) y de salas en realtime. |
| **Builder** | Creacional | Construir objetos complejos de a pasos. | Solo en tests: _test data builders_ (`unaPartida().conJugadores(4).enFase("jugando")`). |

### Patrones de la industria (no GoF)

| Patrón | Qué resuelve | Dónde |
| --- | --- | --- |
| **Unit of Work / transacción** | Que varias escrituras se confirmen o fallen juntas. | Casos de uso que tocan más de una tabla. |
| **Outbox** (futuro, ADR 0014) | No perder eventos si el proceso se cae. | Publicación de eventos de dominio. |
| **Circuit breaker / timeout** | Que una dependencia caída no tumbe todo. | Llamadas de realtime a la api. |
| **Retry con backoff** | Reintentar sin saturar. | Reconexión del cliente, llamadas internas. |
| **Feature flag** | Activar algo sin desplegar de nuevo. | Juegos nuevos visibles solo en staging. |
