import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useRootNavigationState } from 'expo-router';
import { useAppSelector } from '../hooks/useRedux';

export default function Index() {
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const { token, user, isLoading } = useAppSelector((state) => state.auth);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!rootNavigationState?.key) return;

      if (!isLoading) {
        if (token && user) {
          // Redirection logic
          if (user.role === 'Super Admin' || user.role === 'Manager' || user.permissions?.includes('employees')) {
            router.replace('/(manager-tabs)');
          } else {
            router.replace('/(tabs)');
          }
        } else {
          router.replace('/login');
        }
      }
    }, 1);

    return () => clearTimeout(timeout);
  }, [token, user, isLoading, rootNavigationState?.key]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#61005A" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F4FF',
  },
});
