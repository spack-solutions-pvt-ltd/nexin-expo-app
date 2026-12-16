import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChevronDown, Clock } from 'lucide-react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppPressable, AppText } from '@/shared/components';

import { layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

import { OPENING_COPY } from '../constants/stations.constants';
import { useOpeningStatus } from '../hooks/useOpeningStatus';
import type { OpeningHours } from '../types/stations.types';
import {
  dayProgress,
  formatHour,
  todaySegments,
  upcomingExceptions,
  weekSchedule,
} from '../utils/openingHours';

type OpeningHoursCardProps = {
  hours: OpeningHours;
};

// The icon circle, the timeline track and the "now" tick on it.
const MARK = 30;
const TRACK = 6;
const NOW_TICK = 14;
const DOT = 6;
const TICK_HOURS = [0, 6, 12, 18, 24];

// Today's status and a 24-hour timeline; the week and special hours open below.
const OpeningHoursCard = ({ hours }: OpeningHoursCardProps) => {
  const t = useTheme();
  const [expanded, setExpanded] = useState(false);
  const opening = useOpeningStatus(hours);
  if (!opening) return null;

  const { status, info, now } = opening;
  const isOpen = status.state !== 'closed';
  const ink = isOpen ? t.colors.successText : t.colors.dangerText;
  const label = {
    open24: OPENING_COPY.open24,
    open: OPENING_COPY.open,
    closed: OPENING_COPY.closedNow,
  }[status.state];
  const segments = todaySegments(hours, now);
  const progress = Math.min(Math.max(dayProgress(status, now), 0), 1);
  const days = weekSchedule(hours);
  const special = upcomingExceptions(hours, now);
  const percent = (value: number) => `${value * 100}%` as const;

  return (
    <View
      style={[
        styles.card,
        { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      <View style={styles.top}>
        <View style={[styles.row, styles.head]}>
          <View style={[styles.center, styles.mark, { backgroundColor: t.colors.accentSoft }]}>
            <Clock color={t.colors.accentText} size={t.icon.meta} strokeWidth={t.icon.stroke} />
          </View>
          <AppText
            variant="subhead"
            accessibilityRole="header"
            style={[styles.grow, { fontFamily: t.type.headline.fontFamily }]}
          >
            {OPENING_COPY.title}
          </AppText>
          <View
            style={[
              styles.row,
              styles.pill,
              { backgroundColor: isOpen ? t.colors.successSoft : t.colors.dangerSoft },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: ink }]} />
            <AppText
              variant="caption"
              style={{ color: ink, fontFamily: t.type.headline.fontFamily }}
            >
              {label}
            </AppText>
          </View>
        </View>

        {info ? (
          <AppText variant="callout" tabular style={{ fontFamily: t.type.headline.fontFamily }}>
            {info}
          </AppText>
        ) : null}

        <View
          accessible
          accessibilityLabel={`${OPENING_COPY.timeline}: ${info ?? label}`}
          style={styles.timeline}
        >
          <View style={[styles.track, { backgroundColor: t.colors.surfaceSunken }]}>
            {segments.map(segment => (
              <View
                key={segment.from}
                style={[
                  styles.segment,
                  {
                    left: percent(segment.from),
                    width: percent(segment.to - segment.from),
                    backgroundColor: t.colors.success,
                  },
                ]}
              />
            ))}
          </View>
          <View
            style={[styles.now, { left: percent(progress), backgroundColor: t.colors.textPrimary }]}
          />
          <View style={[styles.row, styles.ticks]}>
            {TICK_HOURS.map(hour => (
              <AppText key={hour} variant="caption" tone="tertiary" tabular>
                {formatHour(hour)}
              </AppText>
            ))}
          </View>
        </View>
      </View>

      <AppPressable
        onPress={() => setExpanded(open => !open)}
        haptic="light"
        accessibilityRole="button"
        accessibilityLabel={expanded ? OPENING_COPY.hide : OPENING_COPY.show}
        accessibilityState={{ expanded }}
        style={[styles.row, styles.toggle, { borderTopColor: t.colors.border }]}
      >
        <AppText
          variant="subhead"
          style={[
            styles.grow,
            { color: t.colors.accentText, fontFamily: t.type.headline.fontFamily },
          ]}
        >
          {OPENING_COPY.weekly}
        </AppText>
        <ChevronDown
          color={t.colors.accentText}
          size={t.icon.control}
          strokeWidth={t.icon.stroke}
          style={expanded ? styles.flip : undefined}
        />
      </AppPressable>

      {expanded ? (
        <Animated.View entering={FadeIn} style={styles.week}>
          {days.map((day, index) => {
            const today = day.weekday === status.weekday;
            return (
              <View
                key={day.weekday}
                style={[
                  styles.row,
                  styles.day,
                  index > 0 ? { borderTopColor: t.colors.border } : styles.first,
                  today ? { backgroundColor: withAlpha(t.colors.accent, 0.08) } : null,
                ]}
              >
                <View style={[styles.row, styles.grow, styles.dayName]}>
                  <AppText
                    variant="caption"
                    style={
                      today
                        ? { color: t.colors.accentText, fontFamily: t.type.headline.fontFamily }
                        : { color: t.colors.textSecondary }
                    }
                  >
                    {day.name}
                  </AppText>
                  {today ? (
                    <View style={[styles.todayTag, { backgroundColor: t.colors.accentSoft }]}>
                      <AppText
                        variant="caption"
                        style={{
                          color: t.colors.accentText,
                          fontFamily: t.type.headline.fontFamily,
                        }}
                      >
                        {OPENING_COPY.today}
                      </AppText>
                    </View>
                  ) : null}
                </View>
                <View style={styles.times}>
                  {day.periods.length ? (
                    day.periods.map(period => (
                      <AppText
                        key={period}
                        variant="caption"
                        tabular
                        style={[
                          { fontFamily: t.type.headline.fontFamily },
                          // Separate slots on one day read as chips.
                          day.periods.length > 1
                            ? [styles.slot, { backgroundColor: t.colors.surfaceSunken }]
                            : null,
                        ]}
                      >
                        {period}
                      </AppText>
                    ))
                  ) : (
                    <AppText
                      variant="caption"
                      style={{ color: t.colors.dangerText, fontFamily: t.type.headline.fontFamily }}
                    >
                      {OPENING_COPY.closed}
                    </AppText>
                  )}
                </View>
              </View>
            );
          })}

          {special.length ? (
            <View style={styles.special}>
              <AppText variant="caption" tone="secondary">
                {OPENING_COPY.special}
              </AppText>
              {special.map(item => (
                <View
                  key={`${item.open}-${item.label}`}
                  style={[
                    styles.row,
                    styles.specialRow,
                    { backgroundColor: item.open ? t.colors.successSoft : t.colors.dangerSoft },
                  ]}
                >
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: item.open ? t.colors.successText : t.colors.dangerText },
                    ]}
                  />
                  <AppText
                    variant="caption"
                    style={{
                      fontFamily: t.type.headline.fontFamily,
                      color: item.open ? t.colors.successText : t.colors.dangerText,
                    }}
                  >
                    {item.open ? OPENING_COPY.specialOpen : OPENING_COPY.specialClosed}
                  </AppText>
                  <AppText variant="caption" tone="secondary" tabular style={styles.grow}>
                    {item.label}
                  </AppText>
                </View>
              ))}
            </View>
          ) : null}
        </Animated.View>
      ) : null}
    </View>
  );
};

