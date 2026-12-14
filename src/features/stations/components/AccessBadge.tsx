import { StyleSheet, View } from 'react-native';

import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@/shared/components';

import { useTheme, withAlpha } from '@/shared/theme';

import { ACCESS_COPY, ACCESS_MARK } from '../constants/stations.constants';
import type { StationAccessType } from '../types/stations.types';

type AccessBadgeProps = {
  access: StationAccessType | null;
  // Smaller, to match the list cards' spec tokens.
  compact?: boolean;
  // Any other size, such as the status guide's.
  size?: number;
};

// Same height as the status chip beside it; compact matches the 20 pt spec tokens.
const SIZE = 28;
const COMPACT_SIZE = 20;
// A light sheen over the top half keeps the box from looking flat.
const SHEEN = 0.28;

// A white P on a filled box: green for Public, blue for Private.
const AccessBadge = ({ access, compact = false, size: sizeProp }: AccessBadgeProps) => {
  const t = useTheme();
  if (!access) return null;

  const size = sizeProp ?? (compact ? COMPACT_SIZE : SIZE);
  // 8 at 28 pt, 6 at 20 pt.
  const corner = Math.round(size / 3.5);
  const [from, to] =
    access === 'public'
      ? [t.colors.success, t.colors.successText]
      : [t.colors.accent, t.colors.accentPressed];
  const gradient = `access-${access}`;
  const sheen = `access-sheen-${access}`;

  return (
    <View
      accessible
      accessibilityLabel={ACCESS_COPY[access]}
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: corner,
          boxShadow: `0 2px 6px ${withAlpha(from, 0.35)}`,
        },
      ]}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
          <LinearGradient id={sheen} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={t.colors.onAccent} stopOpacity={SHEEN} />
            <Stop offset="0.5" stopColor={t.colors.onAccent} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width={size} height={size} rx={corner} fill={`url(#${gradient})`} />
        <Rect width={size} height={size} rx={corner} fill={`url(#${sheen})`} />
      </Svg>
      <AppText
        variant={size < SIZE ? 'caption' : 'subhead'}
        style={{ fontFamily: t.type.headline.fontFamily, color: t.colors.onAccent }}
      >
        {ACCESS_MARK}
      </AppText>
    </View>
  );
};

export default AccessBadge;

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
