import { StyleSheet, View } from 'react-native';

import { ChevronRight } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { radius, space, useTheme } from '@/shared/theme';

import type { VehicleWizard } from '../hooks/useVehicleWizard';

type VehicleTrailProps = {
  wizard: VehicleWizard;
};

// Picks from earlier steps; tapping one goes back to that step.
// Smaller than the meta size so it sits quietly between the chips.
const CHEVRON = 14;

const VehicleTrail = ({ wizard }: VehicleTrailProps) => {
  const t = useTheme();
  if (wizard.trail.length === 0) return null;

  return (
    <View style={styles.trail}>
      {wizard.trail.map((item, i) => (
        <View key={item.index} style={styles.step}>
          {i > 0 ? (
            <ChevronRight color={t.colors.textTertiary} size={CHEVRON} strokeWidth={2} />
          ) : null}
          <AppPressable
            onPress={() => wizard.goTo(item.index)}
            haptic="selection"
            feedback="opacity"
            accessibilityRole="button"
            accessibilityLabel={`Change ${item.label}`}
            style={[styles.chip, { backgroundColor: t.colors.accentSoft }]}
          >
            <AppText variant="subhead" tone="accent" numberOfLines={1}>
              {item.label}
            </AppText>
          </AppPressable>
        </View>
      ))}
    </View>
  );
};

export default VehicleTrail;

const styles = StyleSheet.create({
  trail: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[1] },
  step: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  chip: {
    paddingHorizontal: space[3],
    height: space[8],
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
});
