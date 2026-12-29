import { StyleSheet, View } from 'react-native';

import { AppConnectorIcon, AppPressable, AppText } from '@/shared/components';

import StatusLabel from './StatusLabel';

import { radius, space, useTheme, withAlpha } from '@/shared/theme';

import { connectorTitle, DETAILS_COPY } from '../constants/stations.constants';
import type { Charger, Connector } from '../types/stations.types';
import { batteryPercent, canStartCharging, chargingProgress } from '../utils/connector';

type ConnectorRowProps = {
  charger: Charger;
  connector: Connector;
  onPress: (charger: Charger, connector: Connector) => void;
};

const SOFT = 0.12;

const ConnectorRow = ({ charger, connector, onPress }: ConnectorRowProps) => {
  const t = useTheme();
  const startable = canStartCharging(connector.state);
  const charging = connector.state === 'charging';
  const type = connector.portType ?? DETAILS_COPY.unknownType;
  const main = t.colors.status.connector[connector.state].main;
  const battery = batteryPercent(connector);
  const progress = chargingProgress(connector) ?? connectorTitle(connector.connectorId);

  return (
    <AppPressable
      onPress={() => onPress(charger, connector)}
      feedback="opacity"
      accessibilityRole="button"
      accessibilityLabel={`${connectorTitle(connector.connectorId)}, ${type}, ${connector.label}`}
      accessibilityState={{ disabled: !startable }}
      style={styles.row}
    >
      <View style={[styles.plug, { backgroundColor: withAlpha(main, SOFT) }]}>
        <AppConnectorIcon type={type} size={space[6]} available={startable || charging} />
      </View>

      <View style={styles.text}>
        <AppText
          variant="subhead"
          numberOfLines={1}
          style={[
            { fontFamily: t.type.headline.fontFamily },
            startable || charging ? undefined : { color: t.colors.textSecondary },
          ]}
        >
          {type}
        </AppText>
        <AppText variant="caption" tone="tertiary" tabular numberOfLines={1}>
          {battery ? (
            <AppText variant="caption" tabular style={{ color: t.colors.chargingText }}>
              {battery}
            </AppText>
          ) : null}
          {battery ? progress.slice(battery.length) : progress}
        </AppText>
      </View>

      <StatusLabel label={connector.label} state={connector.state} />
    </AppPressable>
  );
};

export default ConnectorRow;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingVertical: space[2] + space.half,
  },
  plug: {
    width: space[10],
    height: space[10],
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: space.half },
});
