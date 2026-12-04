const games = [
  {
    id: "circle-rusher",
    name: "Circle Rusher",
    icon: "◉",
    category: "Arcade",
    tags: ["arcade", "quick"],
    href: "games/circle-rusher/index.html",
    image: "",
    description: "Hop between orbiting circles and keep your run alive."
  },
  {
    id: "clicker-game",
    name: "Clicker Game",
    icon: "🪙",
    category: "Quick play",
    tags: ["arcade", "quick"],
    href: "games/clicker-game/index.html",
    image: "",
    description: "Tap for coins, buy upgrades, and grow your Coin Empire."
  },
  {
    id: "snake-game",
    name: "Snake Game",
    icon: "🐍",
    category: "Arcade",
    tags: ["arcade", "quick"],
    href: "games/snake-game/index.html",
    image: "",
    description: "Eat the food, grow your snake, and beat your high score."
  },
  {
    id: "memory-puzzle",
    name: "Memory Puzzle",
    icon: "🍓",
    category: "Puzzles",
    tags: ["puzzle"],
    href: "games/memory-puzzle/index.html",
    image: "games/memory-puzzle/source/Assets/bg.jpg",
    description: "Match all the fruit cards and uncover the fruit facts."
  },
  {
    id: "minesweeper",
    name: "Minesweeper",
    icon: "💣",
    category: "Puzzles",
    tags: ["puzzle"],
    href: "games/minesweeper/index.html",
    image: "",
    description: "Flag the mines and reveal every safe square."
  },
  {
    id: "tetris",
    name: "Tetris",
    icon: "🧱",
    category: "Arcade",
    tags: ["arcade"],
    href: "games/tetris/index.html",
    image: "",
    description: "Rotate and stack the falling blocks to clear rows."
  },
  {
    id: "picture-puzzle",
    name: "Picture Puzzle",
    icon: "🧩",
    category: "Puzzles",
    tags: ["puzzle"],
    href: "games/picture-puzzle/index.html",
    image: "games/picture-puzzle/source/images/nature_resized.png",
    description: "Slide each picture back into place and beat your move count."
  },
  {
    id: "wordle",
    name: "Wordle",
    icon: "🟩",
    category: "Puzzles",
    tags: ["puzzle", "quick"],
    href: "games/wordle/index.html",
    image: "",
    description: "Guess the hidden word in four, five, or six letters."
  },
  {
    id: "hyper-tile",
    name: "Hyper Tile",
    icon: "🔷",
    category: "Arcade",
    tags: ["arcade", "quick"],
    href: "games/hyper-tile/index.html",
    image: "",
    description: "Dash between tiles, hit the glowing target, and dodge hazards. Sound-free."
  },
  {
    id: "connected",
    name: "Connected",
    icon: "🔵",
    category: "Arcade",
    tags: ["arcade", "quick"],
    href: "games/connected/index.html",
    image: "",
    description: "Reverse the orbiting balls, collect coins, and dodge incoming tiles."
  }
];

const grid = document.getElementById("game-grid");
const searchInput = document.getElementById("game-search");
const emptyState = document.getElementById("empty-state");
let activeFilter = "all";

function renderGames() {
  const query = searchInput.value.trim().toLowerCase();
  const visibleGames = games.filter((game) => {
    const matchesText = `${game.name} ${game.description} ${game.category}`.toLowerCase().includes(query);
    const matchesFilter = activeFilter === "all" || game.tags.includes(activeFilter);
    return matchesText && matchesFilter;
  });

  grid.innerHTML = visibleGames.map((game) => `
    <div class="col-12 col-sm-6 col-lg-4">
      <article class="game-card">
        <div class="game-art" style="--card-color:${cardColor(game.id)}">
          <span class="game-label">${game.category}</span>
          ${game.image
            ? `<img class="game-thumbnail" src="${game.image}" alt="" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false">`
            : ""}
          <span class="game-emoji"${game.image ? " hidden" : ""} aria-hidden="true">${game.icon}</span>
        </div>
        <div class="game-card-body">
          <h3>${game.name}</h3>
          <p>${game.description}</p>
          <div class="game-card-footer">
            <span class="game-tag">✦ &nbsp;Original game</span>
            <a class="btn btn-card-play" href="${game.href}" aria-label="Play ${game.name}">Play now&nbsp; →</a>
          </div>
        </div>
      </article>
    </div>`).join("");
  emptyState.classList.toggle("d-none", visibleGames.length !== 0);
}

function cardColor(id) {
  const colors = {
    "circle-rusher": "linear-gradient(145deg,#38334f,#202437)",
    "clicker-game": "linear-gradient(145deg,#654332,#29243a)",
    "snake-game": "linear-gradient(145deg,#32645c,#233744)",
    "memory-puzzle": "linear-gradient(145deg,#537c63,#253b36)",
    minesweeper: "linear-gradient(145deg,#5b4b55,#343547)",
    tetris: "linear-gradient(145deg,#365784,#292c4b)",
    "picture-puzzle": "linear-gradient(145deg,#426786,#2b344e)",
    wordle: "linear-gradient(145deg,#477a4f,#253b36)",
    "hyper-tile": "linear-gradient(145deg,#276c8f,#202b45)",
    connected: "linear-gradient(145deg,#3468a8,#20263f)"
  };
  return colors[id];
}

searchInput.addEventListener("input", renderGames);
document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.toggle("active", chip === button));
    renderGames();
  });
});

renderGames();
