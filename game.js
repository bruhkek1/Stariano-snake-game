// Game Configuration
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const gameOverOverlay = document.getElementById('game-over-overlay');
const finalScoreElement = document.getElementById('final-score');

const livesElement = document.getElementById('lives');
const shieldsElement = document.getElementById('shields');

const gridSize = 20;
const tileCount = canvas.width / gridSize;

let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let lives = 1;
let shields = 0;
let currentLevel = 1;

let snake = [{x: 10, y: 10}];
let food = {x: 5, y: 5};
let superFood = null;
let dx = 0;
let dy = 0;
let gameSpeed = 150; // Slower starting speed
let gameLoopTimeout;
let particles = [];
let memes = [];

// Asset Preloader
const memeImages = {};
const MEME_IMAGE_FILES = ['2.png', '3.png', '4.png', 'image.png']; 

function preloadMemeImages() {
    MEME_IMAGE_FILES.forEach(filename => {
        const img = new Image();
        img.src = `assets/memes/${filename}`;
        img.onload = () => {
            memeImages[filename] = img;
        };
        img.onerror = () => {
            console.warn(`Failed to load meme image: ${filename}`);
        };
    });
}

const MEME_ITEMS = [
    { text: "👁️👄👁️", type: 'text' },
    { text: "SKIBIDI", type: 'text' },
    { text: "SHEESH!", type: 'text' },
    { text: "L + RATIO", type: 'text' },
    { text: "SUS!", type: 'text' },
    { text: "RIZZ", type: 'text' },
    { text: "POG!", type: 'text' },
    { text: "NO CAP", type: 'text' },
    { text: "BRUH...", type: 'text' },
    { text: "🤡", type: 'text' },
    { text: "🔥", type: 'text' },
    { text: "💀", type: 'text' },
    { text: "💯", type: 'text' },
    { text: "🗿", type: 'text' },
    { text: "💅", type: 'text' },
    { text: "Bruh Moment", type: 'text' },
    { text: "Emotional Damage!", type: 'text' },
    { text: "STANKY LEG", type: 'text' },
    { text: "GIGACHAD", type: 'text' },
    { image: '2.png', type: 'image' },
    { image: '3.png', type: 'image' },
    { image: '4.png', type: 'image' },
    { image: 'image.png', type: 'image' }
];

const MEME_ICONS = ["😂", "🤣", "🤪", "🥳", "🤯", "🥵", "🥴", "💩", "👻", "👽", "🤖"];

class Meme {
    constructor() {
        const rand = Math.random();
        if (rand < 0.5) {
            const item = MEME_ITEMS[Math.floor(Math.random() * MEME_ITEMS.length)];
            if (item.type === 'image') {
                this.imageName = item.image;
                this.type = 'image';
            } else {
                this.text = item.text;
                this.type = 'text';
            }
        } else {
            this.text = MEME_ICONS[Math.floor(Math.random() * MEME_ICONS.length)];
            this.type = 'icon';
        }
        
        this.side = Math.floor(Math.random() * 4); 
        this.life = 1.5;
        this.speed = 1.5 + Math.random() * 3;
        
        if (this.side === 0) { this.x = Math.random() * canvas.width; this.y = -40; }
        else if (this.side === 1) { this.x = canvas.width + 40; this.y = Math.random() * canvas.height; }
        else if (this.side === 2) { this.x = Math.random() * canvas.width; this.y = canvas.height + 40; }
        else { this.x = -40; this.y = Math.random() * canvas.height; }
    }

    update() {
        if (this.side === 0) this.y += this.speed;
        else if (this.side === 1) this.x -= this.speed;
        else if (this.side === 2) this.y -= this.speed;
        else this.x += this.speed;
        
        this.life -= 0.015;
    }

    draw() {
        ctx.globalAlpha = Math.min(this.life, 1.0);
        if (this.type === 'text') {
            ctx.font = "bold 24px Arial";
            ctx.fillText(this.text, this.x, this.y);
        } else if (this.type === 'icon') {
            ctx.font = "40px Arial";
            ctx.fillText(this.text, this.x, this.y);
        } else if (this.type === 'image') {
            const img = memeImages[this.imageName];
            if (img) {
                const size = 40 + (this.life * 20); 
                ctx.drawImage(img, this.x - size/2, this.y - size/2, size, size);
            }
        }
        ctx.globalAlpha = 1.0;
    }
}

