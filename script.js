const wordProblemTemplates = [
  {
    things: "counters",
    place: "trays",
    text: (groups, size) => `Mr. J puts ${size} counters on each of ${groups} trays.`
  },
  {
    things: "stickers",
    place: "pages",
    text: (groups, size) => `There are ${groups} sticker pages with ${size} stickers on each page.`
  },
  {
    things: "crayons",
    place: "cups",
    text: (groups, size) => `The class has ${groups} cups with ${size} crayons in each cup.`
  },
  {
    things: "blocks",
    place: "towers",
    text: (groups, size) => `Students build ${groups} towers with ${size} blocks in each tower.`
  },
  {
    things: "books",
    place: "baskets",
    text: (groups, size) => `There are ${groups} book baskets with ${size} books in each basket.`
  },
  {
    things: "paint dots",
    place: "cards",
    text: (groups, size) => `Mr. J makes ${groups} art cards with ${size} paint dots on each card.`
  }
];

const difficultyBands = [
  { max: 3, min: 1 },
  { max: 5, min: 1 },
  { max: 7, min: 2 },
  { max: 10, min: 2 }
];

const state = {
  targetGroups: 3,
  targetSize: 4,
  targetText: "",
  targetThings: "counters",
  targetPlace: "groups",
  groups: 1,
  size: 1,
  round: 1,
  correct: 0,
  tries: 0,
  level: 1,
  correctStreak: 0,
  recentMisses: 0,
  missesThisRound: 0,
  checkedThisRound: false,
  advanceTimer: null,
  lastProblemKey: ""
};

const els = {
  title: document.querySelector("#challenge-title"),
  wordProblem: document.querySelector("#word-problem"),
  groupLabel: document.querySelector("#group-label"),
  groupValue: document.querySelector("#group-value"),
  sizeValue: document.querySelector("#size-value"),
  totalValue: document.querySelector("#total-value"),
  stage: document.querySelector("#group-stage"),
  check: document.querySelector("#check-button"),
  next: document.querySelector("#new-button"),
  correct: document.querySelector("#correct-count"),
  tries: document.querySelector("#try-count"),
  tryAgainBox: document.querySelector("#try-again-box"),
  round: document.querySelector("#round-count"),
  stars: document.querySelector("#stars"),
  speak: document.querySelector("#speak-button"),
  celebration: document.querySelector("#celebration"),
  status: document.querySelector("#screen-status"),
  lab: document.querySelector(".lab-panel")
};

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function requestedPreviewPlace() {
  const params = new URLSearchParams(window.location.search);
  const place = params.get("preview");
  return wordProblemTemplates.some((template) => template.place === place) ? place : null;
}

function targetTotal() {
  return state.targetGroups * state.targetSize;
}

function builtTotal() {
  return state.groups * state.size;
}

function chooseTemplate() {
  const previewPlace = requestedPreviewPlace();
  if (previewPlace) {
    return wordProblemTemplates.find((template) => template.place === previewPlace);
  }

  return wordProblemTemplates[randomInt(0, wordProblemTemplates.length - 1)];
}

function singularGroupName(place) {
  const names = {
    baskets: "Basket",
    cards: "Card",
    cups: "Cup",
    pages: "Page",
    trays: "Tray",
    towers: "Tower"
  };

  return names[place] || "Group";
}

function pluralGroupName(place) {
  const names = {
    baskets: "Baskets",
    cards: "Cards",
    cups: "Cups",
    pages: "Pages",
    trays: "Trays",
    towers: "Towers"
  };

  return names[place] || "Groups";
}

function itemClassName(things) {
  return things.replace(/\s+/g, "-");
}

function tuneDifficultyForNextRound(forceEasier = false) {
  if (forceEasier || state.recentMisses >= 3 || state.missesThisRound >= 2) {
    state.level = Math.max(0, state.level - 1);
    state.correctStreak = 0;
    state.recentMisses = 0;
    return;
  }

  if (state.correctStreak >= 3) {
    state.level = Math.min(difficultyBands.length - 1, state.level + 1);
    state.correctStreak = 0;
  }
}

function makeChallenge(forceEasier = false) {
  tuneDifficultyForNextRound(forceEasier);

  const previewPlace = requestedPreviewPlace();
  const band = difficultyBands[state.level];
  let groups = randomInt(band.min, band.max);
  let size = randomInt(band.min, band.max);

  if (previewPlace) {
    groups = 3;
    size = 4;
  }

  if (state.level === 0 && Math.random() < 0.45) {
    groups = randomInt(1, 3);
    size = randomInt(1, 3);
  }

  let key = `${groups}x${size}`;
  let guard = 0;
  while (key === state.lastProblemKey && guard < 8) {
    groups = randomInt(band.min, band.max);
    size = randomInt(band.min, band.max);
    key = `${groups}x${size}`;
    guard += 1;
  }

  const template = chooseTemplate();
  state.lastProblemKey = key;
  state.targetGroups = groups;
  state.targetSize = size;
  state.targetThings = template.things;
  state.targetPlace = template.place;
  state.targetText = template.text(groups, size);
}

function updateChallengeText() {
  els.title.textContent = state.targetText;
  els.wordProblem.textContent = "How many are there altogether?";
  els.groupLabel.textContent = "Groups";
  els.groupValue.textContent = state.groups;
  els.sizeValue.textContent = state.size;
  els.totalValue.textContent = builtTotal();
}

