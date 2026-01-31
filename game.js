// ========== 游戏常量 ==========
const GRID_WIDTH = 10;
const GRID_HEIGHT = 20;
const CELL_SIZE = 30;

const DIFFICULTY_SETTINGS = {
    easy: {
        initialSpeed: 800,
        speedIncrease: 50,
        scoreMultiplier: 1
    },
    medium: {
        initialSpeed: 600,
        speedIncrease: 40,
        scoreMultiplier: 1.5
    },
    hard: {
        initialSpeed: 400,
        speedIncrease: 30,
        scoreMultiplier: 2
    },
    expert: {
        initialSpeed: 200,
        speedIncrease: 20,
        scoreMultiplier: 3
    }
};

const PIECE_COLORS = {
    I: '#00f0f0',
    O: '#f0f000',
    T: '#a000f0',
    S: '#00f000',
    Z: '#f00000',
    J: '#0000f0',
    L: '#f0a000'
};

const PIECE_SHAPES = {
    I: [[1, 1, 1, 1]],
    O: [[1, 1], [1, 1]],
    T: [[0, 1, 0], [1, 1, 1]],
    S: [[0, 1, 1], [1, 1, 0]],
    Z: [[1, 1, 0], [0, 1, 1]],
    J: [[1, 0, 0], [1, 1, 1]],
    L: [[0, 0, 1], [1, 1, 1]]
};

