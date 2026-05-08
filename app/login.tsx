import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { login, clearError } from '../store/slices/authSlice';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';

export default function LoginScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isLoading, error, token, user } = useAppSelector((state) => state.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'Employee' | 'Manager'>('Employee');
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    if (token && user) {
      if (user.role === 'Super Admin' || user.role === 'Manager') {
        router.replace('/(manager-tabs)');
      } else {
        router.replace('/(tabs)');
      }
    }
  }, [token, user]);

  useEffect(() => {
    if (error) {
      // Direct Alert call as requested
      Alert.alert(
        'Login Failed',
        error,
        [{ text: 'OK', onPress: () => dispatch(clearError()) }]
      );
    }
  }, [error, dispatch]);

  const handleLogin = () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }
    dispatch(login({ email, password }));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.content}>
          {/* Header Icon */}
          <View style={styles.headerIconContainer}>
            <View style={styles.headerIconBg}>
              <FontAwesome5 name="sign-in-alt" size={rf(32)} color="#FFFFFF" />
            </View>
          </View>

          {/* Titles */}
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to mark your attendance</Text>

          {/* Visual Error Message */}
          {error && (
            <View style={styles.errorBanner}>
              <Feather name="alert-circle" size={rf(18)} color="#EF4444" />
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          )}

          {/* Form Card */}
          <View style={styles.card}>
            {/* Email Field */}
            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <Feather name="user" size={rf(16)} color="#475569" />
                <Text style={styles.label}>Email</Text>
              </View>
              <TextInput
                style={styles.input}
                placeholder="Enter your email"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            {/* Password Field */}
            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <Feather name="lock" size={rf(16)} color="#475569" />
                <Text style={styles.label}>Password</Text>
              </View>
              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor="#94A3B8"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            </View>

            {/* Options Row */}
            <View style={styles.optionsRow}>
              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => setRememberMe(!rememberMe)}
                activeOpacity={0.7}
              >
                <Feather
                  name={rememberMe ? 'check-square' : 'square'}
                  size={rf(18)}
                  color={rememberMe ? '#61005A' : '#94A3B8'}
                />
                <Text style={styles.rememberText}>Remember me</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => router.push('/forgot-password')}>
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            </View>


          </View>

          {/* Sign In Button */}
          <TouchableOpacity
            style={[styles.signInButton, isLoading && { opacity: 0.8 }]}
            activeOpacity={0.8}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.signInButtonText}>Sign In</Text>
            )}
          </TouchableOpacity>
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
    marginBottom: verticalScale(8),
  },
  subtitle: {
    fontSize: rf(16),
    color: '#64748B',
    textAlign: 'center',
    marginBottom: verticalScale(32),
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
    marginBottom: verticalScale(20),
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
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(24),
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rememberText: {
    marginLeft: scale(8),
    fontSize: rf(14),
    color: '#475569',
  },
  forgotText: {
    fontSize: rf(14),
    color: '#61005A',
    fontWeight: '500',
  },
  roleContainer: {
    marginTop: verticalScale(4),
  },
  roleLabel: {
    fontSize: rf(14),
    fontWeight: '500',
    color: '#334155',
    marginBottom: verticalScale(12),
  },
  roleButtonsContainer: {
    flexDirection: 'row',
    gap: scale(12),
  },
  roleButton: {
    flex: 1,
    paddingVertical: verticalScale(12),
    alignItems: 'center',
    borderRadius: scale(8),
    borderWidth: 1,
  },
  roleButtonActive: {
    backgroundColor: '#FCE7FC',
    borderColor: '#DFA6DF',
  },
  roleButtonInactive: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  roleButtonText: {
    fontSize: rf(15),
    fontWeight: '500',
  },
  roleButtonTextActive: {
    color: '#61005A',
    fontWeight: '600',
  },
  roleButtonTextInactive: {
    color: '#64748B',
  },
  signInButton: {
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
  signInButtonText: {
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
  contactHRText: {
    fontSize: rf(14),
    color: '#61005A',
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: moderateScale(12),
    borderRadius: scale(12),
    marginBottom: verticalScale(20),
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  errorBannerText: {
    color: '#EF4444',
    fontSize: rf(14),
    fontWeight: '500',
    marginLeft: scale(8),
    flex: 1,
  },
});
