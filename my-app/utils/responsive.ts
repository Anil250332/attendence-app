import { Dimensions, PixelRatio, Platform } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Guideline sizes are based on standard ~5" screen mobile device (iPhone 11/12/13/14 base models)
const guidelineBaseWidth = 375;
const guidelineBaseHeight = 812;

/**
 * Converts provided width percentage to independent pixel (dp).
 * @param  {string} widthPercent The percentage of screen's width that UI element should cover.
 * @return {number} The calculated dp value.
 */
const wp = (widthPercent: string | number): number => {
  const elemWidth = typeof widthPercent === 'number' ? widthPercent : parseFloat(widthPercent);
  return PixelRatio.roundToNearestPixel((SCREEN_WIDTH * elemWidth) / 100);
};

/**
 * Converts provided height percentage to independent pixel (dp).
 * @param  {string} heightPercent The percentage of screen's height that UI element should cover.
 * @return {number} The calculated dp value.
 */
const hp = (heightPercent: string | number): number => {
  const elemHeight = typeof heightPercent === 'number' ? heightPercent : parseFloat(heightPercent);
  return PixelRatio.roundToNearestPixel((SCREEN_HEIGHT * elemHeight) / 100);
};

/**
 * Scaled size based on screen width.
 * @param {number} size 
 * @returns {number}
 */
const scale = (size: number): number => (SCREEN_WIDTH / guidelineBaseWidth) * size;

/**
 * Scaled size based on screen height.
 * @param {number} size 
 * @returns {number}
 */
const verticalScale = (size: number): number => (SCREEN_HEIGHT / guidelineBaseHeight) * size;

/**
 * Moderate scaled size (less aggressive than scale).
 * @param {number} size 
 * @param {number} factor 
 * @returns {number}
 */
const moderateScale = (size: number, factor: number = 0.5): number => size + (scale(size) - size) * factor;

/**
 * Responsive Font size based on PixelRatio.
 * @param {number} size 
 * @returns {number}
 */
const rf = (size: number): number => {
  const newSize = size * (SCREEN_WIDTH / guidelineBaseWidth);
  if (Platform.OS === 'ios') {
    return Math.round(PixelRatio.roundToNearestPixel(newSize));
  } else {
    return Math.round(PixelRatio.roundToNearestPixel(newSize)) - 2;
  }
};

export {
  wp,
  hp,
  scale,
  verticalScale,
  moderateScale,
  rf,
  SCREEN_WIDTH,
  SCREEN_HEIGHT
};
