import { createElement } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  Coffee,
  Gamepad2,
  Sofa,
  Sparkles,
  SquareParking,
  Toilet,
  UtensilsCrossed,
  Wifi,
  type LucideIcon,
} from 'lucide-react-native';

import { AppText } from '@/shared/components';

import { layout, radius, space, useTheme } from '@/shared/theme';

type AmenityChipProps = {
  label: string;
  withIcon?: boolean;
  // A square-ish tile with the icon over the label, for the Info tab's grid.
  tile?: boolean;
};

const ICON_BY_KEY: [RegExp, LucideIcon][] = [
  [/wi-?fi|internet/, Wifi],
  [/restaurant|food|dining/, UtensilsCrossed],
  [/cafe|coffee/, Coffee],
  [/rest ?room|toilet|washroom/, Toilet],
  [/parking/, SquareParking],
  [/play|game|kids/, Gamepad2],
  [/lounge|waiting|seating/, Sofa],
];

const iconFor = (label: string) =>
  ICON_BY_KEY.find(([pattern]) => pattern.test(label.toLowerCase()))?.[1] ?? Sparkles;

// White pill like the map card's pills; the Info tab's larger version carries an accent icon.
const AmenityChip = ({ label, withIcon, tile }: AmenityChipProps) => {
  const t = useTheme();

  if (tile) {
    return (
      <View
        style={[
          styles.tile,
          {
            borderColor: t.colors.border,
            backgroundColor: t.colors.surfaceRaised,
          },
        ]}
      >
        <View style={[styles.center, styles.tileIcon, { backgroundColor: t.colors.accentSoft }]}>
          {createElement(iconFor(label), {
            color: t.colors.accentText,
            size: t.icon.meta,
            strokeWidth: t.icon.stroke,
          })}
        </View>
        <AppText variant="caption" numberOfLines={2}>
          {label}
        </AppText>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.row,
        styles.chip,
        withIcon ? styles.chipIcon : styles.chipPlain,
        {
          borderColor: withIcon ? t.colors.border : t.colors.borderStrong,
          backgroundColor: withIcon ? t.colors.surfaceRaised : t.colors.surface,
        },
      ]}
    >
      {withIcon
        ? createElement(iconFor(label), {
            color: t.colors.accentText,
            size: t.icon.meta,
            strokeWidth: t.icon.stroke,
          })
        : null}
      <AppText variant="subhead">{label}</AppText>
    </View>
  );
};

export default AmenityChip;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    flex: 1,
    gap: space[2],
    padding: space[3],
    borderRadius: radius.control,
    borderWidth: layout.hairline,
  },
  tileIcon: { width: space[8], height: space[8], borderRadius: radius.pill },
  chip: { paddingHorizontal: space[3], borderRadius: radius.pill, borderWidth: layout.hairline },
  chipIcon: { gap: space[2], paddingVertical: space[1] + space.half },
  chipPlain: { gap: space[1] + space.half, paddingVertical: space[1] },
});
