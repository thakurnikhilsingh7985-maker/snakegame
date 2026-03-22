const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('highScore');
const overlay = document.getElementById('gameOverlay');
const overlayTitle = document.getElementById('overlayTitle');
const finalScoreElement = document.getElementById('finalScore');
const restartBtn = document.getElementById('restartBtn');


const GRID_SIZE = 20;
const TILE_COUNT = canvas.width / GRID_SIZE;

let snake = [];
let food = { x: 5, y: 5 };
let dx = 0;
let dy = 0;
let score = 0;
let highScore = localStorage.getItem('neonSnakeHighScore') || 0;
let gameLoop;
let isGameOver = false;
let isStarted = false;

// Web Audio API Context
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new AudioContext();
    }
}

function playEatSound() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
}

function playGameOverSound() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.5);
    
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.5);
}

highScoreElement.textContent = highScore;

function initGame() {
    initAudio(); // Initialize audio on user gesture
    snake = [
        { x: 10, y: 10 },
        { x: 10, y: 11 },
        { x: 10, y: 12 }
    ];
    dx = 0;
    dy = -1; // Moving up initially
    score = 0;
    scoreElement.textContent = score;
    isGameOver = false;
    isStarted = true;
    overlay.classList.remove('active');
    
    placeFood();
    if (gameLoop) clearTimeout(gameLoop);
    tick();
}

function showStartScreen() {
    overlay.classList.add('active');
    overlay.classList.add('start');
    overlayTitle.textContent = 'READY?';
    finalScoreElement.parentElement.style.display = 'none';
    restartBtn.textContent = 'START GAME';
}

function gameOver() {
    playGameOverSound();
    isGameOver = true;
    isStarted = false;
    clearTimeout(gameLoop);
    
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('neonSnakeHighScore', highScore);
        highScoreElement.textContent = highScore;
    }
    
    overlay.classList.remove('start');
    overlayTitle.textContent = 'GAME OVER';
    finalScoreElement.parentElement.style.display = 'block';
    finalScoreElement.textContent = score;
    restartBtn.textContent = 'TRY AGAIN';
    overlay.classList.add('active');
}

function tick() {
    if (isGameOver) return;
    
    setTimeout(() => {
        moveSnake();
        checkCollision();
        draw();
        tick();
    }, 180 - Math.min(score, 80)); // Slowed down speed
}

function moveSnake() {
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };
    snake.unshift(head);
    
    // Check food collision
    if (head.x === food.x && head.y === food.y) {
        playEatSound();
        score += 10;
        scoreElement.textContent = score;
        placeFood();
    } else {
        snake.pop(); // Remove tail if no food eaten
    }
}

function checkCollision() {
    const head = snake[0];
    
    // Wall collision
    if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        gameOver();
        return;
    }
    
    // Self collision (start checking from index 1, as 0 is head)
    for (let i = 1; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            gameOver();
            return;
        }
    }
}

function placeFood() {
    let newFoodPos;
    let safe = false;
    
    while (!safe) {
        newFoodPos = {
            x: Math.floor(Math.random() * TILE_COUNT),
            y: Math.floor(Math.random() * TILE_COUNT)
        };
        
        safe = true;
        for (let segment of snake) {
            if (segment.x === newFoodPos.x && segment.y === newFoodPos.y) {
                safe = false;
                break;
            }
        }
    }
    
    food = newFoodPos;
}

function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= canvas.width; i += GRID_SIZE) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
    }
    
    // Draw food
    ctx.fillStyle = '#ff3366';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ff3366';
    ctx.beginPath();
    ctx.roundRect(
        food.x * GRID_SIZE + 2, 
        food.y * GRID_SIZE + 2, 
        GRID_SIZE - 4, 
        GRID_SIZE - 4, 
        4
    );
    ctx.fill();
    ctx.shadowBlur = 0; // Reset shadow
    
    // Draw snake
    snake.forEach((segment, index) => {
        if (index === 0) {
            ctx.fillStyle = '#ffffff'; // Head
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#00ff88';
        } else {
            ctx.fillStyle = '#00ff88'; // Body
            ctx.shadowBlur = Math.max(0, 10 - index); // Fading glow towards tail
            ctx.shadowColor = '#00ff88';
        }
        
        ctx.beginPath();
        ctx.roundRect(
            segment.x * GRID_SIZE + 1, 
            segment.y * GRID_SIZE + 1, 
            GRID_SIZE - 2, 
            GRID_SIZE - 2, 
            6
        );
        ctx.fill();
    });
    
    ctx.shadowBlur = 0;
}

// Input Handling
function changeDirection(newDx, newDy) {
    // Prevent 180 degree turns
    if (dx !== 0 && newDx === -dx) return;
    if (dy !== 0 && newDy === -dy) return;
    
    dx = newDx;
    dy = newDy;
}

document.addEventListener('keydown', (e) => {
    // Prevent default scrolling for arrow keys
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].indexOf(e.key) > -1) {
        e.preventDefault();
    }
    
    if (!isStarted && e.key === 'Enter') {
        initGame();
        return;
    }
    
    if (!isStarted || isGameOver) return;
    
    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            changeDirection(0, -1);
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            changeDirection(0, 1);
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            changeDirection(-1, 0);
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            changeDirection(1, 0);
            break;
    }
});

restartBtn.addEventListener('click', initGame);

// Initial render
ctx.fillStyle = 'rgba(0,0,0,0.4)';
ctx.fillRect(0, 0, canvas.width, canvas.height);
showStartScreen();
