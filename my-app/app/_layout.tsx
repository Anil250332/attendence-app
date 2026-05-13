import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, useCallback } from 'react';
import { Provider } from 'react-redux';
import { Alert, Platform, LogBox, View, StyleSheet, Image, ImageBackground, Animated } from 'react-native';
import { store } from '../store';
import { loadStoredAuth } from '../store/slices/authSlice';
import 'react-native-reanimated';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSocket } from '@/hooks/useSocket';
import NotificationBanner from '../components/ui/NotificationBanner';

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

// Ignore the Expo Go push notification error
LogBox.ignoreLogs([
  'expo-notifications: Android Push notifications (remote notifications) functionality',
]);

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: false, // Hide native alert in foreground to use our custom banner
    shouldShowBanner: false,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

async function requestPermissions() {
  if (Platform.OS === 'web') return;
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
}

function AppContent({ onReady }: { onReady: () => void }) {
  const colorScheme = useColorScheme();
  useSocket(); // Mount socket globally
  
  useEffect(() => {
    requestPermissions();
    // Simulate some loading time or wait for auth
    setTimeout(() => {
      onReady();
    }, 2000);
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="forgot-password" options={{ headerShown: false }} />
        <Stack.Screen name="check-email" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(manager-tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="mark-attendance" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="camera-check-in" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="attendance-success" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="leave-success" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="submit-report" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [appIsReady, setAppIsReady] = useState(false);
  const fadeAnim = useState(new Animated.Value(1))[0];

  useEffect(() => {
    async function prepare() {
      try {
        await store.dispatch(loadStoredAuth());
      } catch (e) {
        console.warn(e);
      } finally {
        setAppIsReady(true);
      }
    }
    prepare();
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady) {
      // Hide native splash
      await SplashScreen.hideAsync();
      
      // Animate our custom splash out
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }).start();
    }
  }, [appIsReady]);

  if (!appIsReady) {
    return null;
  }

  return (
    <Provider store={store}>
      <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
        <AppContent onReady={() => {}} />
        <NotificationBanner />
        
        {/* Animated Custom Splash Overlay */}
        <Animated.View 
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill, 
            { opacity: fadeAnim, backgroundColor: '#0F172A', zIndex: 9999 }
          ]}
        >
          <ImageBackground
            source={require('../assets/images/bg.png')}
            style={styles.splashBg}
            resizeMode="cover"
          >
            <View style={styles.overlay}>
              <Animated.Image
                source={require('../assets/images/fav.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
          </ImageBackground>
        </Animated.View>
      </View>
    </Provider>
  );
}

const styles = StyleSheet.create({
  splashBg: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 180,
    height: 180,
  },
});
