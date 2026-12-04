const WIDTH = 288;
const HEIGHT = 512;
const TILE_Y = 100;
const TILE_WIDTH = 20;
const TILE_HEIGHT = 60;
const TILE_GAP = 10;
const STEP = 8;
const colors = ["#ff0000", "#00b140", "#1e90ff", "#fc4c02", "#fedd00", "#9b26b6"];
const deathColors = ["#1e90ff", "#fc4c02", "#fedd00", "#9b26b6", "#ff0000", "#00b140"];

const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");
const scoreLabel = document.getElementById("score");
const bestLabel = document.getElementById("best-score");
const finalScore = document.getElementById("final-score");
const finalBest = document.getElementById("final-best");
const menuOverlay = document.getElementById("menu-overlay");
const resultOverlay = document.getElementById("result-overlay");
const message = document.getElementById("game-message");
const skullImage = new Image();
skullImage.src = "assets/skull.png";

const tiles = Array.from({ length: 8 }, (_, index) => {
  const x = index * TILE_WIDTH + (index + 2) * TILE_GAP + 9;
  return [
    { index, row: 1, x, y: TILE_Y, color: "#ffffff", target: false, deadly: false },
    { index, row: 2, x, y: HEIGHT - Math.floor(1.5 * TILE_Y), color: "#ffffff", target: false, deadly: false }
  ];
}).flat();

let state = "menu";
let score = 0;
let bestScore = 0;
let colorIndex = 0;
let deathColorIndex = 0;
let clickCount = 0;
let targetTile = null;
let deadlyTiles = [];
let projectiles = [];
let particles = [];
let lastSpawnedScore = 0;
let previousFrame = 0;
let player;

function resetTiles() {
  for (const tile of tiles) {
    tile.color = "#ffffff";
    tile.target = false;
    tile.deadly = false;
  }
  targetTile = null;
  deadlyTiles = [];
  projectiles = [];
  particles = [];
  lastSpawnedScore = 0;
}

function setMove(x, y, index) {
  if (!player.canMove) return;
  const dx = x - player.x;
  const dy = y - player.y;
  const distance = Math.hypot(dx, dy) || 1;
  player.dx = dx / distance;
  player.dy = dy / distance;
  player.canMove = false;
  player.index = index;
  player.pathIndex = -1;
}

function resetPlayer() {
  player = {
    x: WIDTH + 10,
    y: HEIGHT / 2 - 100,
    radius: 10,
    dx: 0,
    dy: 0,
    canMove: true,
    tileType: null,
    index: null,
    firstTile: false,
    pathIndex: -1,
    pathDirection: 1,
    pathCounter: 0,
    shadowRadius: 20,
    shadowDirection: 1,
    shadowCounter: 0
  };
  player.pathX = 0;
  player.pathY = 0;
  player.pathTile = null;
  player.pathPoints = [];
  setMove(159, HEIGHT - Math.floor(1.5 * TILE_Y), 4);
}

function startGame() {
  score = 0;
  scoreLabel.textContent = "0";
  resetTiles();
  resetPlayer();
  state = "playing";
  menuOverlay.hidden = true;
  resultOverlay.hidden = true;
  message.textContent = "Click or press Space to dash toward the moving guide. Land on the target tile to score.";
  canvas.focus();
}

function returnToMenu() {
  resetTiles();
  state = "menu";
  menuOverlay.hidden = false;
  resultOverlay.hidden = true;
  message.textContent = "Click or press Space to dash toward the moving guide. Land on the target tile to score.";
  draw();
}

function finishRun() {
  if (state === "dying" || state === "gameover") return;
  state = "dying";
  for (let index = 0; index < 24; index += 1) {
    particles.push(createParticle(player.x, player.y));
  }
  message.textContent = "Run over. Try again to beat your best score.";
}

function showResults() {
  state = "gameover";
  bestScore = Math.max(bestScore, score);
  bestLabel.textContent = String(bestScore);
  finalScore.textContent = String(score);
  finalBest.textContent = String(bestScore);
  resultOverlay.hidden = false;
}

function makeTargetTile() {
  for (const tile of tiles) {
    if (!tile.deadly) {
      tile.color = "#ffffff";
      tile.target = false;
    }
  }
  const targetRow = player.tileType === 1 ? 2 : 1;
  const available = tiles.filter((tile) => tile.row === targetRow && !tile.deadly);
  if (!available.length) return null;
  const target = available[Math.floor(Math.random() * available.length)];
  target.color = colors[colorIndex];
  target.target = true;
  targetTile = target;
  return target;
}

function makeDeadlyTile() {
  for (const tile of deadlyTiles) tile.color = deathColors[deathColorIndex];
  const deadlyRow = player.tileType === 1 ? 2 : 1;
  const available = tiles.filter((tile) => tile.row === deadlyRow && !tile.deadly && !tile.target);
  if (!available.length) return;
  const tile = available[Math.floor(Math.random() * available.length)];
  tile.color = deathColors[deathColorIndex];
  tile.deadly = true;
  deadlyTiles.push(tile);
}

