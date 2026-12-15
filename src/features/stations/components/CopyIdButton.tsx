import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Check, Copy } from 'lucide-react-native';

import { AppPressable } from '@/shared/components';

import { icon, radius, space, useTheme } from '@/shared/theme';

import { chargerIdLabel, DETAILS_COPY } from '../constants/stations.constants';

type CopyIdButtonProps = {
  id: string;
  onCopy: () => void;
};

const COPIED_MS = 1500;
// Small beside the id; hitSlop keeps the touch target at 44.
const SIZE = space[5] + space.half;
const ICON = icon.meta - 4;

// Copies the id printed on the unit, so a driver can quote it to support.
const CopyIdButton = ({ id, onCopy }: CopyIdButtonProps) => {
  const t = useTheme();
  const [copied, setCopied] = useState(false);
  const Icon = copied ? Check : Copy;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const onPress = () => {
    onCopy();
    setCopied(true);
  };

  return (
    <AppPressable
      onPress={onPress}
      feedback="opacity"
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={chargerIdLabel(id)}
      accessibilityHint={DETAILS_COPY.copyChargerIdHint}
      hitSlop={(t.layout.minTouch - SIZE) / 2}
      style={[
        styles.button,
        { backgroundColor: copied ? t.colors.successSoft : t.colors.surfaceSunken },
      ]}
    >
      <Icon
        color={copied ? t.colors.successText : t.colors.textSecondary}
        size={ICON}
        strokeWidth={t.icon.stroke}
      />
    </AppPressable>
  );
};

export default CopyIdButton;

const styles = StyleSheet.create({
  button: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
});
