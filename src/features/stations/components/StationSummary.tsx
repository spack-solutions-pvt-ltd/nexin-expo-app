import { StyleSheet, View } from 'react-native';

import { ArrowUpRight } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppPressable, AppText } from '@/shared/components';

import { layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatRate } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { CARD_COPY, DETAILS_COPY, routeLabel } from '../constants/stations.constants';
import type { StationDetails } from '../types/stations.types';
import { alertOnCard, canStartCharging, solidInGrid } from '../utils/connector';
import { formatDistance } from '../utils/geo';

const BUSY = 0.45;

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
  unit: string;
};

const FigureTile = ({ label, value, unit }: FigureTileProps) => {
  const t = useTheme();

  return (
    <View
      style={[
        styles.grow,
        styles.tile,
        { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
      <View style={[styles.baseline, styles.tight]}>
        <AppText variant="headline" tabular numberOfLines={1} style={styles.shrink}>
          {value}
        </AppText>
        <AppText variant="caption" tone="secondary">
          {unit}
        </AppText>
      </View>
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
                style={{ color: free ? t.colors.successText : t.colors.dangerText }}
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
              // Unavailable (red), Faulted and Power Loss (yellow) show solid, like their cards.
              const alert = alertOnCard(connector.state);
              const color = alert
                ? t.colors.danger
                : t.colors.status.connector[connector.state].main;
              const lit =
                solidInGrid(connector.state) ||
                canStartCharging(connector.state) ||
                connector.state === 'charging';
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
                    },
                  ]}
                />
              );
            })}
          </View>
        </Animated.View>
      ) : null}

      {powers.length || prices.length ? (
        <Animated.View entering={riseIn(2)} style={[styles.row, styles.figures]}>
          {powers.length ? (
            <FigureTile label={DETAILS_COPY.power} value={`${Math.max(...powers)}`} unit="kW" />
          ) : null}
          {prices.length ? (
            <FigureTile
              label={DETAILS_COPY.price}
              value={formatRate(Math.min(...prices))}
              unit={CARD_COPY.price}
            />
          ) : null}
        </Animated.View>
      ) : null}

      <Animated.View entering={riseIn(3)}>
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
          <View style={styles.grow}>
            <AppText variant="caption" tone="secondary">
              {DETAILS_COPY.route}
            </AppText>
            <AppText
              variant="subhead"
              tabular
              numberOfLines={1}
              style={{ fontFamily: t.type.headline.fontFamily }}
            >
              {distance !== null
                ? routeLabel(formatDistance(distance, brand.locale), eta)
                : DETAILS_COPY.directions}
            </AppText>
          </View>
          <View style={[styles.center, styles.go, { backgroundColor: t.colors.textPrimary }]}>
            <ArrowUpRight color={t.colors.surface} size={t.icon.meta} strokeWidth={t.icon.stroke} />
          </View>
        </AppPressable>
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
  figures: { gap: space[2] },
  route: {
    gap: space[3],
    paddingVertical: space[2],
    paddingLeft: space[3],
    paddingRight: space[2],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
  },
  go: { width: space[8], height: space[8], borderRadius: radius.pill },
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
  center: {
    alignItems: 'center',
    justifyContent: 'center',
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
