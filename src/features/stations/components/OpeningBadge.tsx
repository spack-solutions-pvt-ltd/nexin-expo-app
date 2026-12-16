import { StyleSheet, View } from 'react-native';

import { Clock } from 'lucide-react-native';

import { AppText } from '@/shared/components';

import { icon, radius, space, useTheme } from '@/shared/theme';

import { OPENING_COPY } from '../constants/stations.constants';
import { useOpeningStatus } from '../hooks/useOpeningStatus';
import type { NearbyStation } from '../types/stations.types';

type OpeningBadgeProps = {
  station: Pick<NearbyStation, 'openingHours' | 'open24x7'>;
};

const MARK = icon.meta - 4;

// "24/7 Open", "Open now" or "Closed now" on a station card; nothing when the hours are unknown.
const OpeningBadge = ({ station }: OpeningBadgeProps) => {
  const t = useTheme();
  const opening = useOpeningStatus(station.openingHours);
  const state = opening?.status.state ?? (station.open24x7 ? 'open24' : null);
  if (!state) return null;

  const open = state !== 'closed';
  const ink = open ? t.colors.successText : t.colors.dangerText;
  const label = {
    open24: OPENING_COPY.open24,
    open: OPENING_COPY.open,
    closed: OPENING_COPY.closedNow,
  }[state];

  return (
    <View
      style={[styles.badge, { backgroundColor: open ? t.colors.successSoft : t.colors.dangerSoft }]}
    >
      <Clock color={ink} size={MARK} strokeWidth={t.icon.stroke} />
      <AppText variant="caption" style={{ color: ink, fontFamily: t.type.headline.fontFamily }}>
        {label}
      </AppText>
    </View>
  );
};

export default OpeningBadge;

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.half,
    height: space[5],
    paddingHorizontal: space[2],
    borderRadius: radius.pill,
  },
});
