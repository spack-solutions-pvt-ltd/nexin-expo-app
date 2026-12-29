import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme, withAlpha, type ColorScheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { hideNativeSplash, markSplashThemed, useSplash } from '@/core/splash';
import { images } from '@/shared/assets/images';

const TRACK = 120;
const THEME_FADE_MS = 220;

function splashSize() {
  const s = Image.resolveAssetSource(images.splash);
  const width = brand.splash.imageWidth;

  return { width, height: s?.width && s.height ? (width * s.height) / s.width : width };
}

const { backgroundColor, darkBackgroundColor } = brand.splash;

// What app.config.ts gives the native splash for this theme.
const lookFor = (scheme: ColorScheme) =>
  scheme === 'dark' && darkBackgroundColor
    ? { background: darkBackgroundColor, image: images.splashDark }
    : { background: backgroundColor, image: images.splash };

type AppSplashOverlayProps = {
  ready: boolean;
};

// First frame: the native splash, which follows the phone. Then it fades to the app's theme at the
// same size, and only then docks the logo into the auth top bar.
const AppSplashOverlay = ({ ready }: AppSplashOverlayProps) => {
  const t = useTheme();
  const { phoneScheme, nativeHidden, themed } = useSplash();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [done, setDone] = useState(false);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const size = splashSize();

  const sweep = useSharedValue(0);
  const loader = useSharedValue(0);
  const dock = useSharedValue(0);
  const backdrop = useSharedValue(1);
  const logoOpacity = useSharedValue(1);
  const theme = useSharedValue(0);

  const phone = lookFor(phoneScheme);
  const app = lookFor(t.scheme);
  const sameLook = phone.background === app.background;

  const scale = t.layout.logoHeight / size.height;
  const dx = t.layout.screenPadding + (size.width * scale) / 2 - box.width / 2;
  const dy = insets.top + t.layout.topBarHeight / 2 - box.height / 2;

  useEffect(() => {
    if (ready) return;
    loader.set(withDelay(700, withTiming(1, { duration: 300 })));
    if (reduceMotion) return;
    sweep.set(
      withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.cubic) }), -1),
    );
  }, [ready, reduceMotion, loader, sweep]);

  useEffect(() => {
    if (!nativeHidden || themed) return;
    if (sameLook) {
      markSplashThemed();
      return;
    }
    theme.set(
      withTiming(1, { duration: THEME_FADE_MS }, ok => ok && scheduleOnRN(markSplashThemed)),
    );
  }, [nativeHidden, themed, sameLook, theme]);

  useEffect(() => {
    if (!ready || !themed || box.height === 0) return;
    const finish = () => setDone(true);
    const ease = Easing.bezier(0.65, 0, 0.35, 1);
    loader.set(withTiming(0, { duration: 150 }));
    if (reduceMotion) {
      logoOpacity.set(withTiming(0, { duration: 250 }));
      backdrop.set(withTiming(0, { duration: 250 }, ok => ok && scheduleOnRN(finish)));
      return;
    }
    dock.set(withTiming(1, { duration: 640, easing: ease }));
    backdrop.set(withDelay(300, withTiming(0, { duration: 420, easing: ease })));
    logoOpacity.set(
      withDelay(
        640,
        withTiming(0, { duration: 180 }, ok => ok && scheduleOnRN(finish)),
      ),
    );
  }, [ready, themed, box.height, reduceMotion, loader, dock, backdrop, logoOpacity]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));
  const logo = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [
      { translateX: dx * dock.value },
      { translateY: dy * dock.value },
      { scale: 1 + (scale - 1) * dock.value },
    ],
  }));
  const phoneLogo = useAnimatedStyle(() => ({ opacity: 1 - theme.value }));
  const appTheme = useAnimatedStyle(() => ({ opacity: theme.value }));
  const track = useAnimatedStyle(() => ({ opacity: loader.value }));
  const bar = useAnimatedStyle(() => ({
    transform: [{ translateX: -TRACK * 0.35 + TRACK * 1.35 * sweep.value }],
  }));

  if (done) return null;

  return (
    <Animated.View
      testID="splash-overlay"
      pointerEvents={ready ? 'none' : 'auto'}
      onLayout={e => {
        const { width, height } = e.nativeEvent.layout;
        setBox({ width, height });
        void hideNativeSplash();
      }}
      style={[StyleSheet.absoluteFill, styles.center]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
        <View
          testID="splash-phone-background"
          style={[StyleSheet.absoluteFill, { backgroundColor: phone.background }]}
        />
        {sameLook ? null : (
          <Animated.View
            testID="splash-app-background"
            style={[StyleSheet.absoluteFill, { backgroundColor: app.background }, appTheme]}
          />
        )}
      </Animated.View>
      <Animated.View testID="splash-logo" style={[size, logo]}>
        <Animated.Image
          testID="splash-phone-logo"
          source={phone.image}
          resizeMode="contain"
          style={[styles.layer, size, phoneLogo]}
        />
        {sameLook ? null : (
          <Animated.Image
            testID="splash-app-logo"
            source={app.image}
            resizeMode="contain"
            style={[styles.layer, size, appTheme]}
          />
        )}
      </Animated.View>
      <Animated.View
        style={[
          styles.track,
          {
            bottom: Math.max(insets.bottom, t.space[4]) + t.space[10],
            backgroundColor: withAlpha(t.colors.accent, 0.16),
          },
          track,
        ]}
      >
        <Animated.View style={[styles.bar, { backgroundColor: t.colors.accent }, bar]} />
      </Animated.View>
    </Animated.View>
  );
};

export default AppSplashOverlay;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  layer: { position: 'absolute', top: 0, left: 0 },
  track: { position: 'absolute', width: TRACK, height: 3, borderRadius: 2, overflow: 'hidden' },
  bar: { width: TRACK * 0.35, height: 3, borderRadius: 2 },
});
