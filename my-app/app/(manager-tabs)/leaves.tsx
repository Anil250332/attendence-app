import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Platform,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { fetchLeaves, updateLeaveStatus } from '../../store/slices/leaveSlice';
import { useSocket } from '../../hooks/useSocket';
import { apiService } from '../../services/apiService';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';

export default function LeavesApprovalScreen() {
  const dispatch = useAppDispatch();
  const { lastNotification } = useSocket();
  const { leaves, total, isLoading } = useAppSelector((state) => state.leave);
  const { user } = useAppSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0 });
  const [refreshing, setRefreshing] = useState(false);
  const LIMIT = 10;

  // Reject Modal State
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<{id: string, name: string} | null>(null);

  // Approve Modal State
  const [approveModalVisible, setApproveModalVisible] = useState(false);
  const [approveNote, setApproveNote] = useState('');

  // Fetch stats via direct API call (does NOT overwrite Redux state)
  const loadStats = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await apiService.getLeaves({ managerId: user.id, limit: 1000 });
      if (res && res.data) {
        const allData = res.data;
        setStats({
          total: allData.length,
          pending: allData.filter((r: any) => r.managerStatus === 'Pending').length,
          approved: allData.filter((r: any) => r.managerStatus === 'Approved').length,
        });
      }
    } catch (err) {
      console.error('[Leaves] Failed to load stats:', err);
    }
  }, [user?.id]);

  // Load paginated + filtered leaves into Redux
  const loadLeaves = useCallback(() => {
    if (!user?.id) return;
    dispatch(fetchLeaves({ 
      managerId: user.id,
      managerStatus: activeTab === 'All' ? undefined : activeTab,
      page,
      limit: LIMIT,
    }));
  }, [dispatch, user?.id, activeTab, page]);

  // Initial load
  useEffect(() => {
    loadStats();
    loadLeaves();
  }, [loadStats, loadLeaves]);

  // Refresh on notification
  useEffect(() => {
    if (lastNotification) {
      loadStats();
      loadLeaves();
    }
  }, [lastNotification]);

  // Pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadStats();
    loadLeaves();
    setRefreshing(false);
  }, [loadStats, loadLeaves]);

  const totalPages = Math.ceil(total / LIMIT);

  const handleApprove = (id: string, name: string) => {
    setSelectedRequest({ id, name });
    setApproveNote('');
    setApproveModalVisible(true);
  };

  const confirmApprove = async () => {
    if (!selectedRequest || !user?.id) return;
    setApproveModalVisible(false);
    
    await dispatch(updateLeaveStatus({ 
      id: selectedRequest.id, 
      managerStatus: 'Approved', 
      reason: approveNote 
    }));
    
    setSelectedRequest(null);
    // Re-fetch both stats and leaves
    loadStats();
    loadLeaves();
  };

  const openRejectModal = (id: string, name: string) => {
    setSelectedRequest({ id, name });
    setRejectReason('');
    setRejectModalVisible(true);
  };

  const confirmReject = async () => {
    if (!selectedRequest || !user?.id) return;
    setRejectModalVisible(false);
    
    await dispatch(updateLeaveStatus({ 
      id: selectedRequest.id, 
      managerStatus: 'Rejected', 
      reason: rejectReason 
    }));
    
    setSelectedRequest(null);
    // Re-fetch both stats and leaves
    loadStats();
    loadLeaves();
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Pending': return '#EA580C';
      case 'Approved': return '#16A34A';
      case 'Rejected': return '#DC2626';
      default: return '#94A3B8';
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.stickyHeader}>
        <Text style={styles.title}>Leave Management</Text>
        <Text style={styles.subtitle}>Review and manage team leave requests</Text>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#61005A' }]}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#F59E0B' }]}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#10B981' }]}>{stats.approved}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
        </View>

        <View style={styles.tabContainer}>
          {['All', 'Pending', 'Approved', 'Rejected'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
              onPress={() => {
                setActiveTab(tab as any);
                setPage(1); // Reset page on tab change
              }}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#61005A']} />
        }
      >
        {isLoading && leaves.length === 0 ? (
          <ActivityIndicator style={{ marginTop: 50 }} color="#61005A" />
        ) : leaves.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Feather name="check-circle" size={rf(48)} color="#CBD5E1" />
            <Text style={styles.emptyText}>No {activeTab.toLowerCase()} requests found.</Text>
          </View>
        ) : (
          <>
            {leaves.map((req: any) => (
              <View key={req.id} style={styles.requestCard}>
                <View style={styles.employeeInfo}>
                  <Text style={styles.employeeName}>{req.employeeName || 'Employee'}</Text>
                  <Text style={styles.appliedOn}>Applied on {formatDate(req.createdAt)}</Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.detailsRow}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Leave Type</Text>
                    <Text style={styles.detailValue}>{req.type} Leave</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Duration</Text>
                    <Text style={styles.detailValue}>{req.totalDays || 'N/A'} Days</Text>
                  </View>
                </View>

                <View style={styles.dateBox}>
                  <Feather name="calendar" size={rf(16)} color="#61005A" style={{ marginRight: scale(8) }} />
                  <Text style={styles.dateText}>{formatDate(req.startDate)}</Text>
                  <Feather name="arrow-right" size={rf(16)} color="#94A3B8" style={{ marginHorizontal: scale(8) }} />
                  <Text style={styles.dateText}>{formatDate(req.endDate)}</Text>
                </View>

                <Text style={styles.reasonLabel}>Reason</Text>
                <Text style={styles.reasonText}>{req.reason}</Text>

                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(req.managerStatus) + '15' }]}>
                  <Text style={[styles.statusBadgeText, { color: getStatusColor(req.managerStatus) }]}>{req.managerStatus}</Text>
                </View>

                {req.managerStatus === 'Pending' && (
                  <View style={styles.actionButtons}>
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.approveButton]}
                      onPress={() => handleApprove(req.id, req.employeeName)}
                      activeOpacity={0.7}
                    >
                      <Feather name="check" size={rf(18)} color="#FFFFFF" />
                      <Text style={styles.actionButtonText}>Approve</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.actionButton, styles.rejectButton]}
                      onPress={() => openRejectModal(req.id, req.employeeName)}
                      activeOpacity={0.7}
                    >
                      <Feather name="x" size={rf(18)} color="#FFFFFF" />
                      <Text style={styles.actionButtonText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}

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

      {/* Reject Modal */}
      <Modal visible={rejectModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reject Request</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Reason for rejection..."
              multiline
              value={rejectReason}
              onChangeText={setRejectReason}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalBtn} onPress={() => setRejectModalVisible(false)}>
                <Text>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalBtnConfirm, !rejectReason.trim() && { opacity: 0.5 }]} 
                onPress={confirmReject}
                disabled={!rejectReason.trim()}
              >
                <Text style={{ color: '#FFF' }}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Approve Modal */}
      <Modal visible={approveModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={[styles.modalTitle, { color: '#10B981' }]}>Approve Request</Text>
            <Text style={{ fontSize: 13, color: '#64748B', marginBottom: 12 }}>
              Add an optional note for {selectedRequest?.name}
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Good luck, enjoy your leave! (Optional)"
              multiline
              value={approveNote}
              onChangeText={setApproveNote}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalBtn} onPress={() => setApproveModalVisible(false)}>
                <Text>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalBtnConfirm, { backgroundColor: '#10B981', borderColor: '#10B981' }]} 
                onPress={confirmApprove}
              >
                <Text style={{ color: '#FFF' }}>Approve</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8F4FF' },
  stickyHeader: { padding: 24, backgroundColor: '#F8F4FF', zIndex: 10 },
  title: { fontSize: 24, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#64748B', marginBottom: 20 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: verticalScale(24) },
  statCard: { 
    flex: 1, 
    backgroundColor: '#FFF', 
    borderRadius: scale(24), 
    paddingVertical: verticalScale(20), 
    paddingHorizontal: scale(10),
    alignItems: 'center', 
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  statNumber: { fontSize: rf(24), fontWeight: '800', marginBottom: 4 },
  statLabel: { fontSize: rf(12), color: '#64748B', fontWeight: '500' },
  tabContainer: { 
    flexDirection: 'row', 
    backgroundColor: '#FFF', 
    borderRadius: scale(30), 
    padding: 6, 
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
  },
  tabButton: { flex: 1, paddingVertical: verticalScale(12), alignItems: 'center', borderRadius: scale(25) },
  tabButtonActive: { backgroundColor: '#61005A' },
  tabText: { fontSize: rf(14), color: '#64748B', fontWeight: '600' },
  tabTextActive: { color: '#FFF' },
  scrollContent: { padding: 24 },
  requestCard: { backgroundColor: '#FFF', borderRadius: 20, padding: 20, marginBottom: 16, elevation: 2 },
  employeeInfo: { marginBottom: 12 },
  employeeName: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  appliedOn: { fontSize: 12, color: '#94A3B8' },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 12 },
  detailsRow: { flexDirection: 'row', marginBottom: 12 },
  detailItem: { flex: 1 },
  detailLabel: { fontSize: 11, color: '#64748B' },
  detailValue: { fontSize: 14, fontWeight: '600' },
  dateBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FDF4FD', padding: 12, borderRadius: 12, marginBottom: 12 },
  dateText: { fontSize: 13, fontWeight: '600', color: '#61005A' },
  reasonLabel: { fontSize: 12, color: '#64748B', marginBottom: 4 },
  reasonText: { fontSize: 14, color: '#0F172A', marginBottom: 16 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, marginBottom: 12 },
  statusBadgeText: { fontSize: 12, fontWeight: '700' },
  actionButtons: { flexDirection: 'row', gap: 12, marginTop: 4 },
  actionButton: { 
    flex: 1, 
    flexDirection: 'row',
    alignItems: 'center', 
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14, 
    borderRadius: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: { elevation: 3 },
      web: { boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }
    })
  },
  approveButton: { backgroundColor: '#10B981' },
  rejectButton: { backgroundColor: '#E11D48' },
  actionButtonText: { color: '#FFF', fontSize: 15, fontWeight: '700' },

  emptyContainer: { alignItems: 'center', marginTop: 40 },
  emptyText: { marginTop: 12, color: '#94A3B8' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalContent: { backgroundColor: '#FFF', borderRadius: 20, padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16 },
  modalInput: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 12, height: 100, textAlignVertical: 'top', marginBottom: 20 },
  modalButtons: { flexDirection: 'row', gap: 12 },
  modalBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  modalBtnConfirm: { backgroundColor: '#E11D48', borderColor: '#E11D48' },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    marginTop: 10,
    marginBottom: 20,
  },
  pageBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  pageInfo: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
});
