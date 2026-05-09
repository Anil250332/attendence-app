import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ImageBackground,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';
import { apiService } from '../services/apiService';

const { width, height } = Dimensions.get('window');

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState(1); // 1: Email, 2: OTP & New Password
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleRequestOTP = async () => {
    if (!email) {
      Alert.alert('Required', 'Please enter your registered email address.');
      return;
    }
    
    setIsLoading(true);
    try {
      const response = await apiService.forgotPassword(email);
      if (response.success) {
        setStep(2);
        Alert.alert('OTP Sent', 'A 6-digit verification code has been sent to your email.');
      } else {
        Alert.alert('Error', response.message || 'Failed to send OTP');
      }
    } catch (error: any) {
      console.error('OTP Request Error:', error);
      const msg = error.response?.data?.message || 'Connection Error: Please check if backend is running.';
      Alert.alert('Request Failed', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!otp || !newPassword || !confirmPassword) {
      Alert.alert('Required', 'Please fill in all the fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New password and confirm password do not match.');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'Password should be at least 6 characters long.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiService.resetPassword({
        email,
        otp,
        newPassword
      });
      if (response.success) {
        Alert.alert('Success', 'Your password has been reset successfully.', [
          { text: 'Login Now', onPress: () => router.replace('/login') }
        ]);
      } else {
        Alert.alert('Reset Failed', response.message || 'Invalid OTP');
      }
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Session expired or invalid OTP.';
      Alert.alert('Error', msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ImageBackground 
      source={require('../assets/images/bg.png')} 
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <View style={styles.safeArea}>
        <StatusBar style="light" />
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}
        >
          {/* Header Action Bar */}
          <View style={styles.topBar}>
            <TouchableOpacity 
              style={styles.backButtonGlass} 
              onPress={() => step === 2 ? setStep(1) : router.back()}
              activeOpacity={0.7}
            >
              <Feather name="chevron-left" size={rf(24)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            {/* Icon Section */}
            <View style={styles.iconContainer}>
              <View style={styles.iconGlass}>
                {step === 1 ? (
                  <MaterialCommunityIcons name="email-lock" size={rf(44)} color="#FFFFFF" />
                ) : (
                  <MaterialCommunityIcons name="shield-check" size={rf(44)} color="#FFFFFF" />
                )}
              </View>
            </View>

            {/* Titles */}
            <Text style={styles.title}>{step === 1 ? 'Forgot Password' : 'Verify Identity'}</Text>
            <Text style={styles.subtitle}>
              {step === 1 
                ? "Enter your email address and we'll send you an OTP to reset your password."
                : `We've sent a 6-digit code to ${email}. Please enter it below.`
              }
            </Text>

            {/* Dark Glass Card */}
            <View style={styles.glassCard}>
              {step === 1 ? (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Email Address</Text>
                    <View style={styles.inputWrapper}>
                      <Feather name="mail" size={rf(18)} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="example@company.com"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={email}
                        onChangeText={setEmail}
                      />
                    </View>
                  </View>

                  <TouchableOpacity 
                    style={[styles.actionButton, !email && { opacity: 0.6 }]} 
                    activeOpacity={0.8}
                    onPress={handleRequestOTP}
                    disabled={!email || isLoading}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <Text style={styles.actionButtonText}>Send OTP</Text>
                        <View style={styles.buttonIconBg}>
                          <Feather name="send" size={rf(14)} color="#61005A" />
                        </View>
                      </>
                    )}
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>6-Digit OTP</Text>
                    <View style={styles.inputWrapper}>
                      <Feather name="key" size={rf(18)} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="000000"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        keyboardType="number-pad"
                        maxLength={6}
                        value={otp}
                        onChangeText={setOtp}
                      />
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>New Password</Text>
                    <View style={styles.inputWrapper}>
                      <Feather name="lock" size={rf(18)} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="Minimum 6 characters"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        secureTextEntry={!showPassword}
                        value={newPassword}
                        onChangeText={setNewPassword}
                      />
                      <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                        <Feather name={showPassword ? "eye" : "eye-off"} size={rf(18)} color="rgba(255,255,255,0.7)" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Confirm Password</Text>
                    <View style={styles.inputWrapper}>
                      <Feather name="check-circle" size={rf(18)} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="Repeat new password"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        secureTextEntry={!showPassword}
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                      />
                    </View>
                  </View>

                  <TouchableOpacity 
                    style={[styles.actionButton, (!otp || !newPassword) && { opacity: 0.6 }]} 
                    activeOpacity={0.8}
                    onPress={handleResetPassword}
                    disabled={!otp || !newPassword || isLoading}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <Text style={styles.actionButtonText}>Reset Password</Text>
                        <View style={styles.buttonIconBg}>
                          <Feather name="check" size={rf(14)} color="#61005A" />
                        </View>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.resendButton} 
                    onPress={handleRequestOTP}
                    disabled={isLoading}
                  >
                    <Text style={styles.resendButtonText}>Didn't receive code? Resend OTP</Text>
                  </TouchableOpacity>
                </>
              )}

              <View style={styles.cardFooter}>
                <Text style={styles.cardFooterText}>Back to </Text>
                <TouchableOpacity onPress={() => router.replace('/login')}>
                  <Text style={styles.signInText}>Sign In</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Bottom Help Text */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Facing issues? </Text>
              <TouchableOpacity>
                <Text style={styles.contactText}>Contact Support</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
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
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
  },
  container: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: wp(6),
    paddingTop: verticalScale(20),
  },
  backButtonGlass: {
    width: scale(45),
    height: scale(45),
    borderRadius: scale(15),
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  content: {
    flex: 1,
    paddingHorizontal: wp(8),
    justifyContent: 'center',
    paddingBottom: verticalScale(40),
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: verticalScale(15),
  },
  iconGlass: {
    width: scale(85),
    height: scale(85),
    borderRadius: scale(28),
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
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
  title: {
    fontSize: rf(26),
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: rf(13),
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    marginTop: verticalScale(6),
    marginBottom: verticalScale(25),
    lineHeight: verticalScale(20),
    paddingHorizontal: wp(2),
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: scale(28),
    padding: moderateScale(22),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 10,
  },
  inputGroup: {
    marginBottom: verticalScale(15),
  },
  label: {
    fontSize: rf(13),
    fontWeight: '700',
    color: '#F1F5F9',
    marginBottom: verticalScale(6),
    marginLeft: scale(4),
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: scale(14),
    paddingHorizontal: wp(4),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  inputIcon: {
    marginRight: scale(10),
  },
  input: {
    flex: 1,
    paddingVertical: verticalScale(12),
    fontSize: rf(14),
    color: '#FFFFFF',
    fontWeight: '500',
  },
  actionButton: {
    backgroundColor: '#61005A',
    borderRadius: scale(16),
    paddingVertical: verticalScale(15),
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
    marginTop: verticalScale(5),
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  buttonIconBg: {
    width: scale(24),
    height: scale(24),
    borderRadius: scale(12),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: scale(10),
  },
  resendButton: {
    marginTop: verticalScale(15),
    alignItems: 'center',
  },
  resendButtonText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: rf(12),
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: verticalScale(18),
  },
  cardFooterText: {
    fontSize: rf(13),
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '600',
  },
  signInText: {
    fontSize: rf(13),
    color: '#C084FC',
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: verticalScale(25),
  },
  footerText: {
    fontSize: rf(13),
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '500',
  },
  contactText: {
    fontSize: rf(13),
    color: '#FFFFFF',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
