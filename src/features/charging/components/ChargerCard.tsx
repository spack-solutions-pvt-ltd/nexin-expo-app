import { StyleSheet, View } from 'react-native';

import { Gauge, PlugZap, Tag, Zap } from 'lucide-react-native';

import { AppConnectorIcon, AppStatusDot, AppText } from '@/shared/components';

import { CONNECTOR_MEANING, isOutOfService, statusInk } from '@/features/stations';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { formatRate } from '@/shared/utils/money';

import { CHARGING_COPY } from '../constants/charging.constants';
import type { ChargerSummary } from '../types/charging.types';

type ChargerCardProps = {
  charger: ChargerSummary;
  startable: boolean;
};

// Spec icons sit inline with caption text.
const CELL_ICON = 14;
const PLUG_ICON = 14;

const ChargerCard = ({ charger, startable }: ChargerCardProps) => {
  const t = useTheme();
  const strong = t.colors.textPrimary;
  const muted = t.colors.textSecondary;
  const status = t.colors.status.connector[charger.connectorState].main;
  // Status colours are too light for text on white.
  const ink = t.colors[statusInk(charger.connectorState)];
  const down = isOutOfService(charger.connectorState);
  const iconProps = { color: t.colors.accentText, size: CELL_ICON, strokeWidth: 2 };
  const cells = [
    { label: CHARGING_COPY.type, value: charger.powerType, icon: <Zap {...iconProps} /> },
    {
      label: CHARGING_COPY.power,
      value: charger.capacityKw !== null ? `${charger.capacityKw} kW` : null,
      icon: <Gauge {...iconProps} />,
    },
    {
      label: CHARGING_COPY.plug,
      value: charger.portType,
      icon: <AppConnectorIcon type={charger.portType ?? ''} size={PLUG_ICON} available />,
    },
    {
      label: CHARGING_COPY.rate,
      value: charger.ratePaise ? formatRate(charger.ratePaise) : null,
      icon: <Tag {...iconProps} />,
    },
  ];

  return (
    <View
      style={[
        styles.card,
        { borderColor: t.colors.borderStrong, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      <View style={styles.top}>
        <View style={[styles.grow, styles.titles]}>
          <AppText variant="headline" numberOfLines={2} style={{ color: strong }}>
            {charger.stationName || charger.chargerId}
          </AppText>
          <AppText variant="caption" numberOfLines={1} style={{ color: muted }}>
            {[
              charger.stationName ? charger.chargerId : null,
              CHARGING_COPY.connector(charger.connectorId),
            ]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
        </View>
        <View
          accessible
          accessibilityLabel={charger.connectorLabel}
          style={[styles.row, styles.status]}
        >
          <AppStatusDot color={status} />
          <AppText
            variant="caption"
            numberOfLines={1}
            style={{ color: ink, fontFamily: t.type.headline.fontFamily }}
          >
            {charger.connectorLabel}
          </AppText>
        </View>
      </View>

      <View style={[styles.row, styles.gap]}>
        {cells.map(cell => (
          <View
            key={cell.label}
            accessible
            accessibilityLabel={`${cell.label}, ${cell.value ?? '–'}`}
            style={[styles.grow, styles.cell, { backgroundColor: t.colors.surfaceSunken }]}
          >
            <View style={[styles.row, styles.tightRow]}>
              {cell.icon}
              <AppText variant="caption" tone="tertiary" numberOfLines={1}>
                {cell.label}
              </AppText>
            </View>
            <AppText
              variant="caption"
              tabular
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ color: strong, fontFamily: t.type.headline.fontFamily }}
            >
              {cell.value ?? '–'}
            </AppText>
          </View>
        ))}
      </View>

      <View style={[styles.row, styles.gap]}>
        <PlugZap
          color={
            startable ? t.colors.accentText : down ? t.colors.dangerText : t.colors.warningText
          }
          size={icon.meta - 2}
          strokeWidth={icon.stroke}
        />
        <AppText variant="caption" numberOfLines={2} style={[styles.grow, { color: muted }]}>
          {startable ? CHARGING_COPY.ready : CONNECTOR_MEANING[charger.connectorState]}
        </AppText>
      </View>
    </View>
  );
};

export default ChargerCard;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[3],
  },
  card: {
    gap: space[3],
    padding: space[4],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
  },
  titles: { gap: space.half },
  status: { gap: space[1] + space.half },
  gap: { gap: space[2] },
  cell: {
    gap: space[1],
    paddingHorizontal: space[2] + space.half,
    paddingVertical: space[2] + space.half,
    borderRadius: radius.control - space[1],
  },
  tightRow: { gap: space[1] },
  grow: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
