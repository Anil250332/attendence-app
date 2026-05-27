import { Tabs, Redirect } from 'expo-router';
import React from 'react';
import { Feather } from '@expo/vector-icons';
import { wp, hp, scale, verticalScale, rf } from '../../utils/responsive';
import { useAppSelector } from '../../hooks/useRedux';
import { isManagerUser } from '../../utils/roles';

export default function TabLayout() {
  const { user, token } = useAppSelector((state) => state.auth);

  if (!token) {
    return <Redirect href="/login" />;
  }

  if (user && isManagerUser(user)) {
    return <Redirect href="/(manager-tabs)" />;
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
        name="attendance"
        options={{
          title: 'Attendance',
          tabBarIcon: ({ color }) => <Feather size={24} name="calendar" color={color} />,
        }}
      />
      <Tabs.Screen
        name="leave"
        options={{
          title: 'Leave',
          tabBarIcon: ({ color }) => <Feather size={24} name="file-text" color={color} />,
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
      <Tabs.Screen name="explore" options={{ href: null }} />
      <Tabs.Screen name="salary" options={{ href: null }} />
      <Tabs.Screen name="leave-status" options={{ href: null }} />
    </Tabs>
  );
}
