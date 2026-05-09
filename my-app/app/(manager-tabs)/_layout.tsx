import { Tabs, Redirect } from 'expo-router';
import React from 'react';
import { Feather } from '@expo/vector-icons';
import { useAppSelector } from '../../hooks/useRedux';
import { wp, hp, scale, verticalScale, rf } from '../../utils/responsive';

export default function ManagerTabLayout() {
  const { user, token } = useAppSelector((state) => state.auth);

  if (!token) {
    return <Redirect href="/login" />;
  }

  const isManager = user?.role?.toLowerCase() === 'manager' || user?.role?.toLowerCase() === 'super admin';

  if (user && !isManager) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#61005A',
        tabBarInactiveTintColor: '#94A3B8',
        headerShown: false,
        tabBarStyle: {
          borderTopLeftRadius: scale(30),
          borderTopRightRadius: scale(30),
          height: hp(10),
          paddingBottom: hp(3),
          paddingTop: hp(1.5),
          position: 'absolute',
          backgroundColor: '#FFFFFF',
          borderTopWidth: 0,
          shadowColor: '#61005A',
          shadowOffset: { width: 0, height: -10 },
          shadowOpacity: 0.1,
          shadowRadius: 15,
          elevation: 20,
        },
        tabBarLabelStyle: {
          fontSize: rf(12),
          fontWeight: '700',
          marginTop: verticalScale(4),
        },
        tabBarIconStyle: {
          marginBottom: verticalScale(-2),
        }
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <Feather size={24} name="home" color={color} />,
        }}
      />
      <Tabs.Screen
        name="leaves"
        options={{
          title: 'Leaves',
          tabBarIcon: ({ color }) => <Feather size={24} name="file-text" color={color} />,
        }}
      />
      <Tabs.Screen
        name="employees"
        options={{
          title: 'Employees',
          tabBarIcon: ({ color }) => <Feather size={24} name="users" color={color} />,
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Reports',
          tabBarIcon: ({ color }) => <Feather size={24} name="clipboard" color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <Feather size={24} name="user" color={color} />,
        }}
      />

      {/* HIDDEN TABS */}
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="salary" options={{ href: null }} />
      <Tabs.Screen name="leave-status" options={{ href: null }} />
      <Tabs.Screen name="employee-details" options={{ href: null }} />
      <Tabs.Screen name="attendance" options={{ href: null }} />
      <Tabs.Screen name="report-details" options={{ href: null }} />
      <Tabs.Screen name="leave" options={{ href: null }} />
    </Tabs>
  );
}
