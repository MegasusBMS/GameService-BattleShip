import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { registerCreateGame } from './routes/createGame.js';
import { registerSubmitBoard } from './routes/submitBoard.js';
import { registerFire } from './routes/fire.js';
import { registerState } from './routes/state.js';
import { setupWebSocket } from './websocket/socketManager.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '256kb' }));

// Register endpoints
registerCreateGame(app);
registerSubmitBoard(app);
registerFire(app);
registerState(app);

const PORT = process.env.PORT || 3002;
const server = createServer(app);

// Setup WebSocket server
setupWebSocket(server);

server.listen(PORT, () => {
  console.log(`Game service is running on port ${PORT}`);
  console.log(`WebSocket server available at ws://localhost:${PORT}/ws`);
});
