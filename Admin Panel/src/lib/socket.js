import { io } from 'socket.io-client';

import { BACKEND_URL } from '../config/env';

const SOCKET_URL = BACKEND_URL;

class SocketService {
  constructor() {
    this.socket = null;
  }

  connect(userId, role) {
    if (this.socket) return;

    this.socket = io(SOCKET_URL, {
      path: '/api/socket.io',
      transports: ['websocket', 'polling'],
      withCredentials: true
    });

    this.socket.on('connect', () => {
      console.log('Connected to socket server');
      this.socket.emit('authenticate', { userId, role });
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from socket server');
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  onNotification(callback) {
    if (this.socket) {
      this.socket.on('notification', callback);
    }
  }

  offNotification(callback) {
    if (this.socket) {
      if (callback) {
        this.socket.off('notification', callback);
      } else {
        this.socket.off('notification');
      }
    }
  }
  onDataRefresh(callback) {
    if (this.socket) {
      this.socket.on('REFRESH_DATA', callback);
    }
  }

  offDataRefresh(callback) {
    if (this.socket) {
      if (callback) {
        this.socket.off('REFRESH_DATA', callback);
      } else {
        this.socket.off('REFRESH_DATA');
      }
    }
  }
}

export const socketService = new SocketService();
