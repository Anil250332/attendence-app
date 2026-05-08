import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { wp, hp, rf, scale } from '../../utils/responsive';
import { useSocket } from '../../hooks/useSocket';

export default function NotificationsScreen() {
  const { lastNotification } = useSocket();
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (lastNotification) {
      setNotifications(prev => [lastNotification, ...prev].slice(0, 20));
    }
  }, [lastNotification]);

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.notificationCard}>
      <View style={styles.iconContainer}>
        <Feather name="bell" size={20} color="#61005A" />
      </View>
      <View style={styles.contentContainer}>
        <Text style={styles.messageText}>{item.message}</Text>
        <Text style={styles.timeText}>Just now</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Manager Notifications</Text>
      </View>

      {notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="bell-off" size={60} color="#E2E8F0" />
          <Text style={styles.emptyText}>No new notifications</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          renderItem={renderItem}
          keyExtractor={(item, index) => index.toString()}
          contentContainerStyle={styles.listContent}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingHorizontal: wp(6),
    paddingVertical: hp(2),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitle: {
    fontSize: rf(24),
    fontWeight: '800',
    color: '#1E293B',
  },
  listContent: {
    padding: wp(4),
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: wp(4),
    borderRadius: scale(16),
    marginBottom: hp(1.5),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  iconContainer: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(12),
    backgroundColor: '#F5E6F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: wp(3),
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  messageText: {
    fontSize: rf(14),
    color: '#334155',
    fontWeight: '600',
    lineHeight: rf(20),
  },
  timeText: {
    fontSize: rf(12),
    color: '#94A3B8',
    marginTop: hp(0.5),
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: hp(10),
  },
  emptyText: {
    fontSize: rf(16),
    color: '#94A3B8',
    marginTop: hp(2),
    fontWeight: '600',
  },
});
