import { StyleSheet, View } from 'react-native';

import { History } from 'lucide-react-native';

import { AppChevron, AppGlass, AppPressable, AppText } from '@/shared/components';

import AccessBadge from './AccessBadge';
import ChargerArt from './ChargerArt';
import DistanceBadge from './DistanceBadge';
import OpeningBadge from './OpeningBadge';

import { icon, radius, space, useTheme } from '@/shared/theme';

import { LIST_COPY } from '../constants/stations.constants';
import { useStationMeta } from '../hooks/useStationMeta';
import type { NearbyStation } from '../types/stations.types';
import { availabilityOf, isEngaged, STATUS_LABEL, stationColors } from '../utils/status';

type StationCardProps = {
  station: NearbyStation;
  selected: boolean;
  width: number;
  onPress: (stationId: string) => void;
};

const TILE = space[12];
const SMALL_ICON = icon.meta - 4;

// The carousel scales the focused card up, so selection needs no border.
const StationCard = ({ station, width, onPress }: StationCardProps) => {
  const t = useTheme();
  const availability = availabilityOf(station);
  const engaged = isEngaged(station);
  const status = stationColors(station.status, t.colors);
  const meta = useStationMeta(station);

  return (
    <AppGlass radius={radius.card} style={{ width }}>
      <AppPressable
        onPress={() => onPress(station.id)}
        accessibilityRole="button"
        accessibilityLabel={`${station.name}, ${availability.label}`}
        style={styles.card}
      >
        <View style={[styles.row, styles.head]}>
          <AppText
            variant="subhead"
            numberOfLines={1}
            style={[styles.grow, { fontFamily: t.type.headline.fontFamily }]}
          >
            {station.name}
          </AppText>
          {station.distanceKm !== null ? <DistanceBadge km={station.distanceKm} /> : null}
        </View>

        <View style={[styles.row, styles.body]}>
          <View style={[styles.grow, styles.info]}>
            {station.address ? (
              <AppText variant="caption" tone="secondary" numberOfLines={1}>
                {station.address}
              </AppText>
            ) : null}

            <View style={[styles.row, styles.pills]}>
              <AppText
                variant="caption"
                style={[
                  styles.status,
                  {
                    fontFamily: t.type.headline.fontFamily,
                    color: engaged ? t.colors.accentText : status.ink,
                  },
                ]}
              >
                {engaged ? LIST_COPY.engaged : STATUS_LABEL[station.status]}
              </AppText>
              <AccessBadge access={station.access} compact />
              <OpeningBadge station={station} />
            </View>

            {meta?.lastUsed ? (
              <View style={[styles.row, styles.tight]}>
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

          <ChargerArt size={TILE} />
          <AppChevron />
        </View>
      </AppPressable>
    </AppGlass>
  );
};

export default StationCard;

const styles = StyleSheet.create({
  card: {
    gap: space[2],
    padding: space[3],
  },
  head: { gap: space[2] },
  body: { minHeight: TILE, gap: space[3] },
  info: { gap: space[1] + space.half },
  pills: { gap: space[1] + space.half },
  tight: { gap: space[1] },
  status: { marginRight: space[1] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grow: {
    flex: 1,
  },
});
