import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';

export default function ForgotPasswordScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Back Button */}
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }} 
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={rf(20)} color="#475569" />
          <Text style={styles.backText}>Back to Login</Text>
        </TouchableOpacity>

        <View style={styles.content}>

          {/* Header Icon */}
          <View style={styles.headerIconContainer}>
            <View style={styles.headerIconBg}>
              <Feather name="mail" size={rf(32)} color="#FFFFFF" />
            </View>
          </View>

          {/* Titles */}
          <Text style={styles.title}>Forgot Password?</Text>
          <Text style={styles.subtitle}>
            Enter your email and we'll send you instructions to reset your password
          </Text>

          {/* Form Card */}
          <View style={styles.card}>
            {/* Email Field */}
            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <Feather name="mail" size={rf(16)} color="#475569" />
                <Text style={styles.label}>Email</Text>
              </View>
              <TextInput
                style={styles.input}
                placeholder="Enter your email"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Send Button */}
          <TouchableOpacity 
            style={styles.sendButton} 
            activeOpacity={0.8}
            onPress={() => router.push('/check-email')}
          >
            <Text style={styles.sendButtonText}>Send Reset Link</Text>
          </TouchableOpacity>

          {/* Bottom Text */}
          <View style={styles.bottomTextContainer}>
            <Text style={styles.bottomText}>Remember your password? </Text>
            <TouchableOpacity onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/');
              }
            }}>
              <Text style={styles.signInText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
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
  },
  content: {
    flex: 1,
    paddingHorizontal: wp(6),
    justifyContent: 'center',
    paddingBottom: verticalScale(40),
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: verticalScale(48),
    marginLeft: wp(6),
    zIndex: 10,
  },
  backText: {
    marginLeft: scale(8),
    fontSize: rf(16),
    color: '#475569',
    fontWeight: '500',
  },
  headerIconContainer: {
    alignItems: 'center',
    marginBottom: verticalScale(24),
  },
  headerIconBg: {
    width: scale(80),
    height: scale(80),
    backgroundColor: '#61005A',
    borderRadius: scale(24),
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#61005A',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0 8px 12px rgba(97, 0, 90, 0.3)',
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
    lineHeight: verticalScale(22),
    paddingHorizontal: wp(2),
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(24),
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
    marginBottom: verticalScale(24),
  },
  inputGroup: {
    marginBottom: verticalScale(4),
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(8),
  },
  label: {
    fontSize: rf(14),
    fontWeight: '500',
    color: '#334155',
    marginLeft: scale(8),
  },
  input: {
    backgroundColor: '#F1F5F9',
    borderRadius: scale(12),
    paddingHorizontal: wp(4),
    paddingVertical: verticalScale(14),
    fontSize: rf(16),
    color: '#0F172A',
  },
  sendButton: {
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
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
  bottomTextContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomText: {
    fontSize: rf(14),
    color: '#64748B',
  },
  signInText: {
    fontSize: rf(14),
    color: '#61005A',
    fontWeight: '600',
  },
});
