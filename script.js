// ==========================================
// 1. DOM ELEMENTS & CANVAS SETUP
// ==========================================
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d"); // 2D drawing context for the canvas

const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("highScore");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayMessage = document.getElementById("overlayMessage");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");
const touchButtons = document.querySelectorAll(".dpad-btn");

// ==========================================
// 2. GAME CONFIGURATION (GRID & SPEED)
// ==========================================
const GRID_SIZE = 20; // Each square cell is 20x20 pixels
const TILE_COUNT = canvas.width / GRID_SIZE; // 400 / 20 = 20x20 grid
const INITIAL_SPEED = 140; // Milliseconds between each game tick
const MIN_SPEED = 65; // Fastest possible speed (lower ms = faster)
const SPEED_STEP = 3; // Speeds up by 3ms each time food is eaten

// ==========================================
// 3. GAME STATE VARIABLES
// ==========================================
let snake = []; // Array of { x, y } grid coordinates
let direction = { x: 1, y: 0 }; // Current movement direction (starts moving Right)
let nextDirection = { x: 1, y: 0 }; // Queued direction for the next tick
let food = { x: 0, y: 0 }; // Current food { x, y } position
let score = 0;
let highScore = Number(localStorage.getItem("snakeHighScore")) || 0;
let speed = INITIAL_SPEED;
let gameLoopId = null; // Stores the setTimeout ID so we can pause or stop it
let isRunning = false;
let isPaused = false;
let isGameOver = false;

// Show saved high score immediately when the page loads
highScoreEl.textContent = highScore;

// ==========================================
// 4. INITIALIZATION & GAME LOOP
// ==========================================

/**
 * Resets all game variables to their starting values.
 */
function initGame() {
  // Start the snake with 3 segments near the center of the board
  snake = [
    { x: 10, y: 10 }, // Head
    { x: 9, y: 10 },  // Body
    { x: 8, y: 10 }   // Tail
  ];

  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  speed = INITIAL_SPEED;
  isGameOver = false;
  isPaused = false;

  scoreEl.textContent = score;
  pauseBtn.textContent = "Pause";
  pauseBtn.disabled = false;

  spawnFood();
  drawGame();
}

/**
 * Starts the game from the beginning.
 */
function startGame() {
  clearTimeout(gameLoopId);
  initGame();
  isRunning = true;
  overlay.classList.add("hidden");
  runGameLoop();
}

/**
 * Main game loop: updates state, draws frame, and schedules the next tick.
 */
function runGameLoop() {
  if (!isRunning || isPaused || isGameOver) return;

  updateGame();

  // Only draw and schedule the next tick if the game did not just end
  if (!isGameOver) {
    drawGame();
    gameLoopId = setTimeout(runGameLoop, speed);
  }
}

// ==========================================
// 5. CORE GAME LOGIC
// ==========================================

/**
 * Updates snake position, checks collisions, and handles eating food.
 */
function updateGame() {
  // Apply the queued direction at the start of this tick
  direction = nextDirection;

  // Calculate where the new head will be
  const newHead = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  // Stop immediately if the new head hits a wall or the snake's own body
  if (checkCollision(newHead)) {
    endGame();
    return;
  }

  moveSnake(newHead);
}

/**
 * Moves the snake forward by adding a new head.
 * If food is eaten, keeps the tail (grows); otherwise removes the tail.
 */
function moveSnake(newHead) {
  // Add new head to the front of the snake array
  snake.unshift(newHead);

  // Check if the snake's head landed on the food
  if (newHead.x === food.x && newHead.y === food.y) {
    score += 10;
    scoreEl.textContent = score;

    // Update high score if beaten
    if (score > highScore) {
      highScore = score;
      highScoreEl.textContent = highScore;
      localStorage.setItem("snakeHighScore", highScore);
    }

    // Slightly increase speed as score grows
    if (speed > MIN_SPEED) {
      speed = Math.max(MIN_SPEED, speed - SPEED_STEP);
    }

    spawnFood();
  } else {
    // Remove the last segment so the snake stays the same length
    snake.pop();
  }
}

/**
 * Spawns food at a random grid cell that is NOT occupied by the snake.
 */
function spawnFood() {
  let newFood;
  let onSnake = true;

  while (onSnake) {
    newFood = {
      x: Math.floor(Math.random() * TILE_COUNT),
      y: Math.floor(Math.random() * TILE_COUNT)
    };

    // Check if any snake segment matches this random position
    onSnake = snake.some(
      (segment) => segment.x === newFood.x && segment.y === newFood.y
    );
  }

  food = newFood;
}

/**
 * Returns true if the given { x, y } position hits a wall or the snake's body.
 */
