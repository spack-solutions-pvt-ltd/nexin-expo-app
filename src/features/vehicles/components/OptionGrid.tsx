import { StyleSheet, View } from 'react-native';

import { Check } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { radius, space, useTheme } from '@/shared/theme';

export type Option = {
  key: string;
  label: string;
  subtitle?: string;
  monogram?: boolean;
  selected: boolean;
};

type OptionGridProps = {
  options: Option[];
  onSelect: (key: string) => void;
};

// Cells with a monogram are taller so the letter tile fits above the label.
const CELL_HEIGHT = 64;
const CELL_HEIGHT_MONOGRAM = 84;
const RING = 1.5;
const MONOGRAM = 30;
const BADGE = 22;
const CHECK = 12;

// Flat cards: sunken at rest; tinted with an accent border and check when selected.
const OptionGrid = ({ options, onSelect }: OptionGridProps) => {
  const t = useTheme();
  const c = t.colors;

  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {options.map(o => (
        <AppPressable
          key={o.key}
          onPress={() => onSelect(o.key)}
          haptic="selection"
          accessibilityRole="radio"
          accessibilityState={{ selected: o.selected }}
          accessibilityLabel={o.subtitle ? `${o.label}, ${o.subtitle}` : o.label}
          style={[
            styles.cell,
            o.monogram ? styles.tallCell : styles.shortCell,
            {
              borderColor: o.selected ? c.accent : 'transparent',
              backgroundColor: o.selected ? c.accentSoft : c.surfaceSunken,
            },
          ]}
        >
          {o.monogram ? (
            <View style={[styles.monogram, { backgroundColor: o.selected ? c.accent : c.surface }]}>
              <AppText
                variant="subhead"
                style={{
                  fontFamily: t.type.headline.fontFamily,
                  color: o.selected ? c.onAccent : c.accentText,
                }}
              >
                {o.label.trim().charAt(0).toUpperCase()}
              </AppText>
            </View>
          ) : null}
          <View style={styles.tight}>
            <AppText
              variant="subhead"
              numberOfLines={2}
              style={[styles.label, { fontFamily: t.type.headline.fontFamily }]}
            >
              {o.label}
            </AppText>
            {o.subtitle ? (
              <AppText variant="caption" tone="secondary" numberOfLines={1}>
                {o.subtitle}
              </AppText>
            ) : null}
          </View>
          {o.selected ? (
            <View style={[styles.badge, { backgroundColor: c.accent }]}>
              <Check color={c.onAccent} size={CHECK} strokeWidth={3} />
            </View>
          ) : null}
        </AppPressable>
      ))}
    </View>
  );
};

export default OptionGrid;

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  cell: {
    width: '47%',
    flexGrow: 1,
    justifyContent: 'flex-start',
    padding: space[3],
    borderRadius: radius.card,
    borderWidth: RING,
    gap: space[2],
  },
  shortCell: { minHeight: CELL_HEIGHT },
  tallCell: { minHeight: CELL_HEIGHT_MONOGRAM },
  // Keeps the label clear of the check badge in the corner.
  label: { paddingRight: space[6] },
  monogram: {
    width: MONOGRAM,
    height: MONOGRAM,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
  },
  tight: { gap: space.half },
  badge: {
    position: 'absolute',
    width: BADGE,
    height: BADGE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    top: space[3],
    right: space[3],
  },
});
