import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { apiService } from '../services/apiService';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';

export default function NotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await apiService.getNotifications();
      if (res.success) {
        setNotifications(res.data);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAllAsRead = async () => {
    try {
      const res = await apiService.markAllNotificationsAsRead();
      if (res.success) {
        setNotifications([]);
      }
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.notificationCard}>
      <View style={styles.iconContainer}>
        <View style={styles.iconBg}>
          <Feather name="bell" size={rf(18)} color="#61005A" />
        </View>
      </View>
      <View style={styles.contentContainer}>
        <Text style={styles.message}>{item.message}</Text>
        <View style={styles.footer}>
          <Text style={styles.time}>
            {new Date(item.createdAt).toLocaleDateString()} at {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen 
        options={{
          headerShown: true,
          headerTitle: 'Notifications',
          headerTitleStyle: { fontWeight: 'bold' },
          headerShadowVisible: false,
          headerLeft: () => (
            <TouchableOpacity 
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/');
                }
              }} 
              style={{ marginLeft: 10 }}
            >
              <Feather name="arrow-left" size={24} color="#000" />
            </TouchableOpacity>
          ),
          headerRight: () => notifications.length > 0 ? (
            <TouchableOpacity onPress={handleMarkAllAsRead} style={{ marginRight: 15 }}>
              <Text style={{ color: '#61005A', fontWeight: 'bold', fontSize: rf(12) }}>Clear All</Text>
            </TouchableOpacity>
          ) : null,
        }} 
      />
      <StatusBar style="dark" />
      
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#61005A" />
        </View>
      ) : (
        <FlatList
          data={notifications}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#61005A" />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBg}>
                <Feather name="bell-off" size={rf(40)} color="#94A3B8" />
              </View>
              <Text style={styles.emptyTitle}>No new notifications</Text>
              <Text style={styles.emptySubtitle}>You&apos;re all caught up!</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F4FF',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: moderateScale(20),
    paddingTop: moderateScale(10),
  },
  notificationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    padding: moderateScale(16),
    marginBottom: verticalScale(16),
    flexDirection: 'row',
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  iconContainer: {
    marginRight: scale(12),
  },
  iconBg: {
    width: scale(40),
    height: scale(40),
    backgroundColor: '#FCE7FC',
    borderRadius: scale(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    flex: 1,
  },
  message: {
    fontSize: rf(14),
    color: '#1E293B',
    fontWeight: '500',
    lineHeight: rf(20),
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: verticalScale(12),
  },
  time: {
    fontSize: rf(11),
    color: '#64748B',
  },
  readButton: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: scale(10),
    paddingVertical: verticalScale(6),
    borderRadius: scale(8),
  },
  readButtonText: {
    fontSize: rf(11),
    color: '#61005A',
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: hp(20),
  },
  emptyIconBg: {
    width: scale(80),
    height: scale(80),
    backgroundColor: '#FFFFFF',
    borderRadius: scale(40),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  emptyTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#475569',
    marginBottom: verticalScale(4),
  },
  emptySubtitle: {
    fontSize: rf(14),
    color: '#94A3B8',
  },
});
