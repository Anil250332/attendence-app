import React, { useEffect } from 'react';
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
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { fetchLeaves } from '../../store/slices/leaveSlice';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';
import { StatusBar } from 'expo-status-bar';

export default function LeaveStatusScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { leaves, isLoading } = useAppSelector((state) => state.leave);

  useEffect(() => {
    dispatch(fetchLeaves({ personal: 'true' }));
  }, []);

  const onRefresh = () => {
    dispatch(fetchLeaves({ personal: 'true' }));
  };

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
        return { color: '#10B981', bg: '#F0FDF4', icon: 'check-circle' };
      case 'rejected':
        return { color: '#EF4444', bg: '#FEF2F2', icon: 'x-circle' };
      default:
        return { color: '#F59E0B', bg: '#FFFBEB', icon: 'clock' };
    }
  };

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
          <Text style={styles.headerTitle}>My Leave Status</Text>
          <Text style={styles.headerSubtitle}>Applications tracking</Text>
        </View>
      </View>
      
      <ScrollView 
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor="#61005A" />
        }
      >
        {isLoading && leaves.length === 0 ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color="#61005A" />
          </View>
        ) : leaves.length === 0 ? (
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
          leaves.map((item: any) => {
            const adminStatus = getStatusConfig(item.adminStatus);
            
            return (
              <View key={item.id} style={styles.leaveCard}>
                {/* Card Header */}
                <View style={styles.cardHeader}>
                  <View style={styles.typeBadge}>
                    <Text style={styles.typeText}>{item.type} Leave</Text>
                  </View>
                  <Text style={styles.dateRange}>
                    {formatDate(item.startDate)} - {formatDate(item.endDate)}
                  </Text>
                </View>

                {/* Reason */}
                <View style={styles.reasonBox}>
                  <Text style={styles.reasonLabel}>My Reason:</Text>
                  <Text style={styles.reasonText}>{item.reason}</Text>
                </View>

                {/* Approval Timeline (Only Admin for Managers) */}
                <View style={styles.timeline}>
                  <View style={[styles.timelineStep, { marginBottom: 0 }]}>
                    <View style={[styles.timelineIcon, { backgroundColor: adminStatus.bg }]}>
                      <Feather name={adminStatus.icon as any} size={rf(14)} color={adminStatus.color} />
                    </View>
                    <View style={styles.timelineContent}>
                      <Text style={styles.stepTitle}>Admin Approval</Text>
                      <Text style={[styles.stepStatus, { color: adminStatus.color }]}>
                        {item.adminStatus || 'Pending'}
                      </Text>
                      {(item.adminReason || item.rejectionReason) && (
                        <Text style={styles.stepReason}>
                          Note: {item.adminReason || item.rejectionReason}
                        </Text>
                      )}
                    </View>
                  </View>
                </View>
              </View>
            );
          })
        )}
        <View style={{ height: verticalScale(40) }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F4FF',
  },
  header: {
    paddingHorizontal: wp(6),
    paddingTop: Platform.OS === 'android' ? verticalScale(48) : verticalScale(20),
    paddingBottom: verticalScale(20),
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F4FF',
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
    fontSize: rf(22),
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: rf(13),
    color: '#64748B',
    marginTop: verticalScale(2),
  },
  container: {
    paddingHorizontal: wp(5),
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: hp(20),
  },
  emptyState: {
    alignItems: 'center',
    marginTop: hp(15),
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
    shadowColor: '#94A3B8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  typeBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(6),
    borderRadius: scale(8),
  },
  typeText: {
    fontSize: rf(13),
    fontWeight: '700',
    color: '#475569',
  },
  dateRange: {
    fontSize: rf(13),
    color: '#64748B',
    fontWeight: '500',
  },
  reasonBox: {
    backgroundColor: '#F8FAFC',
    padding: moderateScale(14),
    borderRadius: scale(12),
    marginBottom: verticalScale(20),
  },
  reasonLabel: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: verticalScale(4),
  },
  reasonText: {
    fontSize: rf(14),
    color: '#334155',
    lineHeight: verticalScale(20),
  },
  timeline: {
    marginLeft: scale(4),
  },
  timelineStep: {
    flexDirection: 'row',
    marginBottom: verticalScale(24),
    position: 'relative',
  },
  timelineIcon: {
    width: scale(26),
    height: scale(26),
    borderRadius: scale(13),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(16),
    zIndex: 1,
  },
  timelineContent: {
    flex: 1,
    paddingTop: verticalScale(2),
  },
  stepTitle: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#334155',
  },
  stepStatus: {
    fontSize: rf(13),
    fontWeight: '700',
    marginTop: verticalScale(2),
  },
  stepReason: {
    fontSize: rf(12),
    color: '#64748B',
    marginTop: verticalScale(6),
    fontStyle: 'italic',
    backgroundColor: '#F1F5F9',
    padding: scale(8),
    borderRadius: scale(6),
  },
});
