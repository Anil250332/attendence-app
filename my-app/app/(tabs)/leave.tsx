import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { createLeaveRequest, fetchLeaveSummary } from '../../store/slices/leaveSlice';
import { apiService } from '../../services/apiService';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';

const leaveTypes = [
  { name: 'Sick', label: 'Sick Leave', activeBg: '#FDF4FD', activeText: '#DB2777', activeBorder: '#FBCFE8' },
  { name: 'Casual', label: 'Casual Leave', activeBg: '#F0FDF4', activeText: '#16A34A', activeBorder: '#BBF7D0' },
];

export default function LeaveScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { summary, isLoading } = useAppSelector((state) => state.leave);

  const [selectedType, setSelectedType] = useState('Sick');
  const [reason, setReason] = useState('');

  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Minimum allowed date is 2 days from today
  const getMinDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    d.setHours(0, 0, 0, 0);
    return d;
  };
  const minAllowedDate = getMinDate();

  const getLocalDateString = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    // Balance can be derived from leave history or profile
  }, []);

  const formatDate = (date: Date | null) => {
    if (!date) return 'dd/mm/yyyy';
    return date.toLocaleDateString('en-GB'); // dd/mm/yyyy format
  };

  const handleStartChange = (event: any, selectedDate?: Date) => {
    setShowStartPicker(Platform.OS === 'ios');
    if (selectedDate) setStartDate(selectedDate);
  };

  const handleEndChange = (event: any, selectedDate?: Date) => {
    setShowEndPicker(Platform.OS === 'ios');
    if (selectedDate) setEndDate(selectedDate);
  };

  const handleSubmit = async () => {
    if (!startDate || !endDate || !reason) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    if (startDate && startDate < minAllowedDate) {
      Alert.alert('Error', 'Leave apply karne ke liye kam se kam 2 din pehle apply karna hoga.');
      return;
    }

    const formatYMD = (date: Date | null) => {
      if (!date) return '';
      return getLocalDateString(date);
    };

    try {
      setIsSubmitting(true);
      const result = await apiService.applyLeave({
        type: selectedType,
        startDate: formatYMD(startDate),
        endDate: formatYMD(endDate),
        reason: reason,
      });

      if (result.success) {
        router.push({
          pathname: '/leave-success',
          params: {
            leaveType: selectedType,
            startDate: formatYMD(startDate),
            endDate: formatYMD(endDate)
          }
        });
      } else {
        Alert.alert('Error', result.message || 'Failed to submit leave request');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Sticky Header */}
        <View style={styles.stickyHeader}>
          <Text style={styles.title}>Apply for Leave</Text>
          <Text style={styles.subtitle}>Submit your leave request</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* Leave Type Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Leave Type</Text>
            <View style={styles.typeGrid}>
              {leaveTypes.map((type) => {
                const isActive = selectedType === type.name;
                return (
                  <TouchableOpacity
                    key={type.name}
                    style={[
                      styles.typeButton,
                      isActive && { backgroundColor: type.activeBg, borderColor: type.activeBorder }
                    ]}
                    onPress={() => setSelectedType(type.name)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.typeButtonText,
                      isActive && { color: type.activeText, fontWeight: '600' }
                    ]}>
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Dates Card */}
          <View style={styles.card}>
            <Text style={styles.inputLabel}>Start Date</Text>
            {Platform.OS === 'web' ? (
              <input
                type="date"
                min={getLocalDateString(minAllowedDate)}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  fontSize: 16,
                  width: '100%',
                  boxSizing: 'border-box',
                  marginBottom: 16,
                  backgroundColor: '#F8FAFC',
                  fontFamily: 'inherit'
                }}
                onChange={(e) => setStartDate(new Date(e.target.value))}
              />
            ) : (
              <>
                <TouchableOpacity
                  style={styles.dateInput}
                  activeOpacity={0.7}
                  onPress={() => setShowStartPicker(true)}
                >
                  <Text style={[styles.datePlaceholder, startDate && styles.dateSelected]}>
                    {formatDate(startDate)}
                  </Text>
                  <Feather name="calendar" size={rf(18)} color="#0F172A" />
                </TouchableOpacity>

                {showStartPicker && (
                  <DateTimePicker
                    value={startDate || minAllowedDate}
                    mode="date"
                    display="default"
                    minimumDate={minAllowedDate}
                    onChange={handleStartChange}
                  />
                )}
              </>
            )}

            <Text style={[styles.inputLabel, { marginTop: Platform.OS === 'web' ? 0 : verticalScale(16) }]}>End Date</Text>
            {Platform.OS === 'web' ? (
              <input
                type="date"
                min={startDate ? startDate.toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  fontSize: 16,
                  width: '100%',
                  boxSizing: 'border-box',
                  backgroundColor: '#F8FAFC',
                  fontFamily: 'inherit'
                }}
                onChange={(e) => setEndDate(new Date(e.target.value))}
              />
            ) : (
              <>
                <TouchableOpacity
                  style={styles.dateInput}
                  activeOpacity={0.7}
                  onPress={() => setShowEndPicker(true)}
                >
                  <Text style={[styles.datePlaceholder, endDate && styles.dateSelected]}>
                    {formatDate(endDate)}
                  </Text>
                  <Feather name="calendar" size={rf(18)} color="#0F172A" />
                </TouchableOpacity>

                {showEndPicker && (
                  <DateTimePicker
                    value={endDate || new Date()}
                    mode="date"
                    display="default"
                    minimumDate={startDate || new Date()}
                    onChange={handleEndChange}
                  />
                )}
              </>
            )}
          </View>

          {/* Reason Card */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Feather name="file-text" size={rf(16)} color="#475569" />
              <Text style={[styles.cardTitle, { marginBottom: 0, marginLeft: scale(8) }]}>Reason</Text>
            </View>
            <TextInput
              style={styles.textArea}
              placeholder="Please describe your reason for leave..."
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={reason}
              onChangeText={setReason}
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, (isLoading || isSubmitting) && { opacity: 0.8 }]}
            activeOpacity={0.8}
            onPress={handleSubmit}
            disabled={isLoading || isSubmitting}
          >
            {isLoading || isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Feather name="send" size={rf(18)} color="#FFFFFF" />
                <Text style={styles.submitButtonText}>Submit Application</Text>
              </>
            )}
          </TouchableOpacity>

          {/* View Status Link */}
          <TouchableOpacity
            style={styles.statusLink}
            activeOpacity={0.7}
            onPress={() => router.push('/leave-status')}
          >
            <Text style={styles.statusLinkText}>View Leave Status</Text>
          </TouchableOpacity>

          {/* Bottom Padding for Tab Bar */}
          <View style={{ height: hp(12) }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F4FF',
  },
  stickyHeader: {
    paddingHorizontal: wp(6),
    paddingTop: Platform.OS === 'android' ? verticalScale(48) : verticalScale(24),
    paddingBottom: verticalScale(16),
    backgroundColor: '#F8F4FF',
    zIndex: 10,
  },
  scrollContent: {
    paddingHorizontal: wp(6),
    paddingTop: verticalScale(8),
  },
  title: {
    fontSize: rf(26),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(6),
  },
  subtitle: {
    fontSize: rf(15),
    color: '#64748B',
  },
  balanceCard: {
    backgroundColor: '#4A0045',
    borderRadius: scale(24),
    padding: moderateScale(24),
    marginBottom: verticalScale(24),
    ...Platform.select({
      ios: {
        shadowColor: '#61005A',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0 8px 16px rgba(97, 0, 90, 0.3)',
      }
    }),
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(20),
  },
  balanceTitle: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
    marginLeft: scale(8),
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  balanceItem: {
    alignItems: 'flex-start',
  },
  balanceValue: {
    color: '#FFFFFF',
    fontSize: rf(28),
    fontWeight: '700',
    marginBottom: verticalScale(4),
  },
  balanceLabel: {
    color: '#E2E8F0',
    fontSize: rf(13),
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
    padding: moderateScale(20),
    marginBottom: verticalScale(20),
    ...Platform.select({
      ios: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0 4px 8px rgba(148, 163, 184, 0.08)',
      }
    }),
  },
  cardTitle: {
    fontSize: rf(15),
    fontWeight: '600',
    color: '#334155',
    marginBottom: verticalScale(16),
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  typeGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  typeButton: {
    width: '48%',
    backgroundColor: '#F8FAFC',
    borderRadius: scale(12),
    paddingVertical: verticalScale(14),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  typeButtonText: {
    fontSize: rf(14),
    color: '#475569',
    fontWeight: '500',
  },
  inputLabel: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#475569',
    marginBottom: verticalScale(10),
    marginLeft: scale(4),
  },
  dateInput: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: scale(14),
    paddingHorizontal: scale(16),
    paddingVertical: verticalScale(16),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  datePlaceholder: {
    color: '#94A3B8',
    fontSize: rf(15),
  },
  dateSelected: {
    color: '#0F172A',
    fontWeight: '500',
  },
  textArea: {
    alignSelf: 'stretch',
    backgroundColor: '#F8FAFC',
    borderRadius: scale(14),
    paddingHorizontal: scale(16),
    paddingVertical: verticalScale(16),
    fontSize: rf(15),
    color: '#0F172A',
    minHeight: verticalScale(120),
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  submitButton: {
    backgroundColor: '#61005A',
    flexDirection: 'row',
    justifyContent: 'center',
    borderRadius: scale(16),
    paddingVertical: verticalScale(18),
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#61005A',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 6px 10px rgba(97, 0, 90, 0.3)',
      }
    }),
    marginTop: verticalScale(8),
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
    marginLeft: scale(10),
  },
  statusLink: {
    marginTop: verticalScale(24),
    alignItems: 'center',
  },
  statusLinkText: {
    color: '#61005A',
    fontSize: rf(15),
    fontWeight: '600',
  },
});
