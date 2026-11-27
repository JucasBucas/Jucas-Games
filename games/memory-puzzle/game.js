const boardElement = document.getElementById("memory-board");
const clickLabel = document.getElementById("clicks");
const cardsLeftLabel = document.getElementById("cards-left");
const message = document.getElementById("game-message");
const infoPanel = document.getElementById("info-view");
const gameView = document.getElementById("game-view");
const factNames = document.getElementById("fruit-name");
const factDescription = document.getElementById("fruit-description");
let cards = [];
let firstCard = null;
let locked = false;
let clicks = 0;
let cardsLeft = 80;
let revealTimeout = null;

let fruitFactsPromise;

function loadFruitFacts() {
  if (!fruitFactsPromise) {
    fruitFactsPromise = fetch("source/Info/info.json").then((response) => {
      if (!response.ok) throw new Error(`Could not load fruit facts: ${response.status}`);
      return response.json();
    });
  }
  return fruitFactsPromise;
}

function shuffle(items) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}

function startGame() {
  clearTimeout(revealTimeout);
  cards = shuffle(Array.from({ length: 20 }, (_, index) => index + 1).flatMap((fruit) => [fruit, fruit, fruit, fruit]));
  firstCard = null;
  locked = false;
  clicks = 0;
  cardsLeft = 80;
  clickLabel.textContent = "0";
  cardsLeftLabel.textContent = "80";
  message.textContent = "Find all 40 matching pairs.";
  document.getElementById("won-view").classList.add("d-none");
  boardElement.classList.remove("d-none");
  infoPanel.classList.add("d-none");
  gameView.classList.remove("d-none");
  renderBoard();
}

function renderBoard() {
  boardElement.innerHTML = "";
  cards.forEach((fruit, position) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "memory-card";
    card.dataset.fruit = fruit;
    card.setAttribute("aria-label", `Card ${position + 1}, hidden`);
    const image = document.createElement("img");
    image.src = `source/Assets/icons/${fruit}.jpeg`;
    image.alt = "";
    image.hidden = true;
    card.appendChild(image);
    card.addEventListener("click", () => revealCard(card));
    boardElement.appendChild(card);
  });
}

function revealCard(card) {
  if (locked || card.classList.contains("is-open") || card.classList.contains("is-matched")) return;
  card.classList.add("is-open");
  card.querySelector("img").hidden = false;
  card.setAttribute("aria-label", `Fruit ${card.dataset.fruit}`);
  clicks += 1;
  clickLabel.textContent = clicks;

  if (!firstCard) {
    firstCard = card;
    return;
  }

  const secondCard = card;
  if (firstCard.dataset.fruit === secondCard.dataset.fruit) {
    firstCard.classList.add("is-matched");
    secondCard.classList.add("is-matched");
    firstCard = null;
    cardsLeft -= 2;
    cardsLeftLabel.textContent = cardsLeft;
    if (cardsLeft === 0) {
      document.getElementById("final-clicks").textContent = clicks;
      document.getElementById("won-view").classList.remove("d-none");
      message.textContent = "You found every pair!";
    }
    return;
  }

  locked = true;
  const previousCard = firstCard;
  firstCard = null;
  revealTimeout = setTimeout(() => {
    [previousCard, secondCard].forEach((openCard) => {
      openCard.classList.remove("is-open");
      openCard.querySelector("img").hidden = true;
      openCard.setAttribute("aria-label", "Hidden card");
    });
    locked = false;
  }, 900);
}

document.getElementById("restart").addEventListener("click", startGame);
document.getElementById("play-again").addEventListener("click", startGame);
document.getElementById("show-info").addEventListener("click", async () => {
  gameView.classList.add("d-none");
  infoPanel.classList.remove("d-none");
  try {
    const facts = await loadFruitFacts();
    renderFruitGallery(facts);
  } catch (error) {
    console.error(error);
    factNames.textContent = "Fruit facts unavailable";
    factDescription.textContent = "Please load this site through GitHub Pages or a local web server to view the fruit facts.";
  }
});
document.getElementById("back-to-game").addEventListener("click", () => {
  infoPanel.classList.add("d-none");
  gameView.classList.remove("d-none");
});

function renderFruitGallery(facts) {
  const gallery = document.getElementById("fruit-gallery");
  gallery.innerHTML = "";
  for (let fruit = 1; fruit <= 20; fruit += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "fruit-choice";
    button.setAttribute("aria-label", facts[String(fruit)].Name);
    const image = document.createElement("img");
    image.src = `source/Assets/icons/${fruit}.jpeg`;
    image.alt = facts[String(fruit)].Name;
    button.appendChild(image);
    button.addEventListener("click", () => {
      factNames.textContent = facts[String(fruit)].Name;
      factDescription.textContent = facts[String(fruit)].Info;
    });
    gallery.appendChild(button);
  }
}

startGame();
