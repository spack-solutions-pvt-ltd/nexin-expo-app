import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  useBottomSheetSpringConfigs,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppText from './AppText';

import { layout, radius, space, useTheme } from '@/shared/theme';

// The drag handle's width.
const HANDLE = 36;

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

  // dismiss() on a sheet that never opened still fires onDismiss, which would close it again
  // right as it opens. Only a sheet we presented may dismiss or report back.
  const presented = useRef(false);

  const onDismiss = () => {
    if (!presented.current) return;
    presented.current = false;
    onClose();
  };

  useEffect(() => {
    if (open) {
      presented.current = true;
      ref.current?.present();
      return;
    }
    if (presented.current) ref.current?.dismiss();
  }, [open]);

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
