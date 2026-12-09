import { StyleSheet, View } from 'react-native';

import { Check } from 'lucide-react-native';

import { AppText } from '@/shared/components';

import { radius, space, useTheme } from '@/shared/theme';

import { SETUP_STEPS } from '../constants/setup.constants';

// Profile · Vehicle · Permissions: done steps show a check, the current one is accent.
type SetupStepperProps = { current: number };

// Sized to the caption it replaces.
const CHECK = 14;

const SetupStepper = ({ current }: SetupStepperProps) => {
  const t = useTheme();
  const c = t.colors;

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`Step ${current} of ${SETUP_STEPS.length}, ${SETUP_STEPS[current - 1]}`}
    >
      {SETUP_STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <View key={label} style={styles.item}>
            <View
              style={[
                styles.track,
                {
                  backgroundColor: done || active ? c.accent : c.border,
                },
              ]}
            />
            <View style={styles.labelRow}>
              {done ? (
                <Check color={c.accentText} size={CHECK} strokeWidth={2.5} />
              ) : (
                <AppText variant="caption" tone={active ? 'accent' : 'tertiary'} tabular>
                  {n}
                </AppText>
              )}
              <AppText
                variant="caption"
                tone={active ? 'primary' : done ? 'secondary' : 'tertiary'}
                numberOfLines={1}
              >
                {label}
              </AppText>
            </View>
          </View>
        );
      })}
    </View>
  );
};

export default SetupStepper;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space[2] },
  item: { flex: 1, gap: space[2] },
  track: { height: space[1], borderRadius: radius.pill },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
});
