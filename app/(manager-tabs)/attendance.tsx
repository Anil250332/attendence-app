import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { getAttendance } from '../../services/me';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';

const getDayStyle = (state: string | null) => {
  switch (state?.toLowerCase()) {
    case 'present':
    case 'wfh':
    case 'halfday':
    case 'late':
      return { bg: '#DCFCE7', border: '#16A34A', text: '#15803D' };
    case 'absent':
      return { bg: '#FEE2E2', border: '#EF4444', text: '#991B1B' };
    case 'leave':
      return { bg: '#FFEDD5', border: '#F97316', text: '#9A3412' };
    case 'holiday':
      return { bg: '#F1F5F9', border: '#64748B', text: '#475569' };
    default:
      return { bg: 'transparent', border: 'transparent', text: '#94A3B8' };
  }
};

export default function AttendanceScreen() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());

  const loadAttendance = async () => {
    try {
      setLoading(true);
      const response = await getAttendance(60); // Get last 60 days
      if (response.success) {
        setLogs(response.data);
      }
    } catch (error) {
      console.error('Failed to load attendance logs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [currentDate]);

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const generateCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);

    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const log = logs.find(l => l.date === dateStr);
      days.push({ day: i, state: log ? log.status : 'none', log });
    }
    return days;
  };

  const calendarDays = generateCalendarDays();
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const currentMonthName = `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;

  const recentLogs = [...logs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Attendance History</Text>
          <Text style={styles.subtitle}>Track your daily attendance</Text>
        </View>

        {/* Calendar Card */}
        <View style={styles.card}>
          {/* Calendar Header */}
          <View style={styles.calendarHeader}>
            <TouchableOpacity style={styles.arrowButton} activeOpacity={0.7} onPress={goToPreviousMonth}>
              <Feather name="chevron-left" size={rf(20)} color="#475569" />
            </TouchableOpacity>

            <View style={styles.monthSelector}>
              <Feather name="calendar" size={rf(18)} color="#61005A" />
              <Text style={styles.monthText}>{currentMonthName}</Text>
            </View>

            <TouchableOpacity style={styles.arrowButton} activeOpacity={0.7} onPress={goToNextMonth}>
              <Feather name="chevron-right" size={rf(20)} color="#475569" />
            </TouchableOpacity>
          </View>

          {/* Days of Week */}
          <View style={styles.daysOfWeekContainer}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <Text key={`dow-${i}`} style={styles.dayOfWeekText}>{d}</Text>
            ))}
          </View>

          {/* Dates Grid */}
          <View style={styles.datesGrid}>
            {loading ? (
              <View style={{ width: '100%', height: verticalScale(200), justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator color="#61005A" />
              </View>
            ) : (
              calendarDays.map((item, index) => {
                if (!item) {
                  return <View key={`empty-${index}`} style={styles.dateCell} />;
                }
                const stylesForState = getDayStyle(item.state);
                return (
                  <View key={`day-${item.day}`} style={styles.dateCell}>
                    <View
                      style={[
                        styles.dateCircle,
                        {
                          backgroundColor: stylesForState.bg,
                          borderColor: stylesForState.border,
                          borderWidth: item.state === 'none' ? 0 : 1
                        }
                      ]}
                    >
                      <Text style={[styles.dateText, { color: stylesForState.text }]}>
                        {item.day}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          {/* Legend */}
          <View style={styles.legendContainer}>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { backgroundColor: '#D1FAE5', borderColor: '#10B981' }]} />
              <Text style={styles.legendText}>Present</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { backgroundColor: '#FEE2E2', borderColor: '#EF4444' }]} />
              <Text style={styles.legendText}>Absent</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendBox, { backgroundColor: '#FFEDD5', borderColor: '#F97316' }]} />
              <Text style={styles.legendText}>Leave</Text>
            </View>
          </View>
        </View>
        {/* Padding for tab bar */}
        <View style={{ height: hp(12) }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F4FF',
  },
  scrollContent: {
    paddingHorizontal: wp(6),
    paddingTop: verticalScale(48),
  },
  header: {
    marginBottom: verticalScale(24),
  },
  title: {
    fontSize: rf(24),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(4),
  },
  subtitle: {
    fontSize: rf(14),
    color: '#64748B',
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(24),
    padding: moderateScale(24),
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 8px 16px rgba(148, 163, 184, 0.1)',
      }
    }),
    marginBottom: verticalScale(32),
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(24),
  },
  arrowButton: {
    width: scale(36),
    height: scale(36),
    backgroundColor: '#F1F5F9',
    borderRadius: scale(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  monthText: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#0F172A',
    marginLeft: scale(8),
  },
  daysOfWeekContainer: {
    flexDirection: 'row',
    marginBottom: verticalScale(16),
  },
  dayOfWeekText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: rf(13),
    color: '#64748B',
    fontWeight: '600',
  },
  datesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dateCell: {
    width: '14.28%',
    height: verticalScale(40),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(8),
  },
  dateCircle: {
    width: scale(36),
    height: scale(36),
    borderRadius: scale(18),
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateText: {
    fontSize: rf(14),
    fontWeight: '500',
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: verticalScale(16),
    gap: scale(16),
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendBox: {
    width: scale(14),
    height: scale(14),
    borderRadius: scale(4),
    borderWidth: 1,
    marginRight: scale(6),
  },
  legendText: {
    fontSize: rf(12),
    color: '#64748B',
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(16),
  },
  recentList: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    paddingHorizontal: scale(20),
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 4px 8px rgba(148, 163, 184, 0.1)',
      }
    }),
  },
  recentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: verticalScale(16),
  },
  recentItemBorder: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  recentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recentIconBg: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(16),
  },
  recentTitle: {
    fontSize: rf(15),
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: verticalScale(4),
  },
  recentStatus: {
    fontSize: rf(13),
    color: '#64748B',
  },
  recentRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recentTime: {
    fontSize: rf(13),
    color: '#64748B',
    marginLeft: scale(4),
    fontWeight: '500',
  },
});
