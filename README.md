# Checkers Multiplayer (Socket.IO)

Juego de damas multijugador en tiempo real (2 jugadores) con Node.js, Express y Socket.IO.

## Requisitos

- Node.js

## Ejecutar en local

1) Instalar dependencias

Si puedes ejecutar npm:

- `npm ci`

Si en Windows PowerShell te bloquea `npm.ps1`, puedes:

- Ejecutar en una terminal que no sea PowerShell (CMD/Git Bash), o
- Ajustar la policy (solo para tu usuario): `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

2) Arrancar

- `node server.js`

3) Abrir

- http://localhost:3000

Para probar multijugador, abre 2 ventanas/pestañas del navegador.

## Comunicación asíncrona

- La partida se gestiona por **Socket.IO**.
- Eventos principales:
  - `createRoom`
  - `joinRoom`
  - `makeMove`
- Notificaciones:
  - `roomCreated`, `roomJoined`, `gameStart`, `moveMade`, `gameOver`

## Endpoints HTTP mínimos

Además del canal asíncrono, el servidor expone endpoints HTTP para inspección/estado:

- `GET /api/health` -> `{ ok: true }`
- `GET /api/rooms/:roomCode` -> estado de sala (si está activa)
- `GET /api/rooms/:roomCode/result` -> resultado si la partida terminó

> Nota: Los resultados se guardan en memoria mientras el proceso esté vivo.

## Reglas implementadas (resumen)

- Movimiento normal: diagonal 1 casilla hacia adelante.
- Captura: diagonal 2 casillas (si hay rival en medio).
- Coronación: al llegar a la última fila se convierte en reina.
- Reina: se mueve como una ficha normal pero en **todas las direcciones** (1 casilla; captura a 2).

## Documentación del uso de IA (para la entrega)

Incluye en tu memoria/presentación:

- Herramientas IA utilizadas (ej: ChatGPT/Copilot/Cascade/Ollama)
- Cómo las usaste:
  - prompts (qué pedías y por qué)
  - autocompletado (para qué partes)
- Qué tuviste que investigar/validar tú (Socket.IO, despliegue, reglas de damas)
- Iteraciones:
  - qué no funcionó al primer intento
  - qué cambiaste en el código
  - cómo reformulaste prompts o el enfoque

Una forma útil: una tabla con columnas **Problema -> Propuesta IA -> Resultado -> Ajuste -> Resultado final**.
