import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { fetchEmployees } from '../../store/slices/employeeSlice';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';

export default function EmployeesScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { employees, total, isLoading } = useAppSelector((state) => state.employee);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [allEmployeesForStats, setAllEmployeesForStats] = useState<any[]>([]);
  const LIMIT = 10;

  // Fetch all employees once for stable stats
  useEffect(() => {
    dispatch(fetchEmployees({ limit: 1000 })).then(res => {
      if (res.payload && res.payload.data) {
        setAllEmployeesForStats(res.payload.data);
      }
    });
  }, [dispatch]);

  // Fetch paginated employees for the list
  useEffect(() => {
    dispatch(fetchEmployees({ 
      search: searchQuery, 
      page: page, 
      limit: LIMIT 
    }));
  }, [dispatch, searchQuery, page]);

  const stats = {
    total: allEmployeesForStats.length,
    active: allEmployeesForStats.filter(e => e.status === 'Active').length,
    inactive: allEmployeesForStats.filter(e => e.status !== 'Active').length,
  };

  const getInitials = (name: string) => {
    return (name || 'E').split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.stickyHeader}>
        <Text style={styles.title}>Employee Directory</Text>
        <Text style={styles.subtitle}>
          {useAppSelector(state => state.auth.user?.role) === 'Manager' 
            ? 'Manage and track your team members' 
            : 'View all employee details and status'}
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#61005A' }]}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#16A34A' }]}>{stats.active}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#EA580C' }]}>{stats.inactive}</Text>
            <Text style={styles.statLabel}>Inactive</Text>
          </View>
        </View>

        <View style={styles.searchContainer}>
          <Feather name="search" size={rf(18)} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search name, ID or department..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              setPage(1); // Reset to first page on search
            }}
            autoCapitalize="none"
          />
          {searchQuery !== '' && (
            <TouchableOpacity onPress={() => {
              setSearchQuery('');
              setPage(1);
            }}>
              <Feather name="x" size={rf(16)} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {isLoading && employees.length === 0 ? (
          <ActivityIndicator style={{ marginTop: verticalScale(50) }} color="#61005A" />
        ) : employees.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Feather name="users" size={rf(48)} color="#CBD5E1" />
            <Text style={styles.emptyText}>No employees found.</Text>
          </View>
        ) : (
          <>
            {employees.map((emp) => (
              <TouchableOpacity 
                key={emp.id} 
                style={styles.employeeCard}
                activeOpacity={0.7}
                onPress={() => router.push({
                  pathname: '/(manager-tabs)/employee-details',
                  params: { id: emp.id }
                })}
              >
                <View style={styles.cardTop}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{getInitials(emp.name)}</Text>
                  </View>
                  <View style={styles.employeeInfo}>
                    <Text style={styles.employeeName}>{emp.name}</Text>
                    <Text style={styles.employeeId}>{emp.empId} • {emp.department}</Text>
                    <Text style={styles.employeeRole}>{emp.role}</Text>
                  </View>
                  <Feather name="chevron-right" size={rf(18)} color="#CBD5E1" />
                </View>

                <View style={styles.cardBottom}>
                  <View style={styles.bottomStat}>
                    <Feather name="calendar" size={rf(12)} color="#94A3B8" style={{ marginRight: scale(4) }} />
                    <Text style={styles.bottomLabel}>Joined: </Text>
                    <Text style={styles.bottomValue}>
                      {emp.joiningDate ? new Date(emp.joiningDate).toLocaleDateString() : 'N/A'}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, emp.status === 'Active' ? styles.statusActive : styles.statusInactive]}>
                    <Text style={[styles.statusText, { color: emp.status === 'Active' ? '#16A34A' : '#EF4444' }]}>{emp.status}</Text>
                  </View>
                </View>
              </TouchableOpacity>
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
        <View style={{ height: hp(12) }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8F4FF' ,marginTop:wp(8)},
  stickyHeader: { padding: moderateScale(24), backgroundColor: '#F8F4FF', zIndex: 10 },
  title: { fontSize: rf(24), fontWeight: '700', color: '#0F172A', marginBottom: verticalScale(4) },
  subtitle: { fontSize: rf(14), color: '#64748B', marginBottom: verticalScale(20) },
  statsRow: { flexDirection: 'row', gap: scale(12), marginBottom: verticalScale(20) },
  statCard: { 
    flex: 1, 
    backgroundColor: '#FFF', 
    borderRadius: scale(16), 
    padding: moderateScale(16), 
    alignItems: 'center',
    ...Platform.select({
      ios: { shadowColor: '#94A3B8', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 4px rgba(148, 163, 184, 0.1)' }
    }),
  },
  statNumber: { fontSize: rf(20), fontWeight: '700' },
  statLabel: { fontSize: rf(12), color: '#64748B' },
  searchContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#FFF', 
    borderRadius: scale(12), 
    paddingHorizontal: wp(4), 
    height: verticalScale(48),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: { shadowColor: '#94A3B8', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 4px rgba(148, 163, 184, 0.1)' }
    }),
  },
  searchInput: { 
    flex: 1, 
    marginLeft: scale(12), 
    fontSize: rf(15),
    ...Platform.select({
      web: { outlineStyle: 'none' } as any
    })
  },
  scrollContent: { paddingHorizontal: wp(6) },
  employeeCard: { 
    backgroundColor: '#FFF', 
    borderRadius: scale(20), 
    padding: moderateScale(20), 
    marginBottom: verticalScale(16),
    ...Platform.select({
      ios: { shadowColor: '#94A3B8', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 4px rgba(148, 163, 184, 0.1)' }
    }),
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: verticalScale(16) },
  avatar: { width: scale(48), height: scale(48), borderRadius: scale(24), backgroundColor: '#4A0045', justifyContent: 'center', alignItems: 'center', marginRight: scale(16) },
  avatarText: { color: '#FFF', fontSize: rf(16), fontWeight: '700' },
  employeeInfo: { flex: 1 },
  employeeName: { fontSize: rf(16), fontWeight: '700', color: '#0F172A' },
  employeeId: { fontSize: rf(12), color: '#64748B' },
  employeeRole: { fontSize: rf(13), color: '#334155' },
  statusBadge: { paddingHorizontal: scale(10), paddingVertical: verticalScale(4), borderRadius: scale(8) },
  statusActive: { backgroundColor: '#DCFCE7' },
  statusInactive: { backgroundColor: '#FEE2E2' },
  statusText: { fontSize: rf(11), fontWeight: '700' },
  cardBottom: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: verticalScale(16), justifyContent: 'space-between', alignItems: 'center' },
  bottomStat: { flexDirection: 'row', alignItems: 'center' },
  bottomValue: { fontSize: rf(14), fontWeight: '700', color: '#0F172A' },
  bottomLabel: { fontSize: rf(12), color: '#64748B' },
  pagination: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: verticalScale(20), gap: scale(20) },
  pageBtn: { width: scale(40), height: scale(40), borderRadius: scale(20), backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', elevation: 2 },
  pageInfo: { fontSize: rf(14), fontWeight: '600', color: '#64748B' },
  emptyContainer: { alignItems: 'center', marginTop: verticalScale(40) },
  emptyText: { marginTop: verticalScale(12), color: '#94A3B8' }
});
