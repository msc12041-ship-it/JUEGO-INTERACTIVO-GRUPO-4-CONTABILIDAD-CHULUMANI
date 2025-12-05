const wordGroups = {
    1: {
        name: "Derechos Básicos",
        color: "#4A90E2",
        words: [
            "CONTRIBUYENTE", "IMPUESTOS", "DERECHOS", "LEY", "BOLIVIANO",
            "INFORMACION", "ASISTENCIA", "RESPETO", "TRATO", "DIGNO",
            "PROCESO", "PRUEBAS", "RESERVA", "DATOS", "COPIA"
        ]
    },
    2: {
        name: "Fiscalización",
        color: "#F5A623",
        words: [
            "FISCALIZACION", "CONTROL", "VERIFICAR", "ORDEN", "NOTIFICACION",
            "RESOLUCION", "DETERMINATIVA", "VISTA", "CARGO", "FUNCIONARIO",
            "ALZADA", "JERARQUICO", "AUTORIDAD", "INVESTIGACION", "PLAZOS"
        ]
    },
    3: {
        name: "Infracciones",
        color: "#D0021B",
        words: [
            "CONTRAVENCION", "OMISION", "FACTURA", "INSCRIPCION", "REGISTRO",
            "INCUMPLIMIENTO", "DEBERES", "FORMALES", "SANCIONES", "MULTA",
            "CLAUSURA", "UFV", "ILICITO", "DEUDA", "PAGO"
        ]
    },
    4: {
        name: "Prevención",
        color: "#7ED321",
        words: [
            "BANCARIZACION", "RESPALDO", "DOCUMENTO", "BUZON", "SIAT",
            "RIESGO", "PREVENTIVA", "SEGURIDAD", "FOMENTO", "VIVIENDA",
            "COMPRA", "VENTA", "CREDITO", "FISCAL", "JURADA"
        ]
    }
};

const GRID_SIZE = 15; // 15x15 grid
let currentGroup = null;
let grid = [];
let foundWords = new Set();
let timerInterval;
let startTime;
let isSelecting = false;
let selectionStart = null;
let selectedCells = [];

// DOM Elements
const menuScreen = document.getElementById('menu-screen');
const gameScreen = document.getElementById('game-screen');
const gridContainer = document.getElementById('grid-container');
const wordListEl = document.getElementById('word-list');
const timerEl = document.getElementById('timer');
const scoreEl = document.getElementById('score');
const resultsModal = document.getElementById('results-modal');
const categoryCards = document.querySelectorAll('.category-card');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    categoryCards.forEach(card => {
        card.addEventListener('click', () => {
            const groupId = card.dataset.group;
            startGame(groupId);
        });
    });

    document.getElementById('back-btn').addEventListener('click', () => {
        stopGame();
        showScreen('menu');
    });

    document.getElementById('restart-btn').addEventListener('click', () => {
        resultsModal.classList.add('hidden');
        startGame(currentGroup.id);
    });

    document.getElementById('home-btn').addEventListener('click', () => {
        resultsModal.classList.add('hidden');
        showScreen('menu');
    });

    // Touch/Mouse Events for Grid
    gridContainer.addEventListener('mousedown', handleInputStart);
    gridContainer.addEventListener('mouseover', handleInputMove);
    document.addEventListener('mouseup', handleInputEnd);

    // Mobile Touch Support
    gridContainer.addEventListener('touchstart', (e) => {
        e.preventDefault(); // Prevent scrolling
        const touch = e.touches[0];
        const target = document.elementFromPoint(touch.clientX, touch.clientY);
        if (target && target.classList.contains('grid-cell')) {
            handleInputStart({ target });
        }
    }, { passive: false });

    gridContainer.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        const target = document.elementFromPoint(touch.clientX, touch.clientY);
        if (target) {
            handleInputMove({ target });
        }
    }, { passive: false });

    document.addEventListener('touchend', handleInputEnd);
});

function showScreen(screenName) {
    if (screenName === 'menu') {
        menuScreen.classList.remove('hidden');
        gameScreen.classList.add('hidden');
        document.querySelector('.main-header').classList.remove('hidden');
    } else {
        menuScreen.classList.add('hidden');
        gameScreen.classList.remove('hidden');
        document.querySelector('.main-header').classList.add('hidden');
    }
}

