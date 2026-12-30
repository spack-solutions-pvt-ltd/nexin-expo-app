import { useContext, useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { router } from 'expo-router';
import { BottomTabBarHeightCallbackContext, type BottomTabBarProps } from 'expo-router/tabs';
import { EvCharger, Map, ScanLine, User, Wallet, type LucideIcon } from 'lucide-react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppGlass, AppPressable, AppText } from '@/shared/components';

import { ResumeChargingBar } from '@/features/charging';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { tabBarHidden } from '@/shared/utils/tabBar';

import { SCAN_HREF, SCAN_ROUTE, TAB_LABELS } from '../constants/home.constants';

const ICONS: Record<string, LucideIcon> = {
  home: Map,
  stations: EvCharger,
  wallet: Wallet,
  profile: User,
};

const BAR_HEIGHT = space[12] + space[5];

const FloatingTabBar = ({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const reportHeight = useContext(BottomTabBarHeightCallbackContext);
  const reduceMotion = useReducedMotion();
  // Equal slots, so the highlight slides to index x slot on the UI thread.
  const [slot, setSlot] = useState(0);
  const x = useSharedValue(0);
  const placed = useSharedValue(false);

  useEffect(() => {
    if (!slot) return;

    const target = state.index * slot;
    if (!placed.value || reduceMotion) {
      x.set(target);
      placed.set(true);
      return;
    }
    x.set(withSpring(target, t.motion.tabSpring));
  }, [slot, state.index, reduceMotion, x, placed, t.motion.tabSpring]);

  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  const [height, setHeight] = useState(0);
  const slide = useAnimatedStyle(() => ({
    transform: [
      { translateY: withTiming(tabBarHidden.value ? height : 0, { duration: t.motion.duration }) },
    ],
  }));

  const onBarLayout = (event: LayoutChangeEvent) => {
    const inner = event.nativeEvent.layout.width - space[1] * 2;
    setSlot(inner / state.routes.length);
  };

  return (
    <Animated.View
      pointerEvents="box-none"
      onLayout={event => {
        setHeight(event.nativeEvent.layout.height);
        reportHeight?.(event.nativeEvent.layout.height);
      }}
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, space[3]) }, slide]}
    >
      <ResumeChargingBar placement="tabs" style={styles.resume} />
      <AppGlass radius={radius.pill} style={styles.bar}>
        <View onLayout={onBarLayout} style={StyleSheet.absoluteFill} pointerEvents="none">
          {slot ? (
            <Animated.View
              testID="tab-highlight"
              style={[styles.pill, { width: slot, backgroundColor: t.colors.accentSoft }, pill]}
            />
          ) : null}
        </View>
        {state.routes.map((route, index) => {
          if (route.name === SCAN_ROUTE) {
            return (
              <View key={route.key} style={styles.item}>
                <AppPressable
                  onPress={() => router.push(SCAN_HREF)}
                  haptic="light"
                  accessibilityRole="button"
                  accessibilityLabel={TAB_LABELS.scan}
                  style={[styles.scan, { backgroundColor: t.colors.accent }]}
                >
                  <ScanLine color={t.colors.onAccent} size={icon.nav} strokeWidth={icon.stroke} />
                </AppPressable>
              </View>
            );
          }

          const focused = state.index === index;
          const label = descriptors[route.key]?.options.title ?? route.name;
          const Icon = ICONS[route.name] ?? Map;
          const color = focused ? t.colors.accentText : t.colors.textSecondary;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };

          return (
            <AppPressable
              key={route.key}
              onPress={onPress}
              haptic={focused ? false : 'light'}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              style={[styles.item, styles.round]}
            >
              <Icon color={color} size={icon.nav} strokeWidth={icon.stroke} />
              <AppText
                variant="caption"
                numberOfLines={1}
                style={{ color }}
                maxFontSizeMultiplier={1.1}
              >
                {label}
              </AppText>
            </AppPressable>
          );
        })}
      </AppGlass>
    </Animated.View>
  );
};

export default FloatingTabBar;

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space[4],
  },
  resume: { marginBottom: space[2] },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: BAR_HEIGHT,
    padding: space[1],
  },
  item: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    top: space[1],
    bottom: space[1],
    left: space[1],
    borderRadius: radius.pill,
  },
  scan: {
    alignItems: 'center',
    justifyContent: 'center',
    width: layout.buttonHeight,
    height: layout.buttonHeight,
    borderRadius: radius.pill,
  },
  round: { borderRadius: radius.pill },
});
