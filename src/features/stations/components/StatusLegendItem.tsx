import { StyleSheet, View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@/shared/components';

import { radius, space, useTheme, withAlpha } from '@/shared/theme';

type StatusLegendItemProps = {
  color: string;
  label: string;
  description: string;
  // An icon instead of the dot (station type uses the circled P).
  icon?: LucideIcon;
};

const DOT = 8;
const ICON = 14;
const GLOW = 0.55;
const EDGE = 0.28;
// A soft wash of the status colour, strongest at the dot's corner.
const TINT_FROM = 0.16;
const TINT_TO = 0.03;

// One status as a small tile on a wash of its colour: a glowing dot, its name and meaning.
const StatusLegendItem = ({ color, label, description, icon: Icon }: StatusLegendItemProps) => {
  const t = useTheme();
  const id = `legend-${label.replace(/\W/g, '')}`;

  return (
    <View
      accessible
      accessibilityLabel={`${label}. ${description}`}
      style={[
        styles.tile,
        { backgroundColor: t.colors.surfaceRaised, borderColor: withAlpha(color, EDGE) },
      ]}
    >
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={TINT_FROM} />
            <Stop offset="1" stopColor={color} stopOpacity={TINT_TO} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      <View style={styles.head}>
        {Icon ? (
          <Icon color={color} size={ICON} strokeWidth={t.icon.stroke} />
        ) : (
          <View
            style={[
              styles.dot,
              { backgroundColor: color, boxShadow: `0 0 6px ${withAlpha(color, GLOW)}` },
            ]}
          />
        )}
        <AppText
          variant="caption"
          numberOfLines={1}
          style={[styles.label, { fontFamily: t.type.headline.fontFamily }]}
        >
          {label}
        </AppText>
      </View>
      <AppText variant="caption" tone="tertiary" numberOfLines={1}>
        {description}
      </AppText>
    </View>
  );
};

export default StatusLegendItem;

const styles = StyleSheet.create({
  tile: {
    gap: space.half,
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: radius.control,
    borderWidth: 1,
    overflow: 'hidden',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  dot: { width: DOT, height: DOT, borderRadius: radius.pill },
  label: { flexShrink: 1 },
});
