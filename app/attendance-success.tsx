import React, { useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';

export default function AttendanceSuccessScreen() {
  const router = useRouter();
  const { time, type } = useLocalSearchParams();
  const isCheckout = type === 'checkout';

  useEffect(() => {
    // Auto-redirect to home after 2.5 seconds
    const timer = setTimeout(() => {
      router.replace({
        pathname: '/(tabs)',
        params: { checkedIn: isCheckout ? 'false' : 'true', time: time as string }
      });
    }, 2500);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <View style={[styles.iconContainer, isCheckout && { backgroundColor: '#FEE2E2' }]}>
          <Feather name="check" size={rf(50)} color={isCheckout ? "#EF4444" : "#10B981"} />
        </View>
        <Text style={styles.title}>{isCheckout ? 'Checked Out Successfully!' : 'Attendance Marked!'}</Text>
        <Text style={styles.subtitle}>{isCheckout ? 'Check-out time:' : 'Check-in time:'} {time || new Date().toLocaleTimeString()}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
    fontSize: rf(22),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(8),
    textAlign: 'center',
  },
  subtitle: {
    fontSize: rf(15),
    color: '#64748B',
    textAlign: 'center',
  },
});
