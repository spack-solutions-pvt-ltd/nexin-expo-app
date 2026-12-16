import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ArrowUpRight, Clock } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppPressable, AppText } from '@/shared/components';

import AccessBadge from './AccessBadge';

import { layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatRate } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { ACCESS_COPY, CARD_COPY, DETAILS_COPY } from '../constants/stations.constants';
import type { StationDetails } from '../types/stations.types';
import { canStartCharging } from '../utils/connector';
import { formatDistance } from '../utils/geo';
import { STATUS_LABEL, stationColors } from '../utils/status';

const BUSY = 0.45;
// Badge height and the access mark inside it.
const BADGE = 28;
const BADGE_MARK = 16;
const BADGE_TINT = 0.14;

type Grid = { size: number; gap: number; columns: number };

function squareGrid(count: number): Grid {
  if (count <= 8) return { size: space[3], gap: space[1], columns: 4 };
  if (count <= 24) return { size: space[2], gap: space.half, columns: 8 };
  return { size: space[1] + space.half, gap: space.half, columns: 12 };
}

type StationSummaryProps = {
  station: StationDetails;
  distance: number | null;
  eta: string | null;
  onDirections: () => void;
};

type FigureTileProps = {
  label: string;
  value: string;
  unit?: string;
  // A second line, such as the drive time.
  sub?: string | null;
  onPress?: () => void;
  accessibilityLabel?: string;
};

const FigureTile = ({ label, value, unit, sub, onPress, accessibilityLabel }: FigureTileProps) => {
  const t = useTheme();
  const tileStyle = [
    styles.grow,
    styles.figure,
    { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
  ];
  const content = (
    <>
      <View style={[styles.row, styles.tight]}>
        <AppText variant="caption" tone="secondary" numberOfLines={1} style={styles.grow}>
          {label}
        </AppText>
        {onPress ? (
          <ArrowUpRight
            color={t.colors.textSecondary}
            size={t.icon.meta}
            strokeWidth={t.icon.stroke}
          />
        ) : null}
      </View>
      <View style={[styles.baseline, styles.tight]}>
        <AppText
          variant="subhead"
          tabular
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.shrink, { fontFamily: t.type.headline.fontFamily }]}
        >
          {value}
        </AppText>
        {unit ? (
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {unit}
          </AppText>
        ) : null}
      </View>
      {sub ? (
        <AppText variant="caption" tone="tertiary" tabular numberOfLines={1}>
          {sub}
        </AppText>
      ) : null}
    </>
  );

  if (!onPress) return <View style={tileStyle}>{content}</View>;

  return (
    <AppPressable
      onPress={onPress}
      haptic="light"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={tileStyle}
    >
      {content}
    </AppPressable>
  );
};

type BadgeProps = {
  label: string;
  color: string;
  background: string;
  mark?: ReactNode;
};

const Badge = ({ label, color, background, mark }: BadgeProps) => {
  const t = useTheme();

  return (
    <View style={[styles.row, styles.badge, { backgroundColor: background }]}>
      {mark}
      <AppText variant="caption" style={{ color, fontFamily: t.type.headline.fontFamily }}>
        {label}
      </AppText>
    </View>
  );
};

