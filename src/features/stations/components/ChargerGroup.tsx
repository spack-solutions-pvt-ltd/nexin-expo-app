import { StyleSheet, View } from 'react-native';

import { EvCharger } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppStatusDot, AppText } from '@/shared/components';

import ConnectorRow from './ConnectorRow';
import CopyIdButton from './CopyIdButton';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

import { freeBadge } from '../constants/stations.constants';
import type { Charger, Connector } from '../types/stations.types';
import { chargerSpecs, freeConnectors } from '../utils/connector';

type ChargerGroupProps = {
  charger: Charger;
  index: number;
  onConnectorPress: (charger: Charger, connector: Connector) => void;
  onCopyId: (charger: Charger) => void;
};

const ChargerGroup = ({ charger, index, onConnectorPress, onCopyId }: ChargerGroupProps) => {
  const t = useTheme();
  const free = freeConnectors(charger);
  const total = charger.connectors.length;
  const specs = chargerSpecs(charger);

  return (
    <Animated.View
      entering={riseIn(index + 1)}
      style={[
        styles.card,
        { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      <View style={[styles.header, { borderBottomColor: t.colors.border }]}>
        <View style={styles.row}>
          <View style={[styles.tile, { backgroundColor: t.colors.accentSoft }]}>
            <EvCharger
              color={t.colors.accentText}
              size={t.icon.control}
              strokeWidth={t.icon.stroke}
            />
          </View>
          <View style={styles.titles}>
            <View style={styles.nameRow}>
              <AppText
                variant="subhead"
                tabular
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                accessibilityRole="header"
                style={[styles.shrink, { fontFamily: t.type.headline.fontFamily }]}
              >
                {charger.chargerId}
              </AppText>
              <CopyIdButton id={charger.chargerId} onCopy={() => onCopyId(charger)} />
            </View>
            {specs ? (
              <AppText variant="caption" tone="secondary" tabular numberOfLines={1}>
                {specs}
              </AppText>
            ) : null}
          </View>
          {total ? (
            <View
              style={[
                styles.free,
                { backgroundColor: free ? t.colors.successSoft : t.colors.surfaceSunken },
              ]}
            >
              <AppStatusDot
                color={free ? t.colors.success : t.colors.textTertiary}
                size={space[1] + space.half}
              />
              <AppText
                variant="caption"
                tabular
                style={{
                  fontFamily: t.type.headline.fontFamily,
                  color: free ? t.colors.successText : t.colors.textTertiary,
                }}
              >
                {freeBadge(free, total)}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.connectors}>
        {charger.connectors.map((connector, position) => (
          <View key={connector.id}>
            {position ? (
              <View style={[styles.divider, { backgroundColor: t.colors.border }]} />
            ) : null}
            <ConnectorRow charger={charger} connector={connector} onPress={onConnectorPress} />
          </View>
        ))}
      </View>
    </Animated.View>
  );
};

export default ChargerGroup;

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: space[4],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
  },
  header: {
    gap: space[3],
    paddingVertical: space[4],
    borderBottomWidth: layout.hairline,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  tile: {
    width: space[10],
    height: space[10],
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: { flex: 1, gap: space[1] },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space[1] + space.half },
  shrink: { flexShrink: 1 },
  free: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1] + space.half,
    paddingHorizontal: space[2] + space.half,
    paddingVertical: space[1],
    borderRadius: radius.pill,
  },
  connectors: { paddingVertical: space[1] },
  divider: {
    height: layout.hairline,
    marginLeft: space[10] + space[3],
  },
});
