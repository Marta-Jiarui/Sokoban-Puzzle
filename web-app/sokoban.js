/**
 * Sokoban game logic module.
 *
 * This file contains only pure game-state logic. It does not read from or write
 * to the DOM. The UI in app.js imports these functions and renders the result.
 *
 * @module game
 */

/**
 * Create a playable game state from a level description.
 *
 * @param {Object} level - Level data from levels.js.
 * @param {string} level.name - Display name of the level.
 * @param {string[]} level.map - Grid map using W, P, B, T, r, u, R, U, S and D.
 * @param {string} [level.hint] - Optional hint shown by the UI.
 * @returns {Object} Initial game state.
 */
export function createGame(level) {
  const state = parseLevel(level);

  return {
    ...state,
    levelName: level.name,
    hint: level.hint || "",
    moves: 0,
    won: false,
    playerDirection: "down",
    history: []
  };
}

/**
 * Move the player in one direction and return the next game state.
 *
 * If the move is blocked, the state is returned with only the player direction
 * updated. If the player pushes a valid box, the box is moved too.
 *
 * @param {Object} state - Current game state.
 * @param {("up"|"down"|"left"|"right")} direction - Direction to move.
 * @returns {Object} New game state.
 */
export function movePlayer(state, direction) {
  if (state.won) {
    return {
      ...state,
      playerDirection: direction
    };
  }

  const step = getStep(direction);
  const nextPlayer = addPositions(state.player, step);

  if (isBlockedForMovement(state, nextPlayer)) {
    return {
      ...state,
      playerDirection: direction
    };
  }

  const boxIndex = findPositionIndex(state.boxes, nextPlayer);

  if (boxIndex === -1) {
    const nextState = {
      ...state,
      history: saveHistory(state),
      player: nextPlayer,
      moves: state.moves + 1,
      playerDirection: direction
    };

    return {
      ...nextState,
      won: isWin(nextState)
    };
  }

  const nextBox = addPositions(nextPlayer, step);

  if (
    isBlockedForMovement(state, nextBox) ||
    hasPosition(state.boxes, nextBox)
  ) {
    return {
      ...state,
      playerDirection: direction
    };
  }

  const boxes = state.boxes.map((box, index) => {
    if (index === boxIndex) {
      return {
        ...box,
        x: nextBox.x,
        y: nextBox.y
      };
    }

    return box;
  });

  const nextState = {
    ...state,
    history: saveHistory(state),
    player: nextPlayer,
    boxes,
    moves: state.moves + 1,
    playerDirection: direction
  };

  return {
    ...nextState,
    won: isWin(nextState)
  };
}

/**
 * Return whether the door tiles are open.
 *
 * A door is open when at least one box is on a switch tile.
 *
 * @param {Object} state - Current game state.
 * @returns {boolean} True when doors should be passable.
 */
export function isDoorOpen(state) {
  return state.switches.some((switchTile) => {
    return hasPosition(state.boxes, switchTile);
  });
}

/**
 * Undo the most recent successful move.
 *
 * Blocked moves are not saved in history, so they cannot be undone.
 *
 * @param {Object} state - Current game state.
 * @returns {Object} Previous game state, or the same state if no history exists.
 */
export function undoMove(state) {
  if (state.history.length === 0) {
    return state;
  }

  const previous = state.history[state.history.length - 1];

  return {
    ...state,
    player: { ...previous.player },
    boxes: previous.boxes.map((box) => ({ ...box })),
    moves: previous.moves,
    won: previous.won,
    playerDirection: previous.playerDirection,
    history: state.history.slice(0, -1)
  };
}

/**
 * Check whether every target has a matching box on it.
 *
 * Normal boxes must be on normal targets. Red boxes must be on red targets.
 * Blue boxes must be on blue targets.
 *
 * @param {Object} state - Current game state.
 * @returns {boolean} True when the level is complete.
 */
