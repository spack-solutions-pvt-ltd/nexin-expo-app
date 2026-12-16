import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChevronDown, Clock } from 'lucide-react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppPressable, AppText } from '@/shared/components';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { OPENING_COPY } from '../constants/stations.constants';
import { useOpeningStatus } from '../hooks/useOpeningStatus';
import type { OpeningHours } from '../types/stations.types';
import { upcomingExceptions, weekSchedule } from '../utils/openingHours';

type OpeningHoursCardProps = {
  hours: OpeningHours;
};

// The round clock beside the status, and the day pills in the week strip.
const MARK = 32;
const DAY_PILL = 30;
// Fixed so every day's hours line up in one column.
const DAY_COLUMN = 44;

// Status and the week at a glance; tap for each day's hours and any special hours.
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
  const days = weekSchedule(hours);
  const special = upcomingExceptions(hours, now);

  return (
    <View
      style={[
        styles.card,
        { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      <AppPressable
        onPress={() => setExpanded(open => !open)}
        haptic="light"
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${info}. ${expanded ? OPENING_COPY.hide : OPENING_COPY.show}`}
        accessibilityState={{ expanded }}
        style={styles.head}
      >
        <View style={[styles.row, styles.status]}>
          <View
            style={[
              styles.center,
              styles.mark,
              { backgroundColor: isOpen ? t.colors.successSoft : t.colors.dangerSoft },
            ]}
          >
            <Clock color={ink} size={t.icon.meta} strokeWidth={t.icon.stroke} />
          </View>
          <View style={[styles.grow, styles.tight]}>
            <AppText
              variant="subhead"
              style={{ fontFamily: t.type.headline.fontFamily, color: ink }}
            >
              {label}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={2}>
              {info}
            </AppText>
          </View>
          <ChevronDown
            color={t.colors.textTertiary}
            size={t.icon.control}
            strokeWidth={t.icon.stroke}
            style={expanded ? styles.flip : undefined}
          />
        </View>

        <View style={[styles.row, styles.strip]}>
          {days.map(day => {
            const open = day.periods.length > 0;
            const today = day.weekday === status.weekday;
            return (
              <View
                key={day.weekday}
                style={[
                  styles.center,
                  styles.dayPill,
                  {
                    backgroundColor: open ? t.colors.successSoft : t.colors.dangerSoft,
                    borderColor: today ? t.colors.accent : 'transparent',
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  style={{
                    color: open ? t.colors.successText : t.colors.dangerText,
                    fontFamily: today ? t.type.headline.fontFamily : undefined,
                  }}
                >
                  {day.name.charAt(0)}
                </AppText>
              </View>
            );
          })}
        </View>
      </AppPressable>

      {expanded ? (
        <Animated.View entering={FadeIn} style={styles.body}>
          <View style={[styles.divider, { backgroundColor: t.colors.border }]} />
          {days.map((day, index) => {
            const today = day.weekday === status.weekday;
            const strong = today ? { fontFamily: t.type.headline.fontFamily } : null;
            return (
              <View
                key={day.weekday}
                style={[
                  styles.row,
                  styles.day,
                  index > 0 ? { borderTopColor: t.colors.border } : styles.first,
                ]}
              >
                <AppText
                  variant="caption"
                  style={[
                    styles.dayName,
                    strong,
                    { color: today ? t.colors.accentText : t.colors.textSecondary },
                  ]}
                >
                  {day.name.slice(0, 3)}
                </AppText>
                <View style={[styles.grow, styles.tight]}>
                  {day.periods.length ? (
                    day.periods.map(period => (
                      <AppText key={period} variant="caption" tabular style={strong}>
                        {period}
                      </AppText>
                    ))
                  ) : (
                    <AppText variant="caption" style={{ color: t.colors.dangerText }}>
                      {OPENING_COPY.closed}
                    </AppText>
                  )}
                </View>
                {today ? (
                  <View style={[styles.todayTag, { backgroundColor: t.colors.accentSoft }]}>
                    <AppText
                      variant="caption"
                      style={{ color: t.colors.accentText, fontFamily: t.type.headline.fontFamily }}
                    >
                      {OPENING_COPY.today}
                    </AppText>
                  </View>
                ) : null}
              </View>
            );
          })}

          {special.length ? (
            <View style={styles.special}>
              <AppText variant="caption" tone="secondary" style={styles.overline}>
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
                  <AppText
                    variant="caption"
                    style={{
                      fontFamily: t.type.headline.fontFamily,
                      color: item.open ? t.colors.successText : t.colors.dangerText,
                    }}
                  >
                    {item.open ? OPENING_COPY.specialOpen : OPENING_COPY.specialClosed}
                  </AppText>
                  <AppText variant="caption" tabular style={styles.grow}>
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
  card: { borderRadius: radius.card, borderWidth: layout.hairline },
  head: { gap: space[3], padding: space[3] },
  status: { gap: space[3] },
  mark: { width: MARK, height: MARK, borderRadius: radius.pill },
  tight: { gap: space.half },
  flip: { transform: [{ rotate: '180deg' }] },
  strip: { justifyContent: 'space-between' },
  dayPill: { width: DAY_PILL, height: DAY_PILL, borderRadius: radius.pill, borderWidth: 1.5 },
  body: { paddingHorizontal: space[3], paddingBottom: space[3] },
  divider: { height: layout.hairline, marginBottom: space[3] },
  day: {
    alignItems: 'flex-start',
    gap: space[2],
    paddingVertical: space[2],
    borderTopWidth: layout.hairline,
  },
  first: { borderTopWidth: 0, paddingTop: 0 },
  dayName: { width: DAY_COLUMN },
  todayTag: {
    paddingHorizontal: space[2],
    paddingVertical: space.half,
    borderRadius: radius.pill,
  },
  special: { gap: space[2], marginTop: space[2] },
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
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
