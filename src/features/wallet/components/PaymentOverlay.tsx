import { ActivityIndicator, StyleSheet, View } from 'react-native';

import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AppText } from '@/shared/components';

import { radius, space, useTheme } from '@/shared/theme';

import { ADD_MONEY_COPY } from '../constants/wallet.constants';

// Covers the screen while the order is created and the payment verified.
const PaymentOverlay = () => {
  const t = useTheme();

  return (
    <Animated.View
      entering={FadeIn.duration(t.motion.durationFast)}
      exiting={FadeOut.duration(t.motion.durationFast)}
      style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: t.colors.overlay }]}
      accessibilityLiveRegion="polite"
    >
      <View style={[styles.center, styles.card, { backgroundColor: t.colors.surfaceRaised }]}>
        <ActivityIndicator color={t.colors.accentText} />
        <AppText variant="subhead">{ADD_MONEY_COPY.processing}</AppText>
      </View>
    </Animated.View>
  );
};

export default PaymentOverlay;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', gap: space[3] },
  card: { padding: space[6], borderRadius: radius.sheet },
});
