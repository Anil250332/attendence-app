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
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';

const { width, height } = Dimensions.get('window');

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleReset = () => {
    if (!email) return;
    setIsLoading(true);
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      router.push('/check-email');
    }, 1500);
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
          {/* Header Action Bar */}
          <View style={styles.topBar}>
            <TouchableOpacity 
              style={styles.backButtonGlass} 
              onPress={() => router.back()}
              activeOpacity={0.7}
            >
              <Feather name="chevron-left" size={rf(24)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            {/* Icon Section */}
            <View style={styles.iconContainer}>
              <View style={styles.iconGlass}>
                <Feather name="shield" size={rf(40)} color="#FFFFFF" />
              </View>
            </View>

            {/* Titles */}
            <Text style={styles.title}>Reset Password</Text>
            <Text style={styles.subtitle}>
              Don't worry! Enter your registered email and we'll send you a reset link.
            </Text>

            {/* Dark Glass Card */}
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

              {/* Send Button */}
              <TouchableOpacity 
                style={[styles.sendButton, !email && { opacity: 0.6 }]} 
                activeOpacity={0.8}
                onPress={handleReset}
                disabled={!email || isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.sendButtonText}>Send Reset Link</Text>
                    <View style={styles.buttonIconBg}>
                      <Feather name="send" size={rf(14)} color="#61005A" />
                    </View>
                  </>
                )}
              </TouchableOpacity>

              {/* Integrated Back to Sign In */}
              <View style={styles.cardFooter}>
                <Text style={styles.cardFooterText}>Suddenly remembered? </Text>
                <TouchableOpacity onPress={() => router.back()}>
                  <Text style={styles.signInText}>Sign In</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Bottom Help Text */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Need help? </Text>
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
    paddingBottom: verticalScale(60),
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: verticalScale(25),
  },
  iconGlass: {
    width: scale(90),
    height: scale(90),
    borderRadius: scale(25),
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
    marginTop: verticalScale(10),
    marginBottom: verticalScale(40),
    lineHeight: verticalScale(22),
    paddingHorizontal: wp(5),
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: scale(35),
    padding: moderateScale(28),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 10,
  },
  inputGroup: {
    marginBottom: verticalScale(25),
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
  sendButton: {
    backgroundColor: '#61005A',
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
  sendButtonText: {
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
    marginLeft: scale(12),
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: verticalScale(25),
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
