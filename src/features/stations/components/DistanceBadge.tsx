import { useId, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { MapPin } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

import { brand } from '@/core/config';

import { formatDistance } from '../utils/geo';

type DistanceBadgeProps = {
  km: number;
};

type Size = { width: number; height: number };

// Same height as the access badge beside it.
const HEIGHT = space[5];
const PIN_ICON = icon.meta - 4;
// How much primary sits at the badge's left end before it fades to white.
const TINT = 0.24;
const EDGE = 0.3;

// The distance on a primary-to-white gradient, in the brand's text colour so it reads end to end.
const DistanceBadge = ({ km }: DistanceBadgeProps) => {
  const t = useTheme();
  // useId has characters (":", "«") that break an SVG url(#id) reference.
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [size, setSize] = useState<Size | null>(null);
  const ink = t.colors.accentText;
  const fillId = `distance-fill-${id}`;

  // The SVG needs real numbers: percentages draw wrong inside a content-sized view.
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (size?.width === width && size.height === height) return;
    setSize({ width, height });
  };

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.badge,
        {
          // White under the gradient, and shown alone until it is drawn.
          backgroundColor: t.colors.surface,
          borderColor: withAlpha(t.colors.accent, EDGE),
        },
      ]}
    >
      {size ? (
        <Svg
          width={size.width}
          height={size.height}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id={fillId} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={t.colors.accent} stopOpacity={TINT} />
              <Stop offset="1" stopColor={t.colors.accent} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect
            width={size.width}
            height={size.height}
            rx={size.height / 2}
            fill={`url(#${fillId})`}
          />
        </Svg>
      ) : null}
      <MapPin color={ink} size={PIN_ICON} strokeWidth={t.icon.stroke} />
      <AppText
        variant="caption"
        tabular
        style={{ fontFamily: t.type.headline.fontFamily, color: ink }}
      >
        {formatDistance(km, brand.locale)}
      </AppText>
    </View>
  );
};

export default DistanceBadge;

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    height: HEIGHT,
    gap: space[1],
    paddingHorizontal: space[2],
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
  },
});
