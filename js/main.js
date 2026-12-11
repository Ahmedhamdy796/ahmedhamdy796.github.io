const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".site-nav");

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    navigation.classList.toggle("is-open", !isExpanded);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      menuToggle.setAttribute("aria-expanded", "false");
      navigation.classList.remove("is-open");
    }
  });
}

document.querySelectorAll(".footer-year").forEach((element) => {
  element.textContent = new Date().getFullYear();
});

const memoryGame = document.querySelector(".memory-game");

if (memoryGame) {
  const board = memoryGame.querySelector("#memory-board");
  const cards = [...memoryGame.querySelectorAll(".memory-card")];
  const factEntries = [...memoryGame.querySelectorAll("[data-fact-entry]")];
  const matchCount = memoryGame.querySelector("#match-count");
  const moveCount = memoryGame.querySelector("#move-count");
  const emptyMessage = memoryGame.querySelector("#discovered-empty");
  const completionMessage = memoryGame.querySelector("#memory-complete");
  const announcement = memoryGame.querySelector("#memory-announcement");
  const restartButton = memoryGame.querySelector("#restart-game");
  const revealButton = memoryGame.querySelector("#reveal-facts");
  const pairCounts = new Map();

  cards.forEach((card) => {
    const pair = card.dataset.pair;
    pairCounts.set(pair, (pairCounts.get(pair) || 0) + 1);
  });

  const validPairs =
    cards.length === 12 &&
    pairCounts.size === 6 &&
    [...pairCounts.values()].every((count) => count === 2) &&
    factEntries.length === 6;

  if (
    !board ||
    !matchCount ||
    !moveCount ||
    !emptyMessage ||
    !completionMessage ||
    !announcement ||
    !restartButton ||
    !revealButton ||
    !validPairs ||
    [...pairCounts.keys()].some(
      (pair) => !factEntries.some((entry) => entry.dataset.factEntry === pair),
    )
  ) {
    console.error("The resume memory game is missing cards, facts, or controls.");
  } else {
    let firstCard = null;
    let boardLocked = false;
    let moves = 0;
    let matches = 0;
    let mismatchTimeout;

    const updateStats = () => {
      matchCount.textContent = `${matches} / 6`;
      moveCount.textContent = String(moves);
      completionMessage.hidden = matches !== 6;
      revealButton.disabled = matches === 6;
    };

    const shuffleCards = () => {
      const shuffledCards = [...cards];

      for (let index = shuffledCards.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [shuffledCards[index], shuffledCards[randomIndex]] = [
          shuffledCards[randomIndex],
          shuffledCards[index],
        ];
      }

      shuffledCards.forEach((card) => board.append(card));
    };

    const resetTurn = () => {
      firstCard = null;
      boardLocked = false;
    };

    const revealFact = (pair) => {
      const entry = factEntries.find((fact) => fact.dataset.factEntry === pair);

      if (!entry) {
        console.error(`No resume fact found for the matched pair "${pair}".`);
        return;
      }

      entry.hidden = false;
      emptyMessage.hidden = true;
    };

    const flipDown = (card) => {
      card.classList.remove("is-flipped");
      card.setAttribute("aria-label", "Face-down card");
    };

    const handleCardClick = (card) => {
      if (boardLocked || card.disabled || card === firstCard) {
        return;
      }

      card.classList.add("is-flipped");
      card.setAttribute("aria-label", `${card.dataset.label}, revealed`);

      if (!firstCard) {
        firstCard = card;
        return;
      }

      boardLocked = true;
      moves += 1;
      const matchedCard = firstCard;
      const secondCard = card;

      if (matchedCard.dataset.pair === secondCard.dataset.pair) {
        matchedCard.classList.add("is-matched");
        secondCard.classList.add("is-matched");
        matchedCard.disabled = true;
        secondCard.disabled = true;
        matchedCard.setAttribute("aria-label", `${matchedCard.dataset.label}, matched`);
        secondCard.setAttribute("aria-label", `${secondCard.dataset.label}, matched`);
        matches += 1;
        revealFact(matchedCard.dataset.pair);
        announcement.textContent = `${matchedCard.dataset.label} fact discovered.`;
        resetTurn();
      } else {
        announcement.textContent = "No match. Try another pair.";
        mismatchTimeout = window.setTimeout(() => {
          flipDown(matchedCard);
          flipDown(secondCard);
          mismatchTimeout = undefined;
          resetTurn();
        }, 850);
      }

      updateStats();
    };

    cards.forEach((card) => {
      card.addEventListener("click", () => handleCardClick(card));
    });

    restartButton.addEventListener("click", () => {
      if (mismatchTimeout !== undefined) {
        window.clearTimeout(mismatchTimeout);
        mismatchTimeout = undefined;
      }

      firstCard = null;
      boardLocked = false;
      moves = 0;
      matches = 0;
      emptyMessage.hidden = false;
      factEntries.forEach((entry) => {
        entry.hidden = true;
      });
      cards.forEach((card) => {
        card.classList.remove("is-flipped", "is-matched");
        card.disabled = false;
        card.setAttribute("aria-label", "Face-down card");
      });
      completionMessage.hidden = true;
      announcement.textContent = "Game restarted.";
      shuffleCards();
      updateStats();
    });

    revealButton.addEventListener("click", () => {
      if (mismatchTimeout !== undefined) {
        window.clearTimeout(mismatchTimeout);
        mismatchTimeout = undefined;
      }

      firstCard = null;
      boardLocked = false;
      matches = 6;
      cards.forEach((card) => {
        card.classList.add("is-flipped", "is-matched");
        card.disabled = true;
        card.setAttribute("aria-label", `${card.dataset.label}, matched`);
      });
      factEntries.forEach((entry) => {
        entry.hidden = false;
      });
      emptyMessage.hidden = true;
      announcement.textContent = "All six resume facts revealed.";
      updateStats();
    });

    shuffleCards();
    updateStats();
  }
}

const revealTargets = document.querySelectorAll(
  ".hero-copy, .hero-visual, .page-hero > *, .about-card, .project-card, .memory-game",
);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!reduceMotion && "IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
  );

  revealTargets.forEach((element) => {
    element.classList.add("reveal-on-scroll");
    revealObserver.observe(element);
  });
}
