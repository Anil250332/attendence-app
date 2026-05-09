import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';

export default function CheckEmailScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.content}>
        {/* Header Icon */}
        <View style={styles.headerIconContainer}>
          <View style={styles.headerIconBg}>
            <Feather name="check-circle" size={rf(36)} color="#FFFFFF" />
          </View>
        </View>

        {/* Titles */}
        <Text style={styles.title}>Check Your Email</Text>
        <Text style={styles.subtitle}>
          We&apos;ve sent password reset instructions to{'\n'}
          <Text style={styles.emailText}>arcaneenterprises831@gmail.com</Text>
        </Text>

        {/* Info Card */}
        <View style={styles.card}>
          <Text style={styles.cardText}>
            Please check your email and click on the password reset link to create a new password.
          </Text>
          <Text style={[styles.cardText, styles.cardTextSpacing]}>
            If you don&apos;t see the email, check your spam folder.
          </Text>
        </View>

        {/* Back to Login Button */}
        <TouchableOpacity 
          style={styles.backButton} 
          activeOpacity={0.8}
          onPress={() => router.push('/')}
        >
          <Text style={styles.backButtonText}>Back to Login</Text>
        </TouchableOpacity>

        {/* Bottom Text */}
        <TouchableOpacity style={styles.resendContainer} activeOpacity={0.6}>
          <Text style={styles.resendText}>Didn&apos;t receive the email? Resend</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F4FF',
  },
  content: {
    flex: 1,
    paddingHorizontal: wp(6),
    justifyContent: 'center',
    paddingBottom: verticalScale(40),
  },
  headerIconContainer: {
    alignItems: 'center',
    marginBottom: verticalScale(24),
  },
  headerIconBg: {
    width: scale(80),
    height: scale(80),
    backgroundColor: '#10B981',
    borderRadius: scale(24),
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#10B981',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0 8px 12px rgba(16, 185, 129, 0.3)',
      }
    }),
  },
  title: {
    fontSize: rf(28),
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: verticalScale(12),
  },
  subtitle: {
    fontSize: rf(15),
    color: '#64748B',
    textAlign: 'center',
    marginBottom: verticalScale(32),
    lineHeight: verticalScale(24),
  },
  emailText: {
    color: '#61005A',
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    padding: moderateScale(24),
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
      },
      android: {
        elevation: 5,
      },
      web: {
        boxShadow: '0 10px 20px rgba(148, 163, 184, 0.1)',
      }
    }),
    marginBottom: verticalScale(32),
  },
  cardText: {
    fontSize: rf(15),
    color: '#475569',
    lineHeight: verticalScale(24),
  },
  cardTextSpacing: {
    marginTop: verticalScale(16),
  },
  backButton: {
    backgroundColor: '#61005A',
    borderRadius: scale(16),
    paddingVertical: verticalScale(18),
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#61005A',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0 6px 10px rgba(97, 0, 90, 0.3)',
      }
    }),
    marginBottom: verticalScale(32),
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
  resendContainer: {
    alignItems: 'center',
  },
  resendText: {
    fontSize: rf(14),
    color: '#61005A',
    fontWeight: '600',
  },
});
