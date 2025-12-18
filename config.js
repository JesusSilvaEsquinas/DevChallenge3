const CONFIG = {
    SERVER_URL: window.location.origin,
    BOARD_SIZE: 8,
    PLAYER_1: 1,
    PLAYER_2: 2,
    COLORS: {
        primary: '#8b7355',
        secondary: '#a89080',
        accent: '#c9b8a8'
    }
};

// Auto-detect base path if we are running in a subdirectory
if (window.location.pathname.includes('/DevChallenge3')) {
    CONFIG.basePath = '/DevChallenge3';
} else {
    CONFIG.basePath = '';
}
