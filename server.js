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

  socket.on('input', data => {
    socket.to(socket.room).emit('input', data);
  });

  socket.on('disconnect', () => {
    if (socket.room) {
      socket.to(socket.room).emit('opponent_left');
    }
    if (waiting === socket) waiting = null;
  });
});

app.get('/', (req, res) => {
  res.send('Server running');
});

const PORT = process.env.PORT || 3000;
server.listen(PORT);
