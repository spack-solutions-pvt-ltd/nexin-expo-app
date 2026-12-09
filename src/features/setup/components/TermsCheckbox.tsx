import { StyleSheet, View } from 'react-native';

import { Check } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { icon, layout, space, useTheme } from '@/shared/theme';

// The whole row toggles (the old app's 18 pt box alone was too small to hit).
type TermsCheckboxProps = {
  checked: boolean;
  onToggle: () => void;
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
};

const TermsCheckbox = ({ checked, onToggle, onOpenTerms, onOpenPrivacy }: TermsCheckboxProps) => {
  const t = useTheme();
  const c = t.colors;

  return (
    <AppPressable
      onPress={onToggle}
      haptic="selection"
      feedback="opacity"
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel="I accept the Terms & Conditions and Privacy Policy"
      style={styles.row}
    >
      <View
        style={[
          styles.box,
          {
            borderColor: checked ? c.accent : c.borderStrong,
            backgroundColor: checked ? c.accent : c.surface,
          },
        ]}
      >
        {checked ? <Check color={c.onAccent} size={icon.meta} strokeWidth={3} /> : null}
      </View>
      <AppText variant="callout" tone="secondary" style={styles.text}>
        I accept the <Link label="Terms & Conditions" onPress={onOpenTerms} /> and{' '}
        <Link label="Privacy Policy" onPress={onOpenPrivacy} />
      </AppText>
    </AppPressable>
  );
};

type LinkProps = { label: string; onPress: () => void };

const Link = ({ label, onPress }: LinkProps) => {
  return (
    <AppText
      variant="callout"
      tone="accent"
      style={styles.link}
      onPress={onPress}
      accessibilityRole="link"
    >
      {label}
    </AppText>
  );
};

export default TermsCheckbox;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: layout.minTouch },
  box: {
    width: space[6],
    height: space[6],
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    // A square checkbox corner, tighter than the control radius.
    borderRadius: 6,
  },
  text: { flex: 1 },
  link: { textDecorationLine: 'underline', fontWeight: '600' },
});
