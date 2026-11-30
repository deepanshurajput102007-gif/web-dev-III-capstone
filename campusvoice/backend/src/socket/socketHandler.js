const jwt = require('jsonwebtoken');
const User = require('../models/User');

function initSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication required for WebSocket connection'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id name role department');
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid WebSocket token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = String(socket.user._id);
    socket.join(`user:${userId}`);
    socket.join(`role:${socket.user.role}`);
    if (socket.user.department) {
      socket.join(`department:${String(socket.user.department)}`);
    }

    socket.emit('socket:connected', {
      userId,
      role: socket.user.role,
    });

    socket.on('disconnect', () => {
      // Rooms are cleaned up automatically on disconnect
    });
  });
}

function emitToUser(io, userId, event, payload) {
  if (!io || !userId) return;
  io.to(`user:${String(userId)}`).emit(event, payload);
}

module.exports = { initSocket, emitToUser };
