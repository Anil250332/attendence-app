const { Server } = require('socket.io');

let io;
const userSockets = new Map(); // userId -> Set of socketIds

const initSocket = (server) => {
  io = new Server(server, {
    path: '/api/socket.io',
    cors: {
      origin: (origin, callback) => {
        // Align with app.js CORS logic which is proven to work for API calls
        callback(null, origin || '*');
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      credentials: true
    },
    transports: ['polling'], // Force polling on server as well for consistency
    allowEIO3: true,
    pingTimeout: 60000,
    pingInterval: 25000
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] New connection attempt: ${socket.id}`);

    socket.on('authenticate', (data) => {
      const { userId, role } = data;
      const normalizedRole = role?.toLowerCase();
      console.log(`[Socket] Authentication request: userId=${userId}, role=${role}, socketId=${socket.id}`);
      
      if (userId) {
        socket.join(`user_${userId}`);
        
        if (normalizedRole === 'admin' || normalizedRole === 'super admin') {
          socket.join('admin_room');
          console.log(`[Socket] Socket ${socket.id} joined admin_room`);
        }
        
        if (normalizedRole === 'manager') {
          socket.join('manager_room');
          socket.join(`manager_${userId}`);
          console.log(`[Socket] Socket ${socket.id} joined manager_room and manager_${userId}`);
        }
        
        // Track sockets for targeted messaging
        if (!userSockets.has(userId)) {
          userSockets.set(userId, new Set());
        }
        userSockets.get(userId).add(socket.id);
        
        console.log(`[Socket] User ${userId} successfully authenticated. Role: ${role}`);
      } else {
        console.warn(`[Socket] Authentication failed: No userId provided in data`, data);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log(`[Socket] Client disconnected: ${socket.id}. Reason: ${reason}`);
      // Clean up userSockets map
      for (const [userId, sockets] of userSockets.entries()) {
        if (sockets.has(socket.id)) {
          sockets.delete(socket.id);
          if (sockets.size === 0) {
            userSockets.delete(userId);
          }
          break;
        }
      }
    });

    socket.on('error', (error) => {
      console.error(`[Socket] Error for socket ${socket.id}:`, error);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

// Targeted Notification Functions
const notifyUser = async (userId, event, data) => {
  if (io) {
    const room = `user_${userId}`;
    const sockets = await io.in(room).fetchSockets();
    console.log(`[Socket] Emitting ${event} to ${room}. Members: ${sockets.length}`);
    io.to(room).emit(event, data);
    // Broadcast for debug (Remove in production)
    io.emit('notification_debug', { target: room, data });
  }
};

const notifyAdmins = async (event, data) => {
  if (io) {
    const room = 'admin_room';
    const sockets = await io.in(room).fetchSockets();
    console.log(`[Socket] Emitting ${event} to ${room}. Members: ${sockets.length}`);
    io.to(room).emit(event, data);
    // Broadcast for debug
    io.emit('notification_debug', { target: room, data });
  }
};

const notifyManagers = async (event, data) => {
  if (io) {
    const room = 'manager_room';
    const sockets = await io.in(room).fetchSockets();
    console.log(`[Socket] Emitting ${event} to ${room}. Members: ${sockets.length}`);
    io.to(room).emit(event, data);
  }
};

const notifySpecificManager = async (managerId, event, data) => {
  if (io) {
    const room = `manager_${managerId}`;
    const sockets = await io.in(room).fetchSockets();
    console.log(`[Socket] Emitting ${event} to ${room}. Members: ${sockets.length}`);
    io.to(room).emit(event, data);
    // Broadcast for debug
    io.emit('notification_debug', { target: room, data });
  }
};

module.exports = {
  initSocket,
  getIO,
  notifyUser,
  notifyAdmins,
  notifyManagers,
  notifySpecificManager
};