function checkCollision(head) {
  // Wall collision check
  const hitWall =
    head.x < 0 ||
    head.x >= TILE_COUNT ||
    head.y < 0 ||
    head.y >= TILE_COUNT;

  if (hitWall) return true;

  // Self collision check
  const hitSelf = snake.some(
    (segment) => segment.x === head.x && segment.y === head.y
  );

  return hitSelf;
}

/**
 * Ends the game and displays the Game Over overlay with the final score.
 */
function endGame() {
  isGameOver = true;
  isRunning = false;
  clearTimeout(gameLoopId);
  pauseBtn.disabled = true;

  overlayTitle.textContent = "Game Over!";
  overlayMessage.textContent = `Final Score: ${score}`;
  startBtn.textContent = "Play Again";
  overlay.classList.remove("hidden");
}

// ==========================================
// 6. RENDERING (DRAWING ON CANVAS)
// ==========================================

/**
 * Clears the canvas and draws the background grid, food, and snake.
 */
function drawGame() {
  // Clear entire canvas
  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  drawFood();
  drawSnake();
}

/**
 * Draws subtle grid lines so the player can see each cell.
 */
function drawGrid() {
  ctx.strokeStyle = "rgba(148, 163, 184, 0.07)";
  ctx.lineWidth = 1;

  for (let i = 0; i <= TILE_COUNT; i++) {
    const pos = i * GRID_SIZE;

    // Vertical line
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, canvas.height);
    ctx.stroke();

    // Horizontal line
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos);
    ctx.stroke();
  }
}

/**
 * Draws the food as a bright glowing circle.
 */
function drawFood() {
  const centerX = food.x * GRID_SIZE + GRID_SIZE / 2;
  const centerY = food.y * GRID_SIZE + GRID_SIZE / 2;
  const radius = GRID_SIZE / 2 - 2;

  ctx.fillStyle = "#f43f5e";
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draws each segment of the snake. The head is a brighter green.
 */
function drawSnake() {
  snake.forEach((segment, index) => {
    // Head is index 0
    ctx.fillStyle = index === 0 ? "#34d399" : "#10b981";

    ctx.fillRect(
      segment.x * GRID_SIZE + 1,
      segment.y * GRID_SIZE + 1,
      GRID_SIZE - 2,
      GRID_SIZE - 2
    );
  });
}

// ==========================================
// 7. INPUT HANDLING & CONTROLS
// ==========================================

/**
 * Changes the snake's queued direction while preventing 180-degree reversals.
 */
function setDirection(newDir) {
  if (!isRunning || isPaused || isGameOver) return;

  // Prevent reversing directly into itself (e.g., Left while moving Right)
  const isOpposite =
    newDir.x === -direction.x && newDir.y === -direction.y;

  if (!isOpposite) {
    nextDirection = newDir;
  }
}

/**
 * Toggles between paused and resumed states.
 */
function togglePause() {
  if (!isRunning || isGameOver) return;

  isPaused = !isPaused;

  if (isPaused) {
    clearTimeout(gameLoopId);
    pauseBtn.textContent = "Resume";
    overlayTitle.textContent = "Paused";
    overlayMessage.textContent = "Press Space or click Resume to continue.";
    startBtn.textContent = "Resume";
    overlay.classList.remove("hidden");
  } else {
    pauseBtn.textContent = "Pause";
    overlay.classList.add("hidden");
    runGameLoop();
  }
}

// Keyboard controls: Arrow keys, W/A/S/D, and Spacebar
document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  // Prevent page scrolling when pressing Arrow keys or Spacebar
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
    event.preventDefault();
  }

  if (key === "arrowup" || key === "w") {
    setDirection({ x: 0, y: -1 });
  } else if (key === "arrowdown" || key === "s") {
    setDirection({ x: 0, y: 1 });
  } else if (key === "arrowleft" || key === "a") {
    setDirection({ x: -1, y: 0 });
  } else if (key === "arrowright" || key === "d") {
    setDirection({ x: 1, y: 0 });
  } else if (key === " ") {
    togglePause();
  }
});

// Button click listeners
startBtn.addEventListener("click", () => {
  if (isPaused) {
    togglePause();
  } else {
    startGame();
  }
});

pauseBtn.addEventListener("click", togglePause);
restartBtn.addEventListener("click", startGame);

// On-screen touch/direction buttons for mobile
touchButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const dir = btn.dataset.dir;
    if (dir === "UP") setDirection({ x: 0, y: -1 });
    if (dir === "DOWN") setDirection({ x: 0, y: 1 });
    if (dir === "LEFT") setDirection({ x: -1, y: 0 });
    if (dir === "RIGHT") setDirection({ x: 1, y: 0 });
  });
});

// Draw the initial board when the page first loads
initGame();
