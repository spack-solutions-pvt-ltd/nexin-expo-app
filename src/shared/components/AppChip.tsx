import { StyleSheet } from 'react-native';

import AppPressable from './AppPressable';
import AppText from './AppText';

import { layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

export type AppChipProps = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  count?: number;
  role?: 'button' | 'tab';
  accessibilityLabel?: string;
};

const AppChip = ({
  label,
  selected = false,
  onPress,
  count,
  role = 'button',
  accessibilityLabel,
}: AppChipProps) => {
  const t = useTheme();

  return (
    <AppPressable
      onPress={onPress}
      haptic={selected ? false : 'selection'}
      feedback="opacity"
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      hitSlop={{ top: space[1], bottom: space[1] }}
      style={[
        styles.chip,
        {
          borderColor: selected ? t.colors.textPrimary : t.colors.border,
          backgroundColor: selected ? t.colors.textPrimary : t.colors.surfaceRaised,
        },
      ]}
    >
      <AppText
        variant="caption"
        numberOfLines={1}
        style={{
          fontFamily: t.type.headline.fontFamily,
          color: selected ? t.colors.surface : t.colors.textPrimary,
        }}
      >
        {label}
      </AppText>
      {count ? (
        <AppText
          variant="caption"
          tabular
          style={{ color: selected ? withAlpha(t.colors.surface, 0.65) : t.colors.textTertiary }}
        >
          {count}
        </AppText>
      ) : null}
    </AppPressable>
  );
};

export default AppChip;

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1] + space.half,
    height: space[8] + space[1],
    paddingHorizontal: space[3] + space[1],
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
  },
});