let audioCtx = null;
let musicInterval = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    if (audioCtx.state === 'running' && !musicInterval) {
        playBackgroundMusic();
    }
}

function playSound(type) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (type === 'eat') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'super') {
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(660, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1320, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.2);
    } else if (type === 'die') {
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(300, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.5);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.5);
    } else if (type === 'shield') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1760, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.2);
    } else if (type === 'meme') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(200, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.2);
    }
}

function playBackgroundMusic() {
    if (!audioCtx || musicInterval) return;
    const notes = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25];
    let noteIndex = 0;
    musicInterval = setInterval(() => {
        if (dx === 0 && dy === 0 || audioCtx.state !== 'running') return;
        const currentNote = {n: notes[noteIndex % notes.length], d: 0.4, v: 0.1};
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(currentNote.n, audioCtx.currentTime);
        gain.gain.setValueAtTime(currentNote.v * 0.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + currentNote.d);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + currentNote.d);
        noteIndex++;
    }, 450);
}

function stopMusic() {
    if (musicInterval) {
        clearInterval(musicInterval);
        musicInterval = null;
    }
}

function main() {
    if (didGameEnd()) {
        handleCollision();
        return;
    }

    if (didGameEnd()) {
        handleCollision();
        return;
    }

    gameLoopTimeout = setTimeout(function onTick() {
        clearCanvas();
        updateParticles();
        drawParticles();
        updateMemes();
        drawMemes();
        drawFood();
        drawSuperFood();
        advanceSnake();
        drawSnake();
        main();
    }, gameSpeed);
}

function clearCanvas() {
    ctx.fillStyle = "#05010a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawSnake() {
    snake.forEach((part, index) => {
        ctx.fillStyle = index === 0 ? "#e0b0ff" : "#9370db"; 
        ctx.fillRect(part.x * gridSize, part.y * gridSize, gridSize - 2, gridSize - 2);
    });
}

function advanceSnake() {
    const head = {x: snake[0].x + dx, y: snake[0].y + dy};
    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreElement.innerHTML = score;

        if (score > 0 && score % 100 === 0) {
            levelUp();
        }

        if (score > 0 && score % 30 === 0) {
            shields++;
            if (shieldsElement) shieldsElement.innerHTML = shields;
            playSound('shield');
            createParticles(head.x * gridSize, head.y * gridSize, '#00ffff');
            memes.push(new Meme());
            playSound('meme');
        }
        if (gameSpeed > 60) gameSpeed += 1; // Much slower speed increase
        playSound('eat');
        createParticles(food.x * gridSize, food.y * gridSize, '#ff77ff');
        createFood();
    } 
    else if (superFood && head.x === superFood.x && head.y === superFood.y) {
        score += 50;
        scoreElement.innerHTML = score;
        gameSpeed = Math.max(60, gameSpeed - 2); // Less aggressive superfood speed up
        playSound('super');
        createParticles(superFood.x * gridSize, superFood.y * gridSize, '#ffff00');
        superFood = null;
    }
    else {
        snake.pop();
    }

    if (superFood && Date.now() > superFood.expiry) {
        superFood = null;
    }
}

function didGameEnd() {
    if (snake[0].x < 0 || snake[0].x >= tileCount || snake[0].y < 0 || snake[0].y >= tileCount) {
        return true;
    }
    for (let i = 4; i < snake.length; i++) {
        if (snake[i].x === snake[0].x && snake[i].y === snake[0].y) return true;
    }
    return false;
}

function handleCollision() {
    if (shields > 0) {
        shields--;
        if (shieldsElement) shieldsElement.innerHTML = shields;
        playSound('shield');
        createParticles(snake[0].x * gridSize, snake[0].y * gridSize, '#00ffff');
        snake = [{x: 10, y: 10}]; // Reset to center
        dx = 0; dy = 0; // STOP MOVEMENT
        main();
    } else {
        lives--;
        if (lives <= 0) {
            endGame();
        } else {
            snake = [{x: 10, y: 10}]; // Reset to center
            dx = 0; dy = 0; // STOP MOVEMENT
            if (livesElement) livesElement.innerHTML = lives;
            playSound('die');
            main();
        }
    }
}

