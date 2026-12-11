import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CircleParking, type LucideIcon } from 'lucide-react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppSegmentedControl, AppSheet, type Segment } from '@/shared/components';

import StatusLegendItem from './StatusLegendItem';

import { space, useTheme, type Theme } from '@/shared/theme';

import {
  ACCESS_COPY,
  ACCESS_LEGEND,
  CONNECTOR_LEGEND,
  STATION_LEGEND,
  STATUS_INFO_COPY,
} from '../constants/stations.constants';
import { ACCESS_INK } from '../utils/access';
import { toConnectorStatus } from '../utils/connector';
import { pinColorKey, toStationStatus } from '../utils/status';

type StatusInfoSheetProps = {
  open: boolean;
  onClose: () => void;
};

type LegendTab = 'connector' | 'station' | 'type';

type LegendEntry = { label: string; description: string; color: string; icon?: LucideIcon };

const TABS: Segment<LegendTab>[] = [
  { value: 'connector', label: STATUS_INFO_COPY.connectors },
  { value: 'station', label: STATUS_INFO_COPY.stations },
  { value: 'type', label: STATUS_INFO_COPY.types },
];

// Each colour comes from the app's own mapper, so the guide always matches the map and cards.
const entriesFor = (tab: LegendTab, t: Theme): LegendEntry[] => {
  if (tab === 'connector') {
    return CONNECTOR_LEGEND.map(item => {
      const { state, label } = toConnectorStatus(item.status);
      return { label, description: item.description, color: t.colors.status.connector[state].main };
    });
  }

  if (tab === 'station') {
    return STATION_LEGEND.map(item => ({
      label: item.status,
      description: item.description,
      color:
        'caution' in item
          ? t.colors.caution
          : t.colors.connector[pinColorKey(toStationStatus(item.status))],
    }));
  }

  return (['public', 'private'] as const).map(access => ({
    label: ACCESS_COPY[access],
    description: ACCESS_LEGEND[access],
    color: t.colors[ACCESS_INK[access]],
    icon: CircleParking,
  }));
};

// What the colours on the map and cards mean, one group at a time so the sheet stays small.
const StatusInfoSheet = ({ open, onClose }: StatusInfoSheetProps) => {
  const t = useTheme();
  const [tab, setTab] = useState<LegendTab>('connector');

  return (
    <AppSheet open={open} onClose={onClose} title={STATUS_INFO_COPY.title}>
      <AppSegmentedControl
        accessibilityLabel={STATUS_INFO_COPY.title}
        segments={TABS}
        value={tab}
        onChange={setTab}
      />
      <Animated.View
        key={tab}
        entering={FadeIn.duration(t.motion.durationFast)}
        style={styles.grid}
      >
        {entriesFor(tab, t).map(entry => (
          <View key={entry.label} style={styles.cell}>
            <StatusLegendItem
              color={entry.color}
              label={entry.label}
              description={entry.description}
              icon={entry.icon}
            />
          </View>
        ))}
      </Animated.View>
    </AppSheet>
  );
};

export default StatusInfoSheet;

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -space[1] },
  cell: { width: '50%', padding: space[1] },
});
