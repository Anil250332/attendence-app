import { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client/dist/socket.io.js';
import { useAppSelector, useAppDispatch } from './useRedux';
import { addNotification, fetchNotifications } from '../store/slices/notificationSlice';
import { fetchAttendance } from '../store/slices/attendanceSlice';
import { fetchProfile } from '../store/slices/authSlice';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';

import { API_BASE_URL } from '../constants/api';

// Derived from API_BASE_URL (removing /api)
const SOCKET_URL = API_BASE_URL.replace('/api', ''); 

export const useSocket = () => {
  const dispatch = useAppDispatch();
  const socketRef = useRef<any>(null);
  const { user, token } = useAppSelector((state) => state.auth);
  const [lastNotification, setLastNotification] = useState<any>(null);

  const showLocalNotification = async (data: any) => {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Adryter 🚀",
        body: data.message,
        data: data.data || {},
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: null, // show immediately
    });
  };

  useEffect(() => {
    if (token && user) {
      if (socketRef.current) return;  

      socketRef.current = io(SOCKET_URL, {
        path: '/api/socket.io',
        transports: ['websocket', 'polling'], // Prioritize WebSocket
      });

      socketRef.current.on('connect', () => {
        console.log('Mobile socket connected via WebSocket');
        socketRef.current?.emit('authenticate', { 
          userId: user.id, 
          role: user.role === 'Manager' ? 'manager' : 'user' 
        });
      });

      // Handle Generic Data Refresh
      socketRef.current.on('REFRESH_DATA', (data: any) => {
        console.log('Real-time Refresh Triggered:', data);
        dispatch(fetchAttendance(30));
        dispatch(fetchProfile());
        dispatch(fetchNotifications());
      });

      socketRef.current.on('notification', (data: any) => {
        console.log('Mobile notification received:', data);
        setLastNotification(data);
        
        // 1. Haptic feedback
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        // 2. Dispatch to Redux (This triggers the custom NotificationBanner)
        dispatch(addNotification({
          id: data.id || Date.now(),
          message: data.message,
          type: data.type || 'info',
          isRead: false,
          createdAt: new Date().toISOString()
        }));

        // 3. Show Native Notification (for background or fallback)
        showLocalNotification(data);

        // Data refresh is now handled by REFRESH_DATA event generally,
        // but keeping it here for safety on specific types
        if (data.type === 'ATTENDANCE_MARKED' || data.type === 'CHECK_IN' || data.type === 'CHECK_OUT') {
          dispatch(fetchAttendance(30));
          dispatch(fetchProfile());
        }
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
  }, [token, user?.id, dispatch]);

  return {
    socket: socketRef.current,
    lastNotification,
    clearNotification: () => setLastNotification(null),
    refreshAllData: () => {
      dispatch(fetchAttendance(30));
      dispatch(fetchProfile());
      dispatch(fetchNotifications());
    }
  };
};
