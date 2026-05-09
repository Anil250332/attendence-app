import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as ImageManipulator from 'expo-image-manipulator';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Feather } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { submitAttendance } from '../store/slices/attendanceSlice';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../utils/responsive';
import { CustomAlert } from '../components/ui/CustomAlert';
import { CustomButton } from '../components/ui/CustomButton';

const { width, height } = Dimensions.get('window');

export default function CameraCheckInScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isLoading: isSubmitting } = useAppSelector((state) => state.attendance);
  const { type } = useLocalSearchParams();
  const isCheckout = type === 'checkout';
  const [permission, requestPermission] = useCameraPermissions();
  const [currentTime, setCurrentTime] = useState('');
  const cameraRef = useRef<CameraView>(null);
  const locationRef = useRef<Location.LocationObject | null>(null);

  // Alert State
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: 'success' as 'success' | 'error' | 'warning',
    title: '',
    message: '',
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const showAlert = (type: 'success' | 'error' | 'warning', title: string, message: string) => {
    setAlertConfig({ visible: true, type, title, message });
  };

  const closeAlert = () => setAlertConfig(prev => ({ ...prev, visible: false }));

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

    // Pre-fetch location for faster check-in
    const prefetchLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          locationRef.current = loc;
        }
      } catch (err) {
        console.log('Pre-fetch location error:', err);
      }
    };
    prefetchLocation();

    return () => clearInterval(interval);
  }, []);

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Feather name="camera-off" size={rf(50)} color="#E2E8F0" />
        <Text style={styles.permissionText}>We need your permission to verify your face during attendance.</Text>
        <CustomButton title="Grant Permission" onPress={requestPermission} />
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleCapture = async () => {
    if (isSubmitting || isProcessing) return;
    
    if (!cameraRef.current) {
      showAlert('error', 'Camera Error', 'Camera is not ready yet. Please wait a moment.');
      return;
    }

    setIsProcessing(true);

    try {
      // 1. Capture Photo immediately (FASTEST)
      const photoPromise = cameraRef.current.takePictureAsync({
        quality: 0.5,
        base64: false,
        skipProcessing: true,
      });

      // 2. Use pre-fetched location if available, else fetch it now
      let locationData = locationRef.current;
      if (!locationData) {
        try {
          locationData = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
        } catch (err) {
          console.log('Location fetch error:', err);
        }
      }

      const photo = await photoPromise;

      if (!locationData) {
        setIsProcessing(false);
        showAlert('warning', 'Location Required', 'Could not get your location. Please ensure GPS is on.');
        return;
      }

      const locationString = `${locationData.coords.latitude},${locationData.coords.longitude}`;

      // 2. Compress and Resize in background (Aggressive for speed)
      const manipulatedImage = await ImageManipulator.manipulateAsync(
        photo.uri,
        [{ resize: { width: 400 } }], 
        { compress: 0.4, format: ImageManipulator.SaveFormat.JPEG }
      );

      // 3. Prepare FormData
      const formData = new FormData();
      formData.append('location', locationString);
      formData.append('type', isCheckout ? 'OUT' : 'IN');

      const localUri = manipulatedImage.uri;
      const filename = `attendance-${Date.now()}.jpg`; 
      const mimeType = 'image/jpeg';

      // @ts-ignore
      formData.append('photo', {
        uri: localUri,
        name: filename,
        type: mimeType,
      });

      // 4. Submit
      const resultAction = await dispatch(submitAttendance(formData));
      
      if (submitAttendance.fulfilled.match(resultAction)) {
        router.replace({
          pathname: '/attendance-success',
          params: { time: currentTime, type: type || 'checkin' }
        });
      } else {
        setIsProcessing(false);
        const errorMsg = resultAction.payload as string || 'Failed to record attendance.';
        showAlert('error', 'Submission Failed', errorMsg);
      }
    } catch (error: any) {
      setIsProcessing(false);
      console.log('--- Submission Critical Error ---');
      console.log('Error Message:', error.message);
      console.log('Is Axios Error:', !!error.isAxiosError);
      if (error.response) {
        console.log('Server Error Data:', error.response.data);
      }
      
      const errorTitle = error.message === 'Network Error' ? 'Connection Problem' : 'Submission Error';
      const errorBody = error.message === 'Network Error' 
        ? 'Cannot reach the server. Please check if your phone is on the same WiFi as the PC.' 
        : 'Something went wrong. Please try again.';
        
      showAlert('error', errorTitle, errorBody);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <CustomAlert {...alertConfig} onClose={closeAlert} />

      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerPill}>
            <Text style={styles.headerText}>Center your face in the circle</Text>
          </View>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => router.back()}
          >
            <Feather name="x" size={rf(20)} color="#FFFFFF" />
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
            </View>
          </View>
        </View>

        {/* Bottom Button */}
        <View style={styles.footer}>
          <CustomButton 
            title={isCheckout ? 'Capture & Check Out' : 'Capture & Check In'}
            icon="camera"
            isLoading={isSubmitting || isProcessing}
            onPress={handleCapture}
            variant={isCheckout ? 'danger' : 'primary'}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A', // Darker slate for premium feel
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    padding: moderateScale(30),
  },
  permissionText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: rf(16),
    textAlign: 'center',
    marginTop: verticalScale(20),
    marginBottom: verticalScale(30),
    lineHeight: rf(24),
  },
  cancelButton: {
    marginTop: verticalScale(20),
  },
  cancelButtonText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: rf(14),
    fontWeight: '600',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(6),
    marginTop: Platform.OS === 'android' ? verticalScale(10) : 0,
    position: 'relative',
    zIndex: 10,
  },
  headerPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingVertical: verticalScale(10),
    paddingHorizontal: wp(6),
    borderRadius: scale(20),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontWeight: '600',
  },
  closeButton: {
    position: 'absolute',
    right: wp(6),
    width: scale(40),
    height: scale(40),
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: scale(20),
    justifyContent: 'center',
    alignItems: 'center',
  },
  timePillContainer: {
    alignItems: 'center',
    marginTop: verticalScale(30),
    zIndex: 10,
  },
  timePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingVertical: verticalScale(10),
    paddingHorizontal: wp(5),
    borderRadius: scale(14),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  timeText: {
    color: '#F8FAFC',
    fontSize: rf(16),
    fontWeight: '800',
    letterSpacing: 1,
  },
  cameraContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  targetBracket: {
    position: 'absolute',
    width: scale(50),
    height: scale(50),
    borderColor: '#8B5CF6',
    borderWidth: 5,
  },
  topLeftBracket: {
    top: '20%',
    left: '10%',
    borderBottomWidth: 0,
    borderRightWidth: 0,
    borderTopLeftRadius: scale(30),
  },
  topRightBracket: {
    top: '20%',
    right: '10%',
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderTopRightRadius: scale(30),
  },
  bottomLeftBracket: {
    bottom: '20%',
    left: '10%',
    borderTopWidth: 0,
    borderRightWidth: 0,
    borderBottomLeftRadius: scale(30),
  },
  bottomRightBracket: {
    bottom: '20%',
    right: '10%',
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderBottomRightRadius: scale(30),
  },
  cameraFrame: {
    width: scale(300),
    height: scale(300),
    borderRadius: scale(150),
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  cameraInnerFrame: {
    width: scale(280),
    height: scale(280),
    borderRadius: scale(140),
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  camera: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  footer: {
    paddingHorizontal: wp(10),
    paddingBottom: verticalScale(40),
  },
});
