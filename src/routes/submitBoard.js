import { games } from '../store/games.js';
import { isValidBoard, initPlayerState } from '../lib/board.js';
import { introspectToken } from '../lib/auth.js';
import { broadcastGameStatus } from '../websocket/socketManager.js';
import { GAME_STATUS, updateGameStatus } from '../lib/gameStatus.js';

export function registerSubmitBoard(app) {
  app.post('/submit-board', async (req, res) => {
    const { gameId, token, board } = req.body || {};
    if (!gameId || !token || !isValidBoard(board)) {
      return res.status(400).json({ error: 'Parametri invalizi. gameId, token si board 10x10 sunt necesare.' });
    }
    const game = games.get(gameId);
    if (!game) return res.status(404).json({ error: 'Joc inexistent.' });
    if (game.status === GAME_STATUS.ENDED) return res.status(400).json({ error: 'Jocul este incheiat.' });

    // Introspect token to get user sub
    const user = await introspectToken(token);
        if (!user || !user.sub) return res.status(401).json({ error: 'Token invalid.' });

    // Identify player by matching sub with stored UUIDs
    const playerIndex = user.sub === game.players[1].uuid ? 1 : user.sub === game.players[2].uuid ? 2 : null;
    if (!playerIndex) return res.status(403).json({ error: 'Jucator neasociat acestui joc.' });

    // Store user info from introspection
    game.players[playerIndex].user = {
      sub: user.sub,
      name: user.name || `Player ${playerIndex}`,
    };

    if (game.players[playerIndex].state) return res.status(200).json({ message: 'Tabla deja trimisa.' });

    game.players[playerIndex].state = initPlayerState(board);

    console.log(`Jucatorul ${game.players[playerIndex].user?.name || playerIndex} a trimis tabla pentru jocul ${gameId}.`);

    // Notify both players that current player submitted their board
    updateGameStatus(game);
    broadcastGameStatus(gameId);

    // Check if both boards are submitted
    if (game.players[1].state && game.players[2].state) {
      updateGameStatus(game);
      broadcastGameStatus(gameId);
    }

    return res.status(200).json({
      message: 'Tabla salvata.',
      status: game.status,
      currentTurn: game.currentTurn,
    });
  });
}

