import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  RefreshControl,
  Modal
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { apiService } from '../../services/apiService';
import { wp, hp, scale, verticalScale, rf, moderateScale } from '../../utils/responsive';

export default function SalaryScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [salaries, setSalaries] = useState<any[]>([]);
  const [selectedSalary, setSelectedSalary] = useState<any>(null);
  const [showPicker, setShowPicker] = useState(false);

  const loadSalaries = async () => {
    try {
      const response = await apiService.getSalaries();
      if (response.success) {
        setSalaries(response.data);
        if (response.data.length > 0) {
          setSelectedSalary(response.data[0]);
        }
      }
    } catch (error) {
      console.error('Failed to load salaries:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadSalaries();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadSalaries();
  };

  if (loading) {
    return (
      <View style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#61005A" />
      </View>
    );
  }

  const formatMonth = (m: number, y: number) => {
    return new Date(y, m - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      
      {/* Header with back button */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Feather name="arrow-left" size={rf(24)} color="#0F172A" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#61005A" />
        }
      >
        <Text style={styles.title}>Salary Details</Text>
        <Text style={styles.subtitle}>View your compensation breakdown</Text>

        {/* Month Selector */}
        {salaries.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.inputLabel}>Select Month</Text>
            <TouchableOpacity 
              style={styles.dropdownInput} 
              activeOpacity={0.7}
              onPress={() => setShowPicker(true)}
            >
              <Text style={styles.dropdownText}>{formatMonth(selectedSalary?.month, selectedSalary?.year)}</Text>
              <Feather name="chevron-down" size={rf(20)} color="#0F172A" />
            </TouchableOpacity>
          </View>
        )}

        {selectedSalary ? (
          <>
            {/* Net Salary Card */}
            <View style={styles.netSalaryCard}>
              <View style={styles.netSalaryLeft}>
                <Text style={styles.netSalaryLabel}>Net Salary</Text>
                <Text style={styles.netSalaryValue}>₹{parseFloat(selectedSalary?.finalSalary || 0).toLocaleString()}</Text>
                <TouchableOpacity 
                  style={styles.netSalaryMonth} 
                  onPress={() => setShowPicker(true)}
                  activeOpacity={0.7}
                >
                  <Feather name="calendar" size={rf(14)} color="#E2E8F0" />
                  <Text style={styles.netSalaryMonthText}>{formatMonth(selectedSalary.month, selectedSalary.year)}</Text>
                  <Feather name="chevron-down" size={rf(12)} color="#E2E8F0" style={{ marginLeft: scale(4) }} />
                </TouchableOpacity>
              </View>
              <View style={styles.netSalaryIconWrapper}>
                <Text style={styles.netSalaryIconSymbol}>₹</Text>
              </View>
            </View>

            {/* Total Earnings Card */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Feather name="trending-up" size={rf(18)} color="#10B981" />
                <Text style={[styles.cardTitle, { color: '#0F172A' }]}>Total Earnings</Text>
              </View>
              <Text style={styles.earningsValue}>₹{parseFloat(selectedSalary?.baseSalary || 0).toLocaleString()}</Text>
              <Text style={styles.earningsSubtitle}>Base salary for this period</Text>
            </View>

            {/* Deductions Card */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Feather name="pie-chart" size={rf(18)} color="#E11D48" />
                <Text style={[styles.cardTitle, { color: '#0F172A' }]}>Salary Deductions</Text>
              </View>

              <View style={styles.deductionRow}>
                <Text style={styles.deductionLabel}>Base Salary</Text>
                <Text style={styles.deductionOriginalValue}>₹{parseFloat(selectedSalary?.baseSalary || 0).toLocaleString()}</Text>
              </View>

              <View style={styles.deductionItem}>
                <View style={styles.deductionItemLeft}>
                  <View style={styles.redDot} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.deductionItemTitle}>Total Deductions</Text>
                    <Text style={styles.deductionItemSubtitle}>Based on attendance & leaves</Text>
                  </View>
                </View>
                <Text style={styles.deductionItemValue}>-₹{parseFloat(selectedSalary?.deductions || 0).toLocaleString()}</Text>
              </View>

              <View style={styles.deductionSummaryRow}>
                <Text style={styles.deductionSummaryLabel}>Net Payout</Text>
                <Text style={styles.deductionSummaryValueGreen}>₹{parseFloat(selectedSalary?.finalSalary || 0).toLocaleString()}</Text>
              </View>

              {/* Manual Adjustment Section */}
              {(selectedSalary?.adjustmentAmount || selectedSalary?.adjustmentReview) && (
                <View style={{ marginTop: verticalScale(16), padding: moderateScale(12), backgroundColor: '#F0F9FF', borderRadius: scale(12), borderLeftWidth: 3, borderLeftColor: '#0369A1' }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(4) }}>
                    <Text style={{ fontSize: rf(13), fontWeight: '700', color: '#0369A1' }}>Pay Amount</Text>
                    {selectedSalary?.adjustmentAmount && (
                      <Text style={{ fontSize: rf(14), fontWeight: '800', color: '#0C4A6E' }}>₹{parseFloat(selectedSalary.adjustmentAmount).toLocaleString()}</Text>
                    )}
                  </View>
                  {selectedSalary?.adjustmentReview && (
                    <Text style={{ fontSize: rf(12), color: '#0C4A6E', fontStyle: 'italic' }}>{"\"" + selectedSalary.adjustmentReview + "\""}</Text>
                  )}
                </View>
              )}
            </View>

           
          </>
        ) : (
          <View style={styles.card}>
            <Text style={{ textAlign: 'center', color: '#64748B' }}>No salary records found.</Text>
          </View>
        )}

        {/* Salary History */}
        <Text style={styles.sectionTitle}>Salary History</Text>
        
        <View style={styles.historyCard}>
          {salaries.map((item, index) => (
            <React.Fragment key={index}>
              <TouchableOpacity 
                style={styles.historyItem} 
                activeOpacity={0.7}
                onPress={() => setSelectedSalary(item)}
              >
                <View style={styles.historyItemLeft}>
                  <Text style={styles.historyItemMonth}>{formatMonth(item.month, item.year)}</Text>
                  <Text style={styles.historyItemAmount}>₹{parseFloat(item?.finalSalary || 0).toLocaleString()}</Text>
                </View>
                <View style={styles.historyItemRight}>
                  <View style={[
                    styles.statusPill, 
                    { backgroundColor: item.status === 'Paid' ? '#D1FAE5' : '#FFEDD5' }
                  ]}>
                    <Text style={[
                      styles.statusPillText, 
                      { color: item.status === 'Paid' ? '#059669' : '#EA580C' }
                    ]}>
                      {item.status}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={rf(20)} color="#94A3B8" style={{ marginLeft: scale(12) }} />
                </View>
              </TouchableOpacity>
              {index < salaries.length - 1 && <View style={styles.itemDivider} />}
            </React.Fragment>
          ))}
        </View>

        <View style={{ height: verticalScale(80) }} />
      </ScrollView>

      {/* Month Picker Modal */}
      <Modal
        visible={showPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPicker(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setShowPicker(false)}
        >
          <View style={styles.pickerContainer}>
            <View style={styles.pickerIndicator} />
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Select Month</Text>
              <TouchableOpacity 
                onPress={() => setShowPicker(false)}
                style={styles.closeButton}
              >
                <Feather name="x" size={rf(20)} color="#64748B" />
              </TouchableOpacity>
            </View>
            <ScrollView 
              style={styles.pickerList} 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.pickerListContent}
            >
              {salaries.map((item, index) => {
                const isSelected = selectedSalary?.month === item.month && selectedSalary?.year === item.year;
                return (
                  <TouchableOpacity 
                    key={index} 
                    style={[
                      styles.pickerItem,
                      isSelected && styles.pickerItemSelected
                    ]}
                    onPress={() => {
                      setSelectedSalary(item);
                      setShowPicker(false);
                    }}
                  >
                    <View style={styles.pickerItemLeft}>
                      <View style={[
                        styles.pickerItemIcon,
                        isSelected && styles.pickerItemIconSelected
                      ]}>
                        <Feather name="calendar" size={rf(16)} color={isSelected ? '#FFFFFF' : '#64748B'} />
                      </View>
                      <Text style={[
                        styles.pickerItemText,
                        isSelected && styles.pickerItemTextSelected
                      ]}>
                        {formatMonth(item.month, item.year)}
                      </Text>
                    </View>
                    {isSelected && (
                      <View style={styles.checkCircle}>
                        <Feather name="check" size={rf(14)} color="#FFFFFF" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F4FF',
  },
  header: {
    paddingHorizontal: wp(6),
    paddingTop: Platform.OS === 'android' ? verticalScale(24) : verticalScale(12),
    paddingBottom: verticalScale(12),
  },
  backButton: {
    width: scale(40),
    height: scale(40),
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  scrollContent: {
    paddingHorizontal: wp(6),
    paddingBottom: verticalScale(40),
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
    marginBottom: verticalScale(24),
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
  inputLabel: {
    fontSize: rf(14),
    fontWeight: '500',
    color: '#475569',
    marginBottom: verticalScale(12),
  },
  dropdownInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    borderRadius: scale(12),
    paddingHorizontal: wp(4),
    paddingVertical: verticalScale(14),
  },
  dropdownText: {
    color: '#0F172A',
    fontSize: rf(15),
    fontWeight: '500',
  },
  netSalaryCard: {
    backgroundColor: '#4A0045',
    borderRadius: scale(24),
    padding: moderateScale(24),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(20),
    ...Platform.select({
      ios: {
        shadowColor: '#4A0045',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0 8px 16px rgba(74, 0, 69, 0.3)',
      }
    }),
  },
  netSalaryLeft: {
    flex: 1,
  },
  netSalaryLabel: {
    color: '#E2E8F0',
    fontSize: rf(14),
    marginBottom: verticalScale(4),
  },
  netSalaryValue: {
    color: '#FFFFFF',
    fontSize: rf(36),
    fontWeight: '800',
    marginBottom: verticalScale(12),
  },
  netSalaryMonth: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  netSalaryMonthText: {
    color: '#E2E8F0',
    fontSize: rf(14),
    marginLeft: scale(6),
  },
  netSalaryIconWrapper: {
    width: scale(60),
    height: scale(60),
    backgroundColor: '#7A1C74',
    borderRadius: scale(20),
    justifyContent: 'center',
    alignItems: 'center',
  },
  netSalaryIconSymbol: {
    color: '#FFFFFF',
    fontSize: rf(28),
    fontWeight: '600',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(16),
  },
  cardTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    marginLeft: scale(8),
  },
  earningsValue: {
    fontSize: rf(32),
    fontWeight: '800',
    color: '#10B981',
    marginBottom: verticalScale(4),
  },
  earningsSubtitle: {
    fontSize: rf(14),
    color: '#64748B',
  },
  deductionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(24),
  },
  deductionLabel: {
    fontSize: rf(14),
    color: '#475569',
  },
  deductionOriginalValue: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#0F172A',
  },
  deductionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: verticalScale(16),
  },
  deductionItemLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  redDot: {
    width: scale(6),
    height: scale(6),
    borderRadius: scale(3),
    backgroundColor: '#EF4444',
    marginTop: verticalScale(6),
    marginRight: scale(10),
  },
  deductionItemTitle: {
    fontSize: rf(14),
    fontWeight: '500',
    color: '#0F172A',
    marginBottom: verticalScale(2),
  },
  deductionItemSubtitle: {
    fontSize: rf(12),
    color: '#94A3B8',
  },
  deductionItemValue: {
    fontSize: rf(15),
    fontWeight: '600',
    color: '#E11D48',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: verticalScale(16),
  },
  deductionSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deductionSummaryLabel: {
    fontSize: rf(15),
    fontWeight: '600',
    color: '#0F172A',
  },
  deductionSummaryValueGreen: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#10B981',
  },
  downloadButton: {
    backgroundColor: '#61005A',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: scale(16),
    paddingVertical: verticalScale(18),
    ...Platform.select({
      ios: {
        shadowColor: '#61005A',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0 12px 20px rgba(97, 0, 90, 0.3)',
      }
    }),
    marginBottom: verticalScale(32),
  },
  downloadButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: verticalScale(16),
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: scale(20),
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
    overflow: 'hidden',
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: moderateScale(20),
  },
  historyItemLeft: {},
  historyItemMonth: {
    fontSize: rf(15),
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: verticalScale(4),
  },
  historyItemAmount: {
    fontSize: rf(14),
    color: '#64748B',
  },
  historyItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusPill: {
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(4),
    borderRadius: scale(12),
  },
  statusPillText: {
    fontSize: rf(12),
    fontWeight: '600',
  },
  itemDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginHorizontal: scale(20),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  pickerContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: scale(32),
    borderTopRightRadius: scale(32),
    paddingBottom: Platform.OS === 'ios' ? verticalScale(40) : verticalScale(24),
    maxHeight: hp(70),
    width: '100%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 20,
      },
    }),
  },
  pickerIndicator: {
    width: scale(40),
    height: verticalScale(5),
    backgroundColor: '#E2E8F0',
    borderRadius: scale(3),
    alignSelf: 'center',
    marginTop: verticalScale(12),
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(6),
    paddingVertical: verticalScale(20),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  pickerTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#0F172A',
  },
  closeButton: {
    padding: scale(4),
  },
  pickerList: {
    maxHeight: verticalScale(380), // Roughly fits 5.5 items to encourage scrolling
  },
  pickerListContent: {
    paddingHorizontal: wp(6),
    paddingVertical: verticalScale(12),
  },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: verticalScale(16),
    paddingHorizontal: wp(4),
    borderRadius: scale(16),
    marginBottom: verticalScale(8),
  },
  pickerItemSelected: {
    backgroundColor: '#F8F4FF',
  },
  pickerItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerItemIcon: {
    width: scale(36),
    height: scale(36),
    borderRadius: scale(10),
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(12),
  },
  pickerItemIconSelected: {
    backgroundColor: '#61005A',
  },
  pickerItemText: {
    fontSize: rf(16),
    color: '#475569',
    fontWeight: '500',
  },
  pickerItemTextSelected: {
    color: '#61005A',
    fontWeight: '700',
  },
  checkCircle: {
    width: scale(22),
    height: scale(22),
    borderRadius: scale(11),
    backgroundColor: '#61005A',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
