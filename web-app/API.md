# Sokoban API

Game state and movement logic for the Sokoban web app.

The UI calls this module and renders the returned state. The game module does not use the DOM.

## State

```js
{
  width: number,
  height: number,
  levelName: string,
  hint: string,
  walls: Array<{ x: number, y: number }>,
  targets: Array<{ x: number, y: number, type: "normal" | "red" | "blue" }>,
  boxes: Array<{ x: number, y: number, type: "normal" | "red" | "blue" }>,
  switches: Array<{ x: number, y: number }>,
  doors: Array<{ x: number, y: number }>,
  player: { x: number, y: number },
  playerDirection: "up" | "down" | "left" | "right",
  moves: number,
  won: boolean,
  history: Array<Object>
}
```

## Functions

### `createGame(level)`

Creates a game state from a level object.

Returns a new state with parsed walls, boxes, targets, switches, doors, player position, move count, win state and history.

### `movePlayer(state, direction)`

Attempts to move the player.

`direction` is `"up"`, `"down"`, `"left"` or `"right"`.

* Empty tile: player moves.
* Wall: player stays.
* Closed door: player stays.
* Box: box moves only if the tile behind it is free.
* Successful moves are saved for undo.
* The win condition is checked after successful moves.

### `undoMove(state)`

Goes back one successful move.

Blocked moves are not saved, so they are not undone.

### `isWin(state)`

Checks whether all targets have matching boxes.

Normal boxes need normal targets. Red boxes need red targets. Blue boxes need blue targets.

### `isDoorOpen(state)`

Returns `true` if any box is on a switch.

### `getBoxAt(state, position)`

Returns the box at a position, or `undefined`.

### `getTargetAt(state, position)`

Returns the target at a position, or `undefined`.

### `isBoxCorrectlyPlaced(state, position)`

Checks whether a box is on a matching target.

### hasPosition(positions, position)

Returns true if a position exists in a position array.
