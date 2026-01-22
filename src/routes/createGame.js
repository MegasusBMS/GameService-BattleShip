import { v4 as uuidv4 } from 'uuid';
import { games } from '../store/games.js';
import { GAME_STATUS, updateGameStatus } from '../lib/gameStatus.js';
import { broadcastGameStatus } from '../websocket/socketManager.js';

function getRandomStartingPlayer() {
  return Math.random() < 0.5 ? 1 : 2;
}

export function registerCreateGame(app) {
  app.post('/create-game', (req, res) => {
    const { uuid1, uuid2, nume1, nume2 } = req.body || {};
    if (!uuid1 || !uuid2) {
      return res.status(400).json({ error: 'Sunt necesare uuid1 si uuid2.' });
    }
    
    console.log(uuid1);
    console.log(uuid2);

    const gameId = uuidv4();
    const game = {
      id: gameId,
      status: GAME_STATUS.WAITING_FOR_PLAYERS,
      players: {
        1: {
          uuid: uuid1,
          user: { sub: uuid1, name: nume1 || uuid1 },
          state: null,
        },
        2: {
          uuid: uuid2,
          user: { sub: uuid2, name: nume2 || uuid2 },
          state: null,
        },
      },
      currentTurn: getRandomStartingPlayer(),
      winner: null,
      loser: null,
      createdAt: Date.now(),
      events: [],
    };
    updateGameStatus(game);
    games.set(gameId, game);
    broadcastGameStatus(gameId);
    return res.status(201).json({
      gameId,
      status: game.status,
      currentTurn: game.currentTurn,
      players: {
        1: { uuid: uuid1, name: game.players[1].user.name },
        2: { uuid: uuid2, name: game.players[2].user.name },
      },
    });
  });
}

