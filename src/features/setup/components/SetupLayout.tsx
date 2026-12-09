import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBackButton, AppReveal, AppText } from '@/shared/components';

import SetupStepper from './SetupStepper';

import { layout, space, useTheme } from '@/shared/theme';

// Content-first frame for the setup steps: top bar, named stepper, title, body, pinned footer.
type SetupLayoutProps = {
  step: number;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
  aboveTitle?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
};

const SetupLayout = ({
  step,
  title,
  subtitle,
  onBack,
  right,
  aboveTitle,
  children,
  footer,
}: SetupLayoutProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  // Edge-to-edge Android never resizes the window, so lift the footer by the keyboard ourselves.
  const keyboard = useAnimatedKeyboard();
  const lift = useAnimatedStyle(() => ({
    paddingBottom: Math.max(0, keyboard.height.value - insets.bottom),
  }));

  return (
    <Animated.View
      style={[styles.flex, { backgroundColor: t.colors.bg, paddingTop: insets.top }, lift]}
    >
      <View style={styles.bar}>
        {onBack ? <AppBackButton onPress={onBack} hardwareBack /> : <View style={styles.back} />}
        {right}
      </View>
      <View style={styles.stepper}>
        <SetupStepper current={step} />
      </View>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppReveal index={0} style={styles.header}>
          {aboveTitle}
          <View style={styles.titles}>
            <AppText variant="hero" accessibilityRole="header">
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="callout" tone="secondary">
                {subtitle}
              </AppText>
            ) : null}
          </View>
        </AppReveal>
        <AppReveal index={1}>{children}</AppReveal>
      </ScrollView>
      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space[4]) + space[2] }]}
      >
        {footer}
      </View>
    </Animated.View>
  );
};

export default SetupLayout;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: layout.topBarHeight,
    paddingHorizontal: layout.screenPadding,
  },
  stepper: { paddingHorizontal: layout.screenPadding },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: space[8],
    paddingBottom: space[6],
    gap: space[6],
  },
  header: { gap: space[4] },
  titles: { gap: space[2] },
  footer: { paddingHorizontal: layout.screenPadding, paddingTop: space[3], gap: space[3] },
  // Holds the back button's place so the right-hand slot doesn't shift.
  back: { width: space[10], height: space[10], alignItems: 'center', justifyContent: 'center' },
});
