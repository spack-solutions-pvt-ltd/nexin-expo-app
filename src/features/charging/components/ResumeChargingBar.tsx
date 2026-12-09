import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ChevronRight, Zap } from 'lucide-react-native';
import Animated, {
  FadeInDown,
  FadeOutDown,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { AppPressable, AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

import { formatPaise } from '@/shared/utils/money';

import { RESUME_COPY } from '../constants/charging.constants';
import { useResumeCharging, type ResumeCard } from '../hooks/useResumeCharging';
import type { ResumePlacement } from '../utils/resume';

type ResumeChargingBarProps = {
  placement: ResumePlacement;
  style?: StyleProp<ViewStyle>;
};

type SessionCardProps = {
  card: ResumeCard;
  label: string;
  onOpen: (sessionId: string) => void;
};

const BADGE = 40;
const HALO_MS = 1400;
const BAR = 3;
const DOT = 6;

// One running session: a bolt badge with a soft breathing halo, "Charging · 00:20:19" over the
// station, the amount so far, and a thin line of progress toward the limit.
const SessionCard = ({ card, label, onOpen }: SessionCardProps) => {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const halo = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    halo.set(withRepeat(withTiming(1, { duration: HALO_MS }), -1, false));
    return () => cancelAnimation(halo);
  }, [reduceMotion, halo]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.35 * (1 - halo.get()),
    transform: [{ scale: 1 + 0.35 * halo.get() }],
  }));

  return (
    <AppPressable
      onPress={() => onOpen(card.sessionId)}
      feedback="scale"
      haptic="light"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={RESUME_COPY.hint}
      style={[
        styles.card,
        { borderColor: t.colors.borderStrong, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      <View style={[styles.row, styles.body]}>
        <View style={[styles.center, styles.badge]}>
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              haloStyle,
              styles.pill,
              { backgroundColor: t.colors.accent },
            ]}
          />
          <View
            style={[
              styles.center,
              StyleSheet.absoluteFill,
              styles.pill,
              { backgroundColor: t.colors.accent },
            ]}
          >
            <Zap
              color={t.colors.onAccent}
              fill={t.colors.onAccent}
              size={icon.control}
              strokeWidth={icon.stroke}
            />
          </View>
        </View>

        <View style={[styles.grow, styles.tight]}>
          <AppText
            variant="caption"
            tabular
            numberOfLines={1}
            style={{ color: t.colors.accentText, fontFamily: t.type.headline.fontFamily }}
          >
            {card.elapsed ? RESUME_COPY.live(card.elapsed) : RESUME_COPY.one}
          </AppText>
          {card.stationName ? (
            <AppText
              variant="subhead"
              numberOfLines={1}
              style={{ fontFamily: t.type.headline.fontFamily }}
            >
              {card.stationName}
            </AppText>
          ) : null}
        </View>

        {card.spentPaise !== null ? (
          <AppText variant="subhead" tabular style={{ fontFamily: t.type.headline.fontFamily }}>
            {formatPaise(card.spentPaise)}
          </AppText>
        ) : null}
        <View style={[styles.center, styles.chevron, { backgroundColor: t.colors.surfaceSunken }]}>
          <ChevronRight color={t.colors.textSecondary} size={icon.meta} strokeWidth={2} />
        </View>
      </View>

      {card.progress !== null ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.bar, { backgroundColor: withAlpha(t.colors.accent, 0.15) }]}
        >
          <View
            style={[
              styles.bar,
              { width: `${Math.round(card.progress * 100)}%`, backgroundColor: t.colors.accent },
            ]}
          />
        </View>
      ) : null}
    </AppPressable>
  );
};

// The running sessions above the tab bar or floating on other screens. Several sessions swipe
// sideways, one card each, with dots underneath; a tap opens that session's live screen.
const ResumeChargingBar = ({ placement, style }: ResumeChargingBarProps) => {
  const t = useTheme();
  const resume = useResumeCharging(placement);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const total = resume.cards.length;
  const gap = space[2];
  const current = Math.min(page, total - 1);

  if (!resume.visible) return null;

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);
  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    setPage(Math.round(event.nativeEvent.contentOffset.x / (width + gap)));
  };

  if (total === 1) {
    return (
      <Animated.View entering={FadeInDown} exiting={FadeOutDown} style={style}>
        <SessionCard card={resume.cards[0]!} label={RESUME_COPY.one} onOpen={resume.open} />
      </Animated.View>
    );
  }

  return (
    <Animated.View
      entering={FadeInDown}
      exiting={FadeOutDown}
      onLayout={onLayout}
      style={[styles.pager, style]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={width + gap}
        decelerationRate="fast"
        disableIntervalMomentum
        onMomentumScrollEnd={onScrollEnd}
        contentContainerStyle={{ gap }}
      >
        {resume.cards.map((card, index) => (
          <View key={card.sessionId} style={{ width }}>
            <SessionCard
              card={card}
              label={RESUME_COPY.page(index + 1, total)}
              onOpen={resume.open}
            />
          </View>
        ))}
      </ScrollView>

      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.row, styles.dots]}
      >
        {resume.cards.map((card, index) => (
          <View
            key={card.sessionId}
            style={[
              styles.dot,
              {
                width: index === current ? DOT * 2.5 : DOT,
                backgroundColor: index === current ? t.colors.accent : t.colors.borderStrong,
              },
            ]}
          />
        ))}
      </View>
    </Animated.View>
  );
};

export default ResumeChargingBar;

const styles = StyleSheet.create({
  card: { overflow: 'hidden', borderRadius: radius.card, borderWidth: layout.hairline },
  body: { gap: space[3], paddingVertical: space[2] + space.half, paddingHorizontal: space[3] },
  badge: { width: BADGE, height: BADGE },
  pill: { borderRadius: radius.pill },
  tight: { gap: space.half },
  chevron: { width: space[6] + space[1], height: space[6] + space[1], borderRadius: radius.pill },
  bar: { height: BAR },
  pager: { gap: space[1] + space.half },
  dot: { height: DOT, borderRadius: radius.pill },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  dots: { justifyContent: 'center', gap: space[1] },
});
