import type { ReactNode } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import AppFade from './AppFade';

import { layout, space, useTheme } from '@/shared/theme';

export type AppScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  // Pinned above the scroll.
  header?: ReactNode;
  footer?: ReactNode;
  padded?: boolean;
  edges?: Edge[];
  background?: 'bg' | 'surface';
  // The tab screens' soft brand wash behind the top of the screen, status bar included.
  wash?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  // Pull to refresh; only with `scroll`.
  refreshing?: boolean;
  onRefresh?: () => void;
};

const AppScreen = ({
  children,
  scroll,
  header,
  footer,
  padded = true,
  edges = ['top'],
  background = 'bg',
  wash = false,
  contentStyle,
  refreshing = false,
  onRefresh,
}: AppScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const bg = t.colors[background];

  const keyboard = useAnimatedKeyboard();
  const keyboardRoom = useAnimatedStyle(() => ({
    paddingBottom: Math.max(0, keyboard.height.value - insets.bottom),
  }));
  const padding = padded ? styles.padded : styles.unpadded;

  const body = scroll ? (
    <ScrollView
      testID="screen-scroll"
      style={styles.flex}
      contentContainerStyle={[padding, styles.scrollContent, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={t.colors.accentText}
            colors={[t.colors.accentText]}
            progressBackgroundColor={t.colors.surfaceRaised}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, padding, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView edges={edges} style={[styles.flex, { backgroundColor: bg }]}>
      {wash ? (
        <View pointerEvents="none" style={[styles.wash, { height: insets.top + space[12] * 4 }]}>
          <AppFade id="screen-wash" color={t.colors.accent} from={0.22} to={0} top />
        </View>
      ) : null}
      <Animated.View style={[styles.flex, keyboardRoom]}>
        {header ? <View style={styles.header}>{header}</View> : null}
        {body}
        {footer ? (
          <View
            style={[
              styles.footer,
              {
                paddingBottom: Math.max(insets.bottom, space[4]),
                backgroundColor: bg,
                borderTopColor: t.colors.border,
              },
            ]}
          >
            {footer}
          </View>
        ) : null}
      </Animated.View>
    </SafeAreaView>
  );
};

export default AppScreen;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wash: { position: 'absolute', top: 0, left: 0, right: 0 },
  padded: { paddingHorizontal: layout.screenPadding },
  unpadded: { paddingHorizontal: 0 },
  scrollContent: { paddingBottom: space[8] },
  header: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: space[2],
    paddingBottom: space[2],
  },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: space[3],
    borderTopWidth: layout.hairline,
    gap: space[3],
  },
});
