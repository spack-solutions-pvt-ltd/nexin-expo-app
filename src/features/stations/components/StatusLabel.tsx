import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';

import StatusDot from './StatusDot';

import { space, useTheme } from '@/shared/theme';

import type { ConnectorState } from '@brand/schema';

import { statusInk } from '../utils/connector';

type StatusLabelProps = {
  label: string;
  state: ConnectorState;
};

const StatusLabel = ({ label, state }: StatusLabelProps) => {
  const t = useTheme();
  const main = t.colors.status.connector[state].main;
  const ink = statusInk(state);
  // Charging text matches its dot.
  const color = ink === 'chargingText' ? main : t.colors[ink];

  return (
    <View style={styles.row}>
      <StatusDot color={main} glow live={state === 'charging'} />
      <AppText variant="caption" numberOfLines={1} style={[styles.shrink, { color }]}>
        {label}
      </AppText>
    </View>
  );
};

export default StatusLabel;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: space[2] + space.half,
  },
  shrink: {
    flexShrink: 1,
  },
});