// ========== 游戏主类 ==========
class TetrisGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextPieceCanvas = document.getElementById('nextPieceCanvas');
        this.nextPieceCtx = this.nextPieceCanvas.getContext('2d');

        this.grid = this.createGrid();
        this.currentPiece = null;
        this.nextPiece = null;
        this.score = 0;
        this.level = 1;
        this.linesCleared = 0;
        this.gameActive = false;
        this.gamePaused = false;
        this.difficulty = 'expert';
        this.gameSpeed = DIFFICULTY_SETTINGS.expert.initialSpeed;
        this.dropCounter = 0;

        this.setupEventListeners();
        this.initializeGame();
    }

    createGrid() {
        return Array(GRID_HEIGHT).fill(null).map(() => Array(GRID_WIDTH).fill(0));
    }

    setupEventListeners() {
        // 难度选择
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (!this.gameActive) {
                    document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
                    e.target.classList.add('active');
                    this.setDifficulty(e.target.dataset.difficulty);
                }
            });
        });

        // 游戏控制
        document.getElementById('startBtn').addEventListener('click', () => {
            soundManager.playButtonSound();
            if (!this.gameActive) {
                this.startGame();
            }
        });

        document.getElementById('pauseBtn').addEventListener('click', () => {
            soundManager.playButtonSound();
            if (this.gameActive) {
                this.togglePause();
            }
        });

        document.getElementById('resetBtn').addEventListener('click', () => {
            soundManager.playButtonSound();
            this.resetGame();
        });

        // 音效控制
        document.getElementById('soundToggle').addEventListener('change', (e) => {
            soundManager.soundEnabled = e.target.checked;
            localStorage.setItem('soundEnabled', JSON.stringify(e.target.checked));
        });

        // 清除排行版
        document.getElementById('clearLeaderboard')?.addEventListener('click', () => {
            if (confirm('确认清除所有排行版数据?')) {
                ['easy', 'medium', 'hard', 'expert'].forEach(difficulty => {
                    localStorage.removeItem(`leaderboard_${difficulty}`);
                });
                soundManager.playButtonSound();
            }
        });

        // 游戏结束模态框
        document.getElementById('playAgainBtn').addEventListener('click', () => {
            soundManager.playButtonSound();
            this.resetGame();
            this.startGame();
        });

        // 键盘控制
        document.addEventListener('keydown', (e) => {
            if (!this.gameActive) return;

            switch(e.key) {
                case 'ArrowLeft':
                    e.preventDefault();
                    this.movePiece(-1);
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.movePiece(1);
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this.rotatePiece();
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.accelerateDrop();
                    break;
                case ' ':
                    e.preventDefault();
                    this.togglePause();
                    break;
            }
        });
    }

    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        this.gameSpeed = DIFFICULTY_SETTINGS[difficulty].initialSpeed;
        document.getElementById('currentDifficulty').textContent = 
            ['easy', 'medium', 'hard', 'expert'][['easy', 'medium', 'hard', 'expert'].indexOf(difficulty)];
        const difficultyNames = { easy: '简单', medium: '中等', hard: '困难', expert: '专家' };
        document.getElementById('currentDifficulty').textContent = difficultyNames[difficulty];
    }

    initializeGame() {
        this.grid = this.createGrid();
        this.score = 0;
        this.level = 1;
        this.linesCleared = 0;
        this.dropCounter = 0;
        this.gamePaused = false;
        this.updateUI();
        this.nextPiece = this.createRandomPiece();
        this.draw();
    }

    startGame() {
        if (this.gameActive) return;
        this.gameActive = true;
        document.getElementById('startBtn').textContent = '进行中...';
        document.getElementById('startBtn').disabled = true;
        this.currentPiece = this.createRandomPiece();
        this.nextPiece = this.createRandomPiece();
        this.gameLoop();
    }

    resetGame() {
        this.gameActive = false;
        this.gamePaused = false;
        document.getElementById('startBtn').textContent = '开始游戏';
        document.getElementById('startBtn').disabled = false;
        document.getElementById('pauseBtn').textContent = '暂停';
        document.getElementById('gameOverModal').classList.add('hidden');
        this.initializeGame();
    }

    togglePause() {
        if (!this.gameActive) return;
        this.gamePaused = !this.gamePaused;
        document.getElementById('pauseBtn').textContent = this.gamePaused ? '继续' : '暂停';
    }

    gameLoop() {
        if (!this.gameActive) return;

        if (!this.gamePaused) {
            this.dropCounter += 16; // 假设 ~60fps

            if (this.dropCounter > this.gameSpeed) {
                this.dropCounter = 0;
                if (!this.movePieceDown()) {
                    this.lockPiece();
                    this.clearLines();
                    this.currentPiece = this.nextPiece;
                    this.nextPiece = this.createRandomPiece();

                    if (this.isPieceColliding(this.currentPiece)) {
                        this.endGame();
                        return;
                    }
                }
            }
        }

        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }

    createRandomPiece() {
        const types = Object.keys(PIECE_SHAPES);
        const type = types[Math.floor(Math.random() * types.length)];
        return {
            type,
            shape: JSON.parse(JSON.stringify(PIECE_SHAPES[type])),
            x: Math.floor(GRID_WIDTH / 2) - 1,
            y: 0,
            color: PIECE_COLORS[type]
        };
    }

    movePiece(direction) {
        this.currentPiece.x += direction;
        if (this.isPieceColliding(this.currentPiece)) {
            this.currentPiece.x -= direction;
        }
    }

    accelerateDrop() {
        this.currentPiece.y += 1;
        if (this.isPieceColliding(this.currentPiece)) {
            this.currentPiece.y -= 1;
        }
    }

    movePieceDown() {
        this.currentPiece.y += 1;
        if (this.isPieceColliding(this.currentPiece)) {
            this.currentPiece.y -= 1;
            return false;
        }
        return true;
    }

    rotatePiece() {
        const originalShape = this.currentPiece.shape;
        this.currentPiece.shape = this.rotateCW(this.currentPiece.shape);

        if (this.isPieceColliding(this.currentPiece)) {
            this.currentPiece.shape = originalShape;
        } else {
            soundManager.playRotateSound();
        }
    }

    rotateCW(shape) {
        const newShape = [];
        for (let i = 0; i < shape[0].length; i++) {
            const row = [];
            for (let j = shape.length - 1; j >= 0; j--) {
                row.push(shape[j][i]);
            }
            newShape.push(row);
        }
        return newShape;
    }

    isPieceColliding(piece) {
        for (let y = 0; y < piece.shape.length; y++) {
            for (let x = 0; x < piece.shape[y].length; x++) {
                if (piece.shape[y][x]) {
                    const gridX = piece.x + x;
                    const gridY = piece.y + y;

                    if (gridX < 0 || gridX >= GRID_WIDTH || gridY >= GRID_HEIGHT) {
                        return true;
                    }

                    if (gridY >= 0 && this.grid[gridY][gridX]) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    lockPiece() {
        const piece = this.currentPiece;
        for (let y = 0; y < piece.shape.length; y++) {
            for (let x = 0; x < piece.shape[y].length; x++) {
                if (piece.shape[y][x]) {
                    const gridX = piece.x + x;
                    const gridY = piece.y + y;
                    if (gridY >= 0) {
                        this.grid[gridY][gridX] = piece.color;
                    }
                }
            }
        }
        soundManager.playDropSound();
    }

    clearLines() {
        const linesToClear = [];
        for (let y = GRID_HEIGHT - 1; y >= 0; y--) {
            if (this.grid[y].every(cell => cell !== 0)) {
                linesToClear.push(y);
            }
        }

        if (linesToClear.length > 0) {
            soundManager.playClearSound();
            linesToClear.forEach(lineIndex => {
                this.grid.splice(lineIndex, 1);
                this.grid.unshift(Array(GRID_WIDTH).fill(0));
            });

            const linesCount = linesToClear.length;
            this.linesCleared += linesCount;
            soundManager.playScoreSound();

            // 计算积分
            const lineScores = [0, 100, 300, 500, 800];
            const points = lineScores[linesCount] * DIFFICULTY_SETTINGS[this.difficulty].scoreMultiplier;
            this.score += points;

            // 升级逻辑
            const newLevel = Math.floor(this.linesCleared / 10) + 1;
            if (newLevel > this.level) {
                this.level = newLevel;
                this.gameSpeed = Math.max(100, DIFFICULTY_SETTINGS[this.difficulty].initialSpeed - 
                    (this.level - 1) * DIFFICULTY_SETTINGS[this.difficulty].speedIncrease);
                soundManager.playLevelUpSound();
            }

            this.updateUI();
        }
    }

    endGame() {
        this.gameActive = false;
        soundManager.playGameOverSound();
        this.saveScore();
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalLevel').textContent = this.level;
        document.getElementById('gameOverModal').classList.remove('hidden');
    }

    saveScore() {
        const key = `leaderboard_${this.difficulty}`;
        let scores = JSON.parse(localStorage.getItem(key) || '[]');
        scores.push({
            score: this.score,
            level: this.level,
            date: new Date().toLocaleDateString('zh-CN')
        });
        scores.sort((a, b) => b.score - a.score);
        scores = scores.slice(0, 10); // 只保留前10名
        localStorage.setItem(key, JSON.stringify(scores));
    }



    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('lines').textContent = this.linesCleared;
    }

    draw() {
        // 清空主画布
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 绘制网格
        this.drawGrid();

        // 绘制已落地的方块
        this.drawLockedPieces();

        // 绘制当前方块
        if (this.currentPiece) {
            this.drawPiece(this.currentPiece);
        }

        // 绘制暂停提示
        if (this.gamePaused) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 30px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('暂停', this.canvas.width / 2, this.canvas.height / 2);
        }

        // 绘制下一个方块
        this.drawNextPiece();
    }

    drawGrid() {
        this.ctx.strokeStyle = '#222';
        this.ctx.lineWidth = 1;
        for (let x = 0; x <= GRID_WIDTH; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * CELL_SIZE, 0);
            this.ctx.lineTo(x * CELL_SIZE, this.canvas.height);
            this.ctx.stroke();
        }
        for (let y = 0; y <= GRID_HEIGHT; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * CELL_SIZE);
            this.ctx.lineTo(this.canvas.width, y * CELL_SIZE);
            this.ctx.stroke();
        }
    }

    drawLockedPieces() {
        for (let y = 0; y < this.grid.length; y++) {
            for (let x = 0; x < this.grid[y].length; x++) {
                if (this.grid[y][x]) {
                    this.drawCell(x, y, this.grid[y][x]);
                }
            }
        }
    }

    drawPiece(piece) {
        for (let y = 0; y < piece.shape.length; y++) {
            for (let x = 0; x < piece.shape[y].length; x++) {
                if (piece.shape[y][x]) {
                    this.drawCell(piece.x + x, piece.y + y, piece.color);
                }
            }
        }
    }

    drawCell(x, y, color) {
        const padding = 1;
        this.ctx.fillStyle = color;
        this.ctx.fillRect(
            x * CELL_SIZE + padding,
            y * CELL_SIZE + padding,
            CELL_SIZE - 2 * padding,
            CELL_SIZE - 2 * padding
        );
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(
            x * CELL_SIZE + padding,
            y * CELL_SIZE + padding,
            CELL_SIZE - 2 * padding,
            CELL_SIZE - 2 * padding
        );
    }

    drawNextPiece() {
        if (!this.nextPiece) return;

        this.nextPieceCtx.fillStyle = '#f0f0f0';
        this.nextPieceCtx.fillRect(0, 0, this.nextPieceCanvas.width, this.nextPieceCanvas.height);

        const piece = this.nextPiece;
        const cellSize = 30;
        const offsetX = (120 - piece.shape[0].length * cellSize) / 2;
        const offsetY = (120 - piece.shape.length * cellSize) / 2;

        for (let y = 0; y < piece.shape.length; y++) {
            for (let x = 0; x < piece.shape[y].length; x++) {
                if (piece.shape[y][x]) {
                    const px = offsetX + x * cellSize;
                    const py = offsetY + y * cellSize;
                    this.nextPieceCtx.fillStyle = piece.color;
                    this.nextPieceCtx.fillRect(px, py, cellSize - 2, cellSize - 2);
                    this.nextPieceCtx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
                    this.nextPieceCtx.strokeRect(px, py, cellSize - 2, cellSize - 2);
                }
            }
        }
    }
}

// ========== 初始化 ==========
let game;
document.addEventListener('DOMContentLoaded', () => {
    game = new TetrisGame();
    soundManager.soundEnabled = document.getElementById('soundToggle').checked;
});
