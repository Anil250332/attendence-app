import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Feather } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { submitManualAttendance } from '../store/slices/attendanceSlice';
import { apiService } from '../services/apiService';
import { API_BASE_URL } from '../constants/api';
import * as storage from '../utils/storage';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';

export default function CameraCheckInScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { isLoading } = useAppSelector((state) => state.attendance);
  const { type } = useLocalSearchParams();
  const isCheckout = type === 'checkout';
  const [permission, requestPermission] = useCameraPermissions();
  const [currentTime, setCurrentTime] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const seconds = now.getSeconds().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      const hoursStr = hours.toString().padStart(2, '0');
      setCurrentTime(`${hoursStr}:${minutes}:${seconds} ${ampm}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <Text style={styles.permissionText}>We need your permission to show the camera</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)');
            }
          }}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const handleCapture = async () => {
    if (!cameraRef.current) {
      Alert.alert('Error', 'Camera is not ready yet. Please wait a moment.');
      setIsSubmitting(false);
      return;
    }
    setIsSubmitting(true);

    try {
      // 1. Get Location Permissions and Position
      let { status: locStatus } = await Location.requestForegroundPermissionsAsync();
      if (locStatus !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to mark attendance.');
        setIsSubmitting(false);
        return;
      }

      let locationData = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const locationString = `${locationData.coords.latitude},${locationData.coords.longitude}`;

      // 2. Take Picture
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.2, // Reduced quality for faster upload
        base64: false,
      });

      // 3. Prepare FormData
      const formData = new FormData();
      formData.append('type', isCheckout ? 'OUT' : 'IN');
      formData.append('location', locationString);

      const localUri = photo.uri;
      // Force .jpg extension to ensure server-side multer recognizes it
      const filename = `attendance-${Date.now()}.jpg`; 
      const type = 'image/jpeg';

      if (Platform.OS === 'web') {
        const response = await fetch(photo.uri);
        const blob = await response.blob();
        formData.append('photo', blob, filename);
      } else {
        // @ts-ignore
        formData.append('photo', {
          uri: Platform.OS === 'android' ? localUri : localUri.replace('file://', ''),
          name: filename,
          type: type,
        });
      }

      console.log('[Frontend] Submitting via Fetch to:', `${API_BASE_URL}/me/attendance`);
      
      // 4. Use Native Fetch instead of Axios for more stability with FormData
      const token = await storage.getItem('userToken');
      const response = await fetch(`${API_BASE_URL}/me/attendance`, {
        method: 'POST',
        body: formData,
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
          // DO NOT set Content-Type, fetch will set it with boundary automatically
        },
      });

      const result = await response.json();

      if (response.ok && result.success) {
        Alert.alert('Success', result.message || 'Attendance marked successfully');
        router.replace({
          pathname: '/attendance-success',
          params: { time: currentTime, type: type || 'checkin' }
        });
      } else {
        console.error('[Frontend] Server Error:', result);
        Alert.alert('Error', result.message || 'Failed to record attendance');
      }
    } catch (error: any) {
      console.error('[Frontend] Critical Upload Error:', error);
      Alert.alert('Network Error', 'Could not connect to server. Please check your Wi-Fi/Firewall.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerPill}>
            <Text style={styles.headerText}>Position your face in the circle</Text>
          </View>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(tabs)');
              }
            }}
          >
            <Feather name="x" size={rf(20)} color="#E2E8F0" />
          </TouchableOpacity>
        </View>

        {/* Time Pill */}
        <View style={styles.timePillContainer}>
          <View style={styles.timePill}>
            <Text style={styles.timeText}>{currentTime}</Text>
          </View>
        </View>

        {/* Camera Area */}
        <View style={styles.cameraContainer}>
          {/* Target Brackets */}
          <View style={[styles.targetBracket, styles.topLeftBracket]} />
          <View style={[styles.targetBracket, styles.topRightBracket]} />
          <View style={[styles.targetBracket, styles.bottomLeftBracket]} />
          <View style={[styles.targetBracket, styles.bottomRightBracket]} />

          <View style={styles.cameraFrame}>
            <View style={styles.cameraInnerFrame}>
              <CameraView
                ref={cameraRef}
                style={styles.camera}
                facing="front"
              />
              <View style={styles.cameraOverlay}>
                <View style={styles.cameraIconWrapper}>
                  <Feather name="camera" size={rf(40)} color="rgba(255, 255, 255, 0.5)" />
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Bottom Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.captureButton, isCheckout && { backgroundColor: '#E11D48' }, isSubmitting && { opacity: 0.7 }]}
            onPress={handleCapture}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Feather name="camera" size={rf(18)} color="#FFFFFF" style={styles.captureIcon} />
                <Text style={styles.captureButtonText}>{isCheckout ? 'Capture & Check Out' : 'Capture & Check In'}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#4A0045',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#4A0045',
    justifyContent: 'center',
    alignItems: 'center',
    padding: moderateScale(24),
  },
  permissionText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    textAlign: 'center',
    marginBottom: verticalScale(24),
  },
  permissionButton: {
    backgroundColor: '#61005A',
    paddingVertical: verticalScale(14),
    paddingHorizontal: wp(6),
    borderRadius: scale(12),
    marginBottom: verticalScale(16),
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
  cancelButton: {
    paddingVertical: verticalScale(14),
  },
  cancelButtonText: {
    color: '#E2E8F0',
    fontSize: rf(16),
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(6),
    marginTop: Platform.OS === 'android' ? verticalScale(24) : verticalScale(12),
    position: 'relative',
    zIndex: 10,
  },
  headerPill: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingVertical: verticalScale(10),
    paddingHorizontal: wp(5),
    borderRadius: scale(20),
  },
  headerText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontWeight: '500',
  },
  closeButton: {
    position: 'absolute',
    right: wp(6),
    width: scale(36),
    height: scale(36),
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: scale(18),
    justifyContent: 'center',
    alignItems: 'center',
  },
  timePillContainer: {
    alignItems: 'center',
    marginTop: verticalScale(20),
    zIndex: 10,
  },
  timePill: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingVertical: verticalScale(8),
    paddingHorizontal: wp(4),
    borderRadius: scale(16),
  },
  timeText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  cameraContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  targetBracket: {
    position: 'absolute',
    width: scale(40),
    height: scale(40),
    borderColor: '#7A1C74',
    borderWidth: 4,
  },
  topLeftBracket: {
    top: '15%',
    left: '10%',
    borderBottomWidth: 0,
    borderRightWidth: 0,
    borderTopLeftRadius: scale(32),
  },
  topRightBracket: {
    top: '15%',
    right: '10%',
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderTopRightRadius: scale(32),
  },
  bottomLeftBracket: {
    bottom: '15%',
    left: '10%',
    borderTopWidth: 0,
    borderRightWidth: 0,
    borderBottomLeftRadius: scale(32),
  },
  bottomRightBracket: {
    bottom: '15%',
    right: '10%',
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderBottomRightRadius: scale(32),
  },
  cameraFrame: {
    width: scale(280),
    height: scale(280),
    borderRadius: scale(140),
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraInnerFrame: {
    width: scale(260),
    height: scale(260),
    borderRadius: scale(130),
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  camera: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraIconWrapper: {
    width: scale(80),
    height: scale(80),
    borderRadius: scale(40),
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    paddingHorizontal: wp(6),
    paddingBottom: Platform.OS === 'ios' ? verticalScale(40) : verticalScale(24),
  },
  captureButton: {
    backgroundColor: '#61005A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: verticalScale(18),
    borderRadius: scale(16),
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.2)',
      }
    }),
  },
  captureIcon: {
    marginRight: scale(12),
  },
  captureButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
});