function getPathTile() {
  if (player.tileType === null) return null;
  const index = player.pathIndex;
  const targetRow = player.tileType === 1 ? 2 : 1;
  return tiles.find((tile) => tile.row === targetRow && tile.index === index) || null;
}

function updatePath() {
  if (!player.canMove || !player.firstTile) return;
  if (player.pathIndex === -1) {
    player.pathIndex = player.index;
    updatePathTarget();
  }
  player.pathCounter += 1;
  if (player.pathCounter % 10 === 0) {
    player.pathIndex += player.pathDirection;
    if (player.pathIndex > 7) {
      player.pathIndex = 6;
      player.pathDirection = -1;
    } else if (player.pathIndex < 0) {
      player.pathIndex = 1;
      player.pathDirection = 1;
    }
    updatePathTarget();
  }
}

function updatePathTarget() {
  const tile = getPathTile();
  if (!tile) return;
  player.pathTile = tile;
  player.pathX = tile.x + TILE_WIDTH / 2;
  player.pathY = player.tileType === 1 ? HEIGHT - Math.floor(1.5 * TILE_Y) : TILE_Y + TILE_HEIGHT;
  const dx = player.pathX - player.x;
  const dy = player.pathY - player.y;
  const angle = Math.atan2(dy, dx);
  player.pathPoints = Array.from({ length: 5 }, (_, index) => ({
    x: player.x + Math.cos(angle) * 10 * index,
    y: player.y + Math.sin(angle) * 10 * index,
    radius: 5 - index
  }));
}

function dash() {
  if (state !== "playing") return;
  if (player.canMove && player.pathTile) {
    setMove(player.pathX, player.pathY, player.pathIndex);
  }
  clickCount += 1;
  if (clickCount % 5 === 0) {
    colorIndex = (colorIndex + 1) % colors.length;
    deathColorIndex = (deathColorIndex + 1) % deathColors.length;
    for (const tile of deadlyTiles) tile.color = deathColors[deathColorIndex];
  }
}

function createParticle(x, y) {
  return {
    x,
    y,
    size: 4 + Math.random() * 3,
    vx: (Math.floor(Math.random() * 6) - 3) * 2,
    vy: (Math.floor(Math.random() * 6) - 3) * 2,
    age: 0,
    life: 40
  };
}

function spawnSkull() {
  const fromLeft = Math.random() < 0.5;
  projectiles.push({
    x: fromLeft ? -5 : WIDTH + 5,
    y: 200 + Math.floor(Math.random() * (HEIGHT - 390)),
    direction: fromLeft ? 1 : -1,
    angle: 0,
    spin: fromLeft ? -2 : 2
  });
  lastSpawnedScore = score;
}

function collideWithTile() {
  const tile = tiles.find((candidate) =>
    player.x + player.radius > candidate.x &&
    player.x - player.radius < candidate.x + TILE_WIDTH &&
    player.y + player.radius > candidate.y &&
    player.y - player.radius < candidate.y + TILE_HEIGHT
  );
  if (!tile) return;

  player.x = tile.x + TILE_WIDTH / 2;
  player.y = tile.row === 1 ? tile.y + TILE_HEIGHT + player.radius + 1 : HEIGHT - Math.floor(1.5 * TILE_Y) - player.radius;
  player.dx = 0;
  player.dy = 0;
  player.canMove = true;
  player.tileType = tile.row;
  player.firstTile = true;
  player.shadowRadius = 20;

  if (tile.deadly) {
    finishRun();
    return;
  }
  if (!targetTile) {
    makeTargetTile();
    makeDeadlyTile();
    return;
  }
  if (tile.target) {
    score += 1;
    scoreLabel.textContent = String(score);
    for (let index = 0; index < 10; index += 1) {
      particles.push(createParticle(player.x, player.y));
    }
    const cleared = deadlyTiles.pop();
    if (cleared) {
      cleared.color = "#ffffff";
      cleared.deadly = false;
    }
    makeTargetTile();
  } else {
    for (let index = 0; index < 10; index += 1) {
      particles.push(createParticle(player.x, player.y));
    }
    makeTargetTile();
    makeDeadlyTile();
  }
}

