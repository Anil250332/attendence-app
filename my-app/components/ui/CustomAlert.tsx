import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  Animated,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { rf, scale, verticalScale } from '../../utils/responsive';

const { width } = Dimensions.get('window');

interface CustomAlertProps {
  visible: boolean;
  type: 'success' | 'error' | 'warning';
  title: string;
  message: string;
  onClose: () => void;
  actionText?: string;
  onAction?: () => void;
}

export const CustomAlert: React.FC<CustomAlertProps> = ({
  visible,
  type,
  title,
  message,
  onClose,
  actionText,
  onAction,
}) => {
  const [animation] = React.useState(new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      Animated.spring(animation, {
        toValue: 1,
        useNativeDriver: true,
        friction: 8,
        tension: 40,
      }).start();
    } else {
      Animated.timing(animation, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const translateY = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [100, 0],
  });

  const scaleValue = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <MaterialCommunityIcons name="check-decagram" size={rf(50)} color="#10B981" />;
      case 'error':
        return <MaterialCommunityIcons name="alert-circle" size={rf(50)} color="#EF4444" />;
      case 'warning':
        return <MaterialCommunityIcons name="alert" size={rf(50)} color="#F59E0B" />;
      default:
        return <Feather name="info" size={rf(50)} color="#3B82F6" />;
    }
  };

  const getButtonColor = () => {
    switch (type) {
      case 'success': return '#10B981';
      case 'error': return '#EF4444';
      case 'warning': return '#F59E0B';
      default: return '#61005A';
    }
  };

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View 
          style={[
            styles.alertBox, 
            { transform: [{ translateY }, { scale: scaleValue }] }
          ]}
        >
          <View style={styles.iconContainer}>
            {getIcon()}
          </View>
          
          <Text style={styles.titleText}>{title}</Text>
          <Text style={styles.messageText}>{message}</Text>
          
          <View style={styles.buttonContainer}>
            <TouchableOpacity 
              style={[styles.primaryButton, { backgroundColor: getButtonColor() }]} 
              onPress={onAction || onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>{actionText || 'Continue'}</Text>
            </TouchableOpacity>
            
            {onAction && (
              <TouchableOpacity style={styles.secondaryButton} onPress={onClose}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: scale(20),
  },
  alertBox: {
    width: width - scale(60),
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
    borderRadius: scale(25),
    padding: scale(25),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 15,
  },
  iconContainer: {
    marginBottom: verticalScale(15),
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: scale(15),
    borderRadius: scale(50),
  },
  titleText: {
    fontSize: rf(20),
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: verticalScale(10),
    textAlign: 'center',
  },
  messageText: {
    fontSize: rf(14),
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    lineHeight: rf(20),
    marginBottom: verticalScale(25),
  },
  buttonContainer: {
    width: '100%',
    gap: verticalScale(10),
  },
  primaryButton: {
    width: '100%',
    paddingVertical: verticalScale(14),
    borderRadius: scale(14),
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '800',
  },
  secondaryButton: {
    width: '100%',
    paddingVertical: verticalScale(14),
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: rf(14),
    fontWeight: '600',
  },
});
