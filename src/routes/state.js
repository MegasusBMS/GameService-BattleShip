import { games } from '../store/games.js';

export function registerState(app) {
  app.get('/state', (req, res) => {
    const gameId = req.query.gameId;
    const game = games.get(gameId);
    if (!game) return res.status(404).json({ error: 'Joc inexistent.' });
    return res.status(200).json({
      gameId: game.id,
      status: game.status,
      currentTurn: game.currentTurn,
      winner: game.winner,
      loser: game.loser,
      players: {
        1: {
          sub: game.players[1].user?.sub,
          name: game.players[1].user?.name,
          hits: game.players[1].state?.hits || null,
          misses: game.players[1].state?.misses || null,
        },
        2: {
          sub: game.players[2].user?.sub,
          name: game.players[2].user?.name,
          hits: game.players[2].state?.hits || null,
          misses: game.players[2].state?.misses || null,
        },
      },
    });
  });
}

