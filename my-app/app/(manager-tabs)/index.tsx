import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useAppSelector, useAppDispatch } from '../../hooks/useRedux';
import { fetchAttendance } from '../../store/slices/attendanceSlice';
import { fetchLeaveSummary } from '../../store/slices/leaveSlice';
import { fetchNotifications } from '../../store/slices/notificationSlice';
import { useSocket } from '../../hooks/useSocket';
import ErrorBanner from '../../components/ui/ErrorBanner';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';

export default function ManagerDashboard() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { logs, stats: attendanceStats, todayLog, isLoading: attLoading, error: attError } = useAppSelector((state) => state.attendance);
  const { unreadCount } = useAppSelector((state) => state.notifications);
  const { refreshAllData } = useSocket();

  const [refreshing, setRefreshing] = useState(false);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    refreshAllData();
    const timer = setInterval(() => setTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAllData();
    setRefreshing(false);
  };

  const getGreeting = () => {
    const hour = time.getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    if (hour < 21) return 'Good Evening';
    return 'Good Night';
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todayLocal = new Date().toLocaleDateString('en-CA');

  const getAttendanceStatus = () => {
    const todayLogs = logs.filter(l => {
      if (!l.date) return false;
      const logDate = String(l.date).split('T')[0].split(' ')[0];
      return logDate === todayStr || logDate === todayLocal;
    });

    const leaveLog = todayLogs.find(l => l.status === 'Leave' || l.status === 'Holiday');
    if (leaveLog) return leaveLog.status === 'Leave' ? 'on_leave' : 'holiday';

    const activeLog: any = todayLog || todayLogs.find(l => l.checkIn || l.check_in) || todayLogs[0];

    if (!activeLog) return 'none';
    if (activeLog.status === 'Leave') return 'on_leave';
    
    const checkIn = activeLog.checkIn || activeLog.check_in;
    const checkOut = activeLog.checkOut || activeLog.check_out;

    if (checkIn && checkOut) return 'checked_out';
    if (checkIn) return 'checked_in';
    return 'none';
  };

  const attendanceState = getAttendanceStatus();
  const currentTodayLog = todayLog || logs.find(l => {
    const logDate = String(l.date).split('T')[0].split(' ')[0];
    return logDate === todayStr || logDate === todayLocal;
  });

  const formatDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = () => {
    return time.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#61005A" />
        }
      >
        {/* Header Section */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.greeting}>{getGreeting()}, {user?.name?.split(' ')[0] || 'Manager'}!</Text>
              <Text style={styles.dateText}>{formatDate()}</Text>
            </View>
            <TouchableOpacity 
              style={styles.bellButton}
              onPress={() => router.push('/notifications')}
            >
              <Feather name="bell" size={rf(22)} color="#0F172A" />
              {unreadCount > 0 && (
                <View style={styles.redDot} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <ErrorBanner
          title="Update Pending"
          message={attError}
          onRetry={refreshAllData}
        />

        {/* Current Time Card */}
        <View style={styles.timeCard}>
          <View style={styles.timeRow}>
            <View>
              <Text style={styles.timeLabel}>Current Time</Text>
              <Text style={styles.timeValue}>{formatTime()}</Text>
            </View>
            <View style={styles.clockIconBg}>
              <Feather name="clock" size={rf(24)} color="#61005A" />
            </View>
          </View>

          {attendanceState === 'checked_in' && (
            <>
              <View style={styles.checkedInBanner}>
                <View style={styles.checkedInIcon}>
                  <Feather name="check" size={rf(16)} color="#10B981" />
                </View>
                <View>
                  <Text style={styles.checkedInTitle}>Checked In</Text>
                  <Text style={styles.checkedInSubtitle}>Today at {currentTodayLog?.checkIn || currentTodayLog?.check_in}</Text>
                </View>
              </View>
              <TouchableOpacity
                style={[styles.markAttendanceBtn, { backgroundColor: '#E11D48' }]}
                activeOpacity={0.8}
                onPress={() => router.push('/mark-attendance?type=checkout')}
              >
                <Feather name="log-out" size={rf(18)} color="#FFFFFF" />
                <Text style={styles.markAttendanceText}>Check Out</Text>
              </TouchableOpacity>
            </>
          )}

          {attendanceState === 'checked_out' && (
            <View style={[styles.checkedInBanner, { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' }]}>
              <View style={[styles.checkedInIcon, { backgroundColor: '#E2E8F0' }]}>
                <Feather name="clock" size={rf(16)} color="#64748B" />
              </View>
              <View>
                <Text style={[styles.checkedInTitle, { color: '#334155' }]}>Day Completed</Text>
                <Text style={[styles.checkedInSubtitle, { color: '#64748B' }]}>In: {currentTodayLog?.checkIn || currentTodayLog?.check_in} • Out: {currentTodayLog?.checkOut || currentTodayLog?.check_out}</Text>
              </View>
            </View>
          )}

          {attendanceState === 'on_leave' && (
            <View style={[styles.checkedInBanner, { backgroundColor: '#FFF7ED', borderColor: '#FFEDD5' }]}>
              <View style={[styles.checkedInIcon, { backgroundColor: '#FFEDD5' }]}>
                <Feather name="calendar" size={rf(16)} color="#EA580C" />
              </View>
              <View>
                <Text style={[styles.checkedInTitle, { color: '#9A3412' }]}>On Leave Today</Text>
                <Text style={[styles.checkedInSubtitle, { color: '#C2410C' }]}>Enjoy your time off!</Text>
              </View>
            </View>
          )}

          {attendanceState === 'none' && (
            <TouchableOpacity
              style={styles.markAttendanceBtn}
              activeOpacity={0.8}
              onPress={() => router.push('/mark-attendance?type=checkin')}
            >
              <Feather name="camera" size={rf(18)} color="#FFFFFF" />
              <Text style={styles.markAttendanceText}>Mark Attendance</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Stats Grid */}
        <View style={styles.statsContainer}>
          {attLoading ? (
            <View style={[styles.statCard, { flex: 1, minHeight: verticalScale(100), justifyContent: 'center' }]}>
              <ActivityIndicator color="#61005A" />
            </View>
          ) : (
            <>
              <View style={styles.statCard}>
                <Feather name="check-circle" size={rf(28)} color="#10B981" style={{ marginBottom: verticalScale(12) }} />
                <Text style={styles.statNumber}>{attendanceStats.present}</Text>
                <Text style={styles.statLabel}>Present</Text>
              </View>

              <View style={styles.statCard}>
                <Feather name="x-circle" size={rf(28)} color="#EF4444" style={{ marginBottom: verticalScale(12) }} />
                <Text style={styles.statNumber}>{attendanceStats.absent}</Text>
                <Text style={styles.statLabel}>Absent</Text>
              </View>

              <View style={styles.statCard}>
                <Feather name="calendar" size={rf(28)} color="#EA580C" style={{ marginBottom: verticalScale(12) }} />
                <Text style={styles.statNumber}>{attendanceStats.leaves}</Text>
                <Text style={styles.statLabel}>Leaves</Text>
              </View>
            </>
          )}
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActionsContainer}>
          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.7}
            onPress={() => router.push('/(manager-tabs)/attendance')}
          >
            <View style={[styles.actionIconBg, { backgroundColor: '#FDF4FD' }]}>
              <Feather name="calendar" size={rf(24)} color="#DB2777" />
            </View>
            <Text style={styles.actionLabel}>Attendance</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.7}
            onPress={() => router.push('/(manager-tabs)/leave')}
          >
            <View style={[styles.actionIconBg, { backgroundColor: '#ECFDF5' }]}>
              <Feather name="file-text" size={rf(24)} color="#10B981" />
            </View>
            <Text style={styles.actionLabel}>Apply Leave</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.7}
            onPress={() => router.push('/salary')}
          >
            <View style={[styles.actionIconBg, { backgroundColor: '#F3E8FF' }]}>
              <Feather name="dollar-sign" size={rf(24)} color="#9333EA" />
            </View>
            <Text style={styles.actionLabel}>Salary</Text>
          </TouchableOpacity>
        </View>

        {/* This Month Progress */}
        <View style={styles.progressCard}>
          <View style={styles.progressRow}>
            <View>
              <Text style={styles.progressLabel}>This Month</Text>
              <Text style={styles.progressValue}>{attendanceStats.percentage}% Attendance</Text>
            </View>
            <View style={styles.progressIconBg}>
              <Feather name="trending-up" size={rf(24)} color="#FFFFFF" />
            </View>
          </View>
          {/* Padding for tab bar */}
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBarFill, { width: `${attendanceStats.percentage}%` }]} />
          </View>
        </View>

        <View style={{ height: hp(12) }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F4FF', // Light purple background
  },
  scrollContent: {
    paddingHorizontal: wp(6),
    paddingTop: Platform.OS === 'android' ? verticalScale(48) : verticalScale(24),
    paddingBottom: verticalScale(24),
  },
  header: {
    marginBottom: verticalScale(24),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bellButton: {
    width: scale(45),
    height: scale(45),
    backgroundColor: '#FFFFFF',
    borderRadius: scale(12),
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  redDot: {
    position: 'absolute',
    top: scale(10),
    right: scale(10),
    width: scale(10),
    height: scale(10),
    backgroundColor: '#EF4444',
    borderRadius: scale(5),
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  greeting: {
    fontSize: rf(26),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(4),
  },
  dateText: {
    fontSize: rf(15),
    color: '#64748B',
  },
  timeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(24),
    padding: moderateScale(24),
    marginBottom: verticalScale(24),
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 4px 12px rgba(148, 163, 184, 0.1)',
      }
    }),
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(24),
  },
  timeLabel: {
    fontSize: rf(14),
    color: '#64748B',
    marginBottom: verticalScale(4),
  },
  timeValue: {
    fontSize: rf(36),
    fontWeight: '800',
    color: '#0F172A',
  },
  clockIconBg: {
    width: scale(60),
    height: scale(60),
    backgroundColor: '#FDF4FD', // Very light purple
    borderRadius: scale(20),
    justifyContent: 'center',
    alignItems: 'center',
  },
  markAttendanceBtn: {
    backgroundColor: '#61005A',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: scale(16),
    paddingVertical: verticalScale(18),
    ...Platform.select({
      ios: {
        shadowColor: '#61005A',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 6px 10px rgba(97, 0, 90, 0.3)',
      }
    }),
  },
  markAttendanceText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
    marginLeft: scale(8),
  },
  checkedInBanner: {
    backgroundColor: '#ECFDF5',
    borderColor: '#D1FAE5',
    borderWidth: 1,
    borderRadius: scale(12),
    padding: moderateScale(16),
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  checkedInIcon: {
    width: scale(32),
    height: scale(32),
    borderRadius: scale(16),
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(12),
  },
  checkedInTitle: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#065F46',
    marginBottom: verticalScale(2),
  },
  checkedInSubtitle: {
    fontSize: rf(12),
    color: '#059669',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: verticalScale(32),
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    paddingVertical: verticalScale(20),
    alignItems: 'center',
    marginHorizontal: scale(4),
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 4px 8px rgba(148, 163, 184, 0.08)',
      }
    }),
  },

  statNumber: {
    fontSize: rf(24),
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: verticalScale(4),
  },
  statLabel: {
    fontSize: rf(12),
    color: '#64748B',
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(16),
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: verticalScale(32),
  },
  actionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    paddingVertical: verticalScale(20),
    alignItems: 'center',
    marginHorizontal: scale(4),
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 4px 8px rgba(148, 163, 184, 0.08)',
      }
    }),
  },
  actionIconBg: {
    width: scale(50),
    height: scale(50),
    borderRadius: scale(16),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(12),
  },
  actionLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#334155',
  },
  progressCard: {
    backgroundColor: '#61005A',
    borderRadius: scale(24),
    padding: moderateScale(24),
    marginBottom: verticalScale(20),
    ...Platform.select({
      ios: {
        shadowColor: '#61005A',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0 8px 16px rgba(97, 0, 90, 0.3)',
      }
    }),
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(24),
  },
  progressLabel: {
    color: '#E2E8F0',
    fontSize: rf(14),
    marginBottom: verticalScale(4),
  },
  progressValue: {
    color: '#FFFFFF',
    fontSize: rf(24),
    fontWeight: '700',
  },
  progressIconBg: {
    width: scale(50),
    height: scale(50),
    backgroundColor: '#7A1C74',
    borderRadius: scale(16),
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressBarContainer: {
    height: verticalScale(6),
    backgroundColor: '#7A1C74',
    borderRadius: scale(3),
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: scale(3),
  },
});
