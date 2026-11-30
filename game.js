const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
const previewCanvas = document.getElementById('preview');
const previewContext = previewCanvas.getContext('2d');
const holdCanvas = document.getElementById('hold');
const holdContext = holdCanvas.getContext('2d');
const scoreElement = document.getElementById('score');
const levelElement = document.getElementById('level');
const blockSize = 20;
const cols = canvas.width / blockSize;
const rows = canvas.height / blockSize;
const lockDelay = 1000; //delay time when the block touch the ground 
let score = 0;
let level = 1;
let linesCleared = 0;
let canHold = true;
let lockCounter = 0;

const board = Array(rows).fill().map(() => Array(cols).fill(0));
//khoi
const pieces = [
    [[1, 1, 1, 1]], // I
    [[1, 1], [1, 1]], // O
    [[1, 1, 1], [0, 1, 0]], // T
    [[1, 1, 1], [1, 0, 0]], // L
    [[1, 1, 1], [0, 0, 1]], // J
    [[1, 1, 0], [0, 1, 1]], // S
    [[0, 1, 1], [1, 1, 0]]  // Z
    ];

const colors = [
    '#FF0D72', '#0DC2FF', '#0DFF72',
'#F538FF', '#FF8E0D', '#FFE138', '#3877FF'
];

let currentPiece = null;
let currentPiecePos = { x: 0, y: 0 };
let currentColor = '';
let currentPieceIndex = 0;
let nextPiece = null;
let nextColor = '';
let nextPieceIndex = 0;
let holdPiece = null;
let holdColor = '';
let holdPieceIndex = -1;

function createPiece() {
    if (nextPiece === null) {
        nextPieceIndex = Math.floor(Math.random() * pieces.length);
        nextPiece = pieces[nextPieceIndex];
        nextColor = colors[nextPieceIndex];
    }

    currentPiece = nextPiece;
    currentColor = nextColor;
    currentPieceIndex = nextPieceIndex;

    const pieceIndex = Math.floor(Math.random() * pieces.length);
    nextPiece = pieces[pieceIndex];
    nextColor = colors[pieceIndex];
    nextPieceIndex = pieceIndex;

    currentPiecePos = {
        x: Math.floor((cols - currentPiece[0].length) / 2),
        y: 0
    };

    lockCounter = 0;
    canHold = true;
    drawPreview();
    drawHold();
}

function drawPiece(context, piece, color, canvas) {
    const previewBlockSize = 20;
    const offsetX = (canvas.width - piece[0].length * previewBlockSize) / 2;
    const offsetY = (canvas.height - piece.length * previewBlockSize) / 2;

    context.fillStyle = color;
    piece.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                context.fillRect(
                    offsetX + x * previewBlockSize,
                    offsetY + y * previewBlockSize,
                    previewBlockSize - 1,
                    previewBlockSize - 1
                );
            }
        });
    });
}

function drawPreview() {
    previewContext.fillStyle = '#000';
    previewContext.fillRect(0, 0, previewCanvas.width, previewCanvas.height);
    if (nextPiece) {
        drawPiece(previewContext, nextPiece, nextColor, previewCanvas);
    }
}

function drawHold() {
    holdContext.fillStyle = '#000';
    holdContext.fillRect(0, 0, holdCanvas.width, holdCanvas.height);
    if (holdPiece) {
        drawPiece(holdContext, holdPiece, holdColor, holdCanvas);
    }
}

function holdCurrentPiece() {
    if (!canHold) return;

    if (holdPiece === null) {
        holdPiece = currentPiece;
        holdColor = currentColor;
        holdPieceIndex = currentPieceIndex;
        createPiece();
    } else {
        const tempPiece = currentPiece;
        const tempColor = currentColor;
        const tempIndex = currentPieceIndex;

        currentPiece = holdPiece;
        currentColor = holdColor;
        currentPieceIndex = holdPieceIndex;

        holdPiece = tempPiece;
        holdColor = tempColor;
        holdPieceIndex = tempIndex;

        currentPiecePos = {
            x: Math.floor((cols - currentPiece[0].length) / 2),
            y: 0
        };
    }

    canHold = false;
    drawHold();
}

function collide(piece = currentPiece, pos = currentPiecePos) {
    for (let y = 0; y < piece.length; y++) {
        for (let x = 0; x < piece[y].length; x++) {
            if (piece[y][x]) {
                const boardX = pos.x + x;
                const boardY = pos.y + y;

                if (boardX < 0 || boardX >= cols ||
                    boardY >= rows ||
                    (boardY >= 0 && board[boardY][boardX])) {
                    return true;
                    }
            }
        }
    }
    return false;
}

function getGhostPosition() {
    const ghostPos = { ...currentPiecePos };
    while (!collide(currentPiece, { ...ghostPos, y: ghostPos.y + 1 })) {
        ghostPos.y++;
    }
    return ghostPos;
}

