import { StyleSheet, View } from 'react-native';

import { MapPinned } from 'lucide-react-native';

import { AppText } from '@/shared/components';

import { radius, space, useTheme } from '@/shared/theme';

import type { MapsSupport } from '@/core/maps';

import { MAP_COPY } from '../constants/stations.constants';

type MapUnavailableProps = {
  reason: Exclude<MapsSupport, 'ready'>;
};

const MapUnavailable = ({ reason }: MapUnavailableProps) => {
  const t = useTheme();

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: t.colors.surfaceSunken }]}
    >
      <View style={styles.copy}>
        <View style={[styles.icon, { backgroundColor: t.colors.accentSoft }]}>
          <MapPinned color={t.colors.accentText} size={t.icon.nav} strokeWidth={t.icon.stroke} />
        </View>
        <AppText variant="headline" align="center">
          {MAP_COPY.unavailableTitle}
        </AppText>
        <AppText variant="callout" tone="secondary" align="center">
          {reason === 'needs-key' ? MAP_COPY.unavailableKey : MAP_COPY.unavailableBuild}
        </AppText>
      </View>
    </View>
  );
};

export default MapUnavailable;

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[8],
  },
  icon: {
    width: space[12] + space[4],
    height: space[12] + space[4],
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
