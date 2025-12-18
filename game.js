// Lógica del juego de damas
class CheckersGame {
    constructor() {
        this.board = [];
        this.selectedPiece = null;
        this.currentTurn = 1;
        this.playerNumber = null;
        this.validMoves = [];
        this.captures = { 1: 0, 2: 0 };
    }

    initializeBoard(boardData) {
        this.board = boardData;
        this.renderBoard();
    }

    updateBoard(boardData) {
        this.board = boardData;
        this.selectedPiece = null;
        this.validMoves = [];
        this.renderBoard();
    }

    updateCaptures(captures) {
        if (!captures) return;
        this.captures = captures;
        const p1 = document.getElementById('capturesP1');
        const p2 = document.getElementById('capturesP2');
        if (p1) p1.textContent = String(captures[1] ?? 0);
        if (p2) p2.textContent = String(captures[2] ?? 0);
    }

    setCurrentTurn(turn) {
        this.currentTurn = turn;
        this.updateTurnIndicator();
    }

    setPlayerNumber(playerNum) {
        this.playerNumber = playerNum;
    }

    renderBoard() {
        const boardElement = document.getElementById('board');
        boardElement.innerHTML = '';

        for (let row = 0; row < CONFIG.BOARD_SIZE; row++) {
            for (let col = 0; col < CONFIG.BOARD_SIZE; col++) {
                const square = document.createElement('div');
                square.className = 'square';
                square.dataset.row = row;
                square.dataset.col = col;

                // Alternar colores del tablero
                if ((row + col) % 2 === 0) {
                    square.classList.add('light');
                } else {
                    square.classList.add('dark');
                }

                // Agregar ficha si existe
                const piece = this.board[row][col];
                if (piece) {
                    const pieceElement = document.createElement('div');
                    pieceElement.className = `piece player${piece.player}`;
                    if (piece.isKing) {
                        pieceElement.classList.add('king');
                    }
                    square.appendChild(pieceElement);
                }

                // Event listener para selección
                square.addEventListener('click', () => this.handleSquareClick(row, col));

                boardElement.appendChild(square);
            }
        }

        this.highlightValidMoves();
    }

    handleSquareClick(row, col) {
        // Solo permitir movimientos en el turno del jugador
        if (this.currentTurn !== this.playerNumber) {
            return;
        }

        const piece = this.board[row][col];

        // Si hay una pieza seleccionada
        if (this.selectedPiece) {
            // Intentar mover
            if (this.isValidMove(this.selectedPiece, { row, col })) {
                this.makeMove(this.selectedPiece, { row, col });
            } else if (piece && piece.player === this.playerNumber) {
                // Seleccionar otra pieza
                this.selectPiece(row, col);
            } else {
                // Deseleccionar
                this.selectedPiece = null;
                this.validMoves = [];
                this.renderBoard();
            }
        } else {
            // Seleccionar pieza
            if (piece && piece.player === this.playerNumber) {
                this.selectPiece(row, col);
            }
        }
    }

    selectPiece(row, col) {
        this.selectedPiece = { row, col };
        this.validMoves = this.getValidMoves(row, col);
        this.renderBoard();

        // Resaltar casilla seleccionada
        const squares = document.querySelectorAll('.square');
        squares.forEach(square => {
            if (parseInt(square.dataset.row) === row && parseInt(square.dataset.col) === col) {
                square.classList.add('selected');
            }
        });
    }

    getValidMoves(row, col) {
        const piece = this.board[row][col];
        if (!piece) return [];

        const moves = [];
        let directions;

        // Si es reina, mueve en todas las direcciones (8)
        if (piece.isKing) {
            directions = [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
                [1, -1],
                [1, 1],
                [-1, -1],
                [-1, 1]
            ];
        } else {
            // Si es normal, solo hacia adelante
            directions = piece.player === 1 ? [[1, -1], [1, 1]] : [[-1, -1], [-1, 1]];
        }

        // Movimientos normales
        for (const [dRow, dCol] of directions) {
            const newRow = row + dRow;
            const newCol = col + dCol;

            if (this.isInBounds(newRow, newCol) && !this.board[newRow][newCol]) {
                moves.push({ row: newRow, col: newCol, isCapture: false });
            }
        }

        // Capturas
        for (const [dRow, dCol] of directions) {
            const jumpRow = row + dRow * 2;
            const jumpCol = col + dCol * 2;
            const middleRow = row + dRow;
            const middleCol = col + dCol;

            if (this.isInBounds(jumpRow, jumpCol) && 
                !this.board[jumpRow][jumpCol] &&
                this.board[middleRow][middleCol] &&
                this.board[middleRow][middleCol].player !== piece.player) {
                
                // IMPORTANTE: En damas, si una ficha normal captura hacia atrás (algunas reglas lo permiten), 
                // pero aquí estamos asumiendo reglas estrictas donde la normal solo mueve adelante (y captura adelante).
                // Pero si definimos que la reina se mueve "igual pero en todas direcciones", 
                // asumimos que la ficha normal NO captura hacia atrás.
                
                moves.push({ row: jumpRow, col: jumpCol, isCapture: true });
            }
        }

        return moves;
    }

    isValidMove(from, to) {
        return this.validMoves.some(move => move.row === to.row && move.col === to.col);
    }

    isInBounds(row, col) {
        return row >= 0 && row < CONFIG.BOARD_SIZE && col >= 0 && col < CONFIG.BOARD_SIZE;
    }

    makeMove(from, to) {
        // Enviar movimiento al servidor
        connectionManager.makeMove(from, to);
    }

    highlightValidMoves() {
        if (this.validMoves.length === 0) return;

        const squares = document.querySelectorAll('.square');
        squares.forEach(square => {
            const row = parseInt(square.dataset.row);
            const col = parseInt(square.dataset.col);

            if (this.validMoves.some(move => move.row === row && move.col === col)) {
                square.classList.add('valid-move');
            }
        });
    }

    updateTurnIndicator() {
        const indicator = document.getElementById('turnIndicator');
        const text = indicator.querySelector('.turn-text');

        if (this.currentTurn === this.playerNumber) {
            text.textContent = '¡Tu turno!';
            indicator.classList.add('your-turn');
        } else {
            text.textContent = 'Turno del oponente...';
            indicator.classList.remove('your-turn');
        }
    }
}

// Instancia global
window.game = new CheckersGame();
