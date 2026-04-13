const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" }
});

let waiting = null;

io.on('connection', socket => {

  // ── Matchmaking ──────────────────────────────
  if (waiting) {
    const room = 'room-' + socket.id;

    socket.join(room);
    waiting.join(room);

    socket.room = room;
    waiting.room = room;

    socket.emit('start', { player: 2 });
    waiting.emit('start', { player: 1 });

    waiting = null;
  } else {
    waiting = socket;
  }

  // ── Relay: player input (legacy) ─────────────
  socket.on('input', data => {
    socket.to(socket.room).emit('input', data);
  });

  // ── Relay: rod positions ─────────────────────
  socket.on('rod_sync', data => {
    socket.to(socket.room).emit('rod_sync', data);
  });

  // ── Relay: ball position (host → guest) ──────
  socket.on('ball_sync', data => {
    socket.to(socket.room).emit('ball_sync', data);
  });

  // ── Relay: goal scored ───────────────────────
  socket.on('goal_sync', data => {
    socket.to(socket.room).emit('goal_sync', data);
  });

  // ── Relay: ball release mode chosen ──────────
  socket.on('release_pick', data => {
    socket.to(socket.room).emit('release_pick', data);
  });

  // ── Disconnect ───────────────────────────────
  socket.on('disconnect', () => {
    if (socket.room) {
      socket.to(socket.room).emit('opponent_left');
    }
    if (waiting === socket) waiting = null;
  });

});

app.get('/', (req, res) => {
  res.send('Foosball server running ✅');
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
