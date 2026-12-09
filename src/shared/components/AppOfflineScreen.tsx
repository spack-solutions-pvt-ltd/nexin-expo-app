import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { RefreshCw, WifiOff } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppButton from './AppButton';
import AppText from './AppText';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { OFFLINE_COPY, recheckOnline, useOffline } from '@/core/network';

const ICON_BOX = 84;
const DOT = 14;
const GLYPH = 28;

// Covers the app while it is offline (A9). The screens underneath stay mounted, so a live
// charging session or a half-filled form is still there when the connection comes back, and
// the screen leaves on its own once it does.
const AppOfflineScreen = () => {
  const offline = useOffline();

  return offline ? <OfflineCover /> : null;
};

const OfflineCover = () => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [checking, setChecking] = useState(false);
  const [stillOffline, setStillOffline] = useState(false);

  // Back must not navigate the screens hidden underneath.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  const retry = async () => {
    if (checking) return;

    setChecking(true);
    const ok = await recheckOnline();
    setChecking(false);
    setStillOffline(!ok);
  };

  return (
    <Animated.View
      entering={FadeIn.duration(t.motion.duration)}
      exiting={FadeOut.duration(t.motion.durationFast)}
      accessibilityViewIsModal
      style={[
        StyleSheet.absoluteFill,
        styles.center,
        styles.cover,
        { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: t.colors.bg },
      ]}
    >
      <Animated.View
        entering={FadeInDown.duration(t.motion.durationSlow)}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[styles.center, styles.stretch, styles.content]}
      >
        <View style={[styles.center, styles.iconBox, { backgroundColor: t.colors.accentSoft }]}>
          <WifiOff color={t.colors.accentText} size={GLYPH} strokeWidth={t.icon.stroke} />
          <View
            style={[styles.dot, { borderColor: t.colors.bg, backgroundColor: t.colors.danger }]}
          />
        </View>

        <View style={[styles.center, styles.text]}>
          <AppText variant="title3" accessibilityRole="header" align="center">
            {OFFLINE_COPY.title}
          </AppText>
          <AppText variant="callout" tone="secondary" align="center">
            {OFFLINE_COPY.body}
          </AppText>
        </View>

        {stillOffline && !checking ? (
          <View style={[styles.pill, { backgroundColor: t.colors.dangerSoft }]}>
            <AppText variant="caption" tone="danger" align="center">
              {OFFLINE_COPY.stillOffline}
            </AppText>
          </View>
        ) : null}

        <AppButton
          label={checking ? OFFLINE_COPY.checking : OFFLINE_COPY.retry}
          icon={RefreshCw}
          onPress={() => void retry()}
          loading={checking}
          fullWidth
          style={styles.retry}
        />
      </Animated.View>
    </Animated.View>
  );
};

export default AppOfflineScreen;

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  stretch: {
    alignSelf: 'stretch',
  },
  cover: {
    // Above every screen, sheet and toast.
    zIndex: 1000,
    paddingHorizontal: layout.screenPadding + space[2],
  },
  content: { gap: space[4] },
  iconBox: { width: ICON_BOX, height: ICON_BOX, borderRadius: radius.pill },
  dot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: DOT,
    height: DOT,
    borderRadius: radius.pill,
    borderWidth: 2,
  },
  text: { gap: space[2] },
  pill: {
    paddingHorizontal: space[3],
    paddingVertical: space[1] + space.half,
    borderRadius: radius.pill,
  },
  retry: { marginTop: space[2] },
});