function drawGroups() {
  els.stage.innerHTML = "";
  const total = builtTotal();
  els.stage.dataset.place = state.targetPlace;
  els.stage.dataset.things = itemClassName(state.targetThings);
  els.stage.classList.toggle("many-counters", total >= 36);
  els.stage.classList.toggle("max-counters", total >= 70);

  for (let group = 1; group <= state.groups; group += 1) {
    const basket = document.createElement("section");
    basket.className = `group-basket ${state.targetPlace}`;
    basket.setAttribute("aria-label", `Group ${group} with ${state.size} ${state.targetThings}`);

    const label = document.createElement("h3");
    label.textContent = `${singularGroupName(state.targetPlace)} ${group}`;
    basket.append(label);

    const counters = document.createElement("div");
    counters.className = "counters";

    for (let item = 0; item < state.size; item += 1) {
      const counter = document.createElement("span");
      counter.className = `counter ${itemClassName(state.targetThings)}`;
      counter.style.animationDelay = `${Math.min(220, (group - 1) * 18 + item * 14)}ms`;
      counters.append(counter);
    }

    basket.append(counters);
    els.stage.append(basket);
  }
}

function updateProgress() {
  els.correct.textContent = state.correct;
  els.tries.textContent = state.tries;
  els.round.textContent = `Round ${state.round}`;
  const filled = Math.min(5, state.correct);
  els.stars.textContent = "\u2605".repeat(filled) + "\u2606".repeat(5 - filled);
}

function isCorrectBuild() {
  return state.groups === state.targetGroups && state.size === state.targetSize;
}

function launchConfetti() {
  const colors = ["#ff7d6d", "#ffd865", "#70c178", "#2479af", "#8ed7f7"];
  els.celebration.innerHTML = "";

  for (let i = 0; i < 54; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 180}ms`;
    piece.style.transform = `rotate(${Math.random() * 180}deg)`;
    els.celebration.append(piece);
  }

  window.setTimeout(() => {
    els.celebration.innerHTML = "";
  }, 1300);
}

function playNewQuestionAnimation() {
  els.lab.classList.remove("new-question");
  window.requestAnimationFrame(() => {
    els.lab.classList.add("new-question");
  });
}

function advanceToNextQuestion(forceEasier = false) {
  els.lab.classList.remove("new-question", "answer-complete");
  window.requestAnimationFrame(() => {
    els.lab.classList.add("answer-complete");
  });

  window.clearTimeout(state.advanceTimer);
  state.advanceTimer = window.setTimeout(() => {
    startRound({ forceEasier });
  }, 520);
}

function shakeWrongAnswer() {
  els.lab.classList.remove("shake");
  els.tryAgainBox.classList.remove("try-pulse");
  window.requestAnimationFrame(() => {
    els.lab.classList.add("shake");
    els.tryAgainBox.classList.add("try-pulse");
  });

  if ("vibrate" in navigator) {
    navigator.vibrate([80, 40, 80]);
  }
}

function checkAnswer() {
  if (isCorrectBuild()) {
    if (!state.checkedThisRound) {
      state.correct += 1;
      state.correctStreak += 1;
      state.recentMisses = Math.max(0, state.recentMisses - 1);
      state.checkedThisRound = true;
    }
    els.status.textContent = `Correct. ${state.targetGroups} groups of ${state.targetSize} equals ${targetTotal()}.`;
    launchConfetti();
    window.clearTimeout(state.advanceTimer);
    state.advanceTimer = window.setTimeout(() => advanceToNextQuestion(false), 900);
  } else {
    state.tries += 1;
    state.missesThisRound += 1;
    state.recentMisses += 1;
    state.correctStreak = 0;
    els.status.textContent = `Try again. Build ${state.targetGroups} groups with ${state.targetSize} in each group.`;
    shakeWrongAnswer();

    if (state.missesThisRound >= 3) {
      els.status.textContent = "Let's try an easier one.";
      window.clearTimeout(state.advanceTimer);
      state.advanceTimer = window.setTimeout(() => advanceToNextQuestion(true), 700);
    }
  }

  updateProgress();
}

function startRound(options = {}) {
  window.clearTimeout(state.advanceTimer);
  els.lab.classList.remove("answer-complete");
  makeChallenge(Boolean(options.forceEasier));
  state.groups = 1;
  state.size = 1;
  state.missesThisRound = 0;
  state.checkedThisRound = false;
  state.round += 1;
  els.status.textContent = options.forceEasier
    ? "New easier question. Build the equal groups, then press Check."
    : "New question. Build the equal groups, then press Check.";
  updateChallengeText();
  drawGroups();
  updateProgress();
  playNewQuestionAnimation();
}

function adjustValue(type, delta) {
  window.clearTimeout(state.advanceTimer);
  state[type] = Math.max(1, Math.min(10, state[type] + delta));
  state.checkedThisRound = false;
  els.status.textContent = "Changed the groups. Press Check when your build matches the word problem.";
  updateChallengeText();
  drawGroups();
}

function readChallenge() {
  const text = `${state.targetText} How many are there altogether?`;
  if (!("speechSynthesis" in window)) {
    els.status.textContent = text;
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.88;
  window.speechSynthesis.speak(utterance);
}

document.querySelectorAll("[data-step]").forEach((button) => {
  button.addEventListener("click", () => {
    adjustValue(button.dataset.step, Number(button.dataset.delta));
  });
});

els.check.addEventListener("click", checkAnswer);
els.next.addEventListener("click", () => startRound());
els.speak.addEventListener("click", readChallenge);
els.lab.addEventListener("animationend", (event) => {
  if (event.animationName === "shake") {
    els.lab.classList.remove("shake");
  }
});

els.tryAgainBox.addEventListener("animationend", (event) => {
  if (event.animationName === "try-pulse") {
    els.tryAgainBox.classList.remove("try-pulse");
  }
});

makeChallenge();
updateChallengeText();
drawGroups();
updateProgress();
playNewQuestionAnimation();
