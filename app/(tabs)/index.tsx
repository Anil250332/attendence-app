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
import { apiService } from '../../services/apiService';
import ErrorBanner from '../../components/ui/ErrorBanner';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';

export default function HomeScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [attendanceState, setAttendanceState] = useState<'none' | 'checked_in' | 'checked_out' | 'on_leave'>('none');
  const [checkInTime, setCheckInTime] = useState('');
  const [checkOutTime, setCheckOutTime] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  const loadData = async () => {
    setErrorMessage(null);
    try {
      const [profileRes, attendanceRes, notifRes] = await Promise.all([
        apiService.getProfile(),
        apiService.getAttendance(30),
        apiService.getNotifications()
      ]);

      if (notifRes.success) {
        setUnreadCount(notifRes.data.length);
      }

      if (profileRes.success) {
        setUserData(profileRes.data);
      } else {
        setErrorMessage(profileRes?.message || 'Failed to load profile');
      }

      if (attendanceRes.success) {
        const logs = attendanceRes.data;
        const present = logs.filter((l: any) => ['Present', 'Late', 'WFH', 'HalfDay'].includes(l.status)).length;
        const absent = logs.filter((l: any) => l.status === 'Absent').length;
        const leavesCount = logs.filter((l: any) => l.status === 'Leave').length;
        const percentage = logs.length > 0 ? Math.round((present / logs.length) * 100) : 0;

        setAttendanceStats({ present, absent, leaves: leavesCount, percentage });

        // Check today's status using local date
        const todayStr = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
        const todayLog = logs.find((l: any) => l.date === todayStr);

        if (todayLog) {
          if (todayLog.status === 'Leave') {
            setAttendanceState('on_leave');
          } else if (todayLog.checkIn && todayLog.checkOut) {
            setAttendanceState('checked_out');
            setCheckInTime(todayLog.checkIn);
            setCheckOutTime(todayLog.checkOut);
          } else if (todayLog.checkIn) {
            setAttendanceState('checked_in');
            setCheckInTime(todayLog.checkIn);
          } else if (['Present', 'Late', 'WFH', 'HalfDay'].includes(todayLog.status)) {
            setAttendanceState('already_marked');
          } else {
            setAttendanceState('none');
          }
        } else {
          setAttendanceState('none');
        }
      }
      else {
        setErrorMessage(attendanceRes?.message || 'Failed to load attendance');
      }
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to load dashboard data';
      setErrorMessage(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const [attendanceStats, setAttendanceStats] = useState({ present: 0, absent: 0, leaves: 0, percentage: 0 });

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return (
      <View style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#61005A" />
      </View>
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
              <Text style={styles.greeting}>Good Morning, {userData?.name?.split(' ')[0] || 'Employee'}!</Text>
              <Text style={styles.dateText}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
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
          title="Couldn't load dashboard"
          message={errorMessage}
          onRetry={loadData}
        />

        {/* Current Time Card */}
        <View style={styles.timeCard}>
          <View style={styles.timeRow}>
            <View>
              <Text style={styles.timeLabel}>Current Time</Text>
              <Text style={styles.timeValue}>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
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
                  <Text style={styles.checkedInSubtitle}>Today at {checkInTime}</Text>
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
                <Text style={[styles.checkedInSubtitle, { color: '#64748B' }]}>In: {checkInTime} • Out: {checkOutTime}</Text>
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
            <Text style={styles.statValue}>{attendanceStats.present}</Text>
            <Text style={styles.statLabel}>Present</Text>
          </View>

          {/* Absent */}
          <View style={styles.statCard}>
            <View style={styles.iconWrapper}>
              <Feather name="x-circle" size={rf(24)} color="#EF4444" />
            </View>
            <Text style={styles.statValue}>{attendanceStats.absent}</Text>
            <Text style={styles.statLabel}>Absent</Text>
          </View>

          {/* Leaves */}
          <View style={styles.statCard}>
            <View style={styles.iconWrapper}>
              <Feather name="calendar" size={rf(24)} color="#F97316" />
            </View>
            <Text style={styles.statValue}>{attendanceStats.leaves}</Text>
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

        {/* This Month Progress Card */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeaderRow}>
            <Text style={styles.progressLabel}>This Month</Text>
            <View style={styles.chartIconBg}>
              <Feather name="trending-up" size={rf(18)} color="#FFFFFF" />
            </View>
          </View>
          <Text style={styles.progressValue}>{attendanceStats.percentage}% Attendance</Text>

          <View style={styles.progressBarWrapper}>
            <View style={styles.progressBarBackground}>
              <View style={[styles.progressBarFill, { width: `${attendanceStats.percentage}%` }]} />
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
