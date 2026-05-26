import React, { useEffect } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { fetchManagerDailyReport } from '../../store/slices/dailyReportSlice';
import { rf, scale, verticalScale, wp } from '../../utils/responsive';

export default function ManagerReportDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const dispatch = useAppDispatch();
  const { selectedReport, isLoading } = useAppSelector((state) => state.dailyReports);

  useEffect(() => {
    if (id) {
      dispatch(fetchManagerDailyReport(String(id)));
    }
  }, [dispatch, id]);

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleString('en-IN', { 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata'
      });
    } catch (e) {
      return new Date(dateString).toLocaleString([], { 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/(manager-tabs)/reports')}>
            <Feather name="arrow-left" size={rf(20)} color="#0F172A" />
          </TouchableOpacity>
          <View>
            <Text style={styles.title}>Report Detail</Text>
            <Text style={styles.subtitle}>Team member submission</Text>
          </View>
        </View>

        {isLoading && !selectedReport ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator color="#61005A" size="large" />
            <Text style={styles.loaderText}>Loading details...</Text>
          </View>
        ) : selectedReport ? (
          <View style={styles.content}>
            <View style={styles.userSection}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{selectedReport.employeeName.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.userMeta}>
                <Text style={styles.employeeName}>{selectedReport.employeeName}</Text>
                <Text style={styles.department}>{selectedReport.department || 'General'}</Text>
                <View style={styles.idBadge}>
                  <Text style={styles.idText}>EMP{selectedReport.empId}</Text>
                </View>
              </View>
              <StatusBadge status={selectedReport.status} />
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>SUBMITTED</Text>
                <Text style={styles.statValue}>{formatDate(selectedReport.submittedAt)}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>SEEN AT</Text>
                <Text style={styles.statValue}>{selectedReport.seenAt ? formatDate(selectedReport.seenAt) : 'Pending'}</Text>
              </View>
            </View>

            <View style={styles.detailCard}>
              <Section 
                icon="target" 
                color="#4338CA" 
                bgColor="#E0E7FF" 
                label="Assigned Task" 
                value={selectedReport.assignedTask} 
              />
              <View style={styles.divider} />
              <Section 
                icon="check-circle" 
                color="#15803D" 
                bgColor="#DCFCE7" 
                label="Completed Work" 
                value={selectedReport.completedWork} 
              />
              <View style={styles.divider} />
              <Section 
                icon="clock" 
                color="#B91C1C" 
                bgColor="#FEF2F2" 
                label="Pending Work" 
                value={selectedReport.pendingWork || "No pending work reported."} 
              />
            </View>
          </View>
        ) : (
          <View style={styles.emptyBox}>
            <Feather name="alert-circle" size={rf(40)} color="#E2E8F0" />
            <Text style={styles.emptyText}>Report not found or has been removed.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ icon, color, bgColor, label, value }: { icon: any; color: string; bgColor: string; label: string; value: string }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={[styles.iconBox, { backgroundColor: bgColor }]}>
          <Feather name={icon} size={rf(14)} color={color} />
        </View>
        <Text style={[styles.sectionLabel, { color: color }]}>{label}</Text>
      </View>
      <Text style={styles.sectionValue}>{value}</Text>
    </View>
  );
}

function StatusBadge({ status }: { status: string }) {
  const isSeen = status === 'Seen';
  return (
    <View style={[styles.badge, isSeen ? styles.seenBadge : styles.submittedBadge]}>
      <Text style={[styles.badgeText, isSeen ? styles.seenText : styles.submittedText]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8F4FF' },
  container: { paddingHorizontal: wp(5), paddingBottom: verticalScale(120) },
  header: { flexDirection: 'row', alignItems: 'center', gap: scale(14), marginTop: verticalScale(20), marginBottom: verticalScale(24) },
  backButton: { width: scale(44), height: scale(44), borderRadius: scale(12), backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  title: { fontSize: rf(24), fontWeight: '900', color: '#0F172A', letterSpacing: -0.5 },
  subtitle: { fontSize: rf(13), color: '#64748B', marginTop: verticalScale(2) },
  
  content: { gap: verticalScale(20) },
  userSection: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', padding: scale(20), borderRadius: scale(24), borderWidth: 1, borderColor: '#F1E7F5' },
  avatar: { width: scale(56), height: scale(56), borderRadius: scale(18), backgroundColor: '#61005A', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: rf(22), fontWeight: '900' },
  userMeta: { flex: 1, marginLeft: scale(16) },
  employeeName: { fontSize: rf(18), color: '#0F172A', fontWeight: '900' },
  department: { fontSize: rf(13), color: '#64748B', marginTop: verticalScale(2), fontWeight: '700' },
  idBadge: { backgroundColor: '#F1F5F9', paddingHorizontal: scale(8), paddingVertical: verticalScale(2), borderRadius: scale(6), alignSelf: 'flex-start', marginTop: verticalScale(6) },
  idText: { fontSize: rf(10), color: '#475569', fontWeight: '800' },
  
  statsRow: { flexDirection: 'row', gap: scale(12) },
  statBox: { flex: 1, backgroundColor: '#FFFFFF', padding: scale(16), borderRadius: scale(20), borderWidth: 1, borderColor: '#F1F5F9' },
  statLabel: { fontSize: rf(10), color: '#94A3B8', fontWeight: '800', letterSpacing: 1, marginBottom: verticalScale(6) },
  statValue: { fontSize: rf(13), color: '#1E293B', fontWeight: '700' },

  detailCard: { backgroundColor: '#FFFFFF', borderRadius: scale(24), padding: scale(24), borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.02, shadowRadius: 20, elevation: 5 },
  section: { marginVertical: verticalScale(12) },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: scale(10), marginBottom: verticalScale(12) },
  iconBox: { width: scale(32), height: scale(32), borderRadius: scale(10), alignItems: 'center', justifyContent: 'center' },
  sectionLabel: { fontSize: rf(12), fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionValue: { fontSize: rf(15), color: '#1E293B', fontWeight: '600', lineHeight: verticalScale(24) },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: verticalScale(4) },

  loaderBox: { marginTop: verticalScale(100), alignItems: 'center' },
  loaderText: { marginTop: verticalScale(16), color: '#64748B', fontSize: rf(14), fontWeight: '600' },
  emptyBox: { marginTop: verticalScale(100), alignItems: 'center' },
  emptyText: { marginTop: verticalScale(16), color: '#94A3B8', fontSize: rf(14), fontWeight: '700', textAlign: 'center', paddingHorizontal: wp(10) },

  badge: { paddingHorizontal: scale(12), paddingVertical: verticalScale(6), borderRadius: scale(10) },
  seenBadge: { backgroundColor: '#DCFCE7' },
  submittedBadge: { backgroundColor: '#E0F2FE' },
  badgeText: { fontSize: rf(12), fontWeight: '900' },
  seenText: { color: '#15803D' },
  submittedText: { color: '#0369A1' },
});
