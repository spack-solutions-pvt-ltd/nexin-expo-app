import { StyleSheet, View } from 'react-native';

import { CircleParking } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@/shared/components';

import { icon, radius, space, useTheme, withAlpha } from '@/shared/theme';

import { ACCESS_COPY } from '../constants/stations.constants';
import type { StationAccessType } from '../types/stations.types';
import { ACCESS_INK } from '../utils/access';

type AccessBadgeProps = {
  access: StationAccessType | null;
  // Smaller, for the compact list cards.
  compact?: boolean;
};

// Matches the spec tokens' height so it sits in the same row.
const HEIGHT = space[5];
const COMPACT_HEIGHT = space[4] + space[1];
const BADGE_ICON = icon.meta - 4;
const BORDER = 1;
// The tint fades left to right, strong enough to tell the two types apart at a glance.
const TINT_FROM = 0.24;
const TINT_TO = 0.06;
const EDGE = 0.32;

// A soft gradient pill in the theme's colours: green for Public, blue for Private.
const AccessBadge = ({ access, compact = false }: AccessBadgeProps) => {
  const t = useTheme();
  if (!access) return null;

  const ink = t.colors[ACCESS_INK[access]];
  const id = `access-${access}`;

  return (
    <View
      accessibilityLabel={ACCESS_COPY[access]}
      style={[
        styles.badge,
        { height: compact ? COMPACT_HEIGHT : HEIGHT, borderColor: withAlpha(ink, EDGE) },
      ]}
    >
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={ink} stopOpacity={TINT_FROM} />
            <Stop offset="1" stopColor={ink} stopOpacity={TINT_TO} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      <CircleParking color={ink} size={BADGE_ICON} strokeWidth={t.icon.stroke} />
      <AppText variant="caption" style={{ fontFamily: t.type.headline.fontFamily, color: ink }}>
        {ACCESS_COPY[access]}
      </AppText>
    </View>
  );
};

export default AccessBadge;

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.half + 1,
    paddingHorizontal: space[2],
    borderRadius: radius.pill,
    borderWidth: BORDER,
    overflow: 'hidden',
  },
});
