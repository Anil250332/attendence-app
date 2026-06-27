import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { apiService } from '../../services/apiService';
import { fetchLeaveSummary } from '../../store/slices/leaveSlice';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { logout } from '../../store/slices/authSlice';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';

export default function ProfileScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { summary } = useAppSelector((state) => state.leave);
  
  const [attendancePercent, setAttendancePercent] = useState(0);
  const [thisMonthLeaves, setThisMonthLeaves] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const [attendanceRes] = await Promise.all([
          apiService.getAttendance(100),
          dispatch(fetchLeaveSummary({}))
        ]);

        if (attendanceRes.success) {
          const logs = attendanceRes.data;
          
          const now = new Date();
          const currentYear = now.getFullYear();
          const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
          const thisMonthPrefix = `${currentYear}-${currentMonth}`; // e.g. "2026-06"

          const thisMonthLogs = logs.filter((l: any) => {
            const lDate = String(l.date).split('T')[0].split(' ')[0];
            return lDate.startsWith(thisMonthPrefix);
          });

          const present = thisMonthLogs.filter((l: any) => ['Present', 'Late', 'WFH', 'HalfDay'].includes(l.status)).length;
          const percent = thisMonthLogs.length > 0 ? Math.round((present / thisMonthLogs.length) * 100) : 0;
          setAttendancePercent(percent);

          const leaves = thisMonthLogs.filter((l: any) => l.status === 'Leave').length;
          setThisMonthLeaves(leaves);
        }
      } catch (error) {
        console.error('Failed to load profile stats:', error);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  const handleSignOut = async () => {
    await dispatch(logout());
    router.replace('/login');
  };

  const getTenure = (joiningDateStr: string | undefined) => {
    if (!joiningDateStr) return { value: 0, label: 'Months' };
    const joined = new Date(joiningDateStr);
    const now = new Date();
    
    let months = (now.getFullYear() - joined.getFullYear()) * 12;
    months -= joined.getMonth();
    months += now.getMonth();
    
    if (now.getDate() < joined.getDate()) {
      months--;
    }
    
    if (months < 0) months = 0;
    
    if (months < 12) {
      return { value: months, label: 'Months' };
    } else {
      const years = (months / 12).toFixed(1);
      const displayYears = years.endsWith('.0') ? years.split('.')[0] : years;
      return { value: displayYears, label: 'Years' };
    }
  };

  const getInitials = (name: string | undefined) => {
    if (!name) return '??';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const tenure = getTenure(user?.joiningDate);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      
      {/* Sticky Header */}
      <View style={styles.stickyHeader}>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.subtitle}>Manage your account information</Text>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
          </View>
          <Text style={styles.nameText}>{user?.name || 'User'}</Text>
          <Text style={styles.jobTitle}>{user?.role || 'Employee'}</Text>
          
          <View style={[
            styles.statusPill,
            user?.status === 'Inactive' && { backgroundColor: '#FEE2E2' }
          ]}>
            <Text style={[
              styles.statusText,
              user?.status === 'Inactive' && { color: '#DC2626' }
            ]}>
              {user?.status === 'Inactive' ? 'Inactive Employee' : 'Active Employee'}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{attendancePercent}%</Text>
              <Text style={styles.statLabel}>Attendance</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{thisMonthLeaves}</Text>
              <Text style={styles.statLabel}>This Month Leave</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{tenure.value}</Text>
              <Text style={styles.statLabel}>{tenure.label}</Text>
            </View>
          </View>
        </View>

        {/* Personal Information */}
        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <View style={styles.itemDivider} />
          
          {/* Item 1 */}
          <TouchableOpacity style={styles.infoRow} activeOpacity={0.7}>
            <View style={styles.iconWrapper}>
              <Feather name="user" size={rf(18)} color="#475569" />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Full Name</Text>
              <Text style={styles.infoValue}>{user?.name || 'Not provided'}</Text>
            </View>
            <Feather name="chevron-right" size={rf(20)} color="#CBD5E1" />
          </TouchableOpacity>
          <View style={styles.itemDivider} />

          {/* Item 2 */}
          <TouchableOpacity style={styles.infoRow} activeOpacity={0.7}>
            <View style={styles.iconWrapper}>
              <Feather name="mail" size={rf(18)} color="#475569" />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{user?.email || 'Not provided'}</Text>
            </View>
            <Feather name="chevron-right" size={rf(20)} color="#CBD5E1" />
          </TouchableOpacity>
          <View style={styles.itemDivider} />

          {/* Item 3 */}
          <TouchableOpacity style={styles.infoRow} activeOpacity={0.7}>
            <View style={styles.iconWrapper}>
              <Feather name="phone" size={rf(18)} color="#475569" />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Phone</Text>
              <Text style={styles.infoValue}>{user?.phone || 'Not provided'}</Text>
            </View>
            <Feather name="chevron-right" size={rf(20)} color="#CBD5E1" />
          </TouchableOpacity>
          <View style={styles.itemDivider} />

         
          <View style={styles.itemDivider} />

          {/* Item 5 */}
          <TouchableOpacity style={styles.infoRow} activeOpacity={0.7}>
            <View style={styles.iconWrapper}>
              <Feather name="briefcase" size={rf(18)} color="#475569" />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Department</Text>
              <Text style={styles.infoValue}>{user?.department || 'Not provided'}</Text>
            </View>
            <Feather name="chevron-right" size={rf(20)} color="#CBD5E1" />
          </TouchableOpacity>
          <View style={styles.itemDivider} />

          {/* Item 6 */}
          <TouchableOpacity style={styles.infoRow} activeOpacity={0.7}>
            <View style={styles.iconWrapper}>
              <Feather name="calendar" size={rf(18)} color="#475569" />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Joined</Text>
              <Text style={styles.infoValue}>{user?.joiningDate ? new Date(user.joiningDate).toLocaleDateString() : 'Not provided'}</Text>
            </View>
            <Feather name="chevron-right" size={rf(20)} color="#CBD5E1" />
          </TouchableOpacity>
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut} activeOpacity={0.8}>
          <Feather name="log-out" size={rf(18)} color="#FFFFFF" style={{ marginRight: scale(8) }} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        {/* Version Text */}
        <Text style={styles.versionText}>Employee Attendance App v1.0.0</Text>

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
  stickyHeader: {
    paddingHorizontal: wp(6),
    paddingTop: Platform.OS === 'android' ? verticalScale(48) : verticalScale(24),
    paddingBottom: verticalScale(16),
    backgroundColor: '#F8F4FF',
    zIndex: 10,
  },
  title: {
    fontSize: rf(26),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(6),
  },
  subtitle: {
    fontSize: rf(15),
    color: '#64748B',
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
    marginBottom: verticalScale(24),
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 4px 12px rgba(148, 163, 184, 0.1)',
      }
    }),
  },
  avatarContainer: {
    width: scale(90),
    height: scale(90),
    borderRadius: scale(45),
    backgroundColor: '#4A0045',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: rf(32),
    fontWeight: '700',
  },
  nameText: {
    fontSize: rf(22),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(4),
  },
  jobTitle: {
    fontSize: rf(15),
    color: '#64748B',
    marginBottom: verticalScale(16),
  },
  statusPill: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: scale(16),
    paddingVertical: verticalScale(8),
    borderRadius: scale(20),
    marginBottom: verticalScale(24),
  },
  statusText: {
    color: '#059669',
    fontSize: rf(13),
    fontWeight: '600',
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: verticalScale(24),
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: scale(10),
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: rf(22),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(4),
  },
  statLabel: {
    fontSize: rf(12),
    color: '#64748B',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    marginBottom: verticalScale(32),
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
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#0F172A',
    padding: moderateScale(20),
    paddingBottom: verticalScale(16),
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: verticalScale(16),
    paddingHorizontal: scale(20),
  },
  iconWrapper: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(16),
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    fontSize: rf(12),
    color: '#64748B',
    marginBottom: verticalScale(2),
  },
  infoValue: {
    fontSize: rf(15),
    fontWeight: '500',
    color: '#0F172A',
  },
  itemDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginLeft: scale(76),
  },
  signOutButton: {
    backgroundColor: '#E11D48',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: scale(16),
    paddingVertical: verticalScale(18),
    ...Platform.select({
      ios: {
        shadowColor: '#E11D48',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 6px 10px rgba(225, 29, 72, 0.3)',
      }
    }),
    marginBottom: verticalScale(24),
  },
  signOutText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
  versionText: {
    textAlign: 'center',
    fontSize: rf(12),
    color: '#94A3B8',
  },
});
