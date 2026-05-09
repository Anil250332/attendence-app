import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';
import { useAppSelector } from '../hooks/useRedux';
import { getHomeRouteForUser } from '../utils/roles';

export default function MarkAttendanceScreen() {
  const router = useRouter();
  const { type } = useLocalSearchParams();
  const { user } = useAppSelector((state) => state.auth);
  const isCheckout = type === 'checkout';
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    // Update time every second
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const seconds = now.getSeconds().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // the hour '0' should be '12'
      const hoursStr = hours.toString().padStart(2, '0');
      setCurrentTime(`${hoursStr}:${minutes}:${seconds} ${ampm}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        {/* Close Button */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace(getHomeRouteForUser(user) as any);
              }
            }}
          >
            <Feather name="x" size={rf(20)} color="#475569" />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Icon */}
          <View style={styles.iconContainer}>
            <View style={styles.iconBg}>
              <Feather name="camera" size={rf(32)} color="#D97706" />
            </View>
          </View>

          {/* Texts */}
          <Text style={styles.title}>Camera Access Required</Text>
          <Text style={styles.subtitle}>
            We need camera permission to verify your attendance
          </Text>
          <Text style={styles.instruction}>
            Please enable camera access in your device settings
          </Text>

          {/* Time Card */}
          <View style={styles.timeCard}>
            <Text style={styles.timeCardTitle}>
              Or proceed without camera verification
            </Text>
            <Text style={styles.currentTimeLabel}>Current Time</Text>
            <Text style={styles.timeValue}>{currentTime || '--:--:-- --'}</Text>
            
            <TouchableOpacity 
              style={[styles.checkInButton, isCheckout && { backgroundColor: '#E11D48' }]}
              onPress={() => {
                // Go to camera page
                router.push(`/camera-check-in?type=${type || 'checkin'}`);
              }}
            >
              <Text style={styles.checkInButtonText}>{isCheckout ? 'Check Out Now' : 'Check In Now'}</Text>
            </TouchableOpacity>
          </View>

          {/* Instructions Card */}
          <View style={styles.instructionsCard}>
            <Text style={styles.instructionsTitle}>How to enable camera:</Text>
            <Text style={styles.instructionBullet}>
              Go to your device&apos;s Settings
            </Text>
            <Text style={styles.instructionBullet}>
              Find this app and select &quot;Permissions&quot;
            </Text>
            <Text style={styles.instructionBullet}>
              Toggle &quot;Camera&quot; to allow access
            </Text>
          </View>
        </View>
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
    paddingHorizontal: wp(6),
  },
  header: {
    marginTop: Platform.OS === 'android' ? verticalScale(24) : verticalScale(12),
    marginBottom: verticalScale(24),
  },
  closeButton: {
    width: scale(40),
    height: scale(40),
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 2px 4px rgba(148, 163, 184, 0.1)',
      }
    }),
  },
  content: {
    flex: 1,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: verticalScale(24),
  },
  iconBg: {
    width: scale(80),
    height: scale(80),
    backgroundColor: '#FEF3C7',
    borderRadius: scale(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: rf(22),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(12),
    textAlign: 'center',
  },
  subtitle: {
    fontSize: rf(15),
    color: '#475569',
    textAlign: 'center',
    marginBottom: verticalScale(12),
    paddingHorizontal: wp(4),
  },
  instruction: {
    fontSize: rf(13),
    color: '#64748B',
    textAlign: 'center',
    marginBottom: verticalScale(32),
    paddingHorizontal: wp(6),
  },
  timeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    padding: moderateScale(24),
    width: '100%',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 8px 16px rgba(148, 163, 184, 0.1)',
      }
    }),
    marginBottom: verticalScale(24),
  },
  timeCardTitle: {
    fontSize: rf(14),
    color: '#475569',
    marginBottom: verticalScale(16),
    textAlign: 'center',
  },
  currentTimeLabel: {
    fontSize: rf(12),
    color: '#94A3B8',
    marginBottom: verticalScale(4),
  },
  timeValue: {
    fontSize: rf(28),
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: verticalScale(24),
  },
  checkInButton: {
    backgroundColor: '#61005A',
    width: '100%',
    paddingVertical: verticalScale(16),
    borderRadius: scale(16),
    alignItems: 'center',
  },
  checkInButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
  instructionsCard: {
    backgroundColor: '#FAF5FF',
    borderWidth: 1,
    borderColor: '#E9D5FF',
    borderRadius: scale(16),
    padding: moderateScale(20),
    width: '100%',
  },
  instructionsTitle: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#61005A',
    marginBottom: verticalScale(12),
  },
  instructionBullet: {
    fontSize: rf(13),
    color: '#61005A',
    marginBottom: verticalScale(8),
    lineHeight: verticalScale(20),
  },
});
