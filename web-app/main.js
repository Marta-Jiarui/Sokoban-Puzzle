import { LEVELS } from "./levels.js";
import {
  createGame,
  getBoxAt,
  getTargetAt,
  hasPosition,
  isBoxCorrectlyPlaced,
  isDoorOpen,
  movePlayer,
  undoMove
} from "./sokoban.js";

let currentLevelIndex = 0;
let state = createGame(LEVELS[currentLevelIndex]);

const boardElement = document.querySelector("#board");
const levelElement = document.querySelector("#level");
const movesElement = document.querySelector("#moves");
const messageElement = document.querySelector("#message");
const topControlsElement = document.querySelector("#topControls");

const restartButton = document.querySelector("#restart");
const nextButton = document.querySelector("#next");
const undoButton = document.querySelector("#undo");

const modalElement = document.querySelector("#complete-modal");
const modalSummaryElement = document.querySelector("#modal-summary");
const modalReplayButton = document.querySelector("#modal-replay");
const modalNextButton = document.querySelector("#modal-next");
const modalTitleElement = document.querySelector(".modal-card h2");

function render() {
  boardElement.innerHTML = "";

  boardElement.style.gridTemplateColumns =
    `repeat(${state.width}, 64px)`;

  boardElement.style.gridTemplateRows =
    `repeat(${state.height}, 64px)`;

  levelElement.textContent = state.levelName;
  movesElement.textContent = `Moves: ${state.moves}`;
  messageElement.textContent = state.hint || "";

  if (state.won) {
    if (currentLevelIndex === LEVELS.length - 1) {
      modalTitleElement.textContent = "Game Complete!";
      modalSummaryElement.textContent =
        `You completed all levels. Final level moves: ${state.moves}`;
      modalNextButton.textContent = "Back to Level 1";
    } else {
      modalTitleElement.textContent = "Level Complete!";
      modalSummaryElement.textContent =
        `Completed in ${state.moves} moves`;
      modalNextButton.textContent = "Next Level";
    }

    modalElement.classList.remove("hidden");
  } else {
    modalElement.classList.add("hidden");
  }

  for (let y = 0; y < state.height; y += 1) {
    for (let x = 0; x < state.width; x += 1) {
      const position = { x, y };
      const cell = document.createElement("div");

      cell.classList.add("cell");

      if (hasPosition(state.walls, position)) {
        cell.classList.add("wall");
      } else {
        cell.classList.add("ground");
      }

      if (hasPosition(state.switches, position)) {
        cell.classList.add("switch");
      }

      if (hasPosition(state.doors, position)) {
        cell.classList.add(isDoorOpen(state) ? "door-open" : "door-closed");
      }

      const target = getTargetAt(state, position);
      const box = getBoxAt(state, position);

      if (target) {
        cell.classList.add(`${target.type}-target`);
      }

      if (box) {
        cell.classList.add(`${box.type}-box`);
      }

      if (isBoxCorrectlyPlaced(state, position)) {
        cell.classList.remove(`${box.type}-box`);
        cell.classList.add(`${box.type}-box-on-target`);
      }

      if (state.player.x === x && state.player.y === y) {
        cell.classList.add(`player-${state.playerDirection}`);
      }

      cell.addEventListener("click", () => {
        const dx = x - state.player.x;
        const dy = y - state.player.y;

        if (dx === 0 && dy === -1) {
          state = movePlayer(state, "up");
          render();
          return;
        }

        if (dx === 0 && dy === 1) {
          state = movePlayer(state, "down");
          render();
          return;
        }

        if (dx === -1 && dy === 0) {
          state = movePlayer(state, "left");
          render();
          return;
        }

        if (dx === 1 && dy === 0) {
          state = movePlayer(state, "right");
          render();
          return;
        }
      });

      boardElement.appendChild(cell);
          }
        }
      }

      function handleKeyDown(event) {
        const keyToDirection = {
          ArrowUp: "up",
          ArrowDown: "down",
          ArrowLeft: "left",
          ArrowRight: "right",
          w: "up",
          s: "down",
          a: "left",
          d: "right"
        };

  const direction = keyToDirection[event.key];

  if (direction) {
    event.preventDefault();
    state = movePlayer(state, direction);
    render();
    return;
  }

  if (event.key === "r") {
    restartLevel();
  }

  if (event.key === "n") {
    nextLevel();
  }

  if (event.key === "z") {
    undoCurrentMove();
  }
}

function restartLevel() {
  state = createGame(LEVELS[currentLevelIndex]);
  render();
}

function nextLevel() {
  if (currentLevelIndex < LEVELS.length - 1) {
    currentLevelIndex += 1;
  } else {
    currentLevelIndex = 0;
  }

  state = createGame(LEVELS[currentLevelIndex]);
  render();
}

function undoCurrentMove() {
  state = undoMove(state);
  render();
}

document.addEventListener("keydown", handleKeyDown);

restartButton.addEventListener("click", restartLevel);
nextButton.addEventListener("click", nextLevel);
undoButton.addEventListener("click", undoCurrentMove);

modalReplayButton.addEventListener("click", restartLevel);
modalNextButton.addEventListener("click", nextLevel);

render();