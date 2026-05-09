import React, { useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  SafeAreaView, 
  ActivityIndicator,
  RefreshControl,
  Platform,
  StatusBar
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { wp, hp, rf, scale, verticalScale } from '../../utils/responsive';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { fetchNotifications, markRead, markAllRead } from '../../store/slices/notificationSlice';
import { useRouter } from 'expo-router';

export default function NotificationsScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { notifications, isLoading, error } = useAppSelector((state) => state.notifications);

  const load = useCallback(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkAllRead = () => {
    dispatch(markAllRead());
  };

  const handleNotificationPress = (id: number) => {
    dispatch(markRead(id));
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      activeOpacity={0.7}
      onPress={() => handleNotificationPress(item.id)}
      style={[styles.notificationCard, !item.isRead && styles.unreadCard]}
    >
      <View style={[styles.iconContainer, !item.isRead && styles.unreadIconBg]}>
        <Feather name={item.isRead ? "bell" : "bell"} size={rf(20)} color={item.isRead ? "#94A3B8" : "#61005A"} />
      </View>
      <View style={styles.contentContainer}>
        <Text style={[styles.messageText, !item.isRead && styles.unreadText]}>{item.message}</Text>
        <Text style={styles.timeText}>
          {new Date(item.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      {!item.isRead && <View style={styles.unreadDot} />}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => router.back()}
          >
            <Feather name="arrow-left" size={rf(22)} color="#0F172A" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Notifications</Text>
            <Text style={styles.headerSubtitle}>Stay updated with your activities</Text>
          </View>
          {notifications.length > 0 && (
            <TouchableOpacity onPress={handleMarkAllRead} style={styles.markAllBtn}>
              <Feather name="check-circle" size={rf(18)} color="#61005A" />
            </TouchableOpacity>
          )}
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {isLoading && notifications.length === 0 ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator color="#61005A" size="large" />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBg}>
              <Feather name="bell-off" size={rf(40)} color="#94A3B8" />
            </View>
            <Text style={styles.emptyText}>No notifications yet</Text>
            <Text style={styles.emptySubtext}>We&apos;ll notify you when something important happens.</Text>
          </View>
        ) : (
          <FlatList
            data={notifications}
            renderItem={renderItem}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={isLoading} onRefresh={load} tintColor="#61005A" />
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F4FF',
    paddingTop: Platform.OS === 'android' ? verticalScale(30) : 0, // Fix cutting off on Android
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(5),
    paddingVertical: verticalScale(16),
    backgroundColor: '#F8F4FF',
  },
  backButton: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(12),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: scale(16),
  },
  headerTitle: {
    fontSize: rf(24),
    fontWeight: '900',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: rf(12),
    color: '#64748B',
    fontWeight: '600',
    marginTop: verticalScale(2),
  },
  markAllBtn: {
    padding: scale(8),
  },
  listContent: {
    paddingHorizontal: wp(5),
    paddingTop: verticalScale(10),
    paddingBottom: verticalScale(40),
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: scale(16),
    borderRadius: scale(20),
    marginBottom: verticalScale(12),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
  },
  unreadCard: {
    borderColor: '#F1E7F5',
    backgroundColor: '#FFFFFF',
    shadowColor: '#61005A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  iconContainer: {
    width: scale(44),
    height: scale(44),
    borderRadius: scale(14),
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: scale(14),
  },
  unreadIconBg: {
    backgroundColor: '#F5E8F7',
  },
  contentContainer: {
    flex: 1,
  },
  messageText: {
    fontSize: rf(14),
    color: '#64748B',
    fontWeight: '500',
    lineHeight: verticalScale(20),
  },
  unreadText: {
    color: '#1E293B',
    fontWeight: '700',
  },
  timeText: {
    fontSize: rf(11),
    color: '#94A3B8',
    marginTop: verticalScale(6),
    fontWeight: '600',
  },
  unreadDot: {
    width: scale(8),
    height: scale(8),
    borderRadius: scale(4),
    backgroundColor: '#61005A',
    marginLeft: scale(8),
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(10),
    paddingBottom: verticalScale(60),
  },
  emptyIconBg: {
    width: scale(80),
    height: scale(80),
    borderRadius: scale(40),
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: verticalScale(20),
  },
  emptyText: {
    fontSize: rf(18),
    color: '#1E293B',
    fontWeight: '800',
  },
  emptySubtext: {
    fontSize: rf(13),
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: verticalScale(8),
    lineHeight: verticalScale(20),
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    margin: wp(5),
    padding: scale(12),
    borderRadius: scale(12),
  },
  errorText: {
    color: '#B91C1C',
    fontSize: rf(13),
    textAlign: 'center',
    fontWeight: '600',
  },
});
