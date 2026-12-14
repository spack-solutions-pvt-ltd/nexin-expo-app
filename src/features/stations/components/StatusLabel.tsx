import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';

import StatusDot from './StatusDot';

import { space, useTheme } from '@/shared/theme';

import type { ConnectorState } from '@brand/schema';

import { alertOnCard, statusInk } from '../utils/connector';

type StatusLabelProps = {
  label: string;
  state: ConnectorState;
};

const StatusLabel = ({ label, state }: StatusLabelProps) => {
  const t = useTheme();
  const main = alertOnCard(state) ? t.colors.danger : t.colors.status.connector[state].main;

  return (
    <View style={styles.row}>
      <StatusDot color={main} />
      <AppText
        variant="caption"
        numberOfLines={1}
        style={[styles.shrink, { color: t.colors[statusInk(state)] }]}
      >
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
    gap: space[1] + space.half,
  },
  shrink: {
    flexShrink: 1,
  },
});
