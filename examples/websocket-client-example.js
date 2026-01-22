// Exemplu de conexiune WebSocket pentru jucator
// Pentru browser sau React Native (folosind biblioteca ws sau react-native)

// Configurare
const WS_URL = 'ws://localhost:3002/ws';
const token = 'BEARER_TOKEN_JUCATOR'; // Token-ul jucatorului
const uuid = 'bb80265f-5a55-4aa6-a7f8-df4b10363c2a'; // UUID-ul jucatorului (sub din introspectie)
const gameId = 'f1b6b0e2-0c1d-4e2a-bb4a-8f9d2b1c3a4e'; // ID-ul jocului

// Construieste URL-ul cu query parameters
const wsUrl = `${WS_URL}?token=${encodeURIComponent(token)}&uuid=${encodeURIComponent(uuid)}&gameId=${encodeURIComponent(gameId)}`;

// Pentru browser (WebSocket nativ)
const ws = new WebSocket(wsUrl);

// Event handlers
ws.onopen = () => {
  console.log('WebSocket conectat!');
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Mesaj primit:', data);

  switch (data.type) {
    case 'connected':
      console.log(`Conectat ca jucator ${data.player} in jocul ${data.gameId}`);
      break;

    case 'attack_received':
      console.log(`Atac primit de la jucatorul ${data.attacker} la pozitia (${data.x}, ${data.y})`);
      console.log(`Rezultat: ${data.result} - ${data.message}`);
      if (data.sunk) {
        console.log(`Nava ${data.sunk} a fost scufundata!`);
      }
      console.log(`Urmatorul rand: jucatorul ${data.nextTurn}`);
      break;

    case 'game_ended':
      if (data.winner === 1 || data.winner === 2) {
        console.log(`Jocul s-a terminat! Castigator: jucatorul ${data.winner}, Pierzator: jucatorul ${data.loser}`);
      }
      break;

    default:
      console.log('Eveniment necunoscut:', data);
  }
};

ws.onerror = (error) => {
  console.error('Eroare WebSocket:', error);
};

ws.onclose = (event) => {
  console.log('WebSocket inchis:', event.code, event.reason);
  if (event.code !== 1000) {
    console.log('Conexiunea s-a inchis neasteptat. Reincercare...');
    // Poti implementa logica de reincercare aici
  }
};

// Pentru a trimite mesaje (daca e necesar in viitor)
function sendMessage(message) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  } else {
    console.error('WebSocket nu este deschis');
  }
}

// Exemplu de utilizare pentru React Native (cu react-native)
/*
import { io } from 'socket.io-client'; // Daca folosesti socket.io
// SAU
import WebSocket from 'react-native-websocket'; // Daca folosesti react-native-websocket

const ws = new WebSocket(wsUrl);

ws.onOpen = () => {
  console.log('Conectat!');
};

ws.onMessage = (message) => {
  const data = JSON.parse(message.data);
  console.log('Mesaj:', data);
};

ws.onError = (error) => {
  console.error('Eroare:', error);
};

ws.onClose = () => {
  console.log('Inchis');
};
*/

