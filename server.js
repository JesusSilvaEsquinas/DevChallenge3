const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const PORT = process.env.PORT || 3000;
console.log(`[INIT] Iniciando servidor...`);
console.log(`[INIT] Entorno PORT: ${process.env.PORT}`);
console.log(`[INIT] Puerto final: ${PORT}`);

const BUILD_ID = new Date().toISOString();

app.use(express.json());

app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// Log all requests
app.use((req, res, next) => {
  console.log(`[REQUEST] ${req.method} ${req.url}`);
  next();
});

// Endpoint de diagnóstico
app.get('/api/debug', (req, res) => {
  const fs = require('fs');
  res.json({
    status: 'online',
    cwd: process.cwd(),
    dirname: __dirname,
    files: fs.readdirSync(__dirname),
    port: PORT,
    socketPath: io.path(),
    headers: req.headers
  });
});

// Servir archivos estáticos y compatibilidad con subfolder
app.use(express.static(path.join(__dirname)));
app.use('/DevChallenge3', express.static(path.join(__dirname)));

// Estado del juego
const gameRooms = new Map();
const finishedGames = new Map();




app.get('/api/rooms/:roomCode', (req, res) => {
  const roomCode = String(req.params.roomCode || '').toUpperCase();
  const room = gameRooms.get(roomCode);
  if (!room) {
    res.status(404).json({ message: 'Sala no encontrada' });
    return;
  }

  res.json({
    roomCode: room.code,
    players: room.players.length,
    gameStarted: room.gameStarted,
    currentTurn: room.currentTurn,
    captures: room.captures,
    board: room.board,
  });
});

app.get('/api/rooms/:roomCode/result', (req, res) => {
  const roomCode = String(req.params.roomCode || '').toUpperCase();
  const result = finishedGames.get(roomCode);
  if (!result) {
    res.status(404).json({ message: 'Resultado no disponible' });
    return;
  }
  res.json(result);
});

// Generar código único de sala
function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Inicializar tablero de damas
function initializeBoard() {
  const board = Array(8)
    .fill(null)
    .map(() => Array(8).fill(null));

  // Colocar fichas negras (jugador 1) en las primeras 3 filas
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) {
        board[row][col] = { player: 1, isKing: false };
      }
    }
  }

  // Colocar fichas blancas (jugador 2) en las últimas 3 filas
  for (let row = 5; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 1) {
        board[row][col] = { player: 2, isKing: false };
      }
    }
  }

  return board;
}

