import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { apiService } from '../../services/apiService';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';
import { Skeleton } from '../../components/ui/Skeleton';

const getDayStyle = (state: string | null) => {
  switch (state?.toLowerCase()) {
    case 'present':
    case 'wfh':
    case 'halfday':
    case 'late':
      return { bg: '#DCFCE7', border: '#16A34A', text: '#15803D' };
    case 'absent':
      return { bg: '#FEE2E2', border: '#EF4444', text: '#991B1B' };
    case 'leave':
      return { bg: '#FFEDD5', border: '#F97316', text: '#9A3412' };
    case 'holiday':
      return { bg: '#F1F5F9', border: '#64748B', text: '#475569' };
    default:
      return { bg: 'transparent', border: 'transparent', text: '#94A3B8' };
  }
};

export default function AttendanceScreen() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [logPage, setLogPage] = useState(1);
  const LOGS_PER_PAGE = 5;

  const loadAttendance = async () => {
    try {
      const response = await apiService.getAttendance(60); // Get last 60 days
      if (response.success) {
        setLogs(response.data);
      }
    } catch (error) {
      console.error('Failed to load attendance logs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [currentDate]);

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const generateCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);

    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      // Find all logs for this date
      const dayLogs = logs.filter(l => {
        const lDate = String(l.date).split('T')[0].split(' ')[0];
        return lDate === dateStr;
      });
      
      // Priority: Leave > Holiday > Present/Late/etc
      const leaveLog = dayLogs.find(l => l.status === 'Leave');
      const holidayLog = dayLogs.find(l => l.status === 'Holiday');
      const attendanceLog = dayLogs.find(l => l.checkIn || l.check_in);
      
      const log = leaveLog || holidayLog || attendanceLog || dayLogs[0];
      days.push({ day: i, state: log ? log.status : 'none', log });
    }
    return days;
  };

  const calendarDays = generateCalendarDays();
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const currentMonthName = `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;

  const sortedLogs = [...logs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const totalLogPages = Math.ceil(sortedLogs.length / LOGS_PER_PAGE);
  const paginatedLogs = sortedLogs.slice((logPage - 1) * LOGS_PER_PAGE, logPage * LOGS_PER_PAGE);

  const getStatusBadgeColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'present': 
      case 'wfh':
      case 'halfday':
      case 'late':
        return { bg: '#DCFCE7', text: '#16A34A' };
      case 'absent': return { bg: '#FEE2E2', text: '#EF4444' };
      case 'leave': return { bg: '#FFEDD5', text: '#F97316' };
      case 'holiday': return { bg: '#F1F5F9', text: '#64748B' };
      default: return { bg: '#F1F5F9', text: '#64748B' };
    }
  };

  const formatLogDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Attendance History</Text>
          <Text style={styles.subtitle}>Track your daily attendance</Text>
        </View>

        {/* Calendar Card */}
        <View style={styles.card}>
          <View style={styles.calendarHeader}>
            <TouchableOpacity style={styles.arrowButton} activeOpacity={0.7} onPress={goToPreviousMonth}>
              <Feather name="chevron-left" size={rf(20)} color="#475569" />
            </TouchableOpacity>

            <View style={styles.monthSelector}>
              <Feather name="calendar" size={rf(18)} color="#61005A" />
              <Text style={styles.monthText}>{currentMonthName}</Text>
            </View>

            <TouchableOpacity style={styles.arrowButton} activeOpacity={0.7} onPress={goToNextMonth}>
              <Feather name="chevron-right" size={rf(20)} color="#475569" />
            </TouchableOpacity>
          </View>

          <View style={styles.daysOfWeekContainer}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <Text key={`dow-${i}`} style={styles.dayOfWeekText}>{d}</Text>
            ))}
          </View>

          <View style={styles.datesGrid}>
            {loading ? (
              <View style={{ width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                {[...Array(28)].map((_, i) => (
                  <View key={i} style={styles.dateCell}>
                    <Skeleton width={scale(30)} height={scale(30)} borderRadius={scale(15)} />
                  </View>
                ))}
              </View>
            ) : (
              calendarDays.map((item, index) => {
                if (!item) {
                  return <View key={`empty-${index}`} style={styles.dateCell} />;
                }
                const stylesForState = getDayStyle(item.state);
                return (
                  <View key={`day-${item.day}`} style={styles.dateCell}>
                    <View
                      style={[
                        styles.dateCircle,
                        {
                          backgroundColor: stylesForState.bg,
                          borderColor: stylesForState.border,
                          borderWidth: item.state === 'none' ? 0 : 1
                        }
                      ]}
                    >
                      <Text style={[styles.dateText, { color: stylesForState.text }]}>
                        {item.day}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          <View style={styles.legendContainer}>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { backgroundColor: '#D1FAE5', borderColor: '#10B981' }]} />
              <Text style={styles.legendText}>Present</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { backgroundColor: '#FEE2E2', borderColor: '#EF4444' }]} />
              <Text style={styles.legendText}>Absent</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { backgroundColor: '#FFEDD5', borderColor: '#F97316' }]} />
              <Text style={styles.legendText}>Leave</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { backgroundColor: '#F1F5F9', borderColor: '#64748B' }]} />
              <Text style={styles.legendText}>Holiday</Text>
            </View>
          </View>
        </View>

        {/* Attendance Logs Section */}
        <View style={styles.logsSection}>
          <View style={styles.logsHeader}>
            <MaterialCommunityIcons name="clock-outline" size={rf(20)} color="#61005A" />
            <Text style={styles.logsTitle}>Attendance Logs</Text>
          </View>

          {loading && logs.length === 0 ? (
            <View>
              {[...Array(3)].map((_, i) => (
                <View key={i} style={styles.logItem}>
                  <Skeleton width="100%" height={verticalScale(80)} style={{ borderRadius: 16 }} />
                </View>
              ))}
            </View>
          ) : paginatedLogs.map((log, index) => {
            const badge = getStatusBadgeColor(log.status);
            return (
              <View key={log.id || index} style={[styles.logItem, index < paginatedLogs.length - 1 && styles.logItemDivider]}>
                <View style={styles.logDateRow}>
                  <Text style={styles.logDate}>{formatLogDate(log.date)}</Text>
                  <View style={[styles.logStatusBadge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.logStatusText, { color: badge.text }]}>{log.status}</Text>
                  </View>
                </View>

                {!['Leave', 'Absent', 'Holiday'].includes(log.status) && (
                  <View style={styles.timeCard}>
                    <View style={styles.timeSection}>
                      <Text style={styles.timeLabel}>IN</Text>
                      <Text style={styles.timeValue}>{log.checkIn ? log.checkIn.substring(0, 5) : '--:--'}</Text>
                    </View>
                    <View style={styles.timeDivider} />
                    <View style={styles.timeSection}>
                      <Text style={styles.timeLabel}>OUT</Text>
                      <Text style={styles.timeValue}>{log.checkOut ? log.checkOut.substring(0, 5) : '--:--'}</Text>
                    </View>
                  </View>
                )}
              </View>
            );
          })}

          {totalLogPages > 1 && (
            <View style={styles.logPagination}>
              <TouchableOpacity
                disabled={logPage === 1}
                onPress={() => setLogPage(p => p - 1)}
                style={[styles.logPageBtn, logPage === 1 && { opacity: 0.5 }]}
              >
                <Feather name="chevron-left" size={rf(18)} color="#61005A" />
              </TouchableOpacity>
              <Text style={styles.logPageInfo}>Page {logPage}</Text>
              <TouchableOpacity
                disabled={logPage === totalLogPages}
                onPress={() => setLogPage(p => p + 1)}
                style={[styles.logPageBtn, logPage === totalLogPages && { opacity: 0.5 }]}
              >
                <Feather name="chevron-right" size={rf(18)} color="#61005A" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={{ height: hp(12) }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8F4FF' },
  scrollContent: { paddingHorizontal: wp(6), paddingTop: verticalScale(48) },
  header: { marginBottom: verticalScale(24) },
  title: { fontSize: rf(24), fontWeight: '700', color: '#0F172A', marginBottom: verticalScale(4) },
  subtitle: { fontSize: rf(14), color: '#64748B', fontWeight: '500' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(24),
    padding: moderateScale(24),
    ...Platform.select({
      ios: { shadowColor: '#94A3B8', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 16 },
      android: { elevation: 4 },
      web: { boxShadow: '0 8px 16px rgba(148, 163, 184, 0.1)' }
    }),
    marginBottom: verticalScale(32),
  },
  calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(24) },
  arrowButton: { width: scale(36), height: scale(36), backgroundColor: '#F1F5F9', borderRadius: scale(12), justifyContent: 'center', alignItems: 'center' },
  monthSelector: { flexDirection: 'row', alignItems: 'center' },
  monthText: { fontSize: rf(16), fontWeight: '700', color: '#0F172A', marginLeft: scale(8) },
  daysOfWeekContainer: { flexDirection: 'row', marginBottom: verticalScale(16) },
  dayOfWeekText: { width: '14.28%', textAlign: 'center', fontSize: rf(13), color: '#64748B', fontWeight: '600' },
  datesGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dateCell: { width: '14.28%', height: verticalScale(40), justifyContent: 'center', alignItems: 'center', marginBottom: verticalScale(8) },
  dateCircle: { width: scale(36), height: scale(36), borderRadius: scale(18), justifyContent: 'center', alignItems: 'center' },
  dateText: { fontSize: rf(14), fontWeight: '500' },
  legendContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: verticalScale(16), gap: scale(16) },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  legendBox: { width: scale(14), height: scale(14), borderRadius: scale(4), borderWidth: 1, marginRight: scale(6) },
  legendText: { fontSize: rf(12), color: '#64748B', fontWeight: '500' },

  logsSection: { marginBottom: verticalScale(20) },
  logsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: verticalScale(16), gap: scale(8) },
  logsTitle: { fontSize: rf(18), fontWeight: '700', color: '#0F172A' },
  logItem: { paddingVertical: verticalScale(16) },
  logItemDivider: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  logDateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(12) },
  logDate: { fontSize: rf(15), fontWeight: '600', color: '#334155' },
  logStatusBadge: { paddingHorizontal: scale(10), paddingVertical: verticalScale(4), borderRadius: scale(8) },
  logStatusText: { fontSize: rf(11), fontWeight: '700' },
  timeCard: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderRadius: scale(16),
    padding: moderateScale(16),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  timeSection: { flex: 1, alignItems: 'center' },
  timeLabel: { fontSize: rf(10), fontWeight: '700', color: '#94A3B8', marginBottom: verticalScale(4) },
  timeValue: { fontSize: rf(16), fontWeight: '700', color: '#0F172A' },
  timeDivider: { width: 1, height: '60%', backgroundColor: '#E2E8F0' },
  logPagination: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: verticalScale(10), gap: scale(20) },
  logPageBtn: { width: scale(40), height: scale(40), borderRadius: scale(20), backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', elevation: 2 },
  logPageInfo: { fontSize: rf(14), fontWeight: '600', color: '#64748B' }
});
