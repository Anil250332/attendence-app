import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Platform,
  RefreshControl
} from 'react-native';
import { Feather, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { fetchLeaves } from '../../store/slices/leaveSlice';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';
import { StatusBar } from 'expo-status-bar';

export default function LeaveStatusScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { leaves, total, isLoading } = useAppSelector((state) => state.leave);
  const { user } = useAppSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState('All');
  const [page, setPage] = useState(1);
  const LIMIT = 10;

  useEffect(() => {
    dispatch(fetchLeaves({ personal: 'true', page, limit: LIMIT }));
  }, [page]);

  const onRefresh = () => {
    setPage(1);
    dispatch(fetchLeaves({ personal: 'true', page: 1, limit: LIMIT }));
  };

  const totalPages = Math.ceil(total / LIMIT);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric'
    });
  };

  const getStatusConfig = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'approved':
        return { color: '#10B981', bg: '#F0FDF4', icon: 'checkmark-circle-outline' as const };
      case 'rejected':
        return { color: '#EF4444', bg: '#FEF2F2', icon: 'close-circle-outline' as const };
      default:
        return { color: '#F59E0B', bg: '#FFFBEB', icon: 'time-outline' as const };
    }
  };

  const stats = useMemo(() => {
    const total = leaves.length;
    const pending = leaves.filter(l => l.adminStatus === 'Pending').length;
    const approved = leaves.filter(l => l.adminStatus === 'Approved').length;
    return { total, pending, approved };
  }, [leaves]);

  const filteredLeaves = useMemo(() => {
    if (activeTab === 'All') return leaves;
    return leaves.filter(l => l.adminStatus === activeTab);
  }, [leaves, activeTab]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Feather name="arrow-left" size={rf(22)} color="#0F172A" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Leave Status</Text>
          <Text style={styles.headerSubtitle}>Track your leave applications</Text>
        </View>
      </View>

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor="#61005A" />
        }
      >
        {/* Stats Section */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#61005A' }]}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#F59E0B' }]}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#10B981' }]}>{stats.approved}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
        </View>

        {/* Filter Tabs */}
        <View style={styles.tabContainer}>
          {['All', 'Pending', 'Approved', 'Rejected'].map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[
                styles.tab,
                activeTab === tab && styles.activeTab
              ]}
            >
              <Text style={[
                styles.tabText,
                activeTab === tab && styles.activeTabText
              ]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {isLoading && leaves.length === 0 ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color="#61005A" />
          </View>
        ) : filteredLeaves.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="calendar-blank" size={scale(64)} color="#E2E8F0" />
            <Text style={styles.emptyText}>No leave applications found</Text>
            <TouchableOpacity
              style={styles.applyNowBtn}
              onPress={() => router.replace('/leave')}
            >
              <Text style={styles.applyNowText}>Apply Now</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {filteredLeaves.map((item: any) => {
              const adminStatus = getStatusConfig(item.adminStatus);
              const managerStatus = getStatusConfig(item.managerStatus);

              return (
                <View key={item.id} style={styles.leaveCard}>
                  <View style={styles.cardTop}>
                    <View>
                      <Text style={styles.leaveTypeTitle}>{item.type} Leave</Text>
                      <View style={styles.dateRow}>
                        <Feather name="calendar" size={rf(14)} color="#64748B" style={{ marginRight: 6 }} />
                        <Text style={styles.dateText}>
                          {formatDate(item.startDate)} - {formatDate(item.endDate)} ({item.totalDays} days)
                        </Text>
                      </View>
                    </View>
                    <Ionicons name={adminStatus.icon} size={rf(24)} color={adminStatus.color} />
                  </View>

                  <View style={[styles.statusBadge, { backgroundColor: adminStatus.bg, alignSelf: 'flex-start', marginVertical: 12 }]}>
                    <Text style={[styles.statusBadgeText, { color: adminStatus.color }]}>
                      {item.adminStatus}
                    </Text>
                  </View>

                  <View style={styles.reasonBox}>
                    <Text style={styles.reasonText}>{item.reason}</Text>
                  </View>

                  <View style={styles.appliedDateRow}>
                    <Feather name="clock" size={rf(14)} color="#64748B" style={{ marginRight: 6 }} />
                    <Text style={styles.appliedDateText}>Applied on {formatDate(item.createdAt)}</Text>
                  </View>

                  <View style={styles.divider} />

                  {/* Approval Flow */}
                  <Text style={styles.flowTitle}>Approval Flow</Text>

                  {/* Manager Step */}
                  {item.managerId && (
                    <View style={styles.flowStep}>
                      <View style={[styles.flowIconContainer, { backgroundColor: managerStatus.bg }]}>
                        <Ionicons name={managerStatus.icon} size={rf(16)} color={managerStatus.color} />
                      </View>
                      <View style={styles.flowContent}>
                        <View style={styles.flowHeader}>
                          <Text style={styles.flowName}>Manager</Text>
                          <View style={[styles.miniBadge, { backgroundColor: managerStatus.bg }]}>
                            <Text style={[styles.miniBadgeText, { color: managerStatus.color }]}>{item.managerStatus}</Text>
                          </View>
                        </View>
                        <Text style={styles.flowPerson}>{item.managerName || 'Your Manager'}</Text>
                        {item.managerStatus === 'Approved' && item.updatedAt && (
                          <Text style={styles.flowDate}>{formatDate(item.updatedAt)}</Text>
                        )}
                      </View>
                    </View>
                  )}

                  {/* Admin Step */}
                  <View style={[styles.flowStep, { marginBottom: 0 }]}>
                    <View style={[styles.flowIconContainer, { backgroundColor: adminStatus.bg }]}>
                      <Ionicons name={adminStatus.icon} size={rf(16)} color={adminStatus.color} />
                    </View>
                    <View style={styles.flowContent}>
                      <View style={styles.flowHeader}>
                        <Text style={styles.flowName}>Admin</Text>
                        <View style={[styles.miniBadge, { backgroundColor: adminStatus.bg }]}>
                          <Text style={[styles.miniBadgeText, { color: adminStatus.color }]}>{item.adminStatus}</Text>
                        </View>
                      </View>
                      <Text style={styles.flowPerson}>HR Department</Text>
                    </View>
                  </View>
                </View>
              );
            })}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <View style={styles.pagination}>
                <TouchableOpacity 
                  disabled={page === 1}
                  onPress={() => setPage(p => p - 1)}
                  style={[styles.pageBtn, page === 1 && { opacity: 0.5 }]}
                >
                  <Feather name="chevron-left" size={rf(18)} color="#61005A" />
                </TouchableOpacity>
                <Text style={styles.pageInfo}>Page {page} of {totalPages}</Text>
                <TouchableOpacity 
                  disabled={page === totalPages}
                  onPress={() => setPage(p => p + 1)}
                  style={[styles.pageBtn, page === totalPages && { opacity: 0.5 }]}
                >
                  <Feather name="chevron-right" size={rf(18)} color="#61005A" />
                </TouchableOpacity>
              </View>
            )}
          </>
        )}
        <View style={{ height: verticalScale(100) }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F9FE',
  },
  header: {
    paddingHorizontal: wp(2),
    paddingTop: Platform.OS === 'android' ? verticalScale(48) : verticalScale(20),
    paddingBottom: verticalScale(20),
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  headerTitle: {
    fontSize: rf(24),
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: rf(14),
    color: '#64748B',
    marginTop: verticalScale(2),
  },
  container: {
    paddingHorizontal: wp(3.5),
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: verticalScale(24),
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    padding: scale(16),
    alignItems: 'center',
    marginHorizontal: scale(4),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  statValue: {
    fontSize: rf(22),
    fontWeight: '800',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: rf(12),
    color: '#64748B',
    fontWeight: '500',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    padding: 6,
    marginBottom: verticalScale(24),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 5,
    elevation: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: verticalScale(10),
    alignItems: 'center',
    borderRadius: scale(12),
  },
  activeTab: {
    backgroundColor: '#61005A',
  },
  tabText: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#64748B',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: hp(10),
  },
  emptyState: {
    alignItems: 'center',
    marginTop: hp(10),
  },
  emptyText: {
    fontSize: rf(16),
    color: '#94A3B8',
    marginTop: verticalScale(16),
    fontWeight: '500',
  },
  applyNowBtn: {
    marginTop: verticalScale(24),
    backgroundColor: '#61005A',
    paddingHorizontal: wp(8),
    paddingVertical: verticalScale(14),
    borderRadius: scale(12),
  },
  applyNowText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: rf(14),
  },
  leaveCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(24),
    padding: moderateScale(20),
    marginBottom: verticalScale(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 3,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  leaveTypeTitle: {
    fontSize: rf(18),
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 6,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: rf(13),
    color: '#64748B',
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(6),
    borderRadius: scale(10),
  },
  statusBadgeText: {
    fontSize: rf(12),
    fontWeight: '700',
  },
  reasonBox: {
    backgroundColor: '#F8F9FE',
    padding: moderateScale(14),
    borderRadius: scale(16),
    marginBottom: verticalScale(16),
  },
  reasonText: {
    fontSize: rf(14),
    color: '#475569',
    lineHeight: verticalScale(22),
  },
  appliedDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  appliedDateText: {
    fontSize: rf(13),
    color: '#94A3B8',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: verticalScale(16),
  },
  flowTitle: {
    fontSize: rf(13),
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: verticalScale(16),
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  flowStep: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  flowIconContainer: {
    width: scale(32),
    height: scale(32),
    borderRadius: scale(16),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(12),
  },
  flowContent: {
    flex: 1,
  },
  flowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  flowName: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#1E293B',
  },
  flowPerson: {
    fontSize: rf(12),
    color: '#64748B',
  },
  flowDate: {
    fontSize: rf(11),
    color: '#94A3B8',
    marginTop: 2,
  },
  miniBadge: {
    paddingHorizontal: scale(6),
    paddingVertical: verticalScale(2),
    borderRadius: scale(6),
  },
  miniBadgeText: {
    fontSize: rf(10),
    fontWeight: '700',
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: verticalScale(20),
    marginBottom: verticalScale(10),
  },
  pageBtn: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: scale(15),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pageInfo: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#0F172A',
  },
});
