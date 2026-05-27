import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../hooks/useRedux';
import { fetchTodayReportStatus, submitTodayDailyReport } from '../store/slices/dailyReportSlice';
import { rf, scale, verticalScale, wp } from '../utils/responsive';

export default function SubmitReportScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { todayStatus, isLoading } = useAppSelector((state) => state.dailyReports);
  const report = todayStatus?.report;

  const [assignedTask, setAssignedTask] = useState('');
  const [completedWork, setCompletedWork] = useState('');
  const [pendingWork, setPendingWork] = useState('');
  const [showPendingInput, setShowPendingInput] = useState(false);

  useEffect(() => {
    dispatch(fetchTodayReportStatus());
  }, [dispatch]);

  useEffect(() => {
    if (report) {
      setAssignedTask(report.assignedTask || '');
      setCompletedWork(report.completedWork || '');
      setPendingWork(report.pendingWork || '');
      if (report.pendingWork && report.pendingWork.trim() !== '') {
        setShowPendingInput(true);
      }
    }
  }, [report]);

  const handleSubmit = async () => {
    if (!assignedTask.trim() || !completedWork.trim()) {
      Alert.alert('Missing details', 'Please fill assigned task and completed work.');
      return;
    }

    const result = await dispatch(submitTodayDailyReport({
      assignedTask: assignedTask.trim(),
      completedWork: completedWork.trim(),
      pendingWork: showPendingInput ? pendingWork.trim() : '',
    }));

    if (submitTodayDailyReport.fulfilled.match(result)) {
      Alert.alert('Success', 'Daily report submitted successfully.');
      router.back();
    } else {
      Alert.alert('Error', String(result.payload || 'Failed to submit daily report.'));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Feather name="arrow-left" size={rf(20)} color="#0F172A" />
            </TouchableOpacity>
            <View>
              <Text style={styles.title}>Submit Daily Report</Text>
              <Text style={styles.subtitle}>{todayStatus?.afterCutoff ? 'Submission (Manager Override)' : 'Due by 8:00 PM'}</Text>
            </View>
          </View>

          <View style={styles.infoGrid}>
            <InfoBox label="Name" value={user?.name || todayStatus?.employee?.name || '--'} />
            <InfoBox label="Date" value={todayStatus?.date || '--'} />
          </View>

          {!todayStatus?.canSubmit ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{todayStatus?.disabledReason || 'Submission is currently disabled.'}</Text>
            </View>
          ) : null}

          <Field icon="target" iconColor="#4338CA" iconBg="#E0E7FF" label="Assigned Task" value={assignedTask} onChangeText={setAssignedTask} placeholder="What was assigned today?" />
          <Field icon="check-circle" iconColor="#15803D" iconBg="#DCFCE7" label="Completed Work" value={completedWork} onChangeText={setCompletedWork} placeholder="What did you complete?" />
          
          <View style={styles.field}>
            <TouchableOpacity 
              activeOpacity={0.7}
              onPress={() => setShowPendingInput(!showPendingInput)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: verticalScale(8) }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: scale(8) }}>
                <View style={[styles.iconBox, { backgroundColor: '#FEF2F2' }]}>
                  <Feather name="clock" size={rf(12)} color="#B91C1C" />
                </View>
                <Text style={styles.label}>Pending Work</Text>
              </View>
              <Feather 
                name={showPendingInput ? "minus" : "plus"} 
                size={rf(16)} 
                color="#B91C1C" 
                style={{ marginRight: scale(4) }}
              />
            </TouchableOpacity>
            
            {showPendingInput && (
              <TextInput
                value={pendingWork}
                onChangeText={setPendingWork}
                placeholder="What is pending and why?"
                placeholderTextColor="#94A3B8"
                multiline
                textAlignVertical="top"
                style={styles.input}
              />
            )}
          </View>

          <TouchableOpacity
            style={[styles.submitButton, (!todayStatus?.canSubmit || isLoading) && styles.disabledButton]}
            disabled={!todayStatus?.canSubmit || isLoading}
            onPress={handleSubmit}
          >
            {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitText}>Submit Report</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoBox}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function Field({ icon, iconColor, iconBg, label, value, onChangeText, placeholder }: { icon: any; iconColor: string; iconBg: string; label: string; value: string; onChangeText: (value: string) => void; placeholder: string }) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldHeader}>
        <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
          <Feather name={icon} size={rf(12)} color={iconColor} />
        </View>
        <Text style={styles.label}>{label}</Text>
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        multiline
        textAlignVertical="top"
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8F4FF' },
  container: { padding: wp(5), paddingBottom: verticalScale(36) },
  header: { flexDirection: 'row', alignItems: 'center', gap: scale(12), marginBottom: verticalScale(20) },
  backButton: { width: scale(40), height: scale(40), borderRadius: scale(20), backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: rf(23), fontWeight: '800', color: '#0F172A' },
  subtitle: { fontSize: rf(13), color: '#64748B', marginTop: verticalScale(2) },
  infoGrid: { flexDirection: 'row', gap: scale(10), marginBottom: verticalScale(16) },
  infoBox: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: scale(14), padding: scale(14), borderWidth: 1, borderColor: '#F1E7F5' },
  infoLabel: { fontSize: rf(11), color: '#94A3B8', fontWeight: '800', textTransform: 'uppercase' },
  infoValue: { fontSize: rf(14), color: '#0F172A', fontWeight: '800', marginTop: verticalScale(4) },
  notice: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: scale(14), padding: scale(14), marginBottom: verticalScale(16) },
  noticeText: { color: '#B91C1C', fontSize: rf(13), lineHeight: verticalScale(19) },
  field: { marginBottom: verticalScale(16) },
  fieldHeader: { flexDirection: 'row', alignItems: 'center', gap: scale(8), marginBottom: verticalScale(8) },
  iconBox: { width: scale(24), height: scale(24), borderRadius: scale(6), alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: rf(14), color: '#0F172A', fontWeight: '800' },
  input: { minHeight: verticalScale(110), backgroundColor: '#FFFFFF', borderRadius: scale(14), borderWidth: 1, borderColor: '#E2E8F0', padding: scale(14), fontSize: rf(14), color: '#0F172A' },
  submitButton: { backgroundColor: '#61005A', borderRadius: scale(15), paddingVertical: verticalScale(16), alignItems: 'center', marginTop: verticalScale(8) },
  disabledButton: { backgroundColor: '#CBD5E1' },
  submitText: { color: '#FFFFFF', fontSize: rf(16), fontWeight: '800' },
});
