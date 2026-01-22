export const GAME_STATUS = {
  WAITING_FOR_PLAYERS: 'Waiting for players',
  WAITING_FOR_PLAYER_1_BOARD: 'Waiting for player 1 board',
  WAITING_FOR_PLAYER_2_BOARD: 'Waiting for player 2 board',
  WAITING_PLAYER_1_TO_SHOOT: 'Waiting player 1 to shoot',
  WAITING_PLAYER_2_TO_SHOOT: 'Waiting player 2 to shoot',
  SHOOTING: 'Shooting',
  ENDED: 'Ended',
};

const PLAYERS = [1, 2];

function playerSubmittedBoard(game, playerIndex) {
  return Boolean(game?.players?.[playerIndex]?.state);
}

export function deriveGameStatus(game) {
  if (!game) return GAME_STATUS.WAITING_FOR_PLAYERS;

  if (game.winner) {
    return GAME_STATUS.ENDED;
  }

  const player1Ready = playerSubmittedBoard(game, 1);
  const player2Ready = playerSubmittedBoard(game, 2);

  if (!player1Ready && !player2Ready) {
    return GAME_STATUS.WAITING_FOR_PLAYERS;
  }

  if (player1Ready && !player2Ready) {
    return GAME_STATUS.WAITING_FOR_PLAYER_2_BOARD;
  }

  if (!player1Ready && player2Ready) {
    return GAME_STATUS.WAITING_FOR_PLAYER_1_BOARD;
  }

  const turn = game.currentTurn === 2 ? 2 : 1;
  return turn === 1
    ? GAME_STATUS.WAITING_PLAYER_1_TO_SHOOT
    : GAME_STATUS.WAITING_PLAYER_2_TO_SHOOT;
}

export function updateGameStatus(game) {
  if (!game) return null;
  const status = deriveGameStatus(game);
  game.status = status;
  return status;
}

export function setShootingStatus(game) {
  if (!game) return null;
  game.status = GAME_STATUS.SHOOTING;
  return game.status;
}


