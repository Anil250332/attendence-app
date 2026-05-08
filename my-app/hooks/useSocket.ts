import { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client/dist/socket.io.js';
import { useAppSelector } from './useRedux';

import { API_BASE_URL } from '../constants/api';

// Derived from API_BASE_URL (removing /api)
// Note: 'localhost' only works for web/emulator. Use PC IP for physical devices.
const SOCKET_URL = API_BASE_URL.replace('/api', ''); 

export const useSocket = () => {
  const socketRef = useRef<any>(null);
  const { user, token } = useAppSelector((state) => state.auth);
  const [lastNotification, setLastNotification] = useState<any>(null);

  useEffect(() => {
    if (token && user) {
      if (socketRef.current) return;  

      socketRef.current = io(SOCKET_URL, {
        path: '/api/socket.io',
        transports: ['polling'],
      });

      socketRef.current.on('connect', () => {
        console.log('Mobile socket connected');
        socketRef.current?.emit('authenticate', { 
          userId: user.id, 
          role: user.role === 'Manager' ? 'manager' : 'user' 
        });
      });

      socketRef.current.on('notification', (data) => {
        console.log('Mobile notification received:', data);
        setLastNotification(data);
      });

      socketRef.current.on('disconnect', () => {
        console.log('Mobile socket disconnected');
      });
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [token, user]);

  return {
    socket: socketRef.current,
    lastNotification,
    clearNotification: () => setLastNotification(null)
  };
};
