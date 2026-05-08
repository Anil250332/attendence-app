import React, { useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';

export default function LeaveSuccessScreen() {
  const router = useRouter();
  const { leaveType, startDate, endDate } = useLocalSearchParams();

  useEffect(() => {
    // Auto-redirect to leave-status after 3 seconds
    const timer = setTimeout(() => {
      router.replace('/leave-status');
    }, 3000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <View style={styles.iconContainer}>
          <Feather name="check" size={rf(50)} color="#10B981" />
        </View>
        
        <Text style={styles.title}>Application Submitted!</Text>
        <Text style={styles.subtitle}>Your leave request has been submitted successfully</Text>

        <View style={styles.card}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Leave Type</Text>
            <Text style={styles.detailValue}>{leaveType || 'Sick Leave'}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Duration</Text>
            <Text style={styles.detailValue}>
              {startDate || 'YYYY-MM-DD'} to {endDate || 'YYYY-MM-DD'}
            </Text>
          </View>
          
          <View style={styles.divider} />
          <Text style={styles.cardFooterText}>You will be notified once your request is reviewed</Text>
        </View>

        <Text style={styles.redirectText}>Redirecting to leave status...</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F4FF',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: wp(6),
  },
  iconContainer: {
    width: scale(100),
    height: scale(100),
    backgroundColor: '#D1FAE5',
    borderRadius: scale(50),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(24),
  },
  title: {
    fontSize: rf(24),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(8),
    textAlign: 'center',
  },
  subtitle: {
    fontSize: rf(15),
    color: '#64748B',
    textAlign: 'center',
    marginBottom: verticalScale(32),
    paddingHorizontal: wp(5),
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(16),
    padding: moderateScale(20),
    width: '100%',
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
    marginBottom: verticalScale(32),
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: verticalScale(16),
  },
  detailLabel: {
    fontSize: rf(14),
    color: '#64748B',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: rf(14),
    color: '#0F172A',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: verticalScale(4),
    marginBottom: verticalScale(12),
  },
  cardFooterText: {
    fontSize: rf(12),
    color: '#94A3B8',
    textAlign: 'center',
  },
  redirectText: {
    fontSize: rf(13),
    color: '#94A3B8',
    textAlign: 'center',
  },
});
