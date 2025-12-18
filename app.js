// Controlador principal de la aplicación
class App {
    constructor() {
        this.modalOverlay = document.getElementById('modalOverlay');
        this.gameContainer = document.getElementById('gameContainer');
        this.createGameBtn = document.getElementById('createGameBtn');
        this.joinGameBtn = document.getElementById('joinGameBtn');
        this.roomCodeInput = document.getElementById('roomCodeInput');
        this.newGameBtn = document.getElementById('newGameBtn');
        this.leaveGameBtn = document.getElementById('leaveGameBtn');
        this.displayRoomCode = document.getElementById('displayRoomCode');
        this.roomInfo = document.getElementById('roomInfo');

        this.setupEventListeners();
        this.init();
    }

    init() {
        // Conectar al servidor
        connectionManager.connect();
        
        // Mostrar modal inicial
        this.showModal();
    }

    setupEventListeners() {
        // Crear nueva partida
        this.createGameBtn.addEventListener('click', () => {
            connectionManager.createRoom();
        });

        // Unirse a partida
        this.joinGameBtn.addEventListener('click', () => {
            const roomCode = this.roomCodeInput.value.trim();
            if (roomCode.length === 6) {
                connectionManager.joinRoom(roomCode);
            } else {
                alert('Por favor, introduce un código de sala válido (6 caracteres)');
            }
        });

        // Permitir unirse con Enter
        this.roomCodeInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.joinGameBtn.click();
            }
        });

        // Nueva partida desde menú
        this.newGameBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (confirm('¿Quieres abandonar la partida actual y crear una nueva?')) {
                window.location.reload();
            }
        });

        // Salir del juego
        this.leaveGameBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (confirm('¿Estás seguro de que quieres salir?')) {
                connectionManager.disconnect();
                window.location.reload();
            }
        });

        // Convertir input a mayúsculas automáticamente
        this.roomCodeInput.addEventListener('input', (e) => {
            e.target.value = e.target.value.toUpperCase();
        });
    }

    showModal() {
        this.modalOverlay.classList.remove('hidden');
        this.gameContainer.classList.remove('active');
    }

    hideModal() {
        this.modalOverlay.classList.add('hidden');
        this.gameContainer.classList.add('active');
    }

    showGame(roomCode, playerNumber) {
        this.hideModal();
        this.displayRoomCode.textContent = roomCode;
        this.roomInfo.style.display = 'block';
        
        // Configurar el juego
        window.game.setPlayerNumber(playerNumber);
        
        console.log(`Jugando como Jugador ${playerNumber}`);
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