const StationSummary = ({ station, distance, eta, onDirections }: StationSummaryProps) => {
  const t = useTheme();
  const connectors = station.chargers.flatMap(charger => charger.connectors);
  const free = connectors.filter(connector => canStartCharging(connector.state)).length;
  const powers = station.chargers.flatMap(charger =>
    charger.capacityKw !== null ? [charger.capacityKw] : [],
  );
  const prices = station.chargers.flatMap(charger =>
    charger.pricePerKwhPaise !== null ? [charger.pricePerKwhPaise] : [],
  );
  const grid = squareGrid(connectors.length);
  const status = stationColors(station.status, t.colors);

  return (
    <View style={styles.summary}>
      <Animated.View entering={riseIn(0)} style={styles.titles}>
        <AppText variant="title3" accessibilityRole="header">
          {station.name}
        </AppText>
        {station.address ? (
          <AppText variant="caption" tone="secondary">
            {station.address}
          </AppText>
        ) : null}
      </Animated.View>

      {connectors.length ? (
        <Animated.View
          entering={riseIn(1)}
          accessible
          accessibilityLabel={`${free} of ${connectors.length} ${DETAILS_COPY.connectorsFree}`}
          style={[
            styles.row,
            styles.clip,
            styles.tile,
            styles.freeCard,
            { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
          ]}
        >
          <View style={[styles.grow, styles.tight]}>
            <AppText variant="caption" tone="secondary" style={styles.overline}>
              {DETAILS_COPY.connectorsFree}
            </AppText>
            <View style={styles.baseline}>
              <AppText
                variant="title2"
                tabular
                style={{ color: free ? t.colors.successText : t.colors.textSecondary }}
              >
                {free}
              </AppText>
              <AppText variant="caption" tone="tertiary" tabular>
                {`/${connectors.length}`}
              </AppText>
            </View>
          </View>
          <View
            style={[
              styles.wrap,
              { gap: grid.gap, maxWidth: (grid.size + grid.gap) * grid.columns },
            ]}
          >
            {connectors.map(connector => {
              const color = t.colors.status.connector[connector.state].main;
              const lit = canStartCharging(connector.state) || connector.state === 'charging';
              return (
                <View
                  key={connector.id}
                  accessible={false}
                  style={[
                    {
                      width: grid.size,
                      height: grid.size,
                      borderRadius: grid.size / 3,
                      backgroundColor: lit ? color : withAlpha(color, BUSY),
                      boxShadow: `0 0 ${grid.size / 2}px ${withAlpha(color, lit ? 0.6 : 0.6 * BUSY)}`,
                    },
                  ]}
                />
              );
            })}
          </View>
        </Animated.View>
      ) : null}

      <Animated.View entering={riseIn(2)} style={[styles.row, styles.figures]}>
        <FigureTile
          label={DETAILS_COPY.power}
          value={powers.length ? `${Math.max(...powers)}` : '—'}
          unit={powers.length ? 'kW' : undefined}
        />
        <FigureTile
          label={DETAILS_COPY.price}
          value={prices.length ? formatRate(Math.min(...prices)) : '—'}
          unit={prices.length ? CARD_COPY.price : undefined}
        />
        <FigureTile
          label={DETAILS_COPY.route}
          value={
            distance !== null
              ? formatDistance(distance, brand.locale)
              : DETAILS_COPY.directionsShort
          }
          sub={distance !== null ? eta : null}
          onPress={onDirections}
          accessibilityLabel={DETAILS_COPY.directions}
        />
      </Animated.View>

      <Animated.View entering={riseIn(3)} style={[styles.row, styles.badges]}>
        <Badge
          label={station.rawStatus || STATUS_LABEL[station.status]}
          color={status.ink}
          background={withAlpha(status.fill, BADGE_TINT)}
        />
        {station.access ? (
          <Badge
            label={ACCESS_COPY[station.access]}
            color={t.colors.textPrimary}
            background={t.colors.surfaceSunken}
            mark={<AccessBadge access={station.access} size={BADGE_MARK} />}
          />
        ) : null}
        {station.open24x7 ? (
          <Badge
            label={CARD_COPY.open24x7}
            color={t.colors.successText}
            background={t.colors.successSoft}
            mark={
              <Clock
                color={t.colors.successText}
                size={BADGE_MARK - 2}
                strokeWidth={t.icon.stroke}
              />
            }
          />
        ) : null}
      </Animated.View>
    </View>
  );
};

export default StationSummary;

const styles = StyleSheet.create({
  summary: { gap: space[2] },
  titles: { gap: space.half, marginBottom: space[1] },
  tight: { gap: space.half },
  tile: {
    gap: space.half,
    paddingHorizontal: space[3],
    paddingVertical: space[2] + space.half,
    borderRadius: radius.control,
    borderWidth: layout.hairline,
  },
  freeCard: { gap: space[3] },
  figures: { gap: space[2], alignItems: 'stretch' },
  figure: {
    gap: space.half,
    paddingHorizontal: space[2] + space.half,
    paddingVertical: space[2],
    borderRadius: radius.control,
    borderWidth: layout.hairline,
  },
  badges: { flexWrap: 'wrap', gap: space[2] },
  badge: {
    height: BADGE,
    gap: space[1] + space.half,
    paddingHorizontal: space[2] + space.half,
    borderRadius: radius.pill,
  },
  clip: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  baseline: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
  },
  grow: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
