import { StyleSheet, View } from 'react-native';

import { Clock, History, Navigation, Zap } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import AccessBadge from './AccessBadge';
import ChargerArt from './ChargerArt';
import StatRow, { type Stat } from './StatRow';

import { icon, layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatRate } from '@/shared/utils/money';

import { CARD_COPY, MAX_ETA_KM } from '../constants/stations.constants';
import { useStationMeta } from '../hooks/useStationMeta';
import type { NearbyStation } from '../types/stations.types';
import { formatDistance, formatEta } from '../utils/geo';
import { availabilityOf, STATUS_LABEL, stationColors } from '../utils/status';

type StationCardProps = {
  station: NearbyStation;
  selected: boolean;
  width: number;
  onPress: (stationId: string) => void;
  onDirections: (station: NearbyStation) => void;
};

const PILL_HEIGHT = space[6] + space[1];
const ART = space[12] + space[6];
const SMALL_ICON = icon.meta - 4;

const footerStats = (station: NearbyStation): Stat[] => {
  const km = station.distanceKm;
  const stats: (Stat | null)[] = [
    km !== null ? { value: formatDistance(km, brand.locale), label: CARD_COPY.distance } : null,
    km !== null && km <= MAX_ETA_KM ? { value: formatEta(km), label: CARD_COPY.drive } : null,
    station.pricePerKwhPaise !== null
      ? { value: formatRate(station.pricePerKwhPaise), label: CARD_COPY.perKwh }
      : null,
  ];
  return stats.filter((stat): stat is Stat => stat !== null);
};

// The carousel scales the focused card up, so selection needs no border.
const StationCard = ({ station, width, onPress, onDirections }: StationCardProps) => {
  const t = useTheme();
  const availability = availabilityOf(station);
  const stats = footerStats(station);
  const statusColor = stationColors(station.status, t.colors).fill;
  const meta = useStationMeta(station);

  return (
    <AppPressable
      onPress={() => onPress(station.id)}
      accessibilityRole="button"
      accessibilityLabel={`${station.name}, ${availability.label}`}
      style={[
        styles.card,
        { width, backgroundColor: t.colors.surfaceRaised, borderColor: t.colors.border },
      ]}
    >
      <View style={[styles.row, styles.between]}>
        <View style={[styles.row, styles.pills]}>
          <View
            style={[styles.row, styles.pill, styles.status, { backgroundColor: t.colors.surface }]}
          >
            <View style={[styles.dot, { backgroundColor: statusColor }]} />
            <AppText variant="caption">{STATUS_LABEL[station.status]}</AppText>
          </View>
          <AccessBadge access={station.access} />
          {meta?.open24x7 ? (
            <View
              style={[
                styles.row,
                styles.pill,
                styles.tight,
                { backgroundColor: t.colors.successSoft },
              ]}
            >
              <Clock color={t.colors.successText} size={SMALL_ICON} strokeWidth={t.icon.stroke} />
              <AppText
                variant="caption"
                style={{ fontFamily: t.type.headline.fontFamily, color: t.colors.successText }}
              >
                {CARD_COPY.open24x7}
              </AppText>
            </View>
          ) : null}
        </View>

        {station.maxPowerKw !== null ? (
          <View
            style={[
              styles.row,
              styles.pill,
              styles.tight,
              { backgroundColor: withAlpha(t.colors.surface, 0.8) },
            ]}
          >
            <Zap
              color={t.colors.accentText}
              fill={t.colors.accentText}
              size={t.icon.meta}
              strokeWidth={t.icon.stroke}
            />
            <AppText variant="subhead" tabular>
              {station.maxPowerKw} kW
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={[styles.row, styles.middle]}>
        <View style={styles.grow}>
          <AppText variant="headline" numberOfLines={meta?.lastUsed ? 1 : 2}>
            {station.name}
          </AppText>
          {station.address ? (
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {station.address}
            </AppText>
          ) : null}
          {meta?.lastUsed ? (
            <View style={[styles.row, styles.lastUsed]}>
              <History
                color={t.colors.textTertiary}
                size={SMALL_ICON}
                strokeWidth={t.icon.stroke}
              />
              <AppText variant="caption" tone="tertiary" tabular numberOfLines={1}>
                {meta.lastUsed}
              </AppText>
            </View>
          ) : null}
        </View>
        <ChargerArt size={ART} />
      </View>

      <View style={[styles.row, styles.footer]}>
        <View style={styles.grow}>
          <StatRow stats={stats} />
        </View>

        <AppPressable
          onPress={() => onDirections(station)}
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={`${CARD_COPY.directions} ${station.name}`}
          style={[styles.row, styles.go, { backgroundColor: t.colors.textPrimary }]}
        >
          <Navigation color={t.colors.surface} size={t.icon.meta} strokeWidth={t.icon.stroke} />
          <AppText variant="subhead" style={{ color: t.colors.surface }}>
            {CARD_COPY.go}
          </AppText>
        </AppPressable>
      </View>
    </AppPressable>
  );
};

export default StationCard;

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    gap: space[3],
    padding: space[4],
    borderRadius: radius.sheet,
    borderWidth: layout.hairline,
  },
  pills: { gap: space[2] },
  pill: {
    height: PILL_HEIGHT,
    gap: space[2],
    paddingHorizontal: space[3],
    borderRadius: radius.pill,
  },
  tight: { gap: space[1] },
  status: { gap: space[1] + space.half },
  dot: { width: space[2], height: space[2], borderRadius: radius.pill },
  middle: { height: ART, gap: space[3] },
  lastUsed: { gap: space[1], marginTop: space[1] },
  footer: { height: layout.minTouch, gap: space[3] },
  go: {
    gap: space[2],
    height: layout.minTouch,
    paddingHorizontal: space[4],
    borderRadius: radius.pill,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  between: {
    justifyContent: 'space-between',
  },
  grow: {
    flex: 1,
  },
});
