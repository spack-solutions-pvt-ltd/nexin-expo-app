import { StyleSheet, View } from 'react-native';

import AppPressable from './AppPressable';
import AppText from './AppText';

import { layout, radius, space, useTheme } from '@/shared/theme';

export type QuickPick<T extends string | number> = {
  value: T;
  label: string;
  accessibilityLabel?: string;
};

export type AppQuickPicksProps<T extends string | number> = {
  options: QuickPick<T>[];
  selected: T | null;
  onPick: (value: T) => void;
  look?: 'sunken' | 'outline';
  compact?: boolean;
};

const AppQuickPicks = <T extends string | number>({
  options,
  selected,
  onPick,
  look = 'sunken',
  compact = false,
}: AppQuickPicksProps<T>) => {
  const t = useTheme();
  const rest =
    look === 'outline'
      ? { backgroundColor: t.colors.surfaceRaised, borderColor: t.colors.borderStrong }
      : { backgroundColor: t.colors.surfaceSunken, borderColor: t.colors.surfaceSunken };

  return (
    <View style={styles.wrap}>
      {options.map(option => {
        const on = option.value === selected;
        return (
          <AppPressable
            key={String(option.value)}
            onPress={() => onPick(option.value)}
            haptic="selection"
            accessibilityRole="button"
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityState={{ selected: on }}
            style={[
              styles.pick,
              compact ? styles.compact : styles.regular,
              on
                ? { backgroundColor: t.colors.textPrimary, borderColor: t.colors.textPrimary }
                : rest,
            ]}
          >
            <AppText
              variant={compact ? 'caption' : 'subhead'}
              tabular
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                fontFamily: t.type.headline.fontFamily,
                color: on ? t.colors.surface : t.colors.textPrimary,
              }}
            >
              {option.label}
            </AppText>
          </AppPressable>
        );
      })}
    </View>
  );
};

export default AppQuickPicks;

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: space[2],
  },
  pick: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    alignItems: 'center',
    paddingHorizontal: space[1],
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
  },
  compact: { paddingVertical: space[1] + space.half },
  regular: { paddingVertical: space[2] },
});