export function isWin(state) {
  if (state.targets.length === 0) {
    return false;
  }

  return state.targets.every((target) => {
    const box = state.boxes.find((item) => {
      return item.x === target.x && item.y === target.y;
    });

    return Boolean(box && box.type === target.type);
  });
}

/**
 * Get the box on a position, if one exists.
 *
 * @param {Object} state - Current game state.
 * @param {{x: number, y: number}} position - Board position.
 * @returns {Object|undefined} Matching box or undefined.
 */
export function getBoxAt(state, position) {
  return state.boxes.find((box) => {
    return box.x === position.x && box.y === position.y;
  });
}

/**
 * Get the target on a position, if one exists.
 *
 * @param {Object} state - Current game state.
 * @param {{x: number, y: number}} position - Board position.
 * @returns {Object|undefined} Matching target or undefined.
 */
export function getTargetAt(state, position) {
  return state.targets.find((target) => {
    return target.x === position.x && target.y === position.y;
  });
}

/**
 * Check whether a box is on the matching target type.
 *
 * @param {Object} state - Current game state.
 * @param {{x: number, y: number}} position - Board position.
 * @returns {boolean} True when a matching box and target overlap.
 */
export function isBoxCorrectlyPlaced(state, position) {
  const box = getBoxAt(state, position);
  const target = getTargetAt(state, position);

  return Boolean(box && target && box.type === target.type);
}

/**
 * Check whether a list of positions contains a position.
 *
 * @param {Array<{x: number, y: number}>} positions - Positions to search.
 * @param {{x: number, y: number}} position - Position to find.
 * @returns {boolean} True when the position exists in the list.
 */
export function hasPosition(positions, position) {
  return positions.some((item) => {
    return item.x === position.x && item.y === position.y;
  });
}

function parseLevel(level) {
  const walls = [];
  const targets = [];
  const boxes = [];
  const switches = [];
  const doors = [];
  let player = null;

  level.map.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      const position = { x, y };

      if (cell === "W") {
        walls.push(position);
      }

      if (cell === "T") {
        targets.push({ ...position, type: "normal" });
      }

      if (cell === "R") {
        targets.push({ ...position, type: "red" });
      }

      if (cell === "U") {
        targets.push({ ...position, type: "blue" });
      }

      if (cell === "B") {
        boxes.push({ ...position, type: "normal" });
      }

      if (cell === "r") {
        boxes.push({ ...position, type: "red" });
      }

      if (cell === "u") {
        boxes.push({ ...position, type: "blue" });
      }

      if (cell === "S") {
        switches.push(position);
      }

      if (cell === "D") {
        doors.push(position);
      }

      if (cell === "P") {
        player = position;
      }
    });
  });

  return {
    width: level.map[0].length,
    height: level.map.length,
    walls,
    targets,
    boxes,
    switches,
    doors,
    player
  };
}

function isBlockedForMovement(state, position) {
  if (hasPosition(state.walls, position)) {
    return true;
  }

  if (hasPosition(state.doors, position) && !isDoorOpen(state)) {
    return true;
  }

  return false;
}

function saveHistory(state) {
  return [
    ...state.history,
    {
      player: { ...state.player },
      boxes: state.boxes.map((box) => ({ ...box })),
      moves: state.moves,
      won: state.won,
      playerDirection: state.playerDirection
    }
  ];
}

function findPositionIndex(positions, position) {
  return positions.findIndex((item) => {
    return item.x === position.x && item.y === position.y;
  });
}

function addPositions(a, b) {
  return {
    x: a.x + b.x,
    y: a.y + b.y
  };
}

function getStep(direction) {
  if (direction === "up") {
    return { x: 0, y: -1 };
  }

  if (direction === "down") {
    return { x: 0, y: 1 };
  }

  if (direction === "left") {
    return { x: -1, y: 0 };
  }

  if (direction === "right") {
    return { x: 1, y: 0 };
  }

  return { x: 0, y: 0 };
}
