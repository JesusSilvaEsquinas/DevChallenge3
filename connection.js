// Gestión de conexión Socket.IO
class ConnectionManager {
    constructor() {
        this.socket = null;
        this.roomCode = null;
        this.playerNumber = null;
        this.isConnected = false;
    }

    connect() {
        if (typeof io === 'undefined') {
            console.error('Socket.IO client library not loaded. Check your internet connection or CDN URL.');
            alert('Error crítico: No se pudo cargar la librería de comunicación (Socket.IO).');
            return;
        }

        // Si estamos en la subcarpeta, intentar conectar con el path modificado
        // Ojo: Si el servidor solo escucha en /socket.io (default), y el proxy reescribe, 
        // a veces es necesario simplemente conectar a la raíz.
        // Pero si el usuario accede a /DevChallenge3/, Socket.IO intentará /DevChallenge3/socket.io por defecto si no le damos URL.
        // Al darle URL (SERVER_URL), intenta /socket.io en la raíz.

        console.log('Intentando conectar a:', CONFIG.SERVER_URL);

        const options = {
            transports: ['polling', 'websocket'],
            reconnectionAttempts: 5
        };

        this.socket = io(CONFIG.SERVER_URL, options);

        this.socket.on('connect', () => {
            console.log('Conectado al servidor');
            this.isConnected = true;
        });

        this.socket.on('disconnect', () => {
            console.log('Desconectado del servidor');
            this.isConnected = false;
        });

        this.socket.on('connect_error', (error) => {
            console.error('Error de conexión:', error);
            alert('Error al conectar con el servidor: ' + error.message);
        });

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Sala creada
        this.socket.on('roomCreated', (data) => {
            this.roomCode = data.roomCode;
            this.playerNumber = data.playerNumber;
            console.log('Sala creada:', this.roomCode);

            if (window.game) {
                window.game.initializeBoard(data.board);
                window.game.updateCaptures(data.captures);
                window.app.showGame(this.roomCode, this.playerNumber);
            }
        });

        // Unido a sala
        this.socket.on('roomJoined', (data) => {
            this.roomCode = data.roomCode;
            this.playerNumber = data.playerNumber;
            console.log('Unido a sala:', this.roomCode);

            if (window.game) {
                window.game.initializeBoard(data.board);
                window.game.updateCaptures(data.captures);
                window.app.showGame(this.roomCode, this.playerNumber);
            }
        });

        // Juego iniciado
        this.socket.on('gameStart', (data) => {
            console.log('Juego iniciado');
            if (window.game) {
                window.game.updateBoard(data.board);
                window.game.setCurrentTurn(data.currentTurn);
                window.game.updateCaptures(data.captures);
            }
        });

        // Movimiento realizado
        this.socket.on('moveMade', (data) => {
            console.log('Movimiento recibido');
            if (window.game) {
                window.game.updateBoard(data.board);
                window.game.setCurrentTurn(data.currentTurn);
                window.game.updateCaptures(data.captures);
            }
        });

        // Juego terminado
        this.socket.on('gameOver', ({ winner }) => {
            const isWinner = this.playerNumber === winner;
            const message = isWinner ? '¡Has ganado! 🏆' : '¡Has perdido! 😢';

            // Usar un pequeño timeout para que se vea el último movimiento
            setTimeout(() => {
                alert(message);
                window.location.reload();
            }, 500);
        });

        // Jugador desconectado
        this.socket.on('playerDisconnected', () => {
            alert('El otro jugador se ha desconectado');
            window.location.reload();
        });

        // Errores
        this.socket.on('error', (data) => {
            alert(data.message);
        });
    }

    createRoom() {
        if (this.socket && this.isConnected) {
            this.socket.emit('createRoom');
        } else {
            console.error('No hay conexión con el servidor');
        }
    }

    joinRoom(roomCode) {
        if (this.socket && this.isConnected) {
            this.socket.emit('joinRoom', roomCode.toUpperCase());
        } else {
            console.error('No hay conexión con el servidor');
        }
    }

    makeMove(from, to) {
        if (this.socket && this.isConnected && this.roomCode) {
            this.socket.emit('makeMove', {
                roomCode: this.roomCode,
                from,
                to
            });
        }
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
        }
    }
}

// Instancia global
const connectionManager = new ConnectionManager();
