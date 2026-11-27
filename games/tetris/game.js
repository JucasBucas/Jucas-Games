const COLS = 15;
const ROWS = 19;
const CELL = 20;
const boardCanvas = document.getElementById("board");
const boardContext = boardCanvas.getContext("2d");
const nextCanvas = document.getElementById("next-piece");
const nextContext = nextCanvas.getContext("2d");
const scoreLabel = document.getElementById("score");
const levelLabel = document.getElementById("level");
const message = document.getElementById("message");
const FIGURES = {
  I: [[1, 5, 9, 13], [4, 5, 6, 7]],
  Z: [[4, 5, 9, 10], [2, 6, 5, 9]],
  S: [[6, 7, 9, 10], [1, 5, 6, 10]],
  L: [[1, 2, 5, 9], [0, 4, 5, 6], [1, 5, 9, 8], [4, 5, 6, 10]],
  J: [[1, 2, 6, 10], [5, 6, 7, 9], [2, 6, 10, 11], [3, 5, 6, 7]],
  T: [[1, 4, 5, 6], [1, 4, 5, 9], [4, 5, 6, 9], [1, 5, 6, 9]],
  O: [[1, 2, 5, 6]]
};
const TYPES = Object.keys(FIGURES);
const blocks = Array.from({ length: 4 }, (_, index) => {
  const image = new Image();
  image.src = `source/Assets/${index + 1}.png`;
  return image;
});
let board;
let current;
let next;
let score;
let level;
let paused;
let gameOver;
let timer;

function makePiece() {
  const type = TYPES[Math.floor(Math.random() * TYPES.length)];
  return {
    type,
    x: 5,
    y: 0,
    color: Math.floor(Math.random() * blocks.length) + 1,
    rotation: 0
  };
}

function cellsFor(piece, x = piece.x, y = piece.y, rotation = piece.rotation) {
  return FIGURES[piece.type][rotation].map((cell) => ({
    x: x + cell % 4,
    y: y + Math.floor(cell / 4)
  }));
}

function intersects(piece, x = piece.x, y = piece.y, rotation = piece.rotation) {
  return cellsFor(piece, x, y, rotation).some((cell) =>
    cell.x < 0 || cell.x >= COLS || cell.y >= ROWS
    || (cell.y >= 0 && board[cell.y][cell.x] !== 0)
  );
}

function resetGame() {
  clearInterval(timer);
  board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  current = makePiece();
  next = makePiece();
  score = 0;
  level = 1;
  paused = false;
  gameOver = false;
  message.textContent = "";
  updateHud();
  startTimer();
  draw();
}

function startTimer() {
  clearInterval(timer);
  const framesPerDrop = Math.max(1, Math.floor(24 / (level * 2)));
  timer = setInterval(() => {
    if (!paused && !gameOver) moveDown();
  }, framesPerDrop * 1000 / 24);
}

function updateHud() {
  scoreLabel.textContent = score;
  levelLabel.textContent = level;
}

function lockPiece() {
  cellsFor(current).forEach(({ x, y }) => {
    if (y >= 0) board[y][x] = current.color;
  });
  let lines = 0;
  board = board.filter((row) => {
    if (row.every(Boolean)) {
      lines += 1;
      return false;
    }
    return true;
  });
  while (board.length < ROWS) board.unshift(Array(COLS).fill(0));
  score += lines;
  const newLevel = Math.floor(score / 10) + 1;
  current = next;
  next = makePiece();
  if (intersects(current)) {
    gameOver = true;
    message.textContent = "Game over — press R or Restart to play again.";
  }
  if (newLevel !== level) {
    level = newLevel;
    startTimer();
  }
  updateHud();
}

function moveDown() {
  if (!intersects(current, current.x, current.y + 1)) current.y += 1;
  else lockPiece();
  draw();
}

function moveSide(direction) {
  if (!intersects(current, current.x + direction, current.y)) {
    current.x += direction;
    draw();
  }
}

function rotatePiece() {
  const orientationCount = FIGURES[current.type].length;
  const rotation = (current.rotation + 1) % orientationCount;
  if (!intersects(current, current.x, current.y, rotation)) {
    current.rotation = rotation;
    draw();
  }
}

function hardDrop() {
  while (!intersects(current, current.x, current.y + 1)) current.y += 1;
  lockPiece();
  draw();
}

function drawCell(context, x, y, color, size = CELL) {
  const image = blocks[color - 1];
  if (image && image.complete && image.naturalWidth) {
    context.drawImage(image, x * size, y * size, size, size);
  } else {
    context.fillStyle = ["#fc5b7a", "#1f194c", "#e7e7e7", "#3793d9"][color - 1];
    context.fillRect(x * size, y * size, size, size);
  }
  context.strokeStyle = "rgba(255,255,255,.8)";
  context.lineWidth = 1;
  context.strokeRect(x * size + .5, y * size + .5, size - 1, size - 1);
}

function draw() {
  boardContext.fillStyle = "#15181d";
  boardContext.fillRect(0, 0, boardCanvas.width, boardCanvas.height);
  board.forEach((row, y) => row.forEach((color, x) => {
    if (color) drawCell(boardContext, x, y, color);
  }));
  if (current) cellsFor(current).forEach(({ x, y }) => {
    if (y >= 0) drawCell(boardContext, x, y, current.color);
  });
  if (paused || gameOver) {
    boardContext.fillStyle = "rgba(0,0,0,.72)";
    boardContext.fillRect(0, 0, boardCanvas.width, boardCanvas.height);
    boardContext.fillStyle = "#fff";
    boardContext.textAlign = "center";
    boardContext.font = "bold 22px Arial";
    boardContext.fillText(gameOver ? "Game Over" : "Paused", boardCanvas.width / 2, boardCanvas.height / 2);
  }
  drawNext();
}

function drawNext() {
  nextContext.fillStyle = "#1f194c";
  nextContext.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  cellsFor({ ...next, x: 0, y: 0 }).forEach(({ x, y }) => {
    drawCell(nextContext, x + 2, y + 1, next.color, 18);
  });
}

function onKeyDown(event) {
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "arrowdown", "arrowup", " "].includes(key)) event.preventDefault();
  if (key === "r") {
    resetGame();
    return;
  }
  if (key === "p") {
    if (!gameOver) {
      paused = !paused;
      message.textContent = paused ? "Paused" : "";
      draw();
    }
    return;
  }
  if (paused || gameOver) return;
  if (key === "arrowleft") moveSide(-1);
  else if (key === "arrowright") moveSide(1);
  else if (key === "arrowup") rotatePiece();
  else if (key === "arrowdown") moveDown();
  else if (key === " ") hardDrop();
}

document.addEventListener("keydown", onKeyDown);
document.getElementById("pause").addEventListener("click", () => {
  if (!gameOver) {
    paused = !paused;
    message.textContent = paused ? "Paused" : "";
    draw();
  }
});
document.getElementById("restart").addEventListener("click", resetGame);
document.querySelectorAll("[data-key]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.key === " ") hardDrop();
    else if (button.dataset.key === "ArrowLeft") moveSide(-1);
    else if (button.dataset.key === "ArrowRight") moveSide(1);
    else if (button.dataset.key === "ArrowDown") moveDown();
    else rotatePiece();
  });
});
window.addEventListener("pagehide", () => clearInterval(timer));
resetGame();
