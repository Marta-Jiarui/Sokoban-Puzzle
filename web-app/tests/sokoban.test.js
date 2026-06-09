import assert from "node:assert/strict";
import {
  createGame,
  getBoxAt,
  hasPosition,
  isDoorOpen,
  isWin,
  movePlayer,
  undoMove
} from "../sokoban.js";

const openMoveLevel = {
  name: "Open movement test",
  map: [
    "WWWWW",
    "WP..W",
    "W...W",
    "WWWWW"
  ]
};

const wallLevel = {
  name: "Wall test",
  map: [
    "WWW",
    "WPW",
    "WWW"
  ]
};

const pushLevel = {
  name: "Push test",
  map: [
    "WWWWW",
    "WPB.W",
    "W..TW",
    "WWWWW"
  ]
};

const blockedBoxLevel = {
  name: "Blocked box test",
  map: [
    "WWWWW",
    "WPBWW",
    "W...W",
    "WWWWW"
  ]
};

const simpleWinLevel = {
  name: "Simple win test",
  map: [
    "WWWWW",
    "WPBTW",
    "WWWWW"
  ]
};

const colourWinLevel = {
  name: "Colour win test",
  map: [
    "WWWWW",
    "WPrRW",
    "WWWWW"
  ]
};

const wrongColourLevel = {
  name: "Wrong colour test",
  map: [
    "WWWWW",
    "WPuRW",
    "WWWWW"
  ]
};

const doorLevel = {
  name: "Door and switch test",
  map: [
    "WWWWWWW",
    "WPBDS.W",
    "W.....W",
    "WWWWWWW"
  ]
};

describe("Sokoban game module", function () {
  describe("createGame", function () {
    it("creates an initial state from a level map", function () {
      const state = createGame(pushLevel);

      assert.equal(state.levelName, "Push test", "level name should be copied into state");
      assert.deepEqual(state.player, { x: 1, y: 1 }, "player should start at the P tile");
      assert.equal(state.boxes.length, 1, "one box should be parsed from the map");
      assert.equal(state.targets.length, 1, "one target should be parsed from the map");
      assert.equal(state.moves, 0, "new games should start with zero moves");
      assert.equal(state.won, false, "new games should not start as won");
      assert.deepEqual(state.history, [], "new games should start with empty history");
    });
  });

  describe("movePlayer", function () {
    it("moves the player into empty ground and records the move", function () {
      const state = createGame(openMoveLevel);
      const nextState = movePlayer(state, "right");

      assert.deepEqual(nextState.player, { x: 2, y: 1 }, "player should move one tile right");
      assert.equal(nextState.moves, 1, "successful movement should increase move count");
      assert.equal(nextState.history.length, 1, "successful movement should save history for undo");
      assert.deepEqual(state.player, { x: 1, y: 1 }, "original state should not be mutated");
    });

    it("does not move the player through a wall", function () {
      const state = createGame(wallLevel);
      const nextState = movePlayer(state, "right");

      assert.deepEqual(nextState.player, { x: 1, y: 1 }, "player should stay in place when blocked by a wall");
      assert.equal(nextState.moves, 0, "blocked movement should not increase move count");
      assert.equal(nextState.history.length, 0, "blocked movement should not be saved in history");
      assert.equal(nextState.playerDirection, "right", "blocked movement should still update facing direction");
    });

    it("pushes a box when the tile behind the box is free", function () {
      const state = createGame(pushLevel);
      const nextState = movePlayer(state, "right");

      assert.deepEqual(nextState.player, { x: 2, y: 1 }, "player should move into the old box tile");
      assert.deepEqual(getBoxAt(nextState, { x: 3, y: 1 }), { x: 3, y: 1, type: "normal" }, "box should be pushed one tile right");
      assert.equal(nextState.moves, 1, "successful box push should increase move count");
    });

    it("does not push a box into a wall", function () {
      const state = createGame(blockedBoxLevel);
      const nextState = movePlayer(state, "right");

      assert.deepEqual(nextState.player, { x: 1, y: 1 }, "player should stay in place when the box cannot move");
      assert.deepEqual(getBoxAt(nextState, { x: 2, y: 1 }), { x: 2, y: 1, type: "normal" }, "box should stay in its original position");
      assert.equal(nextState.moves, 0, "blocked box push should not increase move count");
    });

    it("sets won to true when a normal box is pushed onto a normal target", function () {
      const state = createGame(simpleWinLevel);
      const nextState = movePlayer(state, "right");

      assert.equal(nextState.won, true, "level should be won when the normal target has a normal box");
      assert.equal(isWin(nextState), true, "isWin should report the completed level");
    });

    it("requires coloured boxes to match coloured targets", function () {
      const correctState = movePlayer(createGame(colourWinLevel), "right");
      const wrongState = movePlayer(createGame(wrongColourLevel), "right");

      assert.equal(correctState.won, true, "red box on red target should complete the level");
      assert.equal(wrongState.won, false, "blue box on red target should not complete the level");
    });
  });

  describe("doors and switches", function () {
    it("keeps doors closed when no box is on a switch", function () {
      const state = createGame(doorLevel);

      assert.equal(isDoorOpen(state), false, "door should start closed when the switch is empty");
      assert.equal(hasPosition(state.doors, { x: 3, y: 1 }), true, "door tile should be parsed from the map");
    });

    it("opens doors when a box is on a switch", function () {
      const state = createGame(doorLevel);
      const withBoxOnSwitch = {
        ...state,
        boxes: [{ x: 4, y: 1, type: "normal" }]
      };

      assert.equal(isDoorOpen(withBoxOnSwitch), true, "door should open when any box is on a switch");
    });

    it("blocks movement through a closed door", function () {
      const state = createGame(doorLevel);
      const nextState = movePlayer(state, "right");

      assert.deepEqual(nextState.player, { x: 1, y: 1 }, "player should not move because the box cannot be pushed into a closed door");
      assert.equal(nextState.moves, 0, "blocked door movement should not count as a move");
    });
  });

  describe("undoMove", function () {
    it("restores the previous state after a successful move", function () {
      const state = createGame(pushLevel);
      const movedState = movePlayer(state, "right");
      const undoneState = undoMove(movedState);

      assert.deepEqual(undoneState.player, state.player, "undo should restore the previous player position");
      assert.deepEqual(undoneState.boxes, state.boxes, "undo should restore previous box positions");
      assert.equal(undoneState.moves, 0, "undo should restore the previous move count");
      assert.equal(undoneState.history.length, 0, "undo should remove one history entry");
    });

    it("returns the same state when there is no move to undo", function () {
      const state = createGame(openMoveLevel);
      const undoneState = undoMove(state);

      assert.equal(undoneState, state, "undo with empty history should return the same state object");
    });
  });
});
