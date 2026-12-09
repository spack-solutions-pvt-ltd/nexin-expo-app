import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import Animated, {
  Easing,
  FadeInDown,
  useAnimatedKeyboard,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBackButton, AppContourBackground } from '@/shared/components';

import { AppLogo } from '@/features/client-config';

import { layout, radius, space, useTheme } from '@/shared/theme';

export type AuthScaffoldProps = {
  hero: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  back?: boolean;
};

// Top bar (logo or back), a brand area over the contour lines, and a flat panel anchored to the bottom.
const AuthScaffold = ({ hero, children, footer, back }: AuthScaffoldProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  // Edge-to-edge Android never resizes the window, so lift the content by the keyboard ourselves.
  const keyboard = useAnimatedKeyboard();
  const lift = useAnimatedStyle(() => ({
    paddingBottom: Math.max(0, keyboard.height.value - insets.bottom),
  }));

  return (
    <View style={styles.flex}>
      <AppContourBackground />
      <Animated.View style={[styles.flex, { paddingTop: insets.top }, lift]}>
        <View style={[styles.bar]}>
          {back ? <AppBackButton /> : <AppLogo height={layout.logoHeight} />}
        </View>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.grow}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={[styles.hero]}>{hero}</View>
          <Animated.View
            entering={FadeInDown.duration(t.motion.durationSlow)
              .delay(80)
              .easing(Easing.out(Easing.cubic))
              .withInitialValues({ transform: [{ translateY: 40 }] })}
            style={[
              styles.panel,
              {
                backgroundColor: t.colors.surface,
                borderColor: t.colors.border,
                paddingBottom: Math.max(insets.bottom, space[4]) + space[4],
              },
            ]}
          >
            {children}
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Animated.View>
        </ScrollView>
      </Animated.View>
    </View>
  );
};

export default AuthScaffold;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: layout.topBarHeight,
    paddingHorizontal: layout.screenPadding,
  },
  hero: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: layout.screenPadding,
    paddingTop: space[6],
    paddingBottom: space[8],
    gap: space[2],
  },
  panel: {
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: layout.screenPadding,
    paddingTop: space[6],
    gap: space[5],
  },
  footer: { gap: space[3] },
});