function update(delta) {
  const frames = Math.min(delta, 0.04) * 60;
  if (state === "dying") {
    updateParticles(frames);
    if (!particles.length) showResults();
    return;
  }
  if (state !== "playing") return;

  player.shadowCounter += frames;
  if (Math.floor(player.shadowCounter / 5) > Math.floor((player.shadowCounter - frames) / 5)) {
    player.shadowRadius += player.shadowDirection;
    if (player.shadowRadius >= 25 || player.shadowRadius <= 16) player.shadowDirection *= -1;
  }
  updatePath();

  if (!player.canMove) {
    player.x += player.dx * STEP * frames;
    player.y += player.dy * STEP * frames;
    collideWithTile();
  }

  updateProjectiles(frames);
  if (state === "playing" && projectiles.some((projectile) => Math.hypot(projectile.x - player.x, projectile.y - player.y) < 18)) {
    finishRun();
  }
  updateParticles(frames);

  if (score > 0 && score % 3 === 0 && lastSpawnedScore !== score) spawnSkull();
}

function updateProjectiles(frames) {
  projectiles = projectiles.filter((projectile) => {
    projectile.x += projectile.direction * frames;
    projectile.angle += projectile.spin * frames;
    return projectile.x > -20 && projectile.x < WIDTH + 20;
  });
}

function updateParticles(frames) {
  particles = particles.filter((particle) => {
    particle.age += frames;
    particle.x += particle.vx * frames;
    particle.y += particle.vy * frames;
    particle.size -= 0.1 * frames;
    return particle.age <= particle.life && particle.size > 0;
  });
}

function drawTile(tile) {
  context.fillStyle = "#0c0c0c";
  context.fillRect(tile.x + 3, tile.y + 3, TILE_WIDTH, TILE_HEIGHT);
  if (tile.target) {
    context.shadowColor = tile.color;
    context.shadowBlur = 12;
  }
  context.fillStyle = tile.color;
  context.fillRect(tile.x, tile.y, TILE_WIDTH, TILE_HEIGHT);
  context.shadowBlur = 0;
  if (tile.deadly) {
    if (skullImage.complete && skullImage.naturalWidth) {
      context.drawImage(skullImage, tile.x + 2.5, tile.y + 22.5, 15, 15);
    } else {
      context.font = "14px sans-serif";
      context.textAlign = "center";
      context.fillStyle = "#fff";
      context.fillText("☠", tile.x + TILE_WIDTH / 2, tile.y + 38);
    }
  }
}

function drawPlayer() {
  if (player.canMove && player.firstTile && player.pathPoints.length) {
    player.pathPoints.forEach((point) => {
      context.beginPath();
      context.fillStyle = colors[colorIndex];
      context.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
      context.fill();
    });
  }
  context.beginPath();
  context.fillStyle = "#0c0c0c";
  context.arc(player.x, player.y, player.shadowRadius, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.fillStyle = colors[colorIndex];
  context.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.fillStyle = "#ffffff";
  context.arc(player.x, player.y, 6, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.fillStyle = "#000000";
  context.arc(player.x, player.y, 3, 0, Math.PI * 2);
  context.fill();
}

function drawProjectiles() {
  for (const projectile of projectiles) {
    context.save();
    context.translate(projectile.x, projectile.y);
    context.rotate(projectile.angle * Math.PI / 180);
    context.beginPath();
    context.fillStyle = deathColors[deathColorIndex];
    context.arc(0, 0, 9, 0, Math.PI * 2);
    context.fill();
    if (skullImage.complete && skullImage.naturalWidth) {
      context.drawImage(skullImage, -7.5, -7.5, 15, 15);
    } else {
      context.fillStyle = "#fff";
      context.font = "12px sans-serif";
      context.textAlign = "center";
      context.fillText("☠", 0, 4);
    }
    context.restore();
  }
}

function drawParticles() {
  for (const particle of particles) {
    context.fillStyle = colors[colorIndex];
    context.fillRect(particle.x, particle.y, Math.max(1, particle.size), Math.max(1, particle.size));
  }
}

function draw() {
  context.fillStyle = "#202020";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  for (const tile of tiles) drawTile(tile);
  if (player) drawPlayer();
  drawProjectiles();
  drawParticles();
  context.strokeStyle = "#ffffff";
  context.lineWidth = 5;
  context.beginPath();
  context.roundRect(2.5, 2.5, WIDTH - 5, HEIGHT - 5, 10);
  context.stroke();
}

function frame(timestamp) {
  const delta = previousFrame ? (timestamp - previousFrame) / 1000 : 1 / 60;
  previousFrame = timestamp;
  update(delta);
  draw();
  requestAnimationFrame(frame);
}

document.getElementById("start-game").addEventListener("click", startGame);
document.getElementById("replay-game").addEventListener("click", startGame);
document.getElementById("home-game").addEventListener("click", returnToMenu);
canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  canvas.focus();
  dash();
});
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" && event.code !== "Enter") return;
  if (event.target instanceof HTMLButtonElement) return;
  event.preventDefault();
  if (state === "menu") startGame();
  else if (state === "gameover") startGame();
  else dash();
});

bestLabel.textContent = String(bestScore);
resetTiles();
resetPlayer();
requestAnimationFrame(frame);
