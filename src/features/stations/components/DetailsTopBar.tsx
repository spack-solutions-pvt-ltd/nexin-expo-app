import { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ChevronLeft, Heart, Share2, type LucideIcon } from 'lucide-react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  type AnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppGlass, AppPressable, AppText } from '@/shared/components';

import { MAP_TOP_BAR_HEIGHT } from './MapTopBar';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { DETAILS_COPY } from '../constants/stations.constants';

type DetailsTopBarProps = {
  title: string | null;
  subtitle?: string | null;
  statusColor?: string;
  isFavourite: boolean;
  barStyle?: StyleProp<AnimatedStyle<ViewStyle>>;
  titleStyle?: StyleProp<AnimatedStyle<ViewStyle>>;
  onBack: () => void;
  onShare: (() => void) | null;
  onToggleFavourite: (() => void) | null;
};

type GlassButtonProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  active?: boolean;
};

const POP_SCALE = 1.3;

// Status bar plus the capsule row: where scrolled content must stop.
export const topBarSpace = (topInset: number) =>
  topInset + space[2] + MAP_TOP_BAR_HEIGHT + space[2];

// The map's glass style, one circle per action so a photo shows between them.
const GlassButton = ({ icon: Icon, label, onPress, active }: GlassButtonProps) => {
  const t = useTheme();
  const color = active ? t.colors.danger : t.colors.textPrimary;
  const reduceMotion = useReducedMotion();
  const pop = useSharedValue(1);
  const wasActive = useRef(active);

  // A quick bounce when it turns on (the heart), not on first paint or when it turns off.
  useEffect(() => {
    const turnedOn = active && !wasActive.current;
    wasActive.current = active;
    if (!turnedOn || reduceMotion) return;
    pop.set(
      withSequence(withSpring(POP_SCALE, t.motion.springSnappy), withSpring(1, t.motion.spring)),
    );
  }, [active, pop, reduceMotion, t.motion.spring, t.motion.springSnappy]);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <AppGlass radius={radius.pill} appearance="light">
      <AppPressable
        onPress={onPress}
        haptic="light"
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={active === undefined ? undefined : { selected: active }}
        style={[styles.center, styles.button]}
      >
        <Animated.View style={iconStyle}>
          <Icon
            color={color}
            fill={active ? color : 'transparent'}
            size={t.icon.control}
            strokeWidth={t.icon.stroke}
          />
        </Animated.View>
      </AppPressable>
    </AppGlass>
  );
};

// Floats over the hero; once scrolled past it a solid bar (status bar included) fades in with
// the station name and address, so nothing scrolls visibly behind the buttons.
const DetailsTopBar = ({
  title,
  subtitle,
  statusColor,
  isFavourite,
  barStyle,
  titleStyle,
  onBack,
  onShare,
  onToggleFavourite,
}: DetailsTopBarProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { height: topBarSpace(insets.top) }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.bar,
          { backgroundColor: t.colors.surface, borderBottomColor: t.colors.border },
          barStyle,
        ]}
      />
      <View
        pointerEvents="box-none"
        style={[styles.row, styles.buttons, { marginTop: insets.top + space[2] }]}
      >
        <GlassButton icon={ChevronLeft} label={DETAILS_COPY.back} onPress={onBack} />
        <Animated.View style={[styles.grow, titleStyle]} pointerEvents="none">
          <AppText variant="headline" numberOfLines={1}>
            {title ?? ''}
          </AppText>
          {subtitle ? (
            <View style={[styles.row, styles.status]}>
              {statusColor ? <View style={[styles.dot, { backgroundColor: statusColor }]} /> : null}
              <AppText variant="caption" tone="secondary" numberOfLines={1} style={styles.grow}>
                {subtitle}
              </AppText>
            </View>
          ) : null}
        </Animated.View>
        {onShare ? (
          <GlassButton icon={Share2} label={DETAILS_COPY.share} onPress={onShare} />
        ) : null}
        {onToggleFavourite ? (
          <GlassButton
            icon={Heart}
            label={isFavourite ? DETAILS_COPY.removeFavourite : DETAILS_COPY.addFavourite}
            onPress={onToggleFavourite}
            active={isFavourite}
          />
        ) : null}
      </View>
    </View>
  );
};

export default DetailsTopBar;

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: { borderBottomWidth: layout.hairline },
  buttons: { gap: space[3], height: MAP_TOP_BAR_HEIGHT, paddingHorizontal: space[4] },
  button: { width: layout.minTouch, height: layout.minTouch },
  status: { gap: space[1] + space.half },
  dot: { width: space[2], height: space[2], borderRadius: radius.pill },
  grow: {
    flex: 1,
  },
});
