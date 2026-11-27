const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const scoreLabel = document.getElementById("score");
const bestLabel = document.getElementById("best-score");
const colors = ["#1e90ff", "#00b140", "#fc4c02", "#fedd00"];
const center = { x: canvas.width / 2, y: canvas.height / 2 };
const assets = {};
const imagePaths = {
  main: "source/Assets/main.png",
  circle: "source/Assets/circle.png",
  player: "source/Assets/player.png",
  replay: "source/Assets/replay.png"
};
let circles;
let player;
let targetIndex;
let score;
let clicks;
let colorIndex;
let shrinking;
let phase;
let best = Number(localStorage.getItem("circle-rusher-best")) || 0;
let animationFrame;

for (const [name, path] of Object.entries(imagePaths)) {
  assets[name] = new Image();
  assets[name].src = path;
}

function resetGame() {
  circles = Array.from({ length: 12 }, (_, index) => ({
    index, base: 0, radius: 0, theta: 0, angle: 0, speed: 1,
    rotating: true, complete: false
  }));
  player = { radius: 30, theta: 0, speed: 5, direction: 1, rotating: true, alive: true };
  targetIndex = Math.floor(Math.random() * circles.length);
  score = 0;
  clicks = 0;
  colorIndex = 3;
  shrinking = true;
  phase = "home";
  scoreLabel.textContent = "0";
  bestLabel.textContent = best;
  draw();
}

function drawImage(name, x, y, width, height) {
  const image = assets[name];
  if (image && image.complete && image.naturalWidth) {
    context.drawImage(image, x - width / 2, y - height / 2, width, height);
  }
}

function draw() {
  context.fillStyle = "#141414";
  context.fillRect(0, 0, canvas.width, canvas.height);

  if (phase === "home") {
    context.textAlign = "center";
    context.fillStyle = "#fff";
    context.font = "56px Qest, sans-serif";
    context.fillText("Circle", center.x, 170);
    context.fillText("Rush", center.x, 235);
    drawImage("main", center.x, center.y, 25, 25);
    context.font = "18px Arial, sans-serif";
    context.fillStyle = "#ddd";
    context.fillText("Tap To Play", center.x, 450);
  } else {
    drawImage("main", center.x, center.y, 25, 25);

    for (const circle of circles) {
      if (circle.radius <= 0) continue;
      const x = Math.cos(circle.angle) * circle.radius + center.x;
      const y = Math.sin(circle.angle) * circle.radius + center.y;
      drawImage("circle", x, y, 16, 16);
      if (circle.index === targetIndex) {
        context.beginPath();
        context.fillStyle = colors[colorIndex];
        context.arc(x, y, 8, 0, Math.PI * 2);
        context.fill();
      }
    }

    const playerAngle = player.theta * Math.PI / 180;
    const playerX = Math.cos(playerAngle) * player.radius + center.x;
    const playerY = Math.sin(playerAngle) * player.radius + center.y;
    drawImage("player", playerX, playerY, 10, 10);

    context.textAlign = "center";
    context.fillStyle = "#fff";
    context.font = "28px Neuropol, sans-serif";
    context.fillText(String(score), center.x, 60);

    if (phase === "over") {
      context.fillStyle = "rgba(0,0,0,.76)";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#fff";
      context.font = "30px Arial, sans-serif";
      context.fillText("Game Over", center.x, 220);
      context.font = "22px Arial, sans-serif";
      context.fillText(`Score: ${score}`, center.x, 265);
      drawImage("replay", center.x, 335, 36, 36);
      context.font = "16px Arial, sans-serif";
      context.fillText("Tap to play again", center.x, 390);
    }
  }

  context.strokeStyle = "#fff";
  context.lineWidth = 8;
  context.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
}

function update() {
  if (phase !== "playing") return;

  for (const circle of circles) {
    if (!circle.complete) {
      circle.radius = Math.min(120, circle.radius + 5);
      if (circle.radius === 120) {
        circle.theta = Math.min(30, circle.theta + 1);
        circle.complete = circle.theta === 30;
      }
      circle.angle = (circle.base + circle.index * circle.theta) * Math.PI / 180;
    } else {
      circle.radius += shrinking ? -1 : 1;
      circle.radius = Math.max(90, Math.min(120, circle.radius));
      if (circle.rotating && (circle.radius === 90 || circle.radius === 120)) {
        if (Math.abs(circle.base) > 30) {
          circle.base = 0;
          circle.rotating = false;
        }
        circle.base += circle.speed;
        circle.angle += circle.speed * Math.PI / 180;
      }
    }
  }

  if (player.rotating) {
    player.theta = (player.theta + 2) % 360;
  } else {
    player.radius += player.direction * player.speed;
    if (player.radius <= 30) {
      player.radius = 30;
      player.direction *= -1;
      player.rotating = true;
    }
  }

  const angle = player.theta * Math.PI / 180;
  const px = Math.cos(angle) * player.radius + center.x;
  const py = Math.sin(angle) * player.radius + center.y;
  if (px < 0 || px > canvas.width || py < 0 || py > canvas.height) {
    phase = "over";
    if (score > best) {
      best = score;
      localStorage.setItem("circle-rusher-best", String(best));
      bestLabel.textContent = best;
    }
  } else {
    for (const circle of circles) {
      if (!circle.complete) continue;
      const cx = Math.cos(circle.angle) * circle.radius + center.x;
      const cy = Math.sin(circle.angle) * circle.radius + center.y;
      if (Math.hypot(px - cx, py - cy) < 13 && circle.index === targetIndex) {
        score += 1;
        scoreLabel.textContent = score;
        targetIndex = Math.floor(Math.random() * circles.length);
        player.direction *= -1;
        break;
      }
    }
  }
}

function loop() {
  update();
  draw();
  animationFrame = requestAnimationFrame(loop);
}

function handlePress(event) {
  event.preventDefault();
  if (phase === "home" || phase === "over") {
    resetGame();
    phase = "playing";
    return;
  }
  clicks += 1;
  player.rotating = false;
  if (clicks % 5 === 0) {
    colorIndex = (colorIndex + 1) % colors.length;
    const direction = Math.random() < .5 ? -1 : 1;
    circles.forEach((circle) => {
      circle.speed *= -direction;
      circle.rotating = true;
    });
  }
}

canvas.addEventListener("pointerdown", handlePress);
document.getElementById("restart").addEventListener("click", () => {
  resetGame();
  phase = "playing";
});
window.addEventListener("pagehide", () => cancelAnimationFrame(animationFrame));
resetGame();
loop();
