import { useCallback } from 'react';
import { BackHandler, StyleSheet } from 'react-native';

import { router, useFocusEffect, type Href } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';

import AppPressable from './AppPressable';

import { radius, useTheme } from '@/shared/theme';

export type AppBackButtonProps = {
  onPress?: () => void;
  // For a screen opened with nothing behind it (deep link, notification, reload).
  fallbackHref?: Href;
  variant?: 'filled' | 'plain';
  // Android back runs onPress too while the screen is focused.
  hardwareBack?: boolean;
};

const AppBackButton = ({
  onPress,
  fallbackHref = '/',
  variant = 'filled',
  hardwareBack = false,
}: AppBackButtonProps) => {
  const t = useTheme();
  const goBack =
    onPress ??
    (() => {
      if (router.canGoBack()) router.back();
      else router.replace(fallbackHref);
    });
  const filled = variant === 'filled';

  useFocusEffect(
    useCallback(() => {
      if (!hardwareBack || !onPress) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        onPress();
        return true;
      });
      return () => sub.remove();
    }, [hardwareBack, onPress]),
  );

  return (
    <AppPressable
      onPress={goBack}
      accessibilityLabel="Back"
      haptic={filled ? 'selection' : false}
      feedback={filled ? 'scale' : 'opacity'}
      style={filled ? [styles.filled, { backgroundColor: t.colors.surfaceSunken }] : styles.plain}
    >
      <ChevronLeft color={t.colors.textPrimary} size={filled ? 20 : 24} strokeWidth={1.75} />
    </AppPressable>
  );
};

export default AppBackButton;

const styles = StyleSheet.create({
  filled: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plain: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
