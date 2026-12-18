import LottieView from 'lottie-react-native';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const TRIP_PIN_FANFARE = require('@/assets/lottie/trip-pin-fanfare.json');

export function TripCreatedFanfare() {
  const isReducedMotion = useReducedMotion();

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LottieView
        source={TRIP_PIN_FANFARE}
        autoPlay={!isReducedMotion}
        loop={false}
        progress={isReducedMotion ? 1 : undefined}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