function startGame(groupId) {
    currentGroup = { id: groupId, ...wordGroups[groupId] };
    document.documentElement.style.setProperty('--card-color', currentGroup.color);

    // Reset state
    foundWords.clear();
    grid = Array(GRID_SIZE).fill().map(() => Array(GRID_SIZE).fill(''));
    selectedCells = [];

    // Setup UI
    generateGrid();
    renderWordList();
    showScreen('game');
    startTimer();
    updateScore();
}

function stopGame() {
    clearInterval(timerInterval);
}

function generateGrid() {
    // 1. Place words
    const words = [...currentGroup.words];
    // Sort words by length descending to place larger words first (better fit chance)
    words.sort((a, b) => b.length - a.length);

    words.forEach(word => {
        placeWord(word);
    });

    // 2. Fill empty spaces
    const letters = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            if (grid[r][c] === '') {
                grid[r][c] = letters.charAt(Math.floor(Math.random() * letters.length));
            }
        }
    }

    // 3. Render DOM
    gridContainer.innerHTML = '';
    gridContainer.style.gridTemplateColumns = `repeat(${GRID_SIZE}, 1fr)`;

    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            const cell = document.createElement('div');
            cell.className = 'grid-cell';
            cell.textContent = grid[r][c];
            cell.dataset.row = r;
            cell.dataset.col = c;
            gridContainer.appendChild(cell);
        }
    }
}

function placeWord(word) {
    const directions = [
        [0, 1],   // Horizontal
        [1, 0],   // Vertical
        [1, 1],   // Diagonal Down-Right
        [-1, 1]   // Diagonal Up-Right
    ];

    let placed = false;
    let attempts = 0;
    const maxAttempts = 100;

    while (!placed && attempts < maxAttempts) {
        const dir = directions[Math.floor(Math.random() * directions.length)];
        const row = Math.floor(Math.random() * GRID_SIZE);
        const col = Math.floor(Math.random() * GRID_SIZE);

        if (canPlace(word, row, col, dir)) {
            for (let i = 0; i < word.length; i++) {
                grid[row + i * dir[0]][col + i * dir[1]] = word[i];
            }
            placed = true;
        }
        attempts++;
    }

    if (!placed) {
        console.warn(`Could not place word: ${word}`);
        // In a real app, you might want to retry generation or use a fallback
        // For now, we'll force place simply or skip (simplification)
    }
}

function canPlace(word, row, col, dir) {
    if (
        row + (word.length - 1) * dir[0] >= GRID_SIZE ||
        row + (word.length - 1) * dir[0] < 0 ||
        col + (word.length - 1) * dir[1] >= GRID_SIZE ||
        col + (word.length - 1) * dir[1] < 0
    ) {
        return false;
    }

    for (let i = 0; i < word.length; i++) {
        const r = row + i * dir[0];
        const c = col + i * dir[1];
        if (grid[r][c] !== '' && grid[r][c] !== word[i]) {
            return false;
        }
    }
    return true;
}

function renderWordList() {
    wordListEl.innerHTML = '';
    currentGroup.words.forEach(word => {
        const li = document.createElement('li');
        li.textContent = word;
        li.dataset.word = word;
        wordListEl.appendChild(li);
    });
}

function startTimer() {
    startTime = Date.now();
    timerInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const minutes = Math.floor(elapsed / 60).toString().padStart(2, '0');
        const seconds = (elapsed % 60).toString().padStart(2, '0');
        timerEl.textContent = `${minutes}:${seconds}`;
        updateScore(elapsed); // Real-time score update? Or just at the end? Let's just create logic.
    }, 1000);
}

function updateScore(elapsedTimeInSeconds = 0) {
    // Formula: (Found Words * 100) - (Time Factor)
    // We want positive reinforcement. 
    // Let's settle on: Word found = +100pts
    // Time penalty applied at end or just constant small tick? 
    // Let's do: Score = Found * 100. Time is separate metric.

    scoreEl.textContent = foundWords.size * 100;
}