function createFood() {
    let newX, newY;
    let collision;
    let attempts = 0;
    do {
        attempts++;
        collision = false;
        newX = Math.floor(Math.random() * tileCount);
        newY = Math.floor(Math.random() * tileCount);
        for (let part of snake) {
            if (part.x === newX && part.y === newY) {
                collision = true;
                break;
            }
        }
        if (attempts > 100) break; // Safety break
    } while (collision);
    
    food.x = newX;
    food.y = newY;
    
    if (Math.random() < 0.1 && !superFood) {
        superFood = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount),
            expiry: Date.now() + 5000
        };
    }
}

function drawFood() {
    ctx.fillStyle = "#ff77ff";
    ctx.shadowBlur = 10;
    ctx.shadowColor = "#ff77ff";
    ctx.fillRect(food.x * gridSize, food.y * gridSize, gridSize - 2, gridSize - 2);
    ctx.shadowBlur = 0;
}

function drawSuperFood() {
    if (!superFood) return;
    ctx.fillStyle = "#ffff00";
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ffff00";
    ctx.fillRect(superFood.x * gridSize, superFood.y * gridSize, gridSize - 2, gridSize - 2);
    ctx.shadowBlur = 0;
}

function createParticles(x, y, color) {
    for (let i = 0; i < 10; i++) {
        particles.push({
            x: x + gridSize/2,
            y: y + gridSize/2,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4,
            life: 1.0,
            color: color
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.05;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function drawParticles() {
    particles.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 3, 3);
    });
    ctx.globalAlpha = 1.0;
}

function updateMemes() {
    for (let i = memes.length - 1; i >= 0; i--) {
        memes[i].update();
        if (memes[i].life <= 0) memes.splice(i, 1);
    }
}

function drawMemes() {
    memes.forEach(m => m.draw());
}

function endGame() {
    playSound('die');
    stopMusic();
    gameOverOverlay.style.display = 'block';
    finalScoreElement.innerHTML = score;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        if (highScoreElement) highScoreElement.innerHTML = highScore;
    }
}

function levelUp() {
    currentLevel++;
    gameSpeed = Math.max(40, gameSpeed - 10); 
    
    const container = document.getElementById('game-container');
    const canvasEl = document.getElementById('gameCanvas');
    
    if (container) container.classList.add('level-up');
    if (canvasEl) canvasEl.classList.add('level-up');
    
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    playSound('super');
    createParticles(canvas.width/2, canvas.height/2, '#ffffff');

    setTimeout(() => {
        if (container) container.classList.remove('level-up');
        if (canvasEl) canvasEl.classList.remove('level-up');
    }, 1000);

    console.log(`Level Up! Now at Level ${currentLevel}`);
}

function resetGame() {
    score = 0;
    currentLevel = 1;
    scoreElement.innerHTML = score;
    lives = 1;
    shields = 0;
    if (livesElement) livesElement.innerHTML = lives;
    if (shieldsElement) shieldsElement.innerHTML = shields;
    gameSpeed = 100;
    snake = [{x: 10, y: 10}];
    dx = 0;
    dy = 0;
    superFood = null;
    particles = [];
    memes = [];
    gameOverOverlay.style.display = 'none';
    createFood();
    initAudio();
    playBackgroundMusic();
    main();
}

document.addEventListener('keydown', changeDirection);

function changeDirection(event) {
    initAudio(); 
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    
    const LEFT_KEY = 37;
    const RIGHT_KEY = 39;
    const UP_KEY = 38;
    const DOWN_KEY = 40;

    const keyPressed = event.keyCode;
    const goingUp = dy === -1;
    const goingDown = dy === 1;
    const goingRight = dx === 1;
    const goingLeft = dx === -1;

    if (keyPressed === LEFT_KEY && !goingRight) { dx = -1; dy = 0; }
    if (keyPressed === UP_KEY && !goingDown) { dx = 0; dy = -1; }
    if (keyPressed === RIGHT_KEY && !goingLeft) { dx = 1; dy = 0; }
    if (keyPressed === DOWN_KEY && !goingUp) { dx = 0; dy = 1; }
}

// Start the game
preloadMemeImages();
createFood();
main();

function handleMobileInput(direction) {
    initAudio(); 
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

    const goingUp = dy === -1;
    const goingDown = dy === 1;
    const goingRight = dx === 1;
    const goingLeft = dx === -1;

    if (direction === 'left' && !goingRight) { dx = -1; dy = 0; }
    if (direction === 'up' && !goingDown) { dx = 0; dy = -1; }
    if (direction === 'right' && !goingLeft) { dx = 1; dy = 0; }
    if (direction === 'down' && !goingUp) { dx = 0; dy = 1; }
}