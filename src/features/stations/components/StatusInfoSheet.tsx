import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, { FadeIn } from 'react-native-reanimated';

import { AppSegmentedControl, AppSheet, type Segment } from '@/shared/components';

import AccessLegendItem from './AccessLegendItem';
import LegendRow from './LegendRow';
import StatusLegendItem from './StatusLegendItem';

import { space, useTheme, type Theme } from '@/shared/theme';

import {
  CONNECTOR_LEGEND,
  COUNT_LEGEND,
  STATION_LEGEND,
  STATUS_INFO_COPY,
} from '../constants/stations.constants';
import { toConnectorStatus } from '../utils/connector';
import { stationInk, toStationStatus } from '../utils/status';

type StatusInfoSheetProps = {
  open: boolean;
  onClose: () => void;
};

type LegendTab = 'connector' | 'station' | 'type';

type LegendEntry = { label: string; description: string; color: string; tint?: string };

const TABS: Segment<LegendTab>[] = [
  { value: 'connector', label: STATUS_INFO_COPY.connectors },
  { value: 'station', label: STATUS_INFO_COPY.stations },
  { value: 'type', label: STATUS_INFO_COPY.types },
];

// Each colour comes from the app's own mapper, so the guide always matches the map and cards.
const connectorEntries = (t: Theme): LegendEntry[] =>
  CONNECTOR_LEGEND.map(item => {
    const { state, label } = toConnectorStatus(item.status);
    const { main, tint } = t.colors.status.connector[state];
    return { label, description: item.description, color: main, tint };
  });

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
        {tab === 'type'
          ? (['public', 'private'] as const).map(access => (
              <View key={access} style={[styles.cell, styles.full]}>
                <AccessLegendItem access={access} />
              </View>
            ))
          : null}
        {/* Station statuses are text only, coloured by status. */}
        {tab === 'station'
          ? STATION_LEGEND.map(item => (
              <View key={item.status} style={styles.cell}>
                <LegendRow
                  title={item.status}
                  body={item.description}
                  titleColor={t.colors[stationInk(toStationStatus(item.status))]}
                />
              </View>
            ))
          : null}
        {tab === 'station'
          ? COUNT_LEGEND.map(item => (
              <View key={item.description} style={styles.cell}>
                <LegendRow
                  title={item.title}
                  body={item.description}
                  titleColor={item.tone === 'free' ? t.colors.successText : t.colors.textSecondary}
                />
              </View>
            ))
          : null}
        {tab === 'connector'
          ? connectorEntries(t).map(entry => (
              <View key={entry.label} style={styles.cell}>
                <StatusLegendItem
                  color={entry.color}
                  label={entry.label}
                  description={entry.description}
                  tint={entry.tint}
                />
              </View>
            ))
          : null}
      </Animated.View>
    </AppSheet>
  );
};

export default StatusInfoSheet;

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -space[1] },
  cell: { width: '50%', padding: space[1] },
  // The Type tab has only two entries, so each takes a full row.
  full: { width: '100%' },
});
