const WIDTH = 288;
const HEIGHT = 512;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;
const ORBIT_RADIUS = 70;
const BALL_RADIUS = 6;
const colors = ["#9b26b6", "#00b140", "#1e90ff", "#fc4c02", "#fedd00", "#ff0000"];

const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");
const scoreLabel = document.getElementById("score");
const bestLabel = document.getElementById("best-score");
const finalScore = document.getElementById("final-score");
const newBestLabel = document.getElementById("new-best");
const menuOverlay = document.getElementById("menu-overlay");
const resultOverlay = document.getElementById("result-overlay");
const message = document.getElementById("game-message");

let state = "menu";
let difficulty = "easy";
let score = 0;
let bestScore = 0;
let colorIndex = 0;
let clickCount = 0;
let balls = [];
let coins = [];
let obstacles = [];
let particles = [];
let nextCoinAt = 850;
let nextObstacleAt = 2000;
let lastFrame = 0;
let menuTime = 0;
let newBest = false;
let runBestScore = 0;

function makeBall(angle) {
  return { angle, direction: -2, trail: [], step: 0, x: CENTER_X, y: CENTER_Y };
}

function startGame(mode = difficulty) {
  difficulty = mode;
  runBestScore = bestScore;
  score = 0;
  scoreLabel.textContent = "0";
  balls = [makeBall(90)];
  if (difficulty === "hard") balls.push(makeBall(270));
  coins = [];
  obstacles = [];
  particles = [];
  nextCoinAt = 850;
  nextObstacleAt = 2000;
  state = "playing";
  menuOverlay.hidden = true;
  resultOverlay.hidden = true;
  message.textContent = "Click or press Space to reverse direction. Collect coins and avoid the incoming tiles.";
  canvas.focus();
}

function returnToMenu() {
  state = "menu";
  balls = [];
  coins = [];
  obstacles = [];
  particles = [];
  menuOverlay.hidden = false;
  resultOverlay.hidden = true;
  message.textContent = "Choose a mode. Click or press Space to reverse the orbiting balls; collect the coins and avoid the tiles.";
}

function getBallPosition(ball) {
  const radians = ball.angle * Math.PI / 180;
  return {
    x: CENTER_X + ORBIT_RADIUS * Math.cos(radians),
    y: CENTER_Y + ORBIT_RADIUS * Math.sin(radians)
  };
}

function spawnCoin() {
  coins.push({
    x: WIDTH + 20,
    y: CENTER_Y - ORBIT_RADIUS + Math.random() * ORBIT_RADIUS * 2,
    size: 15
  });
}

function spawnObstacle() {
  const y = [CENTER_Y - 80, CENTER_Y, CENTER_Y + 80][Math.floor(Math.random() * 3)];
  const type = 1 + Math.floor(Math.random() * 3);
  obstacles.push({
    x: WIDTH + 10,
    y,
    width: type === 2 ? 20 : 50,
    height: type === 2 ? 50 : 20,
    angle: 0,
    rotationSpeed: type === 3 ? 2 : 0
  });
}

function spawnParticles(x, y, color, count) {
  for (let index = 0; index < count; index += 1) {
    particles.push({
      x,
      y,
      color,
      size: 4 + Math.random() * 3,
      vx: (Math.floor(Math.random() * 6) - 3) * 2,
      vy: (Math.floor(Math.random() * 6) - 3) * 2,
      age: 0
    });
  }
}

function endGame(ball) {
  if (state !== "playing") return;
  newBest = score > runBestScore;
  bestScore = Math.max(bestScore, score);
  bestLabel.textContent = String(bestScore);
  spawnParticles(ball.x, ball.y, colors[colorIndex], 30);
  state = "dying";
  message.textContent = "Run over. Try again to beat your best score.";
}

function circleHitsRect(ball, rect) {
  const closestX = Math.max(rect.left, Math.min(ball.x, rect.right));
  const closestY = Math.max(rect.top, Math.min(ball.y, rect.bottom));
  const dx = ball.x - closestX;
  const dy = ball.y - closestY;
  return dx * dx + dy * dy <= BALL_RADIUS * BALL_RADIUS;
}

function obstacleBounds(obstacle) {
  const radians = obstacle.angle * Math.PI / 180;
  const width = Math.abs(obstacle.width * Math.cos(radians)) + Math.abs(obstacle.height * Math.sin(radians));
  const height = Math.abs(obstacle.width * Math.sin(radians)) + Math.abs(obstacle.height * Math.cos(radians));
  return {
    left: obstacle.x - width / 2,
    right: obstacle.x + width / 2,
    top: obstacle.y - height / 2,
    bottom: obstacle.y + height / 2
  };
}

function scoreCoin(coin) {
  score += 1;
  scoreLabel.textContent = String(score);
  bestScore = Math.max(bestScore, score);
  bestLabel.textContent = String(bestScore);
  spawnParticles(coin.x + coin.size / 2, coin.y + coin.size / 2, colors[colorIndex], 10);
}

