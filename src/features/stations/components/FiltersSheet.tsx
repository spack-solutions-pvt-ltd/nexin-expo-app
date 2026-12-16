import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Check } from 'lucide-react-native';

import {
  AppButton,
  AppConnectorIcon,
  AppPressable,
  AppSegmentedControl,
  AppSheet,
  AppText,
  CONNECTOR_TYPES,
  type ConnectorType,
} from '@/shared/components';

import AccessBadge from './AccessBadge';

import { radius, space, useTheme } from '@/shared/theme';

import {
  ACCESS_OPTIONS,
  DEFAULT_FILTERS,
  FILTERS_COPY,
  POWER_OPTIONS_KW,
} from '../constants/stations.constants';
import type { StationFilters } from '../types/stations.types';

type FiltersSheetProps = {
  open: boolean;
  filters: StationFilters;
  onApply: (filters: StationFilters) => void;
  onClear: () => void;
  onClose: () => void;
};

// Connector glyph in a filter tile, and the tick badge on a selected one.
const GLYPH = 28;
const TICK = 16;
const TICK_ICON = 10;

const POWER_SEGMENTS = [
  { value: 'any', label: FILTERS_COPY.anyPower },
  ...POWER_OPTIONS_KW.map(kw => ({ value: String(kw), label: `${kw}+ kW` })),
];

const ACCESS_SEGMENTS = ACCESS_OPTIONS.map(option => ({
  ...option,
  icon: option.value === 'any' ? null : <AccessBadge access={option.value} compact />,
}));

const FiltersSheet = ({ open, filters, onApply, onClear, onClose }: FiltersSheetProps) => {
  const t = useTheme();
  const [draft, setDraft] = useState(filters);
  const [wasOpen, setWasOpen] = useState(open);

  // Start from the applied filters every time the sheet opens.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(filters);
  }

  const toggleConnector = (type: ConnectorType) => {
    const selected = draft.connectorTypes.includes(type);
    const connectorTypes = selected
      ? draft.connectorTypes.filter(item => item !== type)
      : [...draft.connectorTypes, type];
    setDraft({ ...draft, connectorTypes });
  };

  const onClearPress = () => {
    setDraft(DEFAULT_FILTERS);
    onClear();
  };

  return (
    <AppSheet open={open} onClose={onClose} title={FILTERS_COPY.title}>
      <View style={styles.section}>
        <AppText variant="subhead" tone="secondary">
          {FILTERS_COPY.minPower}
        </AppText>
        <AppSegmentedControl
          accessibilityLabel={FILTERS_COPY.minPower}
          segments={POWER_SEGMENTS}
          value={draft.minPowerKw ? String(draft.minPowerKw) : 'any'}
          onChange={value =>
            setDraft({ ...draft, minPowerKw: value === 'any' ? null : Number(value) })
          }
        />
      </View>

      <View style={styles.section}>
        <AppText variant="subhead" tone="secondary">
          {FILTERS_COPY.access}
        </AppText>
        <AppSegmentedControl
          accessibilityLabel={FILTERS_COPY.access}
          segments={ACCESS_SEGMENTS}
          value={draft.access}
          onChange={access => setDraft({ ...draft, access })}
        />
      </View>

      <View style={styles.section}>
        <AppText variant="subhead" tone="secondary">
          {FILTERS_COPY.connectors}
        </AppText>
        <View style={styles.grid}>
          {CONNECTOR_TYPES.map(type => {
            const selected = draft.connectorTypes.includes(type);
            return (
              <AppPressable
                key={type}
                onPress={() => toggleConnector(type)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={type}
                style={[
                  styles.connector,
                  {
                    borderColor: selected ? t.colors.accent : t.colors.border,
                    backgroundColor: t.colors.surface,
                  },
                ]}
              >
                <AppConnectorIcon type={type} size={GLYPH} />
                <AppText
                  variant="caption"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: selected ? t.colors.accentText : t.colors.textSecondary,
                    fontFamily: selected ? t.type.headline.fontFamily : undefined,
                  }}
                >
                  {type}
                </AppText>
                {selected ? (
                  <View style={[styles.tick, { backgroundColor: t.colors.accent }]}>
                    <Check size={TICK_ICON} color={t.colors.onAccent} strokeWidth={3} />
                  </View>
                ) : null}
              </AppPressable>
            );
          })}
        </View>
      </View>

      <View style={styles.actions}>
        <AppButton
          label={FILTERS_COPY.clear}
          variant="secondary"
          onPress={onClearPress}
          style={styles.grow}
        />
        <AppButton label={FILTERS_COPY.apply} onPress={() => onApply(draft)} style={styles.grow} />
      </View>
    </AppSheet>
  );
};

export default FiltersSheet;

const styles = StyleSheet.create({
  section: { gap: space[2] },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[2],
  },
  connector: {
    // Four to a row, each the same width.
    flexGrow: 1,
    flexBasis: '22%',
    paddingVertical: space[3],
    paddingHorizontal: space[1],
    alignItems: 'center',
    gap: space[1],
    borderWidth: 1,
    borderRadius: radius.control,
  },
  tick: {
    position: 'absolute',
    top: space[1],
    right: space[1],
    width: TICK,
    height: TICK,
    borderRadius: TICK / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: space[3],
  },
  grow: {
    flex: 1,
  },
});
