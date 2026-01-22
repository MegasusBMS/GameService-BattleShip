import { isShipSunk } from './board.js';

export function getWinner(game) {
  if (!game.players[1].state || !game.players[2].state) return null;
  const p1Alive = game.players[1].state.ships.some(s => !isShipSunk(game.players[1].state, s));
  const p2Alive = game.players[2].state.ships.some(s => !isShipSunk(game.players[2].state, s));
  if (!p2Alive) return 1;
  if (!p1Alive) return 2;
  return null;
}


