import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ArrowUpRight, Clock, Navigation, Tag, Zap, type LucideIcon } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppPressable, AppText } from '@/shared/components';

import AccessBadge from './AccessBadge';

import { layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatRate } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import {
  ACCESS_COPY,
  CARD_COPY,
  DETAILS_COPY,
  OPENING_COPY,
} from '../constants/stations.constants';
import { useOpeningStatus } from '../hooks/useOpeningStatus';
import type { StationDetails } from '../types/stations.types';
import { canStartCharging, isOutOfService } from '../utils/connector';
import { formatDistance } from '../utils/geo';

const BUSY = 0.45;
// Badge height and the round mark inside it.
const BADGE = 40;
const BADGE_MARK = 24;
const FIGURE_ICON = 14;
// The round go button on the Route tile.
const GO = 24;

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
  icon: LucideIcon;
  label: string;
  value: string;
  unit?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
};

// Icon and label on one line, the value under it: a short, wide tile.
const FigureTile = ({
  icon: Icon,
  label,
  value,
  unit,
  onPress,
  accessibilityLabel,
}: FigureTileProps) => {
  const t = useTheme();
  const tileStyle = [
    styles.grow,
    styles.figure,
    { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
  ];
  const content = (
    <>
      <View style={[styles.row, styles.figureHead]}>
        <Icon color={t.colors.accentText} size={FIGURE_ICON} strokeWidth={t.icon.stroke} />
        <AppText
          variant="caption"
          tone="secondary"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={styles.grow}
        >
          {label}
        </AppText>
      </View>
      <View style={[styles.row, styles.figureHead]}>
        <AppText
          variant="subhead"
          tabular
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.grow, { fontFamily: t.type.headline.fontFamily }]}
        >
          {value}
          {unit ? (
            <AppText variant="caption" tone="secondary">
              {` ${unit}`}
            </AppText>
          ) : null}
        </AppText>
        {onPress ? (
          <View style={[styles.center, styles.go, { backgroundColor: t.colors.accent }]}>
            <ArrowUpRight color={t.colors.onAccent} size={FIGURE_ICON} strokeWidth={2} />
          </View>
        ) : null}
      </View>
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
  mark: ReactNode;
  // A status colour washes the tile; without it the tile is plain.
  tint?: string;
};

// A small tile like the figures above: a mark, then a short label.
const Badge = ({ label, color, mark, tint }: BadgeProps) => {
  const t = useTheme();

  return (
    <View
      style={[
        styles.row,
        styles.badge,
        tint
          ? { borderColor: withAlpha(tint, 0.3), backgroundColor: withAlpha(tint, 0.08) }
          : { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      {mark}
      <AppText
        variant="subhead"
        numberOfLines={1}
        style={[styles.shrink, { color, fontFamily: t.type.headline.fontFamily }]}
      >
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
  const routeLabel = eta ? `${DETAILS_COPY.route} · ${eta}` : DETAILS_COPY.route;
  const routeValue =
    distance !== null ? formatDistance(distance, brand.locale) : DETAILS_COPY.directionsShort;
  const opening = useOpeningStatus(station.openingHours);
  const isOpen = opening ? opening.status.state !== 'closed' : station.open24x7 === true;
  const openLabel = opening
    ? { open24: OPENING_COPY.open24, open: OPENING_COPY.open, closed: OPENING_COPY.closedNow }[
        opening.status.state
      ]
    : station.open24x7
      ? CARD_COPY.open24x7
      : null;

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
              // Same colour as the connector row; only out-of-service connectors fade.
              const lit = !isOutOfService(connector.state);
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
          icon={Zap}
          label={DETAILS_COPY.power}
          value={powers.length ? `${Math.max(...powers)}` : '—'}
          unit={powers.length ? 'kW' : undefined}
        />
        <FigureTile
          icon={Tag}
          label={DETAILS_COPY.price}
          value={prices.length ? formatRate(Math.min(...prices)) : '—'}
          unit={prices.length ? CARD_COPY.price : undefined}
        />
        {openLabel ? (
          <FigureTile
            icon={Navigation}
            label={routeLabel}
            value={routeValue}
            onPress={onDirections}
            accessibilityLabel={DETAILS_COPY.directions}
          />
        ) : null}
      </Animated.View>

      {/* Without opening hours the access badge goes and Route takes a full, larger row. */}
      <Animated.View entering={riseIn(3)} style={styles.tight}>
        {openLabel ? (
          <View style={[styles.row, styles.badges]}>
            {/* Opening hours only; connector availability is the card above. */}
            {openLabel ? (
              <Badge
                label={openLabel}
                color={isOpen ? t.colors.successText : t.colors.dangerText}
                tint={isOpen ? t.colors.success : t.colors.danger}
                mark={
                  <View
                    style={[
                      styles.center,
                      styles.badgeMark,
                      { backgroundColor: isOpen ? t.colors.success : t.colors.danger },
                    ]}
                  >
                    <Clock color={t.colors.surface} size={FIGURE_ICON} strokeWidth={2.25} />
                  </View>
                }
              />
            ) : null}
            {station.access ? (
              <Badge
                label={ACCESS_COPY[station.access]}
                color={t.colors.textPrimary}
                mark={<AccessBadge access={station.access} size={BADGE_MARK} />}
              />
            ) : null}
            {/* Keep a lone badge at half width. */}
            {station.access ? null : <View style={styles.grow} />}
          </View>
        ) : (
          <AppPressable
            onPress={onDirections}
            haptic="light"
            accessibilityRole="button"
            accessibilityLabel={DETAILS_COPY.directions}
            style={[
              styles.row,
              styles.route,
              { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
            ]}
          >
            <View style={[styles.grow, styles.tight]}>
              <View style={[styles.row, styles.figureHead]}>
                <Navigation
                  color={t.colors.accentText}
                  size={FIGURE_ICON}
                  strokeWidth={t.icon.stroke}
                />
                <AppText variant="caption" tone="secondary" numberOfLines={1}>
                  {routeLabel}
                </AppText>
              </View>
              <AppText variant="headline" tabular numberOfLines={1} adjustsFontSizeToFit>
                {routeValue}
              </AppText>
            </View>
            <View
              style={[styles.center, styles.routeGo, { backgroundColor: t.colors.textPrimary }]}
            >
              <ArrowUpRight
                color={t.colors.surface}
                size={t.icon.meta}
                strokeWidth={t.icon.stroke}
              />
            </View>
          </AppPressable>
        )}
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
    gap: space[1],
    paddingHorizontal: space[2] + space.half,
    paddingVertical: space[2],
    borderRadius: radius.control,
    borderWidth: layout.hairline,
  },
  figureHead: { gap: space[1] },
  badges: { gap: space[2] },
  badge: {
    flex: 1,
    height: BADGE,
    gap: space[2] + space.half,
    paddingHorizontal: space[2],
    borderRadius: radius.control,
    borderWidth: layout.hairline,
  },
  badgeMark: { width: BADGE_MARK, height: BADGE_MARK, borderRadius: BADGE_MARK / 2 },
  center: { alignItems: 'center', justifyContent: 'center' },
  go: { width: GO, height: GO, borderRadius: GO / 2 },
  route: {
    gap: space[3],
    paddingVertical: space[2],
    paddingLeft: space[3],
    paddingRight: space[2],
    borderRadius: radius.control,
    borderWidth: layout.hairline,
  },
  routeGo: { width: space[8], height: space[8], borderRadius: radius.pill },
  shrink: { flexShrink: 1 },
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
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
