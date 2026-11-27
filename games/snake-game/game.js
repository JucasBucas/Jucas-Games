const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const CELL = 50;
const CELLS = canvas.width / CELL;
const scoreLabel = document.getElementById("score");
const highLabel = document.getElementById("high-score");
const message = document.getElementById("message");
let snake;
let food;
let direction;
let score;
let highScore = Number(localStorage.getItem("snake-game-high-score")) || 0;
let paused;
let ended;
let timer;

function randomFood() {
  let position;
  do {
    position = { x: Math.floor(Math.random() * CELLS), y: Math.floor(Math.random() * CELLS) };
  } while (snake.some((segment) => segment.x === position.x && segment.y === position.y));
  return position;
}

function resetGame() {
  clearInterval(timer);
  snake = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }];
  direction = { x: 0, y: 1 };
  score = 0;
  paused = false;
  ended = false;
  food = randomFood();
  scoreLabel.textContent = "0";
  highLabel.textContent = highScore;
  message.textContent = "";
  timer = setInterval(nextTurn, 100);
  draw();
}

function nextTurn() {
  if (paused || ended) return;
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };
  const eating = head.x === food.x && head.y === food.y;
  const bodyToCheck = eating ? snake : snake.slice(0, -1);
  if (head.x < 0 || head.x >= CELLS || head.y < 0 || head.y >= CELLS
      || bodyToCheck.some((segment) => segment.x === head.x && segment.y === head.y)) {
    finishGame();
    return;
  }

  snake.unshift(head);
  if (eating) {
    score += 1;
    scoreLabel.textContent = score;
    if (score > highScore) {
      highScore = score;
      highLabel.textContent = highScore;
      localStorage.setItem("snake-game-high-score", String(highScore));
    }
    food = randomFood();
  } else {
    snake.pop();
  }
  draw();
}

function finishGame() {
  ended = true;
  clearInterval(timer);
  message.textContent = `GAME OVER — Score: ${score}`;
  draw();
}

function setDirection(name) {
  const moves = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  const next = moves[name];
  if (next && (next.x !== -direction.x || next.y !== -direction.y)) direction = next;
}

function draw() {
  context.fillStyle = "#1e1e1e";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#ff6347";
  context.beginPath();
  context.ellipse((food.x + .5) * CELL, (food.y + .5) * CELL, CELL * .38, CELL * .38, 0, 0, Math.PI * 2);
  context.fill();

  snake.forEach((segment, index) => {
    context.fillStyle = index === 0 ? "#6bff6b" : "#59df59";
    context.strokeStyle = "#00aa00";
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse((segment.x + .5) * CELL, (segment.y + .5) * CELL, CELL * .42, CELL * .42, 0, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  });

  if (paused || ended) {
    context.fillStyle = "rgba(0,0,0,.68)";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = ended ? "#ff4c4c" : "#fff";
    context.font = "bold 42px Arial";
    context.textAlign = "center";
    context.fillText(ended ? "GAME OVER" : "PAUSED", canvas.width / 2, canvas.height / 2);
  }
}

function onKeyDown(event) {
  const key = event.key.toLowerCase();
  const directions = {
    arrowup: "up", w: "up",
    arrowdown: "down", s: "down",
    arrowleft: "left", a: "left",
    arrowright: "right", d: "right"
  };
  if (directions[key]) {
    event.preventDefault();
    setDirection(directions[key]);
  } else if (key === "p" && !ended) {
    paused = !paused;
    message.textContent = paused ? "Paused — press P to continue." : "";
    draw();
  }
}

document.addEventListener("keydown", onKeyDown);
document.getElementById("restart").addEventListener("click", resetGame);
document.querySelectorAll("[data-direction]").forEach((button) => {
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    setDirection(button.dataset.direction);
  });
});
window.addEventListener("pagehide", () => clearInterval(timer));
resetGame();
