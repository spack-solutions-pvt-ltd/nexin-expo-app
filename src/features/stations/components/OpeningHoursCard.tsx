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

// The round clock beside the status, like the other Info cards' marks.
const MARK = 36;

// Today's status up top; the week and any special hours open below it.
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
        style={[styles.row, styles.head]}
      >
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
          <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily, color: ink }}>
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
      </AppPressable>

      {expanded ? (
        <Animated.View entering={FadeIn} style={styles.body}>
          <View style={[styles.divider, { backgroundColor: t.colors.border }]} />
          {days.map(day => {
            const today = day.weekday === status.weekday;
            return (
              <View
                key={day.weekday}
                style={[
                  styles.row,
                  styles.day,
                  today ? { backgroundColor: t.colors.accentSoft } : null,
                ]}
              >
                <AppText
                  variant="subhead"
                  style={[
                    styles.grow,
                    today
                      ? { fontFamily: t.type.headline.fontFamily, color: t.colors.accentText }
                      : null,
                  ]}
                >
                  {today ? `${day.name} · ${OPENING_COPY.today}` : day.name}
                </AppText>
                <View style={styles.times}>
                  {day.periods.length ? (
                    day.periods.map(period => (
                      <AppText
                        key={period}
                        variant="subhead"
                        tabular
                        style={today ? { fontFamily: t.type.headline.fontFamily } : undefined}
                      >
                        {period}
                      </AppText>
                    ))
                  ) : (
                    <AppText variant="subhead" style={{ color: t.colors.dangerText }}>
                      {OPENING_COPY.closed}
                    </AppText>
                  )}
                </View>
              </View>
            );
          })}

          {special.length ? (
            <View style={styles.special}>
              <AppText variant="caption" tone="secondary" style={styles.overline}>
                {OPENING_COPY.special}
              </AppText>
              {special.map(item => (
                <View key={`${item.open}-${item.label}`} style={[styles.row, styles.specialRow]}>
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
  card: { borderRadius: radius.card, borderWidth: layout.hairline },
  head: { gap: space[3], padding: space[3] },
  mark: { width: MARK, height: MARK, borderRadius: radius.pill },
  tight: { gap: space.half },
  flip: { transform: [{ rotate: '180deg' }] },
  body: { gap: space.half, paddingHorizontal: space[2], paddingBottom: space[3] },
  divider: { height: layout.hairline, marginHorizontal: space[1], marginBottom: space[2] },
  day: {
    alignItems: 'flex-start',
    gap: space[3],
    paddingHorizontal: space[2],
    paddingVertical: space[2],
    borderRadius: radius.control,
  },
  times: { alignItems: 'flex-end', gap: space.half },
  special: { gap: space[2], marginTop: space[2], paddingHorizontal: space[2] },
  specialRow: { gap: space[2] },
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
