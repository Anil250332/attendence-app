import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, Text, View, Animated, TouchableOpacity, PanResponder } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rf, scale, verticalScale } from '../../utils/responsive';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { useRouter } from 'expo-router';

// This component will be mounted globally in _layout.tsx
// It listens for a "currentBanner" in the redux state or we can use an Event Emitter
// For simplicity, let's use a global event system or just Redux

export default function NotificationBanner() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [notification, setNotification] = useState<any>(null);
  const translateY = React.useRef(new Animated.Value(-200)).current;

  // We'll use a simple listener on the "lastNotification" from a custom hook or similar
  // But for this implementation, let's assume we trigger it via a global state change
  // I will add a 'latest' field to notificationSlice

  const latest = useAppSelector((state) => state.notifications.notifications[0]);
  const [lastId, setLastId] = useState<number | null>(null);

  useEffect(() => {
    if (latest && latest.id !== lastId && !latest.isRead) {
      setLastId(latest.id);
      showNotification(latest);
    }
  }, [latest]);

  const showNotification = (data: any) => {
    setNotification(data);
    setVisible(true);
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      tension: 40,
      friction: 8,
    }).start();

    // Auto hide after 5 seconds
    setTimeout(() => {
      hideNotification();
    }, 5000);
  };

  const hideNotification = () => {
    Animated.timing(translateY, {
      toValue: -200,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setVisible(false);
      setNotification(null);
    });
  };

  if (!visible || !notification) return null;

  const getIcon = () => {
    switch (notification.type) {
      case 'LEAVE_APPROVED': return { name: 'check-circle' as const, color: '#059669' };
      case 'LEAVE_REJECTED': return { name: 'x-circle' as const, color: '#DC2626' };
      case 'ATTENDANCE_MARKED': return { name: 'calendar' as const, color: '#61005A' };
      default: return { name: 'bell' as const, color: '#61005A' };
    }
  };

  const icon = getIcon();

  return (
    <Animated.View
      style={[
        styles.container,
        { transform: [{ translateY }], paddingTop: insets.top + verticalScale(10) }
      ]}
    >
      <TouchableOpacity 
        style={styles.banner} 
        activeOpacity={0.9}
        onPress={() => {
          hideNotification();
          router.push('/notifications');
        }}
      >
        <View style={styles.iconContainer}>
          <Feather name={icon.name} size={rf(20)} color={icon.color} />
        </View>
        <View style={styles.content}>
          <Text style={styles.title}>New Notification</Text>
          <Text style={styles.message} numberOfLines={2}>
            {notification.message}
          </Text>
        </View>
        <View style={styles.dragHandle} />
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    paddingHorizontal: scale(16),
  },
  banner: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: scale(24),
    flexDirection: 'row',
    alignItems: 'center',
    padding: scale(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  iconContainer: {
    width: scale(44),
    height: scale(44),
    borderRadius: scale(15),
    backgroundColor: '#F8F4FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(12),
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: rf(12),
    fontWeight: '800',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: verticalScale(2),
  },
  message: {
    fontSize: rf(14),
    color: '#0F172A',
    fontWeight: '600',
    lineHeight: rf(18),
  },
  dragHandle: {
    width: scale(4),
    height: verticalScale(30),
    borderRadius: 2,
    backgroundColor: '#F1F5F9',
    marginLeft: scale(8),
  }
});
