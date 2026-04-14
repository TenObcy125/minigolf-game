import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*", // Allow all origins for local dev
    methods: ["GET", "POST"]
  }
});

// Store rooms state: { [roomCode]: { players: { [socketId]: { id, playerIndex } } } }
const rooms = {};

function generateRoomCode() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('room:create', () => {
    const code = generateRoomCode();
    rooms[code] = {
      players: {
        [socket.id]: { id: socket.id, playerIndex: 1 }
      }
    };
    socket.join(code);
    socket.emit('room:created', { code, playerIndex: 1 });
    console.log(`Room created: ${code} by ${socket.id}`);
  });

  socket.on('room:join', (code) => {
    const room = rooms[code];
    if (!room) {
      socket.emit('room:error', 'Pokój nie istnieje');
      return;
    }

    const playerIds = Object.keys(room.players);
    if (playerIds.length >= 2) {
      socket.emit('room:error', 'Pokój jest pełny');
      return;
    }

    // Join as player 2
    room.players[socket.id] = { id: socket.id, playerIndex: 2 };
    socket.join(code);
    socket.emit('room:joined', { code, playerIndex: 2 });
    
    // Notify room that game started
    io.to(code).emit('game:start', { message: 'Obaj gracze dołączyli, zaczynamy!' });
    console.log(`User ${socket.id} joined room ${code}`);
  });

  socket.on('game:stroke', (data) => {
    // data: { code, vx, vy }
    const { code, vx, vy } = data;
    // Broadcast to the other player in the room
    socket.to(code).emit('game:stroke', { vx, vy });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    for (const code in rooms) {
      if (rooms[code].players[socket.id]) {
        delete rooms[code].players[socket.id];
        socket.to(code).emit('room:player_left', { message: 'Przeciwnik wyszedł z gry.' });
        if (Object.keys(rooms[code].players).length === 0) {
          delete rooms[code]; // Clean up empty rooms
        }
      }
    }
  });

  socket.on('client:ping', () => {
    socket.emit('server:pong', { message: 'pong' });
  });
});

const PORT = 3000;
httpServer.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
