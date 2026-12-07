import { StyleSheet, View } from 'react-native';

import { Clock, History, Navigation, Zap } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import ChargerArt from './ChargerArt';
import StatRow, { type Stat } from './StatRow';

import { useTheme, withAlpha, type Theme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatRate } from '@/shared/utils/money';

import { CARD_COPY, MAX_ETA_KM } from '../constants/stations.constants';
import { useStationMeta } from '../hooks/useStationMeta';
import type { NearbyStation } from '../types/stations.types';
import { formatDistance, formatEta } from '../utils/geo';
import { availabilityOf, pinColorKey, STATUS_LABEL } from '../utils/status';

type StationCardProps = {
  station: NearbyStation;
  selected: boolean;
  width: number;
  onPress: (stationId: string) => void;
  onDirections: (station: NearbyStation) => void;
};

const pillHeight = (t: Theme) => t.space[6] + t.space[1];
const artSize = (t: Theme) => t.space[12] + t.space[6];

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

// The carousel already scales the focused card up, so selection needs no border of its own.
const StationCard = ({ station, width, onPress, onDirections }: StationCardProps) => {
  const t = useTheme();
  const availability = availabilityOf(station);
  const stats = footerStats(station);
  const statusColor = t.colors.connector[pinColorKey(station.status)];
  const meta = useStationMeta(station);
  const iconSize = t.icon.meta - 4;

  const pill = {
    height: pillHeight(t),
    gap: t.space[2],
    paddingHorizontal: t.space[3],
    borderRadius: t.radius.pill,
  };

  return (
    <AppPressable
      onPress={() => onPress(station.id)}
      accessibilityRole="button"
      accessibilityLabel={`${station.name}, ${availability.label}`}
      style={[
        styles.card,
        {
          width,
          gap: t.space[3],
          padding: t.space[4],
          borderRadius: t.radius.sheet,
          borderWidth: t.layout.hairline,
          backgroundColor: t.colors.surfaceRaised,
          borderColor: t.colors.border,
        },
      ]}
    >
      <View style={[styles.row, styles.between]}>
        <View style={[styles.row, { gap: t.space[2] }]}>
          <View style={[styles.row, pill, { backgroundColor: t.colors.surface }]}>
            <View
              style={{
                width: t.space[2],
                height: t.space[2],
                borderRadius: t.radius.pill,
                backgroundColor: statusColor,
              }}
            />
            <AppText variant="caption">{STATUS_LABEL[station.status]}</AppText>
          </View>
          {meta?.open24x7 ? (
            <View
              style={[styles.row, pill, { gap: t.space[1], backgroundColor: t.colors.successSoft }]}
            >
              <Clock color={t.colors.successText} size={iconSize} strokeWidth={t.icon.stroke} />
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
              pill,
              { gap: t.space[1], backgroundColor: withAlpha(t.colors.surface, 0.8) },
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

      <View style={[styles.row, { height: artSize(t), gap: t.space[3] }]}>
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
            <View style={[styles.row, { gap: t.space[1], marginTop: t.space[1] }]}>
              <History color={t.colors.textTertiary} size={iconSize} strokeWidth={t.icon.stroke} />
              <AppText variant="caption" tone="tertiary" tabular numberOfLines={1}>
                {meta.lastUsed}
              </AppText>
            </View>
          ) : null}
        </View>
        <ChargerArt size={artSize(t)} glow={statusColor} />
      </View>

      <View style={[styles.row, { height: t.layout.minTouch, gap: t.space[3] }]}>
        <View style={styles.grow}>
          <StatRow stats={stats} />
        </View>

        <AppPressable
          onPress={() => onDirections(station)}
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={`${CARD_COPY.directions} ${station.name}`}
          style={[
            styles.row,
            {
              gap: t.space[2],
              height: t.layout.minTouch,
              paddingHorizontal: t.space[4],
              borderRadius: t.radius.pill,
              backgroundColor: t.colors.textPrimary,
            },
          ]}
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
