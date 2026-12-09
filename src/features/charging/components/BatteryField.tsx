import { StyleSheet, View } from 'react-native';

import { AppQuickPicks, AppRangeSlider, AppText } from '@/shared/components';

import { radius, space, useTheme, withAlpha } from '@/shared/theme';

import {
  BATTERY_MAX,
  BATTERY_STEP,
  BATTERY_TARGETS,
  CHARGING_COPY,
} from '../constants/charging.constants';
import type { BatteryRange } from '../types/charging.types';

type BatteryFieldProps = {
  range: BatteryRange;
  onChange: (range: BatteryRange) => void;
  onPickTarget: (end: number) => void;
  enabled: boolean;
};

const percent = (n: number) => `${n}%`;

const BatteryField = ({ range, onChange, onPickTarget, enabled }: BatteryFieldProps) => {
  const t = useTheme();

  if (!enabled) {
    return (
      <AppText variant="caption" tone="secondary" style={styles.hint}>
        {CHARGING_COPY.batteryNeedsVehicle}
      </AppText>
    );
  }

  return (
    <View style={styles.body}>
      <View style={[styles.row, styles.gap]}>
        <View style={styles.grow}>
          <AppText variant="caption" tone="secondary">
            {CHARGING_COPY.current}
          </AppText>
          <AppText variant="title3" tabular>
            {percent(range.start)}
          </AppText>
        </View>
        <View style={[styles.gain, { backgroundColor: withAlpha(t.colors.success, 0.12) }]}>
          <AppText
            variant="caption"
            tabular
            style={{ color: t.colors.successText, fontFamily: t.type.headline.fontFamily }}
          >
            +{percent(range.end - range.start)}
          </AppText>
        </View>
        <View style={[styles.grow, styles.end]}>
          <AppText variant="caption" tone="secondary">
            {CHARGING_COPY.target}
          </AppText>
          <AppText variant="title3" tabular>
            {percent(range.end)}
          </AppText>
        </View>
      </View>

      <AppRangeSlider
        value={range}
        onChange={onChange}
        max={BATTERY_MAX}
        step={BATTERY_STEP}
        accessibilityLabel={CHARGING_COPY.batteryLabel}
        startLabel={CHARGING_COPY.current}
        endLabel={CHARGING_COPY.target}
        format={percent}
      />

      <View style={styles.gap}>
        <AppText variant="caption" tone="secondary">
          {CHARGING_COPY.quickTarget}
        </AppText>
        <AppQuickPicks
          options={BATTERY_TARGETS.map(value => ({
            value,
            label: percent(value),
            accessibilityLabel: `${CHARGING_COPY.target} ${percent(value)}`,
          }))}
          selected={range.end}
          onPick={onPickTarget}
        />
      </View>
    </View>
  );
};

export default BatteryField;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grow: {
    flex: 1,
  },
  end: {
    alignItems: 'flex-end',
  },
  hint: { paddingVertical: space[2] },
  body: { gap: space[3] },
  gap: { gap: space[2] },
  gain: {
    paddingHorizontal: space[2] + space.half,
    paddingVertical: space.half,
    borderRadius: radius.pill,
  },
});