function update(delta) {
  const frames = Math.min(delta, 0.05) * 90;
  if (state === "menu") {
    menuTime += delta * 120;
    return;
  }
  if (state === "dying") {
    updateParticles(frames);
    if (!particles.length) showResults();
    return;
  }
  if (state !== "playing") return;

  const elapsed = performance.now() - gameStartedAt;
  if (elapsed >= nextCoinAt) {
    spawnCoin();
    nextCoinAt += 2000;
  }
  if (elapsed >= nextObstacleAt) {
    spawnObstacle();
    nextObstacleAt += 2000;
  }

  for (const ball of balls) {
    ball.angle += ball.direction * frames;
    const position = getBallPosition(ball);
    ball.x = position.x;
    ball.y = position.y;
    ball.step += frames;
    if (Math.floor(ball.step / 5) > Math.floor((ball.step - frames) / 5)) {
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 5) ball.trail.shift();
    }
  }

  for (const coin of coins) coin.x -= frames;
  for (const obstacle of obstacles) {
    obstacle.x -= frames;
    obstacle.angle += obstacle.rotationSpeed * frames;
  }

  for (const ball of balls) {
    const coin = coins.find((candidate) =>
      circleHitsRect(ball, {
        left: candidate.x,
        right: candidate.x + candidate.size,
        top: candidate.y,
        bottom: candidate.y + candidate.size
      })
    );
    if (coin) {
      coins.splice(coins.indexOf(coin), 1);
      scoreCoin(coin);
    }

    const obstacle = obstacles.find((candidate) => circleHitsRect(ball, obstacleBounds(candidate)));
    if (obstacle) {
      endGame(ball);
      break;
    }
  }

  coins = coins.filter((coin) => coin.x > -20);
  obstacles = obstacles.filter((obstacle) => obstacle.x + 55 > 0);
  updateParticles(frames);
}

function updateParticles(frames) {
  particles = particles.filter((particle) => {
    particle.age += frames;
    particle.x += particle.vx * frames;
    particle.y += particle.vy * frames;
    particle.size -= .1 * frames;
    return particle.age < 40 && particle.size > 0;
  });
}

function showResults() {
  state = "gameover";
  finalScore.textContent = String(score);
  newBestLabel.hidden = !newBest;
  resultOverlay.hidden = false;
}

function reverseDirection() {
  if (state !== "playing") return;
  balls.forEach((ball) => {
    ball.direction *= -1;
  });
  clickCount += 1;
  if (clickCount % 5 === 0) colorIndex = (colorIndex + 1) % colors.length;
}

function drawOrbit() {
  context.beginPath();
  context.arc(CENTER_X, CENTER_Y, 80, 0, Math.PI * 2);
  context.strokeStyle = "#050505";
  context.lineWidth = 20;
  context.stroke();
}

function drawBall(ball, color) {
  for (let index = 0; index < ball.trail.length; index += 1) {
    const point = ball.trail[index];
    context.beginPath();
    context.arc(point.x, point.y, index < 3 ? 1 : 2, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
  }
  context.beginPath();
  context.arc(ball.x, ball.y, 7, 0, Math.PI * 2);
  context.fillStyle = "#ffffff";
  context.fill();
  context.beginPath();
  context.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
}

function drawCoin(coin) {
  context.fillStyle = "#c8c8c8";
  context.fillRect(coin.x + 1, coin.y + 1, coin.size, coin.size);
  context.fillStyle = colors[colorIndex];
  context.fillRect(coin.x, coin.y, coin.size, coin.size);
  context.beginPath();
  context.arc(coin.x + coin.size / 2, coin.y + coin.size / 2, 2, 0, Math.PI * 2);
  context.fillStyle = "#ffffff";
  context.fill();
}

function drawObstacle(obstacle) {
  context.save();
  context.translate(obstacle.x, obstacle.y);
  context.rotate(obstacle.angle * Math.PI / 180);
  context.beginPath();
  context.roundRect(-obstacle.width / 2, -obstacle.height / 2, obstacle.width, obstacle.height, 8);
  context.fillStyle = "#ffffff";
  context.fill();
  context.restore();
}

function drawParticles() {
  for (const particle of particles) {
    context.fillStyle = particle.color;
    context.fillRect(particle.x, particle.y, Math.max(1, particle.size), Math.max(1, particle.size));
  }
}

function draw() {
  context.fillStyle = "#191919";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  drawOrbit();

  if (state === "menu") {
    const first = getBallPosition({ angle: menuTime });
    const second = getBallPosition({ angle: menuTime + 180 });
    drawBall({ ...first, trail: [] }, colors[colorIndex]);
    drawBall({ ...second, trail: [] }, colors[colorIndex]);
  } else {
    coins.forEach(drawCoin);
    obstacles.forEach(drawObstacle);
    balls.forEach((ball) => drawBall(ball, colors[colorIndex]));
  }
  drawParticles();

  context.strokeStyle = "#1e90ff";
  context.lineWidth = 5;
  context.beginPath();
  context.roundRect(2.5, 2.5, WIDTH - 5, HEIGHT - 5, 10);
  context.stroke();
}

function frame(timestamp) {
  const delta = lastFrame ? (timestamp - lastFrame) / 1000 : 1 / 60;
  lastFrame = timestamp;
  update(delta);
  draw();
  requestAnimationFrame(frame);
}

let gameStartedAt = 0;
function beginMode(mode) {
  gameStartedAt = performance.now();
  startGame(mode);
}

document.getElementById("easy-mode").addEventListener("click", () => beginMode("easy"));
document.getElementById("hard-mode").addEventListener("click", () => beginMode("hard"));
document.getElementById("replay-game").addEventListener("click", () => beginMode(difficulty));
document.getElementById("home-game").addEventListener("click", returnToMenu);
canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  canvas.focus();
  reverseDirection();
});
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" && event.code !== "Enter") return;
  if (event.target instanceof HTMLButtonElement) return;
  event.preventDefault();
  if (state === "menu") beginMode("easy");
  else if (state === "gameover") beginMode(difficulty);
  else reverseDirection();
});

bestLabel.textContent = String(bestScore);
requestAnimationFrame(frame);
