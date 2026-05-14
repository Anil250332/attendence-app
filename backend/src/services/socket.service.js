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
    transports: ['websocket', 'polling'], // Allow WebSocket for high performance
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

// Generic Data Refresh Trigger
const emitRefresh = (target, type = 'all') => {
  if (io) {
    if (!target) return;
    
    // Target can be a userId (string/number) or a special room like 'admin_room'
    const room = (typeof target === 'number' || (typeof target === 'string' && !target.includes('_room'))) 
      ? `user_${target}` 
      : target;
      
    console.log(`[Socket] Requesting data refresh for ${room}, Type: ${type}`);
    io.to(room).emit('REFRESH_DATA', { type });
  }
};

// Targeted Notification Functions
const notifyUser = async (userId, event, data) => {
  if (io) {
    const room = `user_${userId}`;
    const roomSockets = io.sockets.adapter.rooms.get(room);
    console.log(`[Socket] notifyUser -> room: ${room}, sockets in room: ${roomSockets ? roomSockets.size : 0}`);
    io.to(room).emit(event, data);
    // Also trigger a refresh when a notification is sent
    emitRefresh(userId);
  }
};

const notifyAdmins = async (event, data) => {
  if (io) {
    const room = 'admin_room';
    const roomSockets = io.sockets.adapter.rooms.get(room);
    console.log(`[Socket] notifyAdmins -> room: ${room}, sockets in room: ${roomSockets ? roomSockets.size : 0}`);
    io.to(room).emit(event, data);
  }
};

const notifyManagers = async (event, data) => {
  if (io) {
    const room = 'manager_room';
    const roomSockets = io.sockets.adapter.rooms.get(room);
    console.log(`[Socket] notifyManagers -> room: ${room}, sockets in room: ${roomSockets ? roomSockets.size : 0}`);
    io.to(room).emit(event, data);
  }
};

const notifySpecificManager = async (managerId, event, data) => {
  if (io) {
    const room = `manager_${managerId}`;
    const roomSockets = io.sockets.adapter.rooms.get(room);
    console.log(`[Socket] notifySpecificManager -> room: ${room}, sockets in room: ${roomSockets ? roomSockets.size : 0}`);
    io.to(room).emit(event, data);
  }
};

module.exports = {
  initSocket,
  getIO,
  emitRefresh,
  notifyUser,
  notifyAdmins,
  notifyManagers,
  notifySpecificManager
};
