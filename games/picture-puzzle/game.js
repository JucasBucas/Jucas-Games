const boardElement = document.getElementById("board");
const themeSelect = document.getElementById("theme");
const movesLabel = document.getElementById("moves");
const timeLabel = document.getElementById("time");
const preview = document.getElementById("preview");
const wonPanel = document.getElementById("won");
const themes = ["car", "rain", "superhero", "universe", "nature", "night"];
let theme = "car";
let tiles = [];
let moves = 0;
let seconds = 0;
let started = false;
let timer = null;
let previewTimer = null;
let clapTimer = null;

function isSolved() {
  return tiles.every((tile, index) => tile === (index + 1) % 16);
}

function makeNewPuzzle() {
  clearInterval(timer);
  clearTimeout(previewTimer);
  clearInterval(clapTimer);
  preview.classList.add("d-none");
  wonPanel.classList.add("d-none");
  tiles = Array.from({ length: 15 }, (_, index) => index + 1).concat(0);
  let previousBlank = -1;
  for (let count = 0; count < 140; count += 1) {
    const blank = tiles.indexOf(0);
    const options = [blank - 4, blank + 4];
    if (blank % 4 > 0) options.push(blank - 1);
    if (blank % 4 < 3) options.push(blank + 1);
    const available = options.filter((position) => position >= 0 && position < 16 && position !== previousBlank);
    const next = available[Math.floor(Math.random() * available.length)];
    [tiles[blank], tiles[next]] = [tiles[next], tiles[blank]];
    previousBlank = blank;
  }
  moves = 0;
  seconds = 0;
  started = false;
  movesLabel.textContent = "0";
  timeLabel.textContent = "00:00:00";
  renderBoard();
}

function renderBoard() {
  boardElement.innerHTML = "";
  tiles.forEach((tile, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `picture-tile${tile === 0 ? " empty" : ""}`;
    button.setAttribute("aria-label", tile ? `Picture piece ${tile}` : "Empty space");
    const image = document.createElement("img");
    image.src = tile
      ? `source/images/${theme}/img${tile}.png`
      : "source/icons/white_bg.png";
    image.alt = "";
    button.appendChild(image);
    button.addEventListener("click", () => moveTile(index));
    boardElement.appendChild(button);
  });
}

function startClock() {
  if (started) return;
  started = true;
  timer = setInterval(() => {
    seconds += 1;
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    timeLabel.textContent = [hours, minutes, remainder].map((value) => String(value).padStart(2, "0")).join(":");
  }, 1000);
}

function moveTile(position) {
  if (isSolved()) return;
  const blank = tiles.indexOf(0);
  const sameRow = Math.floor(position / 4) === Math.floor(blank / 4);
  const adjacent = Math.abs(position - blank) === 4 || (sameRow && Math.abs(position - blank) === 1);
  if (!adjacent) return;
  startClock();
  [tiles[position], tiles[blank]] = [tiles[blank], tiles[position]];
  moves += 1;
  movesLabel.textContent = moves;
  renderBoard();
  if (isSolved()) finishPuzzle();
}

function finishPuzzle() {
  clearInterval(timer);
  document.getElementById("won-moves").textContent = moves;
  wonPanel.classList.remove("d-none");
  const frame = document.getElementById("clap-frame");
  let frameIndex = 0;
  clapTimer = setInterval(() => {
    frameIndex = (frameIndex + 1) % 4;
    frame.src = `source/images/claps/frame_${frameIndex}.png`;
  }, 100);
}

function showHint() {
  document.getElementById("preview-image").src = `source/images/${theme}_resized.png`;
  preview.classList.remove("d-none");
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => preview.classList.add("d-none"), 1000);
}

function moveBlank(direction) {
  const blank = tiles.indexOf(0);
  const destination = {
    ArrowUp: blank - 4,
    ArrowDown: blank + 4,
    ArrowLeft: blank - 1,
    ArrowRight: blank + 1
  }[direction];
  if (destination < 0 || destination >= 16) return;
  if ((direction === "ArrowLeft" || direction === "ArrowRight")
      && Math.floor(destination / 4) !== Math.floor(blank / 4)) return;
  moveTile(destination);
}

function onKeyDown(event) {
  if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
  if (event.target instanceof HTMLSelectElement) return;
  event.preventDefault();
  moveBlank(event.key);
}

document.getElementById("restart").addEventListener("click", makeNewPuzzle);
document.getElementById("new-after-win").addEventListener("click", makeNewPuzzle);
document.getElementById("hint").addEventListener("click", showHint);
themeSelect.addEventListener("change", () => {
  theme = themes.includes(themeSelect.value) ? themeSelect.value : themes[0];
  makeNewPuzzle();
});
document.addEventListener("keydown", onKeyDown);
window.addEventListener("pagehide", () => {
  clearInterval(timer);
  clearTimeout(previewTimer);
  clearInterval(clapTimer);
});
makeNewPuzzle();
