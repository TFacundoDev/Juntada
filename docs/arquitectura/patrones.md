# Patrones de diseño que aplicamos

Cada patrón dice **qué es**, **dónde se usa** y **por qué**.

## Generales

| Patrón | Qué es | Dónde | Por qué |
| --- | --- | --- | --- |
| **Arquitectura hexagonal** (puertos y adaptadores, ADR 0012) | Capas `domain` → `application` → `infrastructure`; el dominio define interfaces (puertos) y la infraestructura las implementa (adaptadores). Las dependencias apuntan hacia el dominio. | api, realtime | Las reglas no dependen de Postgres, Redis ni HTTP: se testean sin ellos y se reemplazan sin tocarlas. |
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
| **Módulo por dominio** | `users/`, `auth/`, `stats/`, cada uno con `domain/`, `application/` e `infrastructure/`. | Responsabilidades separadas. |
| **Caso de uso** | Una clase por acción del negocio (`RegisterUser`). | Cada operación es explícita y se testea sola. |
| **Repository como puerto** | Interface en `domain/`, implementación Drizzle en `infrastructure/`. | Los casos de uso no conocen SQL; se testean con un repositorio en memoria. |
| **Inyección de dependencias** | Nest crea y entrega las dependencias. | Reemplazar implementaciones en tests sin cambiar código. |
| **DTO** | Objetos de entrada/salida definidos en `protocol`. | No se exponen las entidades de la base de datos. |
| **Guards** | Autorización declarativa por ruta. | La seguridad no se olvida en un `if`. |

## Web (`apps/web` y `packages/games`)

| Patrón | Qué es | Por qué |
| --- | --- | --- |
| **Contenedor / presentación** | Un componente conecta con la sala; los demás solo reciben props. | La UI se prueba y se itera (Storybook) sin servidor. |
| **Carga diferida por juego** | `next/dynamic` por juego. | No se descarga lo que no se juega. |
| **Contrato de juego** (`GameModule`) | Cada juego exporta lo mismo: metadatos, componente, tema. | Agregar un juego no toca el resto de la app. |
| **Tokens de diseño** | Colores, tipografía, espaciado y animaciones como variables. | Coherencia visual entre 30 juegos distintos. |
| **Game loop fuera de React** | En 2D/3D, la simulación corre en el loop del motor gráfico; React solo monta la escena. | Evita re-renders por frame. |
