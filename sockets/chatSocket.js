const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const { getDB } = require('../config/db');
const appEvents = require('../utils/appEvents');

function configureChat(io) {
  // Authenticate the Socket.IO handshake with the same JWT used by REST APIs.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication token required'));
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (!ObjectId.isValid(payload.userId)) return next(new Error('Invalid token'));
      const user = await getDB().collection('users').findOne(
        { _id: new ObjectId(payload.userId) }, { projection: { password: 0 } }
      );
      if (!user) return next(new Error('User not found'));
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[SOCKET] User connected: ${socket.user.username}`);
    socket.join('general');
    socket.emit('chat:system', { message: 'Connected to the general chat room', room: 'general' });

    socket.on('chat:join', (roomName, acknowledgement) => {
      const room = typeof roomName === 'string' ? roomName.trim() : '';
      if (!room || room.length > 40) {
        if (typeof acknowledgement === 'function') acknowledgement({ error: 'Room name must be 1–40 characters' });
        return;
      }
      socket.join(room);
      if (typeof acknowledgement === 'function') acknowledgement({ joined: room });
      io.to(room).emit('chat:system', { message: `${socket.user.username} joined`, room });
    });

    socket.on('chat:message', async (payload, acknowledgement) => {
      try {
        const message = payload && typeof payload.message === 'string' ? payload.message.trim() : '';
        const room = payload && typeof payload.room === 'string' ? payload.room.trim() : 'general';
        if (!message || message.length > 1000) {
          if (typeof acknowledgement === 'function') acknowledgement({ error: 'Message must be 1–1000 characters' });
          return;
        }
        if (!room || !socket.rooms.has(room)) {
          if (typeof acknowledgement === 'function') acknowledgement({ error: 'Join the room before sending messages' });
          return;
        }
        const chatMessage = {
          username: socket.user.username,
          userId: socket.user._id,
          room,
          message,
          createdAt: new Date()
        };
        const result = await getDB().collection('messages').insertOne(chatMessage);
        chatMessage._id = result.insertedId;
        io.to(room).emit('chat:message', chatMessage);
        appEvents.emit('chat:message', { username: socket.user.username, room });
        if (typeof acknowledgement === 'function') acknowledgement({ sent: true, id: result.insertedId });
      } catch (error) {
        if (typeof acknowledgement === 'function') acknowledgement({ error: 'Unable to send message' });
      }
    });

    socket.on('disconnect', (reason) => {
      console.log(`[SOCKET] User disconnected: ${socket.user.username} (${reason})`);
    });
  });
}

module.exports = configureChat;