// Added clockwise and counterclockwise rotation with horizontal wall-kick attempts.
function rotate(direction = 1) {
    let rotated;
    if (direction === 1) {
        rotated = currentPiece[0].map((_, x) =>
            currentPiece.map(row => row[x]).reverse()
        );
    } else {
        rotated = Array.from({ length: currentPiece[0].length }, (_, x) =>
            currentPiece.map(row => row[currentPiece[0].length - 1 - x])
        );
    }

    const previousPiece = currentPiece;
    const previousPosition = currentPiecePos;
    currentPiece = rotated;

    for (const offset of [0, -1, 1, -2, 2]) {
        currentPiecePos = { ...previousPosition, x: previousPosition.x + offset };
        if (!collide()) return;
    }

    currentPiece = previousPiece;
    currentPiecePos = previousPosition;
}

function merge() {
    currentPiece.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                const boardY = currentPiecePos.y + y;
                if (boardY >= 0) {
                    board[boardY][currentPiecePos.x + x] = currentColor;
                }
            }
        });
    });
}

function clearLines() {
    let lines = 0;
    outer: for (let y = rows - 1; y >= 0; y--) {
        for (let x = 0; x < cols; x++) {
            if (!board[y][x]) continue outer;
        }

        const row = board.splice(y, 1)[0];
        board.unshift(row.fill(0));
        y++;
        lines++;
    }
    if (lines > 0) {
        linesCleared += lines;
        score += lines * 100 * level;
        scoreElement.textContent = `Score: ${score}`;

        const newLevel = Math.floor(linesCleared / 10) + 1;
        if (newLevel !== level) {
            level = newLevel;
            levelElement.textContent = `Level: ${level}`;
        }
    }
}

function draw() {
    context.fillStyle = '#000';
    context.fillRect(0, 0, canvas.width, canvas.height);

    // draw piece grid
    context.beginPath();
    context.strokeStyle = '#252525';
    context.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += blockSize) {
        context.moveTo(x + 0.5, 0);
        context.lineTo(x + 0.5, canvas.height);
    }
    for (let y = 0; y <= canvas.height; y += blockSize) {
        context.moveTo(0, y + 0.5);
        context.lineTo(canvas.width, y + 0.5);
    }
    context.stroke();

    // draw board
    board.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                context.fillStyle = value;
                context.fillRect(x * blockSize, y * blockSize, blockSize - 1, blockSize - 1);
            }
        });
    });

    // draw ghost piece
    if (currentPiece) {
        const ghostPos = getGhostPosition();
        context.fillStyle = `${currentColor}33`;
        currentPiece.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    context.fillRect(
                        (ghostPos.x + x) * blockSize,
                                     (ghostPos.y + y) * blockSize,
                                     blockSize - 1,
                                     blockSize - 1
                    );
                }
            });
        });
    }

    // draw current piece
    if (currentPiece) {
        context.fillStyle = currentColor;
        currentPiece.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    context.fillRect(
                        (currentPiecePos.x + x) * blockSize,
                                     (currentPiecePos.y + y) * blockSize,
                                     blockSize - 1,
                                     blockSize - 1
                    );
                }
            });
        });
    }
}

let dropCounter = 0;
let lastTime = 0;
let dropInterval = 1000;

function update(time = 0) {
    const deltaTime = time - lastTime;
    lastTime = time;
    dropCounter += deltaTime;

    dropInterval = Math.max(100, 1000 - (level - 1) * 100);

    if (dropCounter > dropInterval) {
        drop();
    }

    // set timer when the piece touches the ground
    if (collide(currentPiece, { ...currentPiecePos, y: currentPiecePos.y + 1 })) {
        lockCounter += deltaTime;
        if (lockCounter >= lockDelay) {
            lockPiece();
        }
    } else {
        lockCounter = 0;
    }

    draw();
    requestAnimationFrame(update);
}

// Gravity moves the piece; locking is handled separately by the landing timer.
function drop() {
    currentPiecePos.y++;
    if (collide()) {
        currentPiecePos.y--;
    }
    dropCounter = 0;
}

// Added a shared lock routine for delayed landings and hard drops.
function lockPiece() {
    merge();
    clearLines();
    createPiece();
    if (collide()) {
        board.forEach(row => row.fill(0));
        score = 0;
        level = 1;
        linesCleared = 0;
        holdPiece = null;
        holdColor = '';
        holdPieceIndex = -1;
        scoreElement.textContent = `Score: ${score}`;
        levelElement.textContent = `Level: ${level}`;
        drawHold();
    }
}
//input handling
document.addEventListener('keydown', event => {
    if (!currentPiece) return;

    switch (event.keyCode) {
        case 37: // Left
            currentPiecePos.x--;
            if (collide()) currentPiecePos.x++;
            break;
        case 39: // Right
            currentPiecePos.x++;
            if (collide()) currentPiecePos.x--;
            break;
        case 40: // Down
            drop();
            break;
        case 38: // up (clowise rotation)
        case 88: // X  (clockwise rotation)
            rotate(1);
            break;
        case 90: // Z (counterclockwise rotation)
            rotate(-1);
            break;
        case 32: // Space (hard drop)
            currentPiecePos = getGhostPosition();
            dropCounter = 0;
            lockPiece();
            break;
        case 67: // C (hold)
            holdCurrentPiece();
            break;
        }
});

createPiece();
update();