// Interaction Handlers
function handleInputStart(e) {
    if (!e.target.classList.contains('grid-cell')) return;
    isSelecting = true;
    const r = parseInt(e.target.dataset.row);
    const c = parseInt(e.target.dataset.col);
    selectionStart = { r, c };
    updateSelection(r, c);
}

function handleInputMove(e) {
    if (!isSelecting) return;
    let target = e.target;
    // For touch, elementFromPoint might return child/parent, ensure we get grid-cell
    if (!target.classList.contains('grid-cell')) return;

    const r = parseInt(target.dataset.row);
    const c = parseInt(target.dataset.col);
    updateSelection(r, c);
}

function handleInputEnd() {
    if (!isSelecting) return;
    isSelecting = false;
    checkSelection();
    clearSelectionStyles();
}

function updateSelection(endR, endC) {
    clearSelectionStyles();
    // Bresenham's line algorithm or simple direction check
    const startR = selectionStart.r;
    const startC = selectionStart.c;

    const dR = endR - startR;
    const dC = endC - startC;

    // Constrain to 8 directions
    if (dR === 0 && dC === 0) {
        highlightCell(startR, startC);
        return;
    }

    // Check if valid direction (horizontal, vertical, diagonal)
    // We need exact steps.
    const steps = Math.max(Math.abs(dR), Math.abs(dC));
    const rStep = dR === 0 ? 0 : dR / steps;
    const cStep = dC === 0 ? 0 : dC / steps;

    // Only allow integer steps (perfect diagonal/hv)
    if (Math.abs(rStep) !== 1 && rStep !== 0) return;
    if (Math.abs(cStep) !== 1 && cStep !== 0) return;

    selectedCells = [];
    for (let i = 0; i <= steps; i++) {
        const r = startR + (rStep * i);
        const c = startC + (cStep * i);
        selectedCells.push({ r, c });
        highlightCell(r, c);
    }
}

function highlightCell(r, c) {
    const cell = document.querySelector(`.grid-cell[data-row="${r}"][data-col="${c}"]`);
    if (cell) cell.classList.add('selected');
}

function clearSelectionStyles() {
    document.querySelectorAll('.grid-cell.selected').forEach(el => el.classList.remove('selected'));
}

function checkSelection() {
    if (selectedCells.length === 0) return;

    const selectedWord = selectedCells.map(pos => grid[pos.r][pos.c]).join('');
    // Check forward and reverse
    const reversedWord = selectedWord.split('').reverse().join('');

    // Check match
    const match = currentGroup.words.find(w => w === selectedWord || w === reversedWord);

    if (match && !foundWords.has(match)) {
        foundWords.add(match);
        // Mark as found in grid
        selectedCells.forEach(pos => {
            const cell = document.querySelector(`.grid-cell[data-row="${pos.r}"][data-col="${pos.c}"]`);
            cell.classList.add('found');
            // Apply current color
            cell.style.backgroundColor = currentGroup.color;
        });

        // Mark in list
        const listItem = document.querySelector(`li[data-word="${match}"]`);
        if (listItem) listItem.classList.add('found');

        updateScore();
        checkGameWin();
    }
}

function checkGameWin() {
    if (foundWords.size === currentGroup.words.length) {
        clearInterval(timerInterval);
        showResults();
    }
}

function showResults() {
    const elapsedTime = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsedTime / 60).toString().padStart(2, '0');
    const seconds = (elapsedTime % 60).toString().padStart(2, '0');

    // Calculate final score: Base (100 per word) - Time Penalty (1 pt per 5 seconds)
    const baseScore = foundWords.size * 100;
    const timePenalty = Math.floor(elapsedTime / 5);
    const finalScore = Math.max(0, baseScore - timePenalty);

    document.getElementById('final-time').textContent = `${minutes}:${seconds}`;
    document.getElementById('final-score').textContent = finalScore;

    const evalMsg = document.getElementById('evaluation-msg');
    if (finalScore > 1400) evalMsg.textContent = "🌟 ¡Experto Tributario!";
    else if (finalScore > 1200) evalMsg.textContent = "👍 ¡Muy Buen Contribuyente!";
    else evalMsg.textContent = "📚 ¡A seguir aprendiendo!";

    resultsModal.classList.remove('hidden');
}
