# 0003 — TypeScript de punta a punta

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Juntada necesita reglas de juego que corran en el servidor (autoridad) y en el
navegador (modo local, predicción, validación previa), y un contrato de
mensajes entre ambos. Hay un solo desarrollador.

## Decisión

Todo el proyecto (web, api, realtime, packages) en TypeScript estricto.

## Alternativas consideradas

- **Go** — muy bueno para servidores concurrentes, pero las reglas y el
  protocolo se escribirían dos veces (Go y TS) y podrían desincronizarse.
- **Rust** — rendimiento extremo que un party game no necesita, curva de
  aprendizaje muy alta y el mismo problema de duplicación.
- **.NET** — sólido, pero el foco profesional actual es Node, y duplica reglas igual que Go.

## Consecuencias

- Positivas: un solo lenguaje, motores y tipos compartidos, un solo set de herramientas.
- Negativas: Node rinde menos que Go/Rust en carga muy alta.
- Reconsiderar si un juego en tiempo real (ej. carreras) no alcanza el
  rendimiento necesario **medido**; en ese caso solo ese servidor podría ir en Go.
