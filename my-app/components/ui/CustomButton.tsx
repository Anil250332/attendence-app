import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
  TouchableOpacityProps,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { rf, scale, verticalScale } from '../../utils/responsive';

interface CustomButtonProps extends TouchableOpacityProps {
  title: string;
  isLoading?: boolean;
  icon?: keyof typeof Feather.glyphMap;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
}

export const CustomButton: React.FC<CustomButtonProps> = ({
  title,
  isLoading,
  icon,
  variant = 'primary',
  style,
  disabled,
  ...props
}) => {
  const getBackgroundColor = () => {
    if (disabled || isLoading) return 'rgba(255,255,255,0.1)';
    switch (variant) {
      case 'primary': return '#61005A';
      case 'danger': return '#EF4444';
      case 'outline': return 'transparent';
      case 'secondary': return 'rgba(255, 255, 255, 0.15)';
      default: return '#61005A';
    }
  };

  const getBorderColor = () => {
    if (variant === 'outline') return 'rgba(255,255,255,0.3)';
    return 'transparent';
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor: getBackgroundColor(), borderColor: getBorderColor() },
        variant === 'outline' && { borderWidth: 1 },
        style,
      ]}
      disabled={disabled || isLoading}
      activeOpacity={0.8}
      {...props}
    >
      {isLoading ? (
        <ActivityIndicator color="#FFFFFF" size="small" />
      ) : (
        <View style={styles.content}>
          <Text style={styles.text}>{title}</Text>
          {icon && (
            <View style={styles.iconBg}>
              <Feather name={icon} size={rf(14)} color="#61005A" />
            </View>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    width: '100%',
    borderRadius: scale(16),
    paddingVertical: verticalScale(15),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  iconBg: {
    width: scale(24),
    height: scale(24),
    borderRadius: scale(12),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: scale(12),
  },
});
