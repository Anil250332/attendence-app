import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import io from 'socket.io-client/dist/socket.io.js';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import ExpoConstants from 'expo-constants';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { addNotification, fetchNotifications } from '../store/slices/notificationSlice';
import { fetchAttendance } from '../store/slices/attendanceSlice';
import { fetchProfile } from '../store/slices/authSlice';
import { API_BASE_URL } from '../constants/api';
import { apiService } from '../services/apiService';

const SOCKET_URL = API_BASE_URL.replace('/api', '');

interface SocketContextType {
  socket: any;
  lastNotification: any;
  clearNotification: () => void;
  refreshAllData: () => void;
}

const SocketContext = createContext<SocketContextType | null>(null);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useAppDispatch();
  const socketRef = useRef<any>(null);
  const { user, token } = useAppSelector((state) => state.auth);
  const [lastNotification, setLastNotification] = useState<any>(null);
  const processedNotificationsRef = useRef<Set<string>>(new Set());

  const showLocalNotification = async (data: any) => {
    if (Platform.OS === 'web') return;
    
    // Create a unique key for de-duplication (Message + Type + ID if available)
    const notificationKey = `${data.message}-${data.type}-${data.id || ''}`;
    
    // Skip if already processed in the last 2 seconds
    if (processedNotificationsRef.current.has(notificationKey)) {
      return;
    }
    
    processedNotificationsRef.current.add(notificationKey);
    // Cleanup key after 2 seconds
    setTimeout(() => {
      processedNotificationsRef.current.delete(notificationKey);
    }, 2000);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Adryter 🚀",
        body: data.message,
        data: data.data || {},
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: null,
    });
  };

  useEffect(() => {
    if (token && user) {
      if (socketRef.current) return;

      console.log('[Socket] Connecting...');
      socketRef.current = io(SOCKET_URL, {
        path: '/api/socket.io',
        transports: ['websocket', 'polling'],
      });

      socketRef.current.on('connect', () => {
        console.log('[Socket] Connected');
        const socketRole = user.role?.toLowerCase() === 'manager' ? 'manager' : 'user';
        socketRef.current?.emit('authenticate', { 
          userId: user.id, 
          role: socketRole
        });
      });

      socketRef.current.on('REFRESH_DATA', (data: any) => {
        console.log('[Socket] Refresh Data:', data);
        dispatch(fetchAttendance(100));
        dispatch(fetchProfile());
        dispatch(fetchNotifications());
      });

      socketRef.current.on('notification', (data: any) => {
        console.log('[Socket] Notification:', data);
        
        setLastNotification({ ...data, _ts: Date.now() });
        
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        
        dispatch(addNotification({
          id: data.id || Date.now(),
          message: data.message,
          type: data.type || 'info',
          isRead: false,
          createdAt: new Date().toISOString()
        }));

        showLocalNotification(data);

        if (['ATTENDANCE_MARKED', 'CHECK_IN', 'CHECK_OUT'].includes(data.type)) {
          dispatch(fetchAttendance(100));
          dispatch(fetchProfile());
        }
      });

      socketRef.current.on('disconnect', () => {
        console.log('[Socket] Disconnected');
      });
    }

    return () => {
      if (socketRef.current) {
        console.log('[Socket] Cleanup');
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [token, user?.id, dispatch]);

  useEffect(() => {
    const registerPushToken = async () => {
      if (!token || !user || Platform.OS === 'web') return;
      try {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        
        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        
        if (finalStatus !== 'granted') {
          console.log('[Push] Notification permission not granted');
          return;
        }

        const projectId = 
          ExpoConstants.expoConfig?.extra?.eas?.projectId ?? 
          ExpoConstants.easConfig?.projectId;

        if (!projectId) {
          console.warn('[Push] EAS Project ID not found in app config. Cannot fetch push token.');
          return;
        }

        const tokenData = await Notifications.getExpoPushTokenAsync({
          projectId,
        });

        const pushToken = tokenData.data;
        console.log('[Push] Expo push token retrieved:', pushToken);

        // Register push token with backend
        await apiService.registerPushToken(pushToken);
        console.log('[Push] Push token registered with backend successfully');
      } catch (err) {
        console.error('[Push] Error registering push token:', err);
      }
    };

    registerPushToken();
  }, [token, user?.id]);

  const refreshAllData = () => {
    dispatch(fetchAttendance(100));
    dispatch(fetchProfile());
    dispatch(fetchNotifications());
  };

  return (
    <SocketContext.Provider value={{ 
      socket: socketRef.current, 
      lastNotification, 
      clearNotification: () => setLastNotification(null),
      refreshAllData
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocketContext = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocketContext must be used within a SocketProvider');
  }
  return context;
};
