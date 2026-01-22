import { games } from '../store/games.js';
import { EMPTY, EMPTY_ALIASES } from '../lib/constants.js';
import { getWinner } from '../lib/winner.js';
import { introspectToken } from '../lib/auth.js';
import { broadcastGameStatus } from '../websocket/socketManager.js';
import { GAME_STATUS, setShootingStatus, updateGameStatus } from '../lib/gameStatus.js';

export function registerFire(app) {
  app.post('/fire', async (req, res) => {
    const { gameId, token, x, y } = req.body || {};
    if (!gameId || !token || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= 10 || y < 0 || y >= 10) {
      return res.status(400).json({ error: 'Parametri invalizi. gameId, token si x,y in [0,9] sunt necesare.' });
    }
    const game = games.get(gameId);
    if (!game) return res.status(404).json({ error: 'Joc inexistent.' });
    if (game.winner) return res.status(200).json({ message: 'Jocul s-a incheiat.', winner: game.winner, loser: game.loser, status: game.status });
    if (!game.players[1].state || !game.players[2].state) return res.status(400).json({ error: 'Jocul nu a inceput inca.' });

    // Introspect token to get user sub
    const user = await introspectToken(token);
    if (!user || !user.sub) return res.status(401).json({ error: 'Token invalid.' });

    // Identify player by matching sub with stored UUIDs
    const player = user.sub === game.players[1].uuid ? 1 : user.sub === game.players[2].uuid ? 2 : null;
    if (!player) return res.status(403).json({ error: 'Jucator neasociat acestui joc.' });

    if (game.currentTurn !== player) {
      return res.status(200).json({ message: 'Nu este randul tau. Mutarea a fost ignorata.', currentTurn: game.currentTurn });
    }

    const attackerIdx = player;
    const defenderIdx = player === 1 ? 2 : 1;
    const target = game.players[defenderIdx].state;

    if (!target) return res.status(400).json({ error: 'Adversarul nu si-a trimis inca tabla.' });

    if (target.hits[y][x] || target.misses[y][x]) {
      return res.status(200).json({ message: 'Pozitie deja atacata. Mutarea nu consuma randul.', currentTurn: game.currentTurn, status: game.status });
    }

    setShootingStatus(game);
    broadcastGameStatus(gameId);

    const cellValue = target.board[y][x];
    let result = 'miss';
    let sunk = null;
    let hitCode = null;

    if (EMPTY_ALIASES.has(cellValue)) {
      target.misses[y][x] = true;
      result = 'miss';
      game.currentTurn = attackerIdx === 1 ? 2 : 1;
    } else {
      target.hits[y][x] = true;
      result = 'hit';
      hitCode = cellValue;
      const ship = target.ships.find(s => s.code === cellValue && s.cells.some(c => c.x === x && c.y === y));
      const isShipDown = ship && ship.cells.every(({ x: sx, y: sy }) => target.hits[sy][sx]);
      if (isShipDown) sunk = ship.code;
      game.currentTurn = attackerIdx === 1 ? 2 : 1;
    }

    const winner = getWinner(game);
    if (winner) {
      game.winner = winner;
      game.loser = winner === 1 ? 2 : 1;
      game.status = GAME_STATUS.ENDED;
    }

    let message = '';
    if (result === 'miss') message = 'Ratare.';
    else if (result === 'hit' && sunk) message = `Lovit si scufundat ${sunk}.`;
    else if (result === 'hit') message = 'Lovit!';

    const eventEntry = {
      type: 'attack',
      timestamp: Date.now(),
      player: attackerIdx,
      attackerName: game.players[attackerIdx].user?.name || `Player ${attackerIdx}`,
      x,
      y,
      result,
      message,
    };
    game.events = Array.isArray(game.events) ? [...game.events, eventEntry] : [eventEntry];

    updateGameStatus(game);
    broadcastGameStatus(gameId);

    const response = {
      result,
      message,
      sunk,
      hitCode,
      nextTurn: game.currentTurn,
      winner: game.winner,
      loser: game.loser,
      status: game.status,
      event: eventEntry,
    };

    return res.status(200).json(response);
  });
}