export default OpeningHoursCard;

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderWidth: layout.hairline, overflow: 'hidden' },
  top: { gap: space[2] + space.half, padding: space[3] },
  head: { gap: space[2] + space.half },
  mark: { width: MARK, height: MARK, borderRadius: radius.pill },
  pill: {
    gap: space[1] + space.half,
    paddingHorizontal: space[2] + space.half,
    paddingVertical: space[1],
    borderRadius: radius.pill,
  },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
  timeline: { gap: space[1] + space.half, paddingTop: space[1] },
  track: { height: TRACK, borderRadius: radius.pill, overflow: 'hidden' },
  segment: { position: 'absolute', top: 0, bottom: 0, borderRadius: radius.pill },
  now: {
    position: 'absolute',
    top: space[1] + (TRACK - NOW_TICK) / 2,
    width: 2,
    height: NOW_TICK,
    marginLeft: -1,
    borderRadius: 1,
  },
  ticks: { justifyContent: 'space-between' },
  toggle: {
    gap: space[2],
    paddingHorizontal: space[3],
    paddingVertical: space[2] + space.half,
    borderTopWidth: layout.hairline,
  },
  flip: { transform: [{ rotate: '180deg' }] },
  week: { paddingHorizontal: space[1] + space.half, paddingBottom: space[2] },
  day: {
    alignItems: 'flex-start',
    gap: space[3],
    paddingHorizontal: space[2],
    paddingVertical: space[2] - space.half,
    borderTopWidth: layout.hairline,
    borderRadius: radius.control,
  },
  first: { borderTopWidth: 0 },
  dayName: { gap: space[2] },
  todayTag: {
    paddingHorizontal: space[2],
    paddingVertical: space.half,
    borderRadius: radius.pill,
  },
  times: { alignItems: 'flex-end', gap: space[1] },
  slot: {
    overflow: 'hidden',
    paddingHorizontal: space[2],
    paddingVertical: space.half,
    borderRadius: radius.pill,
  },
  special: { gap: space[2], marginTop: space[2], paddingHorizontal: space[2] },
  specialRow: {
    gap: space[2],
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: radius.control,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
});
