import { WebSocketServer } from 'ws';
import { games } from '../store/games.js';
import { updateGameStatus } from '../lib/gameStatus.js';

const statusConnections = new Map(); // Map<gameId, Set<ws>>

function getOrCreateStatusConnections(gameId) {
  if (!statusConnections.has(gameId)) {
    statusConnections.set(gameId, new Set());
  }
  return statusConnections.get(gameId);
}

function removeStatusConnection(gameId, ws) {
  const connections = statusConnections.get(gameId);
  if (!connections) return;
  connections.delete(ws);
  if (connections.size === 0) {
    statusConnections.delete(gameId);
  }
}

function buildGameStatusPayload(game) {
  if (!game) {
    return null;
  }

  updateGameStatus(game);

  const players = {};
  [1, 2].forEach((index) => {
    const player = game.players[index];
    players[index] = {
      uuid: player?.uuid ?? null,
      name: player?.user?.name ?? player?.uuid ?? `Player ${index}`,
      sub: player?.user?.sub ?? null,
      boardSubmitted: Boolean(player?.state),
      hits: player?.state?.hits ?? [],
      misses: player?.state?.misses ?? [],
    };
  });

  return {
    type: 'game_status',
    gameId: game.id,
    status: game.status,
    currentTurn: game.currentTurn,
    winner: game.winner,
    loser: game.loser,
    players,
    createdAt: game.createdAt,
    updatedAt: Date.now(),
    events: game.events ?? [],
  };
}

function sendGameStatus(gameId, ws) {
  const game = games.get(gameId);
  const payload = buildGameStatusPayload(game);
  if (!payload || ws.readyState !== 1) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch (error) {
    console.error(`Failed to send game status for ${gameId}:`, error);
  }
}

export function broadcastGameStatus(gameId) {
  const watchers = statusConnections.get(gameId);
  if (!watchers || watchers.size === 0) return;

  const game = games.get(gameId);
  const payload = buildGameStatusPayload(game);
  if (!payload) return;

  const message = JSON.stringify(payload);
  watchers.forEach((ws) => {
    if (ws.readyState === 1) {
      try {
        ws.send(message);
      } catch (error) {
        console.error(`Failed to broadcast status for ${gameId}:`, error);
      }
    } else {
      removeStatusConnection(gameId, ws);
    }
  });
}

export function setupWebSocket(server) {
  const statusWss = new WebSocketServer({ server, path: '/ws/status' });

  statusWss.on('connection', (ws, req) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const gameId = url.searchParams.get('gameId');

    if (!gameId) {
      ws.close(1008, 'Missing gameId');
      return;
    }

    const game = games.get(gameId);
    if (!game) {
      ws.send(JSON.stringify({
        type: 'game_status',
        gameId,
        status: 'Game not found',
      }));
      ws.close(1008, 'Game not found');
      return;
    }

    getOrCreateStatusConnections(gameId).add(ws);
    ws.gameId = gameId;

    console.log(`Game status WebSocket connected: gameId=${gameId}`);
    sendGameStatus(gameId, ws);

    ws.on('close', () => {
      removeStatusConnection(gameId, ws);
      console.log(`Game status WebSocket disconnected: gameId=${gameId}`);
    });

    ws.on('error', (error) => {
      console.error(`Game status WebSocket error for gameId=${gameId}:`, error);
      removeStatusConnection(gameId, ws);
    });
  });

  return statusWss;
}

