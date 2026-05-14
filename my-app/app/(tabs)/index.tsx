import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import ErrorBanner from '../../components/ui/ErrorBanner';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { useSocket } from '../../hooks/useSocket';

import { CustomAlert } from '../../components/ui/CustomAlert';
import { Skeleton } from '../../components/ui/Skeleton';

export default function HomeScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { refreshAllData } = useSocket();
  
  // Centralized Redux Selectors
  const { user } = useAppSelector((state) => state.auth);
  const { logs, stats, todayLog, isLoading, error } = useAppSelector((state) => state.attendance);
  const { unreadCount } = useAppSelector((state) => state.notifications);
  
  const [refreshing, setRefreshing] = useState(false);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    // Initial Load
    refreshAllData();

    // Memory Leak Fix: Proper interval cleanup for clock
    const timer = setInterval(() => setTime(new Date()), 30000); // Update every 30s is enough for dashboard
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

  // Determine Attendance State from Redux todayLog
  const getAttendanceStatus = () => {
    // Fallback: Find today's logs
    const todayLogs = logs.filter(l => {
      if (!l.date) return false;
      const logDate = String(l.date).split('T')[0].split(' ')[0];
      return logDate === todayStr || logDate === todayLocal;
    });

    // Priority 1: Leave/Holiday (This blocks check-in)
    const leaveLog = todayLogs.find(l => l.status === 'Leave' || l.status === 'Holiday');
    if (leaveLog) return leaveLog.status === 'Leave' ? 'on_leave' : 'holiday';

    // Priority 2: Record with check-in
    const activeLog: any = todayLog || todayLogs.find(l => l.checkIn || l.check_in) || todayLogs[0];

    if (!activeLog) return 'none';
    if (activeLog.status === 'Leave') return 'on_leave';
    
    const checkIn = activeLog.checkIn || activeLog.check_in;
    const checkOut = activeLog.checkOut || activeLog.check_out;

    if (checkIn && checkOut) return 'checked_out';
    if (checkIn) return 'checked_in';
    if (['Present', 'Late', 'WFH', 'HalfDay'].includes(activeLog.status)) return 'already_marked';
    return 'none';
  };

  const attendanceState = getAttendanceStatus();
  
  // Also need to get activeLog for display purposes
  const todayLogsForDisplay = logs.filter(l => {
    if (!l.date) return false;
    const logDate = String(l.date).split('T')[0].split(' ')[0];
    return logDate === todayStr || logDate === todayLocal;
  });

  const leaveLogForDisplay = todayLogsForDisplay.find(l => l.status === 'Leave' || l.status === 'Holiday');
  const rawTodayLog = todayLog || leaveLogForDisplay || todayLogsForDisplay.find(l => l.checkIn || l.check_in) || todayLogsForDisplay[0];

  const currentTodayLog = rawTodayLog ? {
    ...rawTodayLog,
    checkIn: rawTodayLog.checkIn || rawTodayLog.check_in,
    checkOut: rawTodayLog.checkOut || rawTodayLog.check_out,
  } : null;

  if (isLoading && !refreshing && logs.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.scrollContent}>
          <Skeleton height={rf(40)} width="60%" style={{ marginBottom: 20 }} />
          <Skeleton height={rf(180)} style={{ marginBottom: 30, borderRadius: 24 }} />
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 30 }}>
            <Skeleton height={rf(100)} style={{ flex: 1, borderRadius: 16 }} />
            <Skeleton height={rf(100)} style={{ flex: 1, borderRadius: 16 }} />
            <Skeleton height={rf(100)} style={{ flex: 1, borderRadius: 16 }} />
          </View>
          <Skeleton height={rf(50)} width="40%" style={{ marginBottom: 20 }} />
          <Skeleton height={rf(80)} style={{ borderRadius: 20 }} />
        </View>
      </SafeAreaView>
    );
  }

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
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.greeting}>{getGreeting()}, {user?.name?.split(' ')[0] || 'Employee'}!</Text>
              <Text style={styles.dateText}>{time.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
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

        {error && (
          <ErrorBanner
            title="Update Pending"
            message={error}
            onRetry={refreshAllData}
          />
        )}

        {/* Current Time Card */}
        <View style={styles.timeCard}>
          <View style={styles.timeRow}>
            <View>
              <Text style={styles.timeLabel}>Current Time</Text>
              <Text style={styles.timeValue}>{time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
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
                  <Text style={styles.checkedInSubtitle}>Today at {currentTodayLog?.checkIn}</Text>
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
                <Text style={[styles.checkedInSubtitle, { color: '#64748B' }]}>In: {currentTodayLog?.checkIn} • Out: {currentTodayLog?.checkOut}</Text>
              </View>
            </View>
          )}

          {attendanceState === 'already_marked' && (
            <View style={[styles.checkedInBanner, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
              <View style={[styles.checkedInIcon, { backgroundColor: '#BBF7D0' }]}>
                <Feather name="check-circle" size={rf(16)} color="#16A34A" />
              </View>
              <View>
                <Text style={[styles.checkedInTitle, { color: '#166534' }]}>Attendance Marked</Text>
                <Text style={[styles.checkedInSubtitle, { color: '#15803D' }]}>Your attendance is recorded for today</Text>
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

        {/* Stats Row */}
        <View style={styles.statsRow}>
          {/* Present */}
          <View style={styles.statCard}>
            <View style={styles.iconWrapper}>
              <Feather name="check-circle" size={rf(24)} color="#10B981" />
            </View>
            <Text style={styles.statValue}>{stats.present}</Text>
            <Text style={styles.statLabel}>Present</Text>
          </View>

          {/* Absent */}
          <View style={styles.statCard}>
            <View style={styles.iconWrapper}>
              <Feather name="x-circle" size={rf(24)} color="#EF4444" />
            </View>
            <Text style={styles.statValue}>{stats.absent}</Text>
            <Text style={styles.statLabel}>Absent</Text>
          </View>

          {/* Leaves */}
          <View style={styles.statCard}>
            <View style={styles.iconWrapper}>
              <Feather name="calendar" size={rf(24)} color="#F97316" />
            </View>
            <Text style={styles.statValue}>{stats.leaves}</Text>
            <Text style={styles.statLabel}>Leaves</Text>
          </View>
        </View>

        {/* Quick Actions Header */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>

        {/* Quick Actions Row */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.7}
            onPress={() => router.push('/attendance')}
          >
            <View style={[styles.actionIconBg, { backgroundColor: '#FCE7FC' }]}>
              <Feather name="calendar" size={rf(24)} color="#61005A" />
            </View>
            <Text style={styles.actionLabel}>Attendance</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.7}
            onPress={() => router.push('/leave')}
          >
            <View style={[styles.actionIconBg, { backgroundColor: '#D1FAE5' }]}>
              <Feather name="file-text" size={rf(24)} color="#10B981" />
            </View>
            <Text style={styles.actionLabel}>Apply{'\n'}Leave</Text>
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

        {/* Submit Report Quick Access */}
        <TouchableOpacity 
          style={styles.reportQuickCard} 
          activeOpacity={0.9}
          onPress={() => router.push('/reports')}
        >
          <View style={styles.reportCardInfo}>
            <View style={styles.reportIconBg}>
              <Feather name="clipboard" size={rf(20)} color="#61005A" />
            </View>
            <View>
              <Text style={styles.reportCardTitle}>Daily Work Report</Text>
              <Text style={styles.reportCardSubtitle}>Submit your today&apos;s update</Text>
            </View>
          </View>
          <Feather name="chevron-right" size={rf(20)} color="#61005A" />
        </TouchableOpacity>

        {/* This Month Progress Card */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeaderRow}>
            <Text style={styles.progressLabel}>This Month</Text>
            <View style={styles.chartIconBg}>
              <Feather name="trending-up" size={rf(18)} color="#FFFFFF" />
            </View>
          </View>
          <Text style={styles.progressValue}>{stats.percentage}% Attendance</Text>

          <View style={styles.progressBarWrapper}>
            <View style={styles.progressBarBackground}>
              <View style={[styles.progressBarFill, { width: `${stats.percentage}%` }]} />
            </View>
          </View>
        </View>

        {/* Placeholder for breathing room above the tabs */}
        <View style={{ height: hp(12) }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F4FF',
  },
  scrollContent: {
    paddingHorizontal: wp(6),
    paddingTop: verticalScale(60),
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
    fontSize: rf(24),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(4),
  },
  dateText: {
    fontSize: rf(14),
    color: '#64748B',
    fontWeight: '500',
  },
  timeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(24),
    padding: moderateScale(20),
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 8px 16px rgba(148, 163, 184, 0.1)',
      }
    }),
    marginBottom: verticalScale(24),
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
    fontWeight: '500',
  },
  timeValue: {
    fontSize: rf(32),
    fontWeight: '800',
    color: '#0F172A',
  },
  clockIconBg: {
    width: scale(60),
    height: scale(60),
    backgroundColor: '#FCE7FC',
    borderRadius: scale(16),
    justifyContent: 'center',
    alignItems: 'center',
  },
  markAttendanceBtn: {
    backgroundColor: '#61005A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: verticalScale(16),
    borderRadius: scale(16),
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
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: verticalScale(32),
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    flex: 1,
    marginHorizontal: scale(4),
    borderRadius: scale(16),
    paddingVertical: verticalScale(20),
    alignItems: 'center',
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
  iconWrapper: {
    marginBottom: verticalScale(12),
  },
  statValue: {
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
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: verticalScale(32),
  },
  actionCard: {
    backgroundColor: '#FFFFFF',
    width: wp(28),
    borderRadius: scale(16),
    paddingVertical: verticalScale(20),
    alignItems: 'center',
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
    width: scale(48),
    height: scale(48),
    borderRadius: scale(14),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(12),
  },
  actionLabel: {
    fontSize: rf(13),
    color: '#0F172A',
    fontWeight: '600',
    textAlign: 'center',
  },
  progressCard: {
    backgroundColor: '#4A0045',
    borderRadius: scale(24),
    padding: moderateScale(24),
    ...Platform.select({
      ios: {
        shadowColor: '#61005A',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
      },
      android: {
        elevation: 5,
      },
      web: {
        boxShadow: '0 8px 16px rgba(97, 0, 90, 0.3)',
      }
    }),
  },
  reportQuickCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    padding: moderateScale(18),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: verticalScale(20),
    borderWidth: 1,
    borderColor: '#F1E7F5',
    ...Platform.select({
      ios: {
        shadowColor: '#61005A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  reportCardInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(14),
  },
  reportIconBg: {
    width: scale(44),
    height: scale(44),
    borderRadius: scale(12),
    backgroundColor: '#F5E8F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportCardTitle: {
    fontSize: rf(15),
    fontWeight: '800',
    color: '#0F172A',
  },
  reportCardSubtitle: {
    fontSize: rf(12),
    color: '#64748B',
    marginTop: verticalScale(2),
  },
  progressHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  progressLabel: {
    color: '#E2E8F0',
    fontSize: rf(14),
    fontWeight: '500',
  },
  chartIconBg: {
    width: scale(40),
    height: scale(40),
    backgroundColor: '#7A1C74',
    borderRadius: scale(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressValue: {
    fontSize: rf(24),
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: verticalScale(24),
  },
  progressBarWrapper: {
    width: '100%',
  },
  progressBarBackground: {
    height: verticalScale(8),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: scale(4),
  },
  progressBarFill: {
    height: verticalScale(8),
    backgroundColor: '#FFFFFF',
    borderRadius: scale(4),
  },
});
