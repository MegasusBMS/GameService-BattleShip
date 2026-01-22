import { BOARD_SIZE, EMPTY, EMPTY_ALIASES, ALLOWED_SHIP_CODES } from './constants.js';

function isEmptyCell(cell) {
  return EMPTY_ALIASES.has(cell);
}

export function isValidBoard(board) {
  if (!Array.isArray(board) || board.length !== BOARD_SIZE) return false;
  for (const row of board) {
    if (!Array.isArray(row) || row.length !== BOARD_SIZE) return false;
    for (const cell of row) {
      if (!isEmptyCell(cell) && !ALLOWED_SHIP_CODES.has(cell)) return false;
    }
  }
  return true;
}

function neighbors(x, y) {
  return [
    [x - 1, y],
    [x + 1, y],
    [x, y - 1],
    [x, y + 1],
  ].filter(([cx, cy]) => cx >= 0 && cy >= 0 && cx < BOARD_SIZE && cy < BOARD_SIZE);
}

export function buildShipInstances(board) {
  const visited = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(false));
  const ships = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      if (visited[y][x]) continue;
      const code = board[y][x];
      if (isEmptyCell(code)) {
        visited[y][x] = true;
        continue;
      }
      const stack = [[x, y]];
      visited[y][x] = true;
      const cells = [];
      while (stack.length) {
        const [cx, cy] = stack.pop();
        cells.push({ x: cx, y: cy });
        for (const [nx, ny] of neighbors(cx, cy)) {
          if (!visited[ny][nx] && board[ny][nx] === code) {
            visited[ny][nx] = true;
            stack.push([nx, ny]);
          }
        }
      }
      ships.push({ id: `${code}-${ships.length + 1}`, code, cells });
    }
  }
  return ships;
}

export function initPlayerState(board) {
  const normalizedBoard = board.map((row) =>
    row.map((cell) => (isEmptyCell(cell) ? EMPTY : cell))
  );
  const ships = buildShipInstances(normalizedBoard);
  const hits = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(false));
  const misses = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(false));
  return { board: normalizedBoard, ships, hits, misses };
}

export function isShipSunk(playerState, ship) {
  return ship.cells.every(({ x, y }) => playerState.hits[y][x] === true);
}


