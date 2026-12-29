import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Check, Copy } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { chargerIdLabel, DETAILS_COPY } from '../constants/stations.constants';

type ChargerIdChipProps = {
  id: string;
  onCopy: () => void;
};

const COPIED_MS = 1500;

// The id printed on the unit, so a driver can quote it to support.
const ChargerIdChip = ({ id, onCopy }: ChargerIdChipProps) => {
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
      hitSlop={space[2]}
      style={[
        styles.chip,
        { borderColor: t.colors.border, backgroundColor: t.colors.surfaceSunken },
      ]}
    >
      <AppText
        variant="caption"
        tabular
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={[styles.shrink, { color: t.colors.textSecondary }]}
      >
        {id}
      </AppText>
      <Icon
        color={copied ? t.colors.successText : t.colors.textTertiary}
        size={space[3] + space.half}
        strokeWidth={2}
      />
    </AppPressable>
  );
};

export default ChargerIdChip;

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: space[1] + space.half,
    paddingLeft: space[2],
    paddingRight: space[2] - space.half,
    paddingVertical: space.half,
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
  },
  shrink: { flexShrink: 1 },
});
