import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';

import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  useBottomSheetSpringConfigs,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useAnimatedKeyboard, useAnimatedReaction } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import AppText from './AppText';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { KEYBOARD_CLOSE_DELAY_MS } from '@/shared/utils/keyboard';

const HANDLE = 36;
// Any keyboard height above this means it is still on screen.
const KEYBOARD_GONE = 1;

export type AppSheetProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children?: ReactNode;
  dismissible?: boolean;
};

const AppSheet = ({
  open,
  onClose,
  title,
  description,
  children,
  dismissible = true,
}: AppSheetProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const ref = useRef<BottomSheetModal>(null);
  const animationConfigs = useBottomSheetSpringConfigs(t.motion.sheetSpring);

  // dismiss() on a sheet that never opened still fires onDismiss and would close it again.
  const presented = useRef(false);
  // Opened while the keyboard was up: shown once it has gone, so the sheet never jumps.
  const waiting = useRef(false);
  const keyboard = useAnimatedKeyboard();

  const showWaiting = useCallback(() => {
    if (!waiting.current) return;
    waiting.current = false;
    ref.current?.present();
  }, []);

  useAnimatedReaction(
    () => keyboard.height.value < KEYBOARD_GONE,
    (gone, wasGone) => {
      if (gone && wasGone === false) scheduleOnRN(showWaiting);
    },
  );

  const onDismiss = () => {
    if (!presented.current) return;
    presented.current = false;
    onClose();
  };

  useEffect(() => {
    if (open) {
      presented.current = true;
      if (keyboard.height.value < KEYBOARD_GONE) {
        ref.current?.present();
        return;
      }

      waiting.current = true;
      Keyboard.dismiss();
      // In case the keyboard height never reaches zero (a hardware keyboard bar).
      const fallback = setTimeout(showWaiting, KEYBOARD_CLOSE_DELAY_MS);
      return () => clearTimeout(fallback);
    }

    waiting.current = false;
    if (presented.current) ref.current?.dismiss();
  }, [open, keyboard, showWaiting]);

  const backdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior={dismissible ? 'close' : 'none'}
        style={[props.style, { backgroundColor: t.colors.overlay }]}
        opacity={1}
      />
    ),
    [dismissible, t.colors.overlay],
  );

  return (
    <BottomSheetModal
      ref={ref}
      onDismiss={onDismiss}
      stackBehavior="push"
      enablePanDownToClose={dismissible}
      animationConfigs={animationConfigs}
      enableOverDrag={false}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      backdropComponent={backdrop}
      backgroundStyle={[styles.background, { backgroundColor: t.colors.surfaceRaised }]}
      handleIndicatorStyle={[styles.handle, { backgroundColor: t.colors.borderStrong }]}
      accessibilityLabel={title}
    >
      <BottomSheetView
        style={[styles.content, { paddingBottom: Math.max(insets.bottom, space[4]) + space[2] }]}
      >
        {title || description ? (
          <View style={styles.heading}>
            {title ? (
              <AppText variant="headline" accessibilityRole="header">
                {title}
              </AppText>
            ) : null}
            {description ? (
              <AppText variant="callout" tone="secondary">
                {description}
              </AppText>
            ) : null}
          </View>
        ) : null}
        {children}
      </BottomSheetView>
    </BottomSheetModal>
  );
};

export default AppSheet;

const styles = StyleSheet.create({
  background: { borderRadius: radius.sheet },
  handle: { width: HANDLE },
  content: { paddingHorizontal: layout.screenPadding, paddingTop: space[2], gap: space[4] },
  heading: { gap: space[1] },
});
