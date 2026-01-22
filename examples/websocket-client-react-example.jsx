// Exemplu React Hook pentru WebSocket
import { useEffect, useRef, useState } from 'react';

export function useGameSocket(token, uuid, gameId) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [player, setPlayer] = useState(null);
  const [lastAttack, setLastAttack] = useState(null);
  const [gameEnded, setGameEnded] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!token || !uuid || !gameId) return;

    const WS_URL = 'ws://localhost:3002/ws';
    const wsUrl = `${WS_URL}?token=${encodeURIComponent(token)}&uuid=${encodeURIComponent(uuid)}&gameId=${encodeURIComponent(gameId)}`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('WebSocket conectat!');
      setConnected(true);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log('Mesaj primit:', data);

      switch (data.type) {
        case 'connected':
          setPlayer(data.player);
          break;

        case 'attack_received':
          setLastAttack({
            attacker: data.attacker,
            x: data.x,
            y: data.y,
            result: data.result,
            message: data.message,
            sunk: data.sunk,
            hitCode: data.hitCode,
            nextTurn: data.nextTurn,
          });
          break;

        case 'game_ended':
          setGameEnded({
            winner: data.winner,
            loser: data.loser,
          });
          break;

        default:
          console.log('Eveniment necunoscut:', data);
      }
    };

    ws.onerror = (error) => {
      console.error('Eroare WebSocket:', error);
      setConnected(false);
    };

    ws.onclose = (event) => {
      console.log('WebSocket inchis:', event.code, event.reason);
      setConnected(false);
      // Reincercare automata daca nu a fost inchis intentionat
      if (event.code !== 1000) {
        setTimeout(() => {
          setSocket(null); // Va declansa re-conectarea
        }, 3000);
      }
    };

    setSocket(ws);

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [token, uuid, gameId]);

  return {
    socket,
    connected,
    player,
    lastAttack,
    gameEnded,
  };
}

// Utilizare in componenta React:
/*
function GameComponent() {
  const token = 'BEARER_TOKEN';
  const uuid = 'bb80265f-5a55-4aa6-a7f8-df4b10363c2a';
  const gameId = 'f1b6b0e2-0c1d-4e2a-bb4a-8f9d2b1c3a4e';

  const { connected, player, lastAttack, gameEnded } = useGameSocket(token, uuid, gameId);

  return (
    <div>
      <p>Status: {connected ? 'Conectat' : 'Deconectat'}</p>
      {player && <p>Jucator: {player}</p>}
      {lastAttack && (
        <div>
          <p>Atac primit la ({lastAttack.x}, {lastAttack.y})</p>
          <p>Rezultat: {lastAttack.message}</p>
        </div>
      )}
      {gameEnded && (
        <p>Joc terminat! Castigator: {gameEnded.winner}</p>
      )}
    </div>
  );
}
*/

