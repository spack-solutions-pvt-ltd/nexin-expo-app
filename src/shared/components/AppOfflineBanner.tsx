import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { WifiOff, X } from 'lucide-react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppPressable from './AppPressable';
import AppText from './AppText';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { OFFLINE_COPY, recheckOnline, useOffline } from '@/core/network';

// Screens stay usable underneath: a live session or a form keeps running while offline.
const AppOfflineBanner = () => {
  const offline = useOffline();

  return offline ? <OfflineBanner /> : null;
};

const OfflineBanner = () => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [checking, setChecking] = useState(false);
  const [stillOffline, setStillOffline] = useState(false);
  const [hidden, setHidden] = useState(false);

  const retry = async () => {
    if (checking) return;

    setChecking(true);
    const ok = await recheckOnline();
    setChecking(false);
    setStillOffline(!ok);
  };

  if (hidden) return null;

  const failed = stillOffline && !checking;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + space[2] }]}>
      <Animated.View
        entering={FadeInUp.duration(t.motion.duration)}
        exiting={FadeOutUp.duration(t.motion.durationFast)}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[styles.banner, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
      >
        <WifiOff color={t.colors.danger} size={icon.meta} strokeWidth={t.icon.stroke} />
        <View style={styles.text}>
          <AppText variant="caption" style={{ fontFamily: t.type.headline.fontFamily }}>
            {OFFLINE_COPY.title}
          </AppText>
          <AppText variant="caption" tone={failed ? 'danger' : 'secondary'}>
            {failed ? OFFLINE_COPY.stillOffline : OFFLINE_COPY.body}
          </AppText>
        </View>
        <AppPressable
          onPress={() => void retry()}
          disabled={checking}
          accessibilityRole="button"
          accessibilityLabel={OFFLINE_COPY.retry}
          style={styles.action}
        >
          <AppText
            variant="caption"
            style={{ fontFamily: t.type.headline.fontFamily, color: t.colors.accentText }}
          >
            {checking ? OFFLINE_COPY.checking : OFFLINE_COPY.retry}
          </AppText>
        </AppPressable>
        <AppPressable
          onPress={() => setHidden(true)}
          accessibilityRole="button"
          accessibilityLabel={OFFLINE_COPY.hide}
          hitSlop={space[2]}
          style={styles.action}
        >
          <X color={t.colors.textSecondary} size={icon.meta} strokeWidth={t.icon.stroke} />
        </AppPressable>
      </Animated.View>
    </View>
  );
};

export default AppOfflineBanner;

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: layout.screenPadding,
    right: layout.screenPadding,
    // Above screens and sheets, but small, so nothing underneath is blocked.
    zIndex: 1000,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingVertical: space[2],
    paddingLeft: space[3],
    paddingRight: space[1],
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1, gap: space.half },
  action: { paddingHorizontal: space[2], paddingVertical: space[1] },
});
