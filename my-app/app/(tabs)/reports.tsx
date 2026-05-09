import React, { useCallback, useEffect } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { fetchMyDailyReports, fetchTodayReportStatus } from '../../store/slices/dailyReportSlice';
import { hp, rf, scale, verticalScale, wp } from '../../utils/responsive';

export default function ReportsScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { todayStatus, myReports, isLoading, error } = useAppSelector((state) => state.dailyReports);

  const load = useCallback(() => {
    dispatch(fetchTodayReportStatus());
    dispatch(fetchMyDailyReports({ limit: 30 }));
  }, [dispatch]);

  useEffect(load, [load]);
  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const canSubmit = !!todayStatus?.canSubmit;
  const todayReport = todayStatus?.report;

  const renderReportItem = ({ item }: { item: any }) => (
    <View style={styles.reportCard}>
      <View style={styles.reportHeader}>
        <View style={styles.dateContainer}>
          <Feather name="calendar" size={rf(13)} color="#64748B" />
          <Text style={styles.reportDate}>{item.reportDate}</Text>
        </View>
        <StatusBadge status={item.status} />
      </View>

      <View style={styles.fieldSection}>
        <View style={styles.fieldRow}>
          <View style={[styles.fieldIcon, { backgroundColor: '#E0E7FF' }]}>
            <Feather name="target" size={rf(12)} color="#4338CA" />
          </View>
          <View style={styles.fieldTextContainer}>
            <Text style={styles.fieldLabel}>Assigned Task</Text>
            <Text style={styles.fieldText}>{item.assignedTask || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.fieldRow}>
          <View style={[styles.fieldIcon, { backgroundColor: '#DCFCE7' }]}>
            <Feather name="check-circle" size={rf(12)} color="#15803D" />
          </View>
          <View style={styles.fieldTextContainer}>
            <Text style={styles.fieldLabel}>Completed Work</Text>
            <Text style={styles.fieldText}>{item.completedWork || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.fieldRow}>
          <View style={[styles.fieldIcon, { backgroundColor: '#FEF2F2' }]}>
            <Feather name="clock" size={rf(12)} color="#B91C1C" />
          </View>
          <View style={styles.fieldTextContainer}>
            <Text style={styles.fieldLabel}>Pending Work</Text>
            <Text style={styles.fieldText}>{item.pendingWork || 'N/A'}</Text>
          </View>
        </View>
      </View>
      
      {item.seenAt && (
        <View style={styles.seenContainer}>
          <Feather name="eye" size={rf(12)} color="#94A3B8" />
          <Text style={styles.seenText}>Seen by manager at {new Date(item.seenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Daily Reports</Text>
            <Text style={styles.subtitle}>Track your work & tasks daily</Text>
          </View>
          <TouchableOpacity onPress={load} style={styles.refreshBtn}>
            <Feather name="refresh-cw" size={rf(18)} color="#61005A" />
          </TouchableOpacity>
        </View>

        <View style={styles.todayCard}>
          <View style={styles.todayMain}>
            <View>
              <Text style={styles.todayLabel}>Today&apos;s Update</Text>
              <Text style={styles.todayDate}>{todayStatus?.date || '--'}</Text>
            </View>
            <StatusBadge status={todayReport?.status || 'Not Submitted'} big />
          </View>

          <View style={styles.divider} />

          <View style={styles.timingRow}>
            <View style={styles.timingInfo}>
              <Feather name="clock" size={rf(14)} color={canSubmit ? "#15803D" : "#B91C1C"} />
              <Text style={[styles.timingText, !canSubmit && styles.timingClosed]}>
                {canSubmit ? `Deadline: 8:00 PM` : 'Submission Closed'}
              </Text>
            </View>
            {canSubmit && (
              <View style={styles.statusIndicator}>
                <View style={styles.dot} />
                <Text style={styles.liveText}>Open</Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={[styles.primaryButton, !canSubmit && styles.disabledButton]}
            disabled={!canSubmit}
            onPress={() => router.push('/submit-report')}
          >
            <Feather name={todayReport ? "edit" : "plus-circle"} size={rf(18)} color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>
              {todayReport ? 'Update Today' : 'Submit Today'}
            </Text>
          </TouchableOpacity>

          {!canSubmit && (
            <View style={styles.noticeBox}>
              <Feather name="alert-circle" size={rf(14)} color="#B91C1C" />
              <Text style={styles.noticeText}>{todayStatus?.disabledReason || 'Submission is currently disabled.'}</Text>
            </View>
          )}
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>History</Text>
          <Text style={styles.sectionCount}>{myReports.length} total</Text>
        </View>

        {isLoading && myReports.length === 0 ? (
          <ActivityIndicator color="#61005A" style={styles.loader} />
        ) : (
          <FlatList
            data={myReports}
            keyExtractor={(item) => String(item.id)}
            refreshControl={<RefreshControl refreshing={isLoading} onRefresh={load} tintColor="#61005A" />}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={renderReportItem}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Feather name="file-text" size={rf(40)} color="#E2E8F0" />
                <Text style={styles.emptyText}>No reports found yet.</Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

function StatusBadge({ status, big = false }: { status: string; big?: boolean }) {
  const isSeen = status === 'Seen';
  const isSubmitted = status === 'Submitted';
  const isNotSubmitted = status === 'Not Submitted';

  let bgColor = '#FEF3C7';
  let textColor = '#B45309';

  if (isSeen) {
    bgColor = '#DCFCE7';
    textColor = '#15803D';
  } else if (isSubmitted) {
    bgColor = '#E0F2FE';
    textColor = '#0369A1';
  } else if (isNotSubmitted) {
    bgColor = '#F1F5F9';
    textColor = '#475569';
  }

  return (
    <View style={[styles.badge, { backgroundColor: bgColor }, big && styles.bigBadge]}>
      <Text style={[styles.badgeText, { color: textColor }, big && styles.bigBadgeText]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8F4FF' },
  container: { flex: 1, paddingHorizontal: wp(4) },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: verticalScale(20), marginBottom: verticalScale(20) },
  title: { fontSize: rf(26), fontWeight: '900', color: '#0F172A', letterSpacing: -0.5 },
  subtitle: { fontSize: rf(13), color: '#64748B', marginTop: verticalScale(2) },
  refreshBtn: { width: scale(40), height: scale(40), borderRadius: scale(20), backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#F1E7F5' },
  
  todayCard: { backgroundColor: '#FFFFFF', borderRadius: scale(24), padding: scale(20), marginBottom: verticalScale(24), 
    shadowColor: '#61005A', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 4, borderWidth: 1, borderColor: '#F1E7F5' },
  todayMain: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: verticalScale(16) },
  todayLabel: { fontSize: rf(12), color: '#94A3B8', fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  todayDate: { fontSize: rf(20), color: '#0F172A', fontWeight: '900', marginTop: verticalScale(4) },
  
  divider: { height: 1, backgroundColor: '#F1F5F9', marginBottom: verticalScale(16) },
  
  timingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(18) },
  timingInfo: { flexDirection: 'row', alignItems: 'center', gap: scale(8) },
  timingText: { fontSize: rf(13), color: '#1E293B', fontWeight: '700' },
  timingClosed: { color: '#B91C1C' },
  statusIndicator: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDF4', paddingHorizontal: scale(10), paddingVertical: verticalScale(4), borderRadius: scale(20) },
  dot: { width: scale(6), height: scale(6), borderRadius: scale(3), backgroundColor: '#22C55E', marginRight: scale(6) },
  liveText: { fontSize: rf(11), color: '#15803D', fontWeight: '800' },

  primaryButton: { backgroundColor: '#61005A', borderRadius: scale(16), paddingVertical: verticalScale(14), alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: scale(8) },
  disabledButton: { backgroundColor: '#E2E8F0' },
  primaryButtonText: { color: '#FFFFFF', fontSize: rf(15), fontWeight: '900' },
  
  noticeBox: { flexDirection: 'row', alignItems: 'center', gap: scale(8), marginTop: verticalScale(14), backgroundColor: '#FEF2F2', padding: scale(12), borderRadius: scale(12) },
  noticeText: { color: '#B91C1C', fontSize: rf(12), fontWeight: '600', flex: 1 },

  errorBox: { backgroundColor: '#FEF2F2', padding: scale(12), borderRadius: scale(12), marginBottom: verticalScale(16) },
  errorText: { color: '#B91C1C', fontSize: rf(13), textAlign: 'center' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(12) },
  sectionTitle: { fontSize: rf(18), fontWeight: '900', color: '#0F172A' },
  sectionCount: { fontSize: rf(12), color: '#94A3B8', fontWeight: '700' },

  listContent: { paddingBottom: hp(10), gap: verticalScale(14) },
  reportCard: { backgroundColor: '#FFFFFF', borderRadius: scale(20), padding: scale(18), borderWidth: 1, borderColor: '#F1F5F9' },
  reportHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(16) },
  dateContainer: { flexDirection: 'row', alignItems: 'center', gap: scale(6) },
  reportDate: { fontSize: rf(13), color: '#475569', fontWeight: '800' },
  
  fieldSection: { gap: verticalScale(12) },
  fieldRow: { flexDirection: 'row', gap: scale(12), alignItems: 'flex-start' },
  fieldIcon: { width: scale(28), height: scale(28), borderRadius: scale(8), alignItems: 'center', justifyContent: 'center' },
  fieldTextContainer: { flex: 1 },
  fieldLabel: { fontSize: rf(11), color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase', marginBottom: verticalScale(2) },
  fieldText: { fontSize: rf(14), color: '#1E293B', fontWeight: '600', lineHeight: verticalScale(20) },

  seenContainer: { flexDirection: 'row', alignItems: 'center', gap: scale(6), marginTop: verticalScale(14), paddingTop: verticalScale(10), borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  seenText: { fontSize: rf(11), color: '#94A3B8', fontWeight: '600' },

  emptyBox: { alignItems: 'center', justifyContent: 'center', marginTop: verticalScale(40) },
  emptyText: { color: '#94A3B8', marginTop: verticalScale(10), fontSize: rf(14), fontWeight: '600' },

  badge: { borderRadius: scale(10), paddingHorizontal: scale(10), paddingVertical: verticalScale(4) },
  badgeText: { fontSize: rf(11), fontWeight: '900' },
  bigBadge: { paddingHorizontal: scale(14), paddingVertical: verticalScale(6), borderRadius: scale(12) },
  bigBadgeText: { fontSize: rf(12) },
  loader: { marginTop: verticalScale(40) },
});
