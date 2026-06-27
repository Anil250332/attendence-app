import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Platform, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { enableEmployeeTodayReport, fetchManagerDailyReports, fetchManagerTodayReports } from '../../store/slices/dailyReportSlice';
import { hp, rf, scale, verticalScale, wp } from '../../utils/responsive';

export default function ManagerReportsScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { managerReports, managerToday, isLoading, error } = useAppSelector((state) => state.dailyReports);
  const [status, setStatus] = useState('All');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]); // YYYY-MM-DD
  const [showDatePicker, setShowDatePicker] = useState(false);

  const formatDateDisplay = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }); // dd/mm/yyyy
    } catch {
      return dateString;
    }
  };

  const adjustDate = (days: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleDateChange = (event: any, date?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (date) {
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      setSelectedDate(`${yyyy}-${mm}-${dd}`);
    }
  };

  const load = useCallback(() => {
    dispatch(fetchManagerDailyReports({ 
      limit: 50, 
      date: selectedDate,
      ...(status !== 'All' ? { status } : {}) 
    }));
    dispatch(fetchManagerTodayReports());
  }, [dispatch, status, selectedDate]);

  useEffect(load, [load]);
  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const handleEnable = async (employeeId: number, name: string) => {
    const doEnable = async () => {
      try {
        console.log(`[Manager] Enabling report for employeeId=${employeeId}, name=${name}`);
        const result = await dispatch(enableEmployeeTodayReport({ employeeId }));
        console.log('[Manager] Enable result:', result);
        if (enableEmployeeTodayReport.fulfilled.match(result)) {
          Alert.alert('Success', `${name} can now submit today's report.`);
          load();
        } else {
          const errorMsg = String(result.payload || 'Failed to enable submission.');
          console.error('[Manager] Enable failed:', errorMsg);
          Alert.alert('Error', errorMsg);
        }
      } catch (err: any) {
        console.error('[Manager] Enable exception:', err);
        Alert.alert('Error', err?.message || 'Something went wrong');
      }
    };

    if (Platform.OS === 'web') {
      // Web: use window.confirm for reliable cross-platform behavior
      const confirmed = window.confirm(`Allow ${name} to submit or update their report for today even after the deadline?`);
      if (confirmed) {
        await doEnable();
      }
    } else {
      // Mobile: use native Alert
      Alert.alert(
        'Enable Submission',
        `Allow ${name} to submit or update their report for today even after the deadline?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Enable', onPress: doEnable }
        ]
      );
    }
  };

  const renderTodayItem = ({ item }: { item: any }) => (
    <View style={styles.todayCard}>
      <View style={styles.todayCardHeader}>
        <View style={styles.initialCircle}>
          <Text style={styles.initialText}>{item.employeeName.charAt(0).toUpperCase()}</Text>
        </View>
        <StatusBadge status={item.reportId ? item.status : 'Pending'} small />
      </View>
      
      <Text style={styles.todayName} numberOfLines={1}>{item.employeeName}</Text>
      <Text style={styles.todayDept}>{item.department || 'General'}</Text>
      
      {item.enabledUntil && (
        <View style={styles.enabledBadge}>
          <Feather name="unlock" size={rf(10)} color="#15803D" />
          <Text style={styles.enabledText}>Manual Access</Text>
        </View>
      )}

      <TouchableOpacity 
        style={[styles.smallEnableButton, item.enabledUntil && styles.disabledSmallBtn]} 
        onPress={() => handleEnable(item.employeeId, item.employeeName)}
      >
        <Feather name="power" size={rf(12)} color="#61005A" />
        <Text style={styles.smallEnableText}>Enable</Text>
      </TouchableOpacity>
    </View>
  );

  const renderReportItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      activeOpacity={0.8}
      style={styles.card} 
      onPress={() => router.push(`/(manager-tabs)/report-details?id=${item.id}`)}
    >
      <View style={styles.cardTop}>
        <View style={styles.userInfo}>
          <View style={styles.userAvatar}>
            <Text style={styles.avatarText}>{item.employeeName.charAt(0).toUpperCase()}</Text>
          </View>
          <View>
            <Text style={styles.employeeName}>{item.employeeName}</Text>
            <Text style={styles.meta}>EMP{item.empId} • {item.department || 'N/A'}</Text>
          </View>
        </View>
        <StatusBadge status={item.status} />
      </View>

      <View style={styles.reportDateContainer}>
        <Feather name="calendar" size={rf(12)} color="#94A3B8" />
        <Text style={styles.reportDateText}>{item.reportDate}</Text>
      </View>

      <View style={styles.fieldPreview}>
        <View style={styles.previewRow}>
          <View style={[styles.dot, { backgroundColor: '#4338CA' }]} />
          <Text style={styles.previewLabel}>Assigned:</Text>
          <Text style={styles.previewText} numberOfLines={1}>{item.assignedTask}</Text>
        </View>
        <View style={styles.previewRow}>
          <View style={[styles.dot, { backgroundColor: '#15803D' }]} />
          <Text style={styles.previewLabel}>Completed:</Text>
          <Text style={styles.previewText} numberOfLines={1}>{item.completedWork}</Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.footerInfo}>
          <Feather name="clock" size={rf(12)} color="#94A3B8" />
          <Text style={styles.footerTime}>
            {item.submittedAt ? (() => {
              try {
                return new Date(item.submittedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
              } catch (e) {
                return new Date(item.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              }
            })() : 'N/A'}
          </Text>
        </View>
        
    
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Team Reports</Text>
            <Text style={styles.subtitle}>Daily activity of your team</Text>
          </View>
          <TouchableOpacity onPress={load} style={styles.refreshBtn}>
            <Feather name="refresh-cw" size={rf(18)} color="#61005A" />
          </TouchableOpacity>
        </View>

        {showDatePicker && Platform.OS !== 'web' && (
          <DateTimePicker
            value={new Date(selectedDate)}
            mode="date"
            display="default"
            onChange={handleDateChange}
          />
        )}

        <View style={styles.filterContainer}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={['All', 'Submitted', 'Seen']}
            keyExtractor={(item) => item}
            contentContainerStyle={styles.filterList}
            renderItem={({ item }) => (
              <TouchableOpacity 
                style={[styles.filter, status === item && styles.activeFilter]} 
                onPress={() => setStatus(item)}
              >
                <Text style={[styles.filterText, status === item && styles.activeFilterText]}>{item}</Text>
              </TouchableOpacity>
            )}
          />
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Feather name="alert-triangle" size={rf(14)} color="#B91C1C" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today&apos;s Status</Text>
          <Text style={styles.sectionMeta}>{managerToday?.data?.length || 0} Members</Text>
        </View>

        <View style={{ height: verticalScale(170) }}>
          <FlatList
            horizontal
            data={managerToday?.data || []}
            keyExtractor={(item) => `today-${item.employeeId}`}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.todayList}
            renderItem={renderTodayItem}
            ListEmptyComponent={
              <View style={styles.emptyToday}>
                <Text style={styles.emptyText}>No members found</Text>
              </View>
            }
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          
          <View style={styles.dateSelectorRow}>
            <TouchableOpacity 
              style={styles.dayNavBtn}
              onPress={() => adjustDate(-1)}
              activeOpacity={0.7}
            >
              <Feather name="chevron-left" size={rf(16)} color="#61005A" />
            </TouchableOpacity>

            {Platform.OS === 'web' ? (
              <input
                type="date"
                value={selectedDate}
                style={{
                  paddingLeft: 10,
                  paddingRight: 10,
                  width: 120,
                  height: 32,
                  borderRadius: 16,
                  borderWidth: 0,
                  fontSize: 13,
                  backgroundColor: '#F5E8F7',
                  color: '#61005A',
                  fontWeight: '800',
                  fontFamily: 'inherit',
                  outline: 'none',
                  textAlign: 'center',
                  cursor: 'pointer',
                  borderStyle: 'none',
                  boxSizing: 'border-box',
                }}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            ) : (
              <TouchableOpacity 
                style={styles.dateSelectBtn}
                onPress={() => setShowDatePicker(true)}
                activeOpacity={0.7}
              >
                <Feather name="calendar" size={rf(12)} color="#61005A" style={{ marginRight: scale(4) }} />
                <Text style={styles.dateSelectText}>{formatDateDisplay(selectedDate)}</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity 
              style={styles.dayNavBtn}
              onPress={() => adjustDate(1)}
              activeOpacity={0.7}
            >
              <Feather name="chevron-right" size={rf(16)} color="#61005A" />
            </TouchableOpacity>
          </View>
        </View>

        {isLoading && managerReports.length === 0 ? (
          <ActivityIndicator color="#61005A" style={styles.loader} />
        ) : (
          <FlatList
            data={managerReports}
            keyExtractor={(item) => String(item.id)}
            refreshControl={<RefreshControl refreshing={isLoading} onRefresh={load} tintColor="#61005A" />}
            contentContainerStyle={styles.listContent}
            renderItem={renderReportItem}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyLarge}>
                <Feather name="file-text" size={rf(40)} color="#E2E8F0" />
                <Text style={styles.emptyText}>No reports found</Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

function StatusBadge({ status, small = false }: { status: string; small?: boolean }) {
  const isSeen = status === 'Seen';
  const isSubmitted = status === 'Submitted';
  const isPending = status === 'Pending' || status === 'Not Submitted';

  let bgColor = '#F1F5F9';
  let textColor = '#475569';

  if (isSeen) {
    bgColor = '#DCFCE7';
    textColor = '#15803D';
  } else if (isSubmitted) {
    bgColor = '#E0F2FE';
    textColor = '#0369A1';
  } else if (isPending) {
    bgColor = '#FEF3C7';
    textColor = '#B45309';
  }

  return (
    <View style={[styles.badge, { backgroundColor: bgColor }, small && styles.smallBadge]}>
      <Text style={[styles.badgeText, { color: textColor }, small && styles.smallBadgeText]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8F4FF' },
  container: { flex: 1, paddingHorizontal: wp(4) },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: verticalScale(20), marginBottom: verticalScale(16) },
  title: { fontSize: rf(26), fontWeight: '900', color: '#0F172A', letterSpacing: -0.5 },
  subtitle: { fontSize: rf(13), color: '#64748B', marginTop: verticalScale(2) },
  refreshBtn: { width: scale(40), height: scale(40), borderRadius: scale(20), backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#F1E7F5' },
  
  filterContainer: { marginBottom: verticalScale(20) },
  filterList: { gap: scale(8) },
  filter: { paddingHorizontal: scale(18), paddingVertical: verticalScale(10), borderRadius: scale(14), backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F1F5F9' },
  activeFilter: { backgroundColor: '#61005A', borderColor: '#61005A' },
  filterText: { color: '#64748B', fontWeight: '800', fontSize: rf(13) },
  activeFilterText: { color: '#FFFFFF' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(14) },
  sectionTitle: { fontSize: rf(18), fontWeight: '900', color: '#0F172A' },
  sectionMeta: { fontSize: rf(12), color: '#94A3B8', fontWeight: '700' },

  todayList: { gap: scale(12), paddingBottom: verticalScale(10) },
  todayCard: { width: scale(150), backgroundColor: '#FFFFFF', borderRadius: scale(20), padding: scale(16), borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  todayCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(12) },
  initialCircle: { width: scale(32), height: scale(32), borderRadius: scale(16), backgroundColor: '#F1E7F5', alignItems: 'center', justifyContent: 'center' },
  initialText: { color: '#61005A', fontSize: rf(14), fontWeight: '900' },
  todayName: { color: '#1E293B', fontSize: rf(14), fontWeight: '800', marginBottom: verticalScale(2) },
  todayDept: { color: '#94A3B8', fontSize: rf(11), fontWeight: '700', marginBottom: verticalScale(8) },
  enabledBadge: { flexDirection: 'row', alignItems: 'center', gap: scale(4), marginBottom: verticalScale(8) },
  enabledText: { color: '#15803D', fontSize: rf(10), fontWeight: '800' },
  smallEnableButton: { flexDirection: 'row', alignItems: 'center', gap: scale(4), backgroundColor: '#F5E8F7', borderRadius: scale(8), paddingHorizontal: scale(10), paddingVertical: verticalScale(6), alignSelf: 'stretch', justifyContent: 'center' },
  disabledSmallBtn: { opacity: 0.5 },
  smallEnableText: { color: '#61005A', fontSize: rf(11), fontWeight: '900' },

  listContent: { paddingBottom: verticalScale(120), gap: verticalScale(14) },
  card: { backgroundColor: '#FFFFFF', borderRadius: scale(24), padding: scale(20), borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.03, shadowRadius: 10, elevation: 3 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: verticalScale(16) },
  userInfo: { flexDirection: 'row', gap: scale(12), alignItems: 'center' },
  userAvatar: { width: scale(40), height: scale(40), borderRadius: scale(20), backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#475569', fontSize: rf(16), fontWeight: '900' },
  employeeName: { fontSize: rf(16), color: '#0F172A', fontWeight: '900' },
  meta: { fontSize: rf(12), color: '#64748B', marginTop: verticalScale(2), fontWeight: '600' },
  
  reportDateContainer: { flexDirection: 'row', alignItems: 'center', gap: scale(6), marginBottom: verticalScale(14) },
  reportDateText: { fontSize: rf(12), color: '#94A3B8', fontWeight: '800' },

  fieldPreview: { gap: verticalScale(8), backgroundColor: '#F8FAFC', padding: scale(12), borderRadius: scale(16), marginBottom: verticalScale(16) },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: scale(8) },
  dot: { width: scale(6), height: scale(6), borderRadius: scale(3) },
  previewLabel: { fontSize: rf(11), color: '#94A3B8', fontWeight: '800', width: scale(70) },
  previewText: { fontSize: rf(13), color: '#1E293B', fontWeight: '700', flex: 1 },

  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: verticalScale(12), borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  footerInfo: { flexDirection: 'row', alignItems: 'center', gap: scale(4) },
  footerTime: { fontSize: rf(11), color: '#94A3B8', fontWeight: '700' },
  quickActionBtn: { flexDirection: 'row', alignItems: 'center', gap: scale(4), backgroundColor: '#F5E8F7', paddingHorizontal: scale(12), paddingVertical: verticalScale(6), borderRadius: scale(10) },
  quickActionText: { color: '#61005A', fontSize: rf(11), fontWeight: '900' },

  errorBox: { flexDirection: 'row', alignItems: 'center', gap: scale(8), backgroundColor: '#FEF2F2', padding: scale(12), borderRadius: scale(12), marginBottom: verticalScale(16) },
  errorText: { color: '#B91C1C', fontSize: rf(13), fontWeight: '600' },
  
  badge: { borderRadius: scale(10), paddingHorizontal: scale(10), paddingVertical: verticalScale(4) },
  smallBadge: { paddingHorizontal: scale(8), paddingVertical: verticalScale(2), borderRadius: scale(6) },
  badgeText: { fontSize: rf(11), fontWeight: '900' },
  smallBadgeText: { fontSize: rf(10) },
  
  loader: { marginTop: verticalScale(40) },
  emptyToday: { width: wp(90), height: verticalScale(100), alignItems: 'center', justifyContent: 'center' },
  emptyLarge: { alignItems: 'center', justifyContent: 'center', marginTop: verticalScale(40), opacity: 0.5 },
  emptyText: { color: '#94A3B8', marginTop: verticalScale(10), fontSize: rf(14), fontWeight: '700' },

  dateSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
  },
  dayNavBtn: {
    width: scale(32),
    height: scale(32),
    borderRadius: scale(16),
    backgroundColor: '#F5E8F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5E8F7',
    paddingHorizontal: scale(14),
    height: scale(32),
    borderRadius: scale(16),
    minWidth: scale(115),
    justifyContent: 'center',
  },
  dateSelectText: {
    color: '#61005A',
    fontWeight: '800',
    fontSize: rf(13),
  },
});
