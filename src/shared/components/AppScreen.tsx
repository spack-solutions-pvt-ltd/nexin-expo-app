import { useState, type ReactNode } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import AppFade from './AppFade';

import { layout, space, useTheme } from '@/shared/theme';

import { keyboardControllerReady } from '@/shared/utils/keyboard';

export type AppScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  padded?: boolean;
  edges?: Edge[];
  background?: 'bg' | 'surface';
  wash?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  // Only with `scroll`.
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

  // Scrolling screens follow the focused field and keep the footer on the keyboard.
  const aware = !!scroll && keyboardControllerReady;
  const [footerHeight, setFooterHeight] = useState(0);
  const footerPad = Math.max(insets.bottom, space[4]);
  // The safe-area padding sits behind the keyboard, so the footer keeps a small gap instead.
  const stickyOpened = footerPad - space[3];

  const keyboard = useAnimatedKeyboard();
  const keyboardRoom = useAnimatedStyle(() => ({
    paddingBottom: aware ? 0 : Math.max(0, keyboard.height.value - insets.bottom),
  }));
  const padding = padded ? styles.padded : styles.unpadded;

  const onFooterLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    if (height !== footerHeight) setFooterHeight(height);
  };

  const Scroll = aware ? KeyboardAwareScrollView : ScrollView;

  const body = scroll ? (
    <Scroll
      testID="screen-scroll"
      // The focused field stops this far above the keyboard, clear of the footer.
      bottomOffset={footer ? footerHeight - stickyOpened + space[3] : space[4]}
      style={styles.flex}
      contentContainerStyle={[padding, styles.scrollContent, contentStyle]}
      keyboardShouldPersistTaps="handled"
      // Dragging the content puts the keyboard away; iOS follows the finger.
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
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
    </Scroll>
  ) : (
    <View style={[styles.flex, padding, contentStyle]}>{children}</View>
  );

  const footerView = footer ? (
    <View
      onLayout={onFooterLayout}
      style={[
        styles.footer,
        { paddingBottom: footerPad, backgroundColor: bg, borderTopColor: t.colors.border },
      ]}
    >
      {footer}
    </View>
  ) : null;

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
        {footer && aware ? (
          <KeyboardStickyView offset={{ closed: 0, opened: stickyOpened }}>
            {footerView}
          </KeyboardStickyView>
        ) : (
          footerView
        )}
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