io.on("connection", (socket) => {
  console.log("Usuario conectado:", socket.id);

  // Crear nueva sala
  socket.on("createRoom", () => {
    const roomCode = generateRoomCode();
    const room = {
      code: roomCode,
      players: [socket.id],
      board: initializeBoard(),
      currentTurn: 1,
      gameStarted: false,
      captures: { 1: 0, 2: 0 },
    };

    gameRooms.set(roomCode, room);
    socket.join(roomCode);

    socket.emit("roomCreated", {
      roomCode,
      playerNumber: 1,
      board: room.board,
      captures: room.captures,
    });

    console.log(`Sala creada: ${roomCode}`);
  });

  // Unirse a sala existente
  socket.on("joinRoom", (roomCode) => {
    const room = gameRooms.get(roomCode);

    if (!room) {
      socket.emit("error", { message: "Sala no encontrada" });
      return;
    }

    if (room.players.length >= 2) {
      socket.emit("error", { message: "Sala llena" });
      return;
    }

    room.players.push(socket.id);
    room.gameStarted = true;
    socket.join(roomCode);

    socket.emit("roomJoined", {
      roomCode,
      playerNumber: 2,
      board: room.board,
      captures: room.captures,
    });

    // Notificar a ambos jugadores que el juego puede comenzar
    io.to(roomCode).emit("gameStart", {
      currentTurn: room.currentTurn,
      board: room.board,
      captures: room.captures,
    });

    console.log(`Jugador unido a sala: ${roomCode}`);
  });

  // Manejar movimiento
  socket.on("makeMove", ({ roomCode, from, to }) => {
    const normalizedRoomCode = String(roomCode || '').toUpperCase();
    const room = gameRooms.get(normalizedRoomCode);

    if (!room) {
      socket.emit("error", { message: "Sala no encontrada" });
      return;
    }

    if (!room.captures) {
      room.captures = { 1: 0, 2: 0 };
    }

    const fromRow = Number(from?.row);
    const fromCol = Number(from?.col);
    const toRow = Number(to?.row);
    const toCol = Number(to?.col);

    if (![fromRow, fromCol, toRow, toCol].every(Number.isInteger)) {
      socket.emit('error', { message: 'Movimiento inválido: coordenadas no válidas' });
      return;
    }

    if (
      fromRow < 0 || fromRow >= 8 ||
      fromCol < 0 || fromCol >= 8 ||
      toRow < 0 || toRow >= 8 ||
      toCol < 0 || toCol >= 8
    ) {
      socket.emit('error', { message: 'Movimiento inválido: fuera de límites' });
      return;
    }

    const normalizedFrom = { row: fromRow, col: fromCol };
    const normalizedTo = { row: toRow, col: toCol };

    // Verificar que es el turno del jugador
    const playerNumber = room.players.indexOf(socket.id) + 1;
    if (playerNumber !== room.currentTurn) {
      socket.emit("error", { message: "No es tu turno" });
      return;
    }

    // Validar y aplicar movimiento
    const piece = room.board[normalizedFrom.row][normalizedFrom.col];
    if (!piece || piece.player !== playerNumber) {
      socket.emit('error', { message: 'Movimiento inválido' });
      return;
    }

    const isKing = piece.isKing === true || piece.isKing === 'true' || piece.isKing === 1;

    // El destino debe estar libre
    if (room.board[normalizedTo.row][normalizedTo.col]) {
      socket.emit('error', { message: 'Movimiento inválido: destino ocupado' });
      return;
    }

    // Calcular dirección y distancia
    const dRow = normalizedTo.row - normalizedFrom.row;
    const dCol = normalizedTo.col - normalizedFrom.col;
    const absDRow = Math.abs(dRow);
    const absDCol = Math.abs(dCol);

    const isDiagonal = absDRow === absDCol && absDRow !== 0;
    const isStraight = (absDRow === 0 && absDCol !== 0) || (absDCol === 0 && absDRow !== 0);

    if (!isKing) {
      if (!isDiagonal) {
        socket.emit('error', { message: 'Movimiento inválido: No es diagonal' });
        return;
      }
    } else {
      if (!isDiagonal && !isStraight) {
        socket.emit('error', { message: 'Movimiento inválido: Dirección inválida' });
        return;
      }
    }

    // Verificar dirección si no es reina
    if (!isKing) {
      const forward = piece.player === 1 ? 1 : -1;
      if (Math.sign(dRow) !== forward) {
        socket.emit('error', { message: 'Las fichas normales solo mueven hacia adelante' });
        return;
      }
    }

    // Verificar si es captura o movimiento simple
    const distance = Math.max(absDRow, absDCol);
    const isCapture = distance === 2;
    const isSimpleMove = distance === 1;

    if (!isCapture && !isSimpleMove) {
      socket.emit('error', { message: 'Distancia de movimiento inválida' });
      return;
    }

    // Validación específica de captura
    if (isCapture) {
      const stepRow = Math.sign(dRow);
      const stepCol = Math.sign(dCol);
      const capturedRow = normalizedFrom.row + stepRow;
      const capturedCol = normalizedFrom.col + stepCol;
      const capturedPiece = room.board[capturedRow][capturedCol];

      if (!capturedPiece || capturedPiece.player === piece.player) {
        socket.emit('error', { message: 'Movimiento inválido: no hay pieza rival para capturar' });
        return;
      }

      // Aplicar movimiento
      room.board[normalizedTo.row][normalizedTo.col] = piece;
      room.board[normalizedFrom.row][normalizedFrom.col] = null;

      // Eliminar capturada
      room.board[capturedRow][capturedCol] = null;
      room.captures[piece.player] = (room.captures[piece.player] || 0) + 1;
    } else {
      // Movimiento simple (1 casilla)
      room.board[normalizedTo.row][normalizedTo.col] = piece;
      room.board[normalizedFrom.row][normalizedFrom.col] = null;
    }

    // Promoción a Reina (King)
    // Jugador 1 (Arriba) llega a fila 7
    // Jugador 2 (Abajo) llega a fila 0
    if ((piece.player === 1 && normalizedTo.row === 7) || (piece.player === 2 && normalizedTo.row === 0)) {
      piece.isKing = true;
    }


    // Check for win condition (no pieces left)
    let player1Pieces = 0;
    let player2Pieces = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = room.board[r][c];
        if (p) {
          if (p.player === 1) player1Pieces++;
          else if (p.player === 2) player2Pieces++;
        }
      }
    }

    if (player1Pieces === 0 || player2Pieces === 0) {
      const winner = player1Pieces === 0 ? 2 : 1;
      io.to(normalizedRoomCode).emit('gameOver', { winner });
      finishedGames.set(normalizedRoomCode, {
        roomCode: normalizedRoomCode,
        winner,
        finishedAt: new Date().toISOString(),
      });
      gameRooms.delete(normalizedRoomCode); // Clean up room on game over
      return;
    }

    // Cambiar turno
    room.currentTurn = room.currentTurn === 1 ? 2 : 1;

    // Emitir actualización a todos los jugadores
    io.to(normalizedRoomCode).emit('moveMade', {
      board: room.board,
      currentTurn: room.currentTurn,
      move: { from: normalizedFrom, to: normalizedTo },
      captures: room.captures,
    });
  });

  // Desconexión
  socket.on("disconnect", () => {
    console.log("Usuario desconectado:", socket.id);

    // Buscar y limpiar salas
    for (const [roomCode, room] of gameRooms.entries()) {
      if (room.players.includes(socket.id)) {
        io.to(roomCode).emit("playerDisconnected");
        gameRooms.delete(roomCode);
        console.log(`Sala eliminada: ${roomCode}`);
      }
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor HTTP y Socket.IO corriendo en puerto interno ${PORT}`);
});
