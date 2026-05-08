import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Provider } from 'react-redux';
import { Alert } from 'react-native';
import { store } from '../store';
import { loadStoredAuth } from '../store/slices/authSlice';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSocket } from '@/hooks/useSocket';

function AppContent() {
  const colorScheme = useColorScheme();
  const { lastNotification, clearNotification } = useSocket();

  useEffect(() => {
    if (lastNotification) {
      Alert.alert(
        'Notification',
        lastNotification.message,
        [{ text: 'OK', onPress: () => clearNotification() }]
      );
    }
  }, [lastNotification]);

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
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  useEffect(() => {
    store.dispatch(loadStoredAuth());
  }, []);

  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}
