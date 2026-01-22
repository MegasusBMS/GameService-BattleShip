# Battleship Game Service (Node.js)

Un mic backend pentru jocul Battle Ship care gestioneaza starea jocului, lovituri, scufundari si randul curent. Stocheaza sesiunile in memorie.

## Cerinte si conventii
- Tabla este 10x10; celulele goale sunt `0`.
- Coduri nave acceptate: `21` (2x1), `22` (2x2), `31` (3x1), `41` (4x1), `32` (U de 3x2). Orice celule ortogonal-conexe cu acelasi cod constituie o nava.
- O nava este considerata scufundata cand toate celulele acelui grup au fost lovite.
- Fiecare jucator ataca o singura data pe rand, chiar daca a nimerit.

## Rulare
```bash
npm install
npm run dev # sau npm start
```

Serverul porneste pe portul `3002` (configurabil prin `PORT`). WebSocket server este disponibil la `ws://localhost:3002/ws`.

## Endpoint-uri

### POST /create-game
Primeste UUID-urile celor 2 jucatori si creeaza o sesiune. Serverul GENEREAZA mereu `gameId` si il intoarce in raspuns.

Body:
```json
{
  "uuid1": "bb80265f-5a55-4aa6-a7f8-df4b10363c2a",
  "uuid2": "a1f2b3c4-d5e6-7890-1234-56789abcdeff"
}
```

Raspuns:
```json
{
  "gameId": "f1b6b0e2-0c1d-4e2a-bb4a-8f9d2b1c3a4e",
  "status": "waiting",
  "players": { "1": { "uuid": "bb80265f-5a55-4aa6-a7f8-df4b10363c2a" }, "2": { "uuid": "a1f2b3c4-d5e6-7890-1234-56789abcdeff" } }
}
```

Nota: Toate celelalte apeluri trebuie sa includa `gameId` in payload. Jucatorii sunt identificati prin introspecția token-ului (sub-ul trebuie sa corespunda cu uuid1 sau uuid2).

### POST /submit-board
Fiecare jucator isi trimite tabla individual, identificat prin `token`.

Body:
```json
{
  "gameId": "uuid",
  "token": "playerToken",
  "board": [[0,0,...],[...]]
}
```
- Tabla trebuie sa fie 10x10 si sa contina doar `0` sau coduri nave (21,22,31,41,32).
- Cand ambele table sunt trimise, jocul devine `active` si se alege random cine incepe.

Raspuns:
```json
{ "message": "Tabla salvata.", "status": "active" | "waiting", "currentTurn": 1 | 2 | null }
```

### POST /fire
Executa o lovitura; necesita tokenul jucatorului si joc `active`.

Body:
```json
{ "gameId": "uuid", "token": "playerToken", "x": 3, "y": 5 }
```
- Daca nu este randul tau, mutarea este ignorata si raportata.
- Daca pozitia a mai fost atacata anterior, nu se consuma randul.
- Un singur atac pe rand, chiar si la lovitura.

Raspuns:
```json
{
  "result": "hit" | "miss",
  "message": "Lovit!" | "Ratare." | "Lovit si scufundat 22.",
  "sunk": 22 | null,
  "hitCode": 22 | null,
  "nextTurn": 2,
  "winner": 1 | 2 | null,
  "loser": 1 | 2 | null
}
```

### GET /state?gameId=...
Returneaza starea minimală pentru debugging.

Raspuns:
```json
{
  "gameId": "...",
  "status": "waiting" | "active" | "finished",
  "currentTurn": 1,
  "winner": null,
  "loser": null,
  "players": {
    "1": { "sub": "...", "name": "...", "hits": [[...]], "misses": [[...]] },
    "2": { "sub": "...", "name": "...", "hits": [[...]], "misses": [[...]] }
  }
}
```

## WebSocket

### Conexiune
Conecteaza-te la `ws://localhost:3002/ws` cu query parameters:
- `token`: Bearer token pentru autentificare
- `uuid`: UUID-ul jucatorului (trebuie sa corespunda cu sub-ul din introspecție)
- `gameId`: ID-ul jocului

**URL exemplu:**
```
ws://localhost:3002/ws?token=BEARER_TOKEN&uuid=bb80265f-5a55-4aa6-a7f8-df4b10363c2a&gameId=f1b6b0e2-0c1d-4e2a-bb4a-8f9d2b1c3a4e
```

**Exemplu cod JavaScript (Browser):**
```javascript
const token = 'BEARER_TOKEN_JUCATOR';
const uuid = 'bb80265f-5a55-4aa6-a7f8-df4b10363c2a';
const gameId = 'f1b6b0e2-0c1d-4e2a-bb4a-8f9d2b1c3a4e';

const wsUrl = `ws://localhost:3002/ws?token=${encodeURIComponent(token)}&uuid=${encodeURIComponent(uuid)}&gameId=${encodeURIComponent(gameId)}`;
const ws = new WebSocket(wsUrl);

ws.onopen = () => console.log('Conectat!');
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Mesaj:', data);
  
  if (data.type === 'attack_received') {
    console.log(`Atac la (${data.x}, ${data.y}): ${data.message}`);
  }
};
ws.onerror = (error) => console.error('Eroare:', error);
ws.onclose = () => console.log('Inchis');
```

**Vezi exemple complete in:**
- `examples/websocket-client-example.js` - exemplu vanilla JavaScript
- `examples/websocket-client-react-example.jsx` - exemplu React Hook

### Evenimente primite

#### `connected`
Primit la conectare:
```json
{
  "type": "connected",
  "gameId": "...",
  "player": 1,
  "message": "Connected to game"
}
```

#### `attack_received`
Primit de jucatorul atacat (Y) cand X ataca:
```json
{
  "type": "attack_received",
  "attacker": 1,
  "x": 3,
  "y": 5,
  "result": "hit" | "miss",
  "message": "Lovit!",
  "sunk": 22 | null,
  "hitCode": 22 | null,
  "nextTurn": 2,
  "winner": null,
  "loser": null
}
```

#### `board_submitted`
Primit de jucatorul Y cand X trimite tabla:
```json
{
  "type": "board_submitted",
  "player": 1,
  "message": "Jucatorul 1 a trimis tabla."
}
```

#### `game_started`
Primit de amandoi jucatorii cand ambele table sunt trimise si jocul incepe:
```json
{
  "type": "game_started",
  "status": "active",
  "currentTurn": 1,
  "message": "Jocul a inceput!"
}
```

#### `game_ended`
Primit de amandoi jucatorii cand jocul se termina:
```json
{
  "type": "game_ended",
  "winner": 1,
  "loser": 2
}
```

## Observatii
- Gruparea navelor se face prin conectivitate ortogonala a celulelor cu acelasi cod, ceea ce acopera orice forma (inclusiv U shape) deja plasata pe tabla.
- Stocarea este in memorie; pentru productie recomandat un storage persistent.

