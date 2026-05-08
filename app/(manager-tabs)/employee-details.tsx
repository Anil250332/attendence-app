import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { fetchEmployees } from '../../store/slices/employeeSlice';
import { fetchAttendanceLogs } from '../../store/slices/attendanceSlice';
import { fetchLeaves } from '../../store/slices/leaveSlice';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';

export default function EmployeeDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const dispatch = useAppDispatch();

  const { employees, isLoading: empLoading } = useAppSelector((state) => state.employee);
  const { logs: attendanceLogs, isLoading: attLoading } = useAppSelector((state) => state.attendance);
  const { leaves: leaveHistory, isLoading: leaveLoading } = useAppSelector((state) => state.leave);

  const [attPage, setAttPage] = React.useState(1);
  const [leavePage, setLeavePage] = React.useState(1);
  const [currentDate, setCurrentDate] = React.useState(new Date());
  const LIMIT = 5;

  useEffect(() => {
    if (id) {
      if (employees.length === 0) {
        dispatch(fetchEmployees({}));
      }
      // Fetch 60 days of logs for the calendar
      dispatch(fetchAttendanceLogs({ employeeId: id, limit: 60, page: 1 }));
      dispatch(fetchLeaves({ employeeId: id, limit: LIMIT, page: leavePage }));
    }
  }, [id, leavePage, dispatch]);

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
      const log = attendanceLogs.find(l => l.date === dateStr);
      days.push({ day: i, state: log ? log.status : 'none', log });
    }
    return days;
  };

  const calendarDays = generateCalendarDays();
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const currentMonthName = `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;

  const getDayStyle = (state: string | null) => {
    switch (state?.toLowerCase()) {
      case 'present':
      case 'late':
        return { bg: '#D1FAE5', border: '#10B981', text: '#065F46' };
      case 'absent':
        return { bg: '#FEE2E2', border: '#EF4444', text: '#991B1B' };
      case 'leave':
        return { bg: '#FFEDD5', border: '#F97316', text: '#9A3412' };
      default:
        return { bg: 'transparent', border: 'transparent', text: '#94A3B8' };
    }
  };

  const sortedLogs = [...attendanceLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const employee = employees.find(e => e.id.toString() === id?.toString());

  if (empLoading && !employee) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#61005A" />
      </View>
    );
  }

  if (!employee) {
    return (
      <View style={styles.centered}>
        <Feather name="alert-circle" size={rf(48)} color="#EF4444" />
        <Text style={styles.errorText}>Employee not found</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => router.back()}>
          <Text style={styles.retryText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const initials = (employee.name || 'E').split(' ').map((n: string) => n[0]).join('').toUpperCase().substring(0, 2);

  const getStatusConfig = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'present': return { icon: 'check-circle', color: '#10B981', bg: '#F0FDF4' };
      case 'absent': return { icon: 'x-circle', color: '#EF4444', bg: '#FEF2F2' };
      case 'late': return { icon: 'clock', color: '#F59E0B', bg: '#FFFBEB' };
      case 'halfday': return { icon: 'pie-chart', color: '#8B5CF6', bg: '#F5F3FF' };
      case 'leave': return { icon: 'calendar', color: '#6366F1', bg: '#EEF2FF' };
      default: return { icon: 'help-circle', color: '#94A3B8', bg: '#F8FAFC' };
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* Custom Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={rf(20)} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile Details</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>

          <Text style={styles.employeeName}>{employee.name}</Text>
          <Text style={styles.employeeRole}>{employee.role} • {employee.department}</Text>
          <Text style={styles.employeeId}>{employee.empId}</Text>

          <View style={[styles.statusBadge, { backgroundColor: employee.status === 'Active' ? '#DCFCE7' : '#FEE2E2' }]}>
            <Text style={[styles.statusText, { color: employee.status === 'Active' ? '#16A34A' : '#EF4444' }]}>
              {employee.status}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Joined Date</Text>
              <Text style={styles.infoValue}>
                {employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Contact</Text>
              <Text style={styles.infoValue}>{employee.phone || 'N/A'}</Text>
            </View>
          </View>
        </View>
        {/* Attendance Logs */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.titleWithIcon}>
              <MaterialCommunityIcons name="clock-outline" size={rf(20)} color="#61005A" />
              <Text style={styles.sectionTitle}>Attendance Logs</Text>
            </View>
          </View>
          <View style={styles.listContainer}>
            {attLoading ? (
              <ActivityIndicator style={{ padding: 30 }} color="#61005A" />
            ) : sortedLogs.length > 0 ? (
              <>
                {sortedLogs.slice((attPage - 1) * LIMIT, attPage * LIMIT).map((log, index) => {
                  const badge = {
                    present: { bg: '#DCFCE7', text: '#16A34A' },
                    absent: { bg: '#FEE2E2', text: '#EF4444' },
                    leave: { bg: '#FFEDD5', text: '#F97316' },
                    holiday: { bg: '#F1F5F9', text: '#64748B' },
                  }[log.status.toLowerCase()] || { bg: '#F1F5F9', text: '#64748B' };

                  return (
                    <View key={log.id || index} style={[styles.logItem, index < LIMIT - 1 && styles.logItemDivider]}>
                      <View style={styles.logDateRow}>
                        <Text style={styles.logDate}>
                          {new Date(log.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}
                        </Text>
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

                {/* Attendance Pagination */}
                {sortedLogs.length > LIMIT && (
                  <View style={styles.pagination}>
                    <TouchableOpacity 
                      disabled={attPage === 1}
                      onPress={() => setAttPage(p => p - 1)}
                      style={[styles.pageBtn, attPage === 1 && { opacity: 0.5 }]}
                    >
                      <Feather name="chevron-left" size={rf(18)} color="#61005A" />
                    </TouchableOpacity>
                    <Text style={styles.pageInfo}>Page {attPage}</Text>
                    <TouchableOpacity 
                      disabled={attPage * LIMIT >= sortedLogs.length}
                      onPress={() => setAttPage(p => p + 1)}
                      style={[styles.pageBtn, attPage * LIMIT >= sortedLogs.length && { opacity: 0.5 }]}
                    >
                      <Feather name="chevron-right" size={rf(18)} color="#61005A" />
                    </TouchableOpacity>
                  </View>
                )}
              </>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No attendance logs found</Text>
              </View>
            )}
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
    backgroundColor: '#F8F4FF',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F4FF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(6),
    paddingTop: Platform.OS === 'android' ? verticalScale(48) : verticalScale(24),
    paddingBottom: verticalScale(16),
    backgroundColor: '#F8F4FF',
  },
  backButton: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 2px 4px rgba(148, 163, 184, 0.1)',
      }
    }),
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#0F172A',
  },
  placeholder: {
    width: scale(40),
  },
  scrollContent: {
    paddingHorizontal: wp(6),
    paddingTop: verticalScale(8),
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(24),
    padding: moderateScale(24),
    alignItems: 'center',
    marginBottom: verticalScale(20),
    ...Platform.select({
      ios: { shadowColor: '#94A3B8', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12 },
      android: { elevation: 3 },
      web: { boxShadow: '0 4px 12px rgba(148, 163, 184, 0.1)' }
    }),
  },
  avatar: {
    width: scale(80),
    height: scale(80),
    borderRadius: scale(40),
    backgroundColor: '#61005A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  avatarText: { color: '#FFFFFF', fontSize: rf(28), fontWeight: '800' },
  employeeName: { fontSize: rf(22), fontWeight: '800', color: '#0F172A', marginBottom: verticalScale(4) },
  employeeRole: { fontSize: rf(14), color: '#64748B', marginBottom: verticalScale(12) },
  employeeId: { fontSize: rf(12), color: '#94A3B8', fontWeight: '600', marginBottom: verticalScale(16) },
  statusBadge: { paddingHorizontal: scale(16), paddingVertical: verticalScale(6), borderRadius: scale(20) },
  statusText: { fontSize: rf(12), fontWeight: '700' },
  divider: { width: '100%', height: 1, backgroundColor: '#F1F5F9', marginVertical: verticalScale(24) },
  infoGrid: { flexDirection: 'row', width: '100%', justifyContent: 'space-between' },
  infoItem: { flex: 1, alignItems: 'center' },
  infoLabel: { fontSize: rf(12), color: '#94A3B8', marginBottom: verticalScale(4), fontWeight: '500' },
  infoValue: { fontSize: rf(14), color: '#334155', fontWeight: '700' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(24),
    padding: moderateScale(24),
    marginBottom: verticalScale(20),
    ...Platform.select({
      ios: { shadowColor: '#94A3B8', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12 },
      android: { elevation: 3 },
      web: { boxShadow: '0 4px 12px rgba(148, 163, 184, 0.1)' }
    }),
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

  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(24),
    marginBottom: verticalScale(20),
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#94A3B8', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12 },
      android: { elevation: 3 },
      web: { boxShadow: '0 4px 12px rgba(148, 163, 184, 0.1)' }
    }),
  },
  sectionHeader: {
    paddingHorizontal: scale(20),
    paddingVertical: verticalScale(16),
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  titleWithIcon: { flexDirection: 'row', alignItems: 'center', gap: scale(10) },
  sectionTitle: { fontSize: rf(16), fontWeight: '800', color: '#0F172A' },
  listContainer: { paddingHorizontal: scale(20) },
  historyItem: { paddingVertical: verticalScale(16), borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(8) },
  typeTag: { backgroundColor: '#F1F5F9', paddingHorizontal: scale(10), paddingVertical: verticalScale(4), borderRadius: scale(8) },
  typeTagText: { fontSize: rf(12), color: '#475569', fontWeight: '700' },
  statusSmallBadge: { paddingHorizontal: scale(10), paddingVertical: verticalScale(4), borderRadius: scale(8) },
  statusSmallText: { fontSize: rf(11), fontWeight: '700', textTransform: 'capitalize' },
  historyDates: { fontSize: rf(13), color: '#334155', fontWeight: '600', marginBottom: verticalScale(4) },
  historyReason: { fontSize: rf(12), color: '#64748B', lineHeight: verticalScale(18) },
  historyDate: { fontSize: rf(14), color: '#0F172A', fontWeight: '700' },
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
  pagination: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: verticalScale(16), borderTopWidth: 1, borderTopColor: '#F8FAFC', gap: scale(20) },
  pageBtn: { width: scale(36), height: scale(36), borderRadius: scale(18), backgroundColor: '#FDF4FD', justifyContent: 'center', alignItems: 'center' },
  pageInfo: { fontSize: rf(13), fontWeight: '600', color: '#64748B' },
  emptyState: { padding: verticalScale(40), alignItems: 'center' },
  emptyText: { color: '#94A3B8', fontSize: rf(14), fontStyle: 'italic' },
  errorText: { fontSize: rf(16), color: '#0F172A', fontWeight: '600', marginTop: verticalScale(16) },
  retryBtn: { marginTop: verticalScale(20), paddingHorizontal: scale(24), paddingVertical: verticalScale(12), backgroundColor: '#61005A', borderRadius: scale(12) },
  retryText: { color: '#FFF', fontWeight: '700' },
});
