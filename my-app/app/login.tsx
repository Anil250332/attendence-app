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
  ImageBackground,
  Image,
  Dimensions,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { login, clearError } from '../store/slices/authSlice';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';

const { width, height } = Dimensions.get('window');

export default function LoginScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isLoading, error, token, user } = useAppSelector((state) => state.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
    <ImageBackground 
      source={require('../assets/images/bg.png')} 
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.content}>
            {/* Logo Section */}
            <View style={styles.logoContainer}>
              <View style={styles.logoGlass}>
                <Image 
                  source={require('../assets/images/fav.png')} 
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>
            </View>

            {/* Titles */}
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in to access your portal</Text>

            {/* Dark Glassmorphism Card */}
            <View style={styles.glassCard}>
              {/* Email Field */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <View style={styles.inputWrapper}>
                  <Feather name="mail" size={rf(18)} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="name@company.com"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                  />
                </View>
              </View>

              {/* Password Field */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.inputWrapper}>
                  <Feather name="lock" size={rf(18)} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="••••••••"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                    <Feather 
                      name={showPassword ? "eye" : "eye-off"} 
                      size={rf(18)} 
                      color="rgba(255,255,255,0.7)" 
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Options Row */}
              <View style={styles.optionsRow}>
                <TouchableOpacity
                  style={styles.checkboxContainer}
                  onPress={() => setRememberMe(!rememberMe)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.checkbox, rememberMe && styles.checkboxActive]}>
                    {rememberMe && <Feather name="check" size={rf(12)} color="#FFFFFF" />}
                  </View>
                  <Text style={styles.rememberText}>Remember me</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => router.push('/forgot-password')}>
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>

              {/* Modern Gradient-Style Button */}
              <TouchableOpacity
                style={[styles.signInButton, isLoading && { opacity: 0.8 }]}
                activeOpacity={0.8}
                onPress={handleLogin}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.signInButtonText}>Sign In</Text>
                    <View style={styles.buttonIconBg}>
                      <Feather name="arrow-right" size={rf(16)} color="#61005A" />
                    </View>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* Bottom Help Text */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Need help signing in? </Text>
              <TouchableOpacity>
                <Text style={styles.contactText}>Contact HR</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: width,
    height: height,
  },
  safeArea: {
    flex: 1,
    backgroundColor: 'rgba(45, 23, 42, 0.4)', 
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: wp(8),
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: verticalScale(25),
  },
  logoGlass: {
    width: scale(90),
    height: scale(90),
    borderRadius: scale(25),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 5,
  },
  logoImage: {
    width: '70%',
    height: '70%',
  },
  title: {
    fontSize: rf(32),
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: rf(15),
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    marginTop: verticalScale(6),
    marginBottom: verticalScale(35),
    fontWeight: '500',
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)', // Real glass transparency
    borderRadius: scale(35),
    padding: moderateScale(28),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 10,
    backdropFilter: 'blur(20px)', // For web support
  },
  inputGroup: {
    marginBottom: verticalScale(18),
  },
  label: {
    fontSize: rf(13),
    fontWeight: '700',
    color: '#F1F5F9',
    marginBottom: verticalScale(10),
    marginLeft: scale(4),
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: scale(18),
    paddingHorizontal: wp(4),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  inputIcon: {
    marginRight: scale(12),
  },
  input: {
    flex: 1,
    paddingVertical: verticalScale(16),
    fontSize: rf(15),
    color: '#FFFFFF',
    fontWeight: '500',
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(30),
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: scale(20),
    height: scale(20),
    borderRadius: scale(7),
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  checkboxActive: {
    backgroundColor: '#8B5CF6', 
    borderColor: '#8B5CF6',
  },
  rememberText: {
    marginLeft: scale(10),
    fontSize: rf(13),
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '600',
  },
  forgotText: {
    fontSize: rf(13),
    color: '#C084FC', // Light purple for links
    fontWeight: '700',
  },
  signInButton: {
    backgroundColor: '#61005A', // Base color matching logo/bg
    borderRadius: scale(20),
    paddingVertical: verticalScale(16),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#61005A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)', 
  },
  signInButtonText: {
    color: '#FFFFFF',
    fontSize: rf(17),
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  buttonIconBg: {
    width: scale(28),
    height: scale(28),
    borderRadius: scale(14),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: scale(12),
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: verticalScale(35),
  },
  footerText: {
    fontSize: rf(14),
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '500',
  },
  contactText: {
    fontSize: rf(14),
    color: '#FFFFFF',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
